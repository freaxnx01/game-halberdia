import { expect, test } from 'vitest';
import { FIGHTERS, LAST_AGE, SCALE, TRAINING, WAGONS, periodOf, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
const chain = (sim: Sim, hero: { id: number; x: number; z: number }) => { sim.issue({ type: 'special', owner: 'hussites', hero: hero.id, x: hero.x, z: hero.z }); run(sim, 1); };

test('the Hussites have guns before anybody else, wagons to shoot from, and no riders', () => {
  expect(periodOf('hussites')).toBe('late');
  expect(LAST_AGE.hussites).toBe(2);
  expect(TRAINING.hussites.gunner!.age ?? 1).toBe(1);
  for (const civ of ['england', 'france', 'swiss', 'habsburg', 'scots'] as const) expect(TRAINING[civ].gunner!.age).toBe(2);
  expect(TRAINING.hussites.wagon!.building).toBe('siege_workshop');
  expect(FIGHTERS.hussites.wagon!.weapon).toBe('gun');
  expect(Object.values(TRAINING.hussites).some((t) => t.building === 'stable')).toBe(false);
});

test('a chained wagon stays where it is until the chains come off', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'hussites', 'hero', 0);
  const [wagon, man] = [add(sim, 'hussites', 'wagon', 2), add(sim, 'hussites', 'infantry', 0, 2)];
  chain(sim, hero);
  expect(sim.isChained(wagon)).toBe(true);
  expect(sim.isChained(man)).toBe(false);
  const start = wagon.x;
  sim.issue({ type: 'move', owner: 'hussites', units: [wagon.id, man.id], targets: [[at(12), 0], [at(12), at(2)]] });
  run(sim, 50);
  expect(wagon.x).toBe(start);
  expect(man.x).toBeGreaterThan(at(2));
  run(sim, WAGONS.ticks);
  expect(sim.isChained(wagon)).toBe(false);
  expect(wagon.x).toBeGreaterThan(start + at(1));
});

test('behind the wagons arrows and blows do half the damage', () => {
  const lost = (chained: boolean, z: number) => {
    const sim = new Sim(empty);
    const hero = add(sim, 'hussites', 'hero', 0, -2);
    add(sim, 'hussites', 'wagon', 0);
    const man = add(sim, 'hussites', 'infantry', 0, z);
    if (chained) chain(sim, hero); else run(sim, 1);
    expect(sim.isCovered(man)).toBe(chained && z <= WAGONS.near);
    const foe = add(sim, 'habsburg', 'archer', 4, z);
    sim.issue({ type: 'stance', owner: 'hussites', units: [man.id, hero.id], hold: true });
    sim.issue({ type: 'attack', owner: 'habsburg', units: [foe.id], target: man.id });
    run(sim, 15);
    return FIGHTERS.hussites.infantry!.health - man.health;
  };
  const usual = lost(false, 1);
  expect(usual).toBeGreaterThan(0);
  expect(lost(true, 1)).toBeLessThanOrEqual(Math.ceil(usual / 2));
  expect(lost(true, 3)).toBe(usual);
});

test('the men on the wagons shoot faster in the ring', () => {
  const damage = (chained: boolean) => {
    const sim = new Sim(empty);
    const hero = add(sim, 'hussites', 'hero', -2);
    const wagon = add(sim, 'hussites', 'wagon', 0);
    const house = sim.addBuilding('habsburg', 'house', at(4), 0, 0)!;
    if (chained) chain(sim, hero); else run(sim, 1);
    sim.issue({ type: 'attack', owner: 'hussites', units: [wagon.id], target: house.id });
    run(sim, 120);
    return sim.buildings.get(house.id)!.damage;
  };
  expect(damage(false)).toBeGreaterThan(0);
  expect(damage(true)).toBeGreaterThan(damage(false) * 1.3);
});

test('a saved game keeps the chains', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'hussites', 'hero', 0);
  const wagon = add(sim, 'hussites', 'wagon', 2);
  chain(sim, hero);
  const again = Sim.restore(empty, structuredClone(sim.save()));
  expect(again.isChained(again.units.get(wagon.id)!)).toBe(true);
  run(sim, 170);
  run(again, 170);
  expect(again.checksum()).toBe(sim.checksum());
});

const ring = (sim: Sim) => {
  const hero = add(sim, 'hussites', 'hero', 0);
  const wagons = ([[1.6, 0], [0.8, 1.4], [-0.8, 1.4], [-1.6, 0], [-0.8, -1.4], [0.8, -1.4]] as const).map(([x, z]) => add(sim, 'hussites', 'wagon', x, z));
  sim.issue({ type: 'stance', owner: 'hussites', units: [hero.id, ...wagons.map((w) => w.id)], hold: true });
  return { hero, wagons };
};
const depth = (u: { x: number; z: number }) => Math.hypot(u.x, u.z) / SCALE;

test('each wagon is chained to its two neighbours, and to nobody far away', () => {
  const sim = new Sim(empty);
  const { hero, wagons } = ring(sim);
  add(sim, 'hussites', 'wagon', 12);
  expect(sim.chains()).toEqual([]);
  chain(sim, hero);
  expect(sim.chains()).toHaveLength(6);
  for (const w of wagons) expect(sim.chains().filter((pair) => pair.includes(w))).toHaveLength(2);
});

test('no enemy gets between chained wagons: he has to fight them', () => {
  const inside = (chained: boolean) => {
    const sim = new Sim(empty);
    const { hero, wagons } = ring(sim);
    const riders = [0, 1, 2, 3].map((i) => add(sim, 'habsburg', 'cavalry', 5, i / 2 - 1));
    if (chained) chain(sim, hero); else run(sim, 1);
    sim.issue({ type: 'attack', owner: 'habsburg', units: riders.map((r) => r.id), target: hero.id });
    let closest = 9;
    for (let i = 0; i < 100; i++) { sim.tick(); for (const r of riders) if (r.health > 0) closest = Math.min(closest, depth(r)); }
    return { closest, foes: riders.map((r) => r.foe), wagons: wagons.map((w) => w.id) };
  };
  expect(inside(false).closest).toBeLessThan(1.2);
  const held = inside(true);
  expect(held.closest).toBeGreaterThan(1.3);
  expect(held.foes.some((f) => held.wagons.includes(f ?? -1))).toBe(true);
});

test('the own men walk through between the wagons, and peaceful people of the enemy wait outside', () => {
  const sim = new Sim(empty);
  const { hero } = ring(sim);
  const man = add(sim, 'hussites', 'infantry', 0.3, 0.3);
  const citizen = add(sim, 'habsburg', 'citizen', -5, 0.7);
  sim.issue({ type: 'stance', owner: 'hussites', units: [man.id], hold: true });
  chain(sim, hero);
  sim.issue({ type: 'move', owner: 'hussites', units: [man.id], targets: [[at(4), at(0.8)]] });
  run(sim, 100);
  expect(depth(man)).toBeGreaterThan(3);
  sim.issue({ type: 'move', owner: 'habsburg', units: [citizen.id], targets: [[at(5), at(0.7)]] });
  run(sim, 40);
  expect(depth(citizen)).toBeGreaterThan(1.3);
});
