import { expect, test } from 'vitest';
import { FIGHTERS, GALLOP, LAST_AGE, SCALE, TRAINING, periodOf, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
const call = (sim: Sim, hero: { id: number; x: number; z: number }) => { sim.issue({ type: 'special', owner: 'poland', hero: hero.id, x: hero.x, z: hero.z }); run(sim, 1); };

test('Poland and Lithuania ride: knights, light riders with bows, and the winged hussars later', () => {
  expect(periodOf('poland')).toBe(periodOf('ottomans'));
  expect(LAST_AGE.poland).toBe(2);
  expect(Object.entries(TRAINING.poland).filter(([, t]) => t.building === 'stable').map(([k]) => k).sort()).toEqual(['cavalier', 'cavalry', 'dragoon', 'horsearcher']);
  expect(FIGHTERS.poland.cavalier).toMatchObject({ weapon: 'lance', mounted: true });
  expect(TRAINING.poland.cavalier!.age).toBe(2);
});

test('riders gallop, men on foot do not', () => {
  const way = (gallops: boolean) => {
    const sim = new Sim(empty);
    const hero = add(sim, 'poland', 'hero', 0, 3);
    const [rider, man] = [add(sim, 'poland', 'cavalier', 0), add(sim, 'poland', 'infantry', 0, 1.5)];
    if (gallops) call(sim, hero); else run(sim, 1);
    expect([sim.gallops(rider), sim.gallops(man)]).toEqual([gallops, false]);
    sim.issue({ type: 'move', owner: 'poland', units: [rider.id, man.id], targets: [[at(20), 0], [at(20), at(1.5)]] });
    run(sim, 40);
    return [rider.x, man.x];
  };
  const [slow, foot] = way(false);
  const [fast, same] = way(true);
  expect(fast!).toBeGreaterThan(slow! * 1.3);
  expect(same).toBe(foot);
});

test('the first blow at a gallop hits hardest, and it is over afterwards', () => {
  const lost = (gallops: boolean, ticks: number) => {
    const sim = new Sim(empty);
    const hero = add(sim, 'poland', 'hero', -4);
    const rider = add(sim, 'poland', 'cavalier', 0);
    const tower = sim.addBuilding('ottomans', 'house', at(3), 0, 0)!;
    if (gallops) call(sim, hero); else run(sim, 1);
    sim.issue({ type: 'attack', owner: 'poland', units: [rider.id], target: tower.id });
    while (!tower.damage) sim.tick();
    const first = tower.damage;
    expect(sim.gallops(rider)).toBe(false);
    run(sim, ticks);
    return [first, tower.damage - first];
  };
  const [usual, after] = lost(false, 40);
  const [hard, then] = lost(true, 40);
  expect(hard).toBe(Math.floor((usual! * GALLOP.damage) / 100));
  expect(then).toBe(after);
});

test('a saved game keeps galloping', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'poland', 'hero', 0);
  const rider = add(sim, 'poland', 'cavalry', 2);
  call(sim, hero);
  const again = Sim.restore(empty, structuredClone(sim.save()));
  expect(again.gallops(again.units.get(rider.id)!)).toBe(true);
  run(sim, 100);
  run(again, 100);
  expect(again.checksum()).toBe(sim.checksum());
});
