import { expect, test } from 'vitest';
import { FIGHTERS, HEEL, LAST_AGE, SCALE, TRAINING, VOLLEY, isBoat, periodOf, type Civ } from './rules';
import { Sim, type SimEvent, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const sea: Terrain = { halfSize: at(32), circles: [], boxes: [], deposits: [], water: Array.from({ length: 33 }, (_, i) => ({ x: 0, z: at(-32 + i * 2), r: at(9) })) };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < ticks; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };
const call = (sim: Sim, hero: SimUnit) => { sim.issue({ type: 'special', owner: 'sweden', hero: hero.id, x: hero.x, z: hero.z }); run(sim, 1); };

test('Sweden knows all three ages and has a ship that nobody else has', () => {
  expect([periodOf('sweden'), LAST_AGE.sweden]).toEqual(['late', 4]);
  expect(TRAINING.sweden.vasa).toMatchObject({ building: 'dock', age: 2 });
  expect(isBoat('vasa')).toBe(true);
  expect(FIGHTERS.sweden.vasa!.attack).toBeGreaterThan(FIGHTERS.sweden.carrack!.attack * 1.5);
  expect(TRAINING.poland.vasa).toBeUndefined();
});

test('there is only one Vasa at a time', () => {
  const sim = new Sim(sea);
  const dock = sim.addBuilding('sweden', 'dock', at(-9), 0, 1);
  Object.assign(sim.stock.sweden, { wood: 9000, gold: 9000, food: 9000 });
  sim.age.sweden = 2;
  sim.issue({ type: 'train', owner: 'sweden', building: dock.id, kind: 'vasa', count: 5 });
  run(sim, 1);
  expect(dock.queue).toEqual(['vasa']);
  sim.issue({ type: 'train', owner: 'sweden', building: dock.id, kind: 'vasa', count: 1 });
  expect(run(sim, 1)).toContainEqual({ type: 'refused', owner: 'sweden', reason: 'vasa' });
  expect(dock.queue).toEqual(['vasa']);
});

/** Shoots at something that cannot be sunk. */
function battle(ordered: boolean, pours: boolean) {
  const sim = new Sim(sea);
  if (pours) Object.defineProperty(sim, 'pours', { get: () => true });
  const vasa = add(sim, 'sweden', 'vasa', 0);
  const foe = add(sim, 'poland', 'transport', 0, 6);
  if (ordered) sim.issue({ type: 'attack', owner: 'sweden', units: [vasa.id], target: foe.id });
  let shots = 0;
  let last = vasa.struck;
  const events: SimEvent[] = [];
  for (let i = 0; i < 1500 && sim.units.has(vasa.id); i++) {
    foe.health = 9999;
    events.push(...run(sim, 1));
    if (vasa.struck !== last) { shots++; last = vasa.struck; }
  }
  return { shots, sunk: !sim.units.has(vasa.id), events, vasa };
}

test('the Vasa heels a little more with every broadside, and turns over when ordered on and on', () => {
  const calm = battle(true, false);
  expect(calm.sunk).toBe(true);
  expect(calm.shots).toBeGreaterThan(5);
  expect(calm.events).toContainEqual(expect.objectContaining({ type: 'capsized', owner: 'sweden' }));
  const gusts = battle(true, true);
  expect(gusts.sunk).toBe(true);
  expect(gusts.shots).toBeLessThan(calm.shots);
});

test('left alone, her captain closes the gun ports in time', () => {
  const { sunk, shots, vasa } = battle(false, false);
  expect(sunk).toBe(false);
  expect(shots).toBeGreaterThan(8);
  expect(vasa.heel).toBeLessThan(HEEL.over);
});

test('she rights herself again', () => {
  const sim = new Sim(sea);
  const vasa = add(sim, 'sweden', 'vasa', 0);
  vasa.heel = 600;
  run(sim, 200);
  expect(vasa.heel).toBe(0);
});

test('Gustavus lets all guns shoot at once, much harder, and once only', () => {
  const lost = (volley: boolean) => {
    const sim = new Sim(land);
    const hero = add(sim, 'sweden', 'hero', -2);
    const [man, gun, pike] = [add(sim, 'sweden', 'gunner', 0), add(sim, 'sweden', 'cannon', 0, 2), add(sim, 'sweden', 'pikeman', -1, -2)];
    if (volley) call(sim, hero); else run(sim, 1);
    expect([man, gun, pike].map((u) => sim.isLoaded(u))).toEqual([volley, volley, false]);
    const house = sim.addBuilding('habsburg', 'house', at(4), 0, 0);
    sim.issue({ type: 'attack', owner: 'sweden', units: [man.id], target: house.id });
    while (!house.damage) sim.tick();
    expect(sim.isLoaded(man)).toBe(false);
    return house.damage;
  };
  expect(lost(true)).toBe(Math.floor((lost(false) * VOLLEY.damage) / 100));
});

test('a saved game keeps the volley and the heel', () => {
  const sim = new Sim(sea);
  const vasa = add(sim, 'sweden', 'vasa', 0);
  vasa.heel = 500;
  run(sim, 1);
  const again = Sim.restore(sea, structuredClone(sim.save()));
  run(sim, 40);
  run(again, 40);
  expect(again.units.get(vasa.id)!.heel).toBe(vasa.heel);
  expect(again.checksum()).toBe(sim.checksum());
});
