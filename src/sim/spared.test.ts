import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, SPY, isWolf, type Civ } from './rules';
import { Opponent } from './opponent';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const beast = (key: string, x: number, z: number) => ({ key, resource: 'food' as const, source: 'hunt' as const, x: at(x), z: at(z), r: at(0.3), amount: 300 });
const land = (more: Partial<Terrain> = {}): Terrain => ({ halfSize: at(30), circles: [], boxes: [], deposits: [beast('deer:0', 3, 0), beast('boar:0', -5, 5), beast('sheep:0', 0, 6)] as never, ...more });
function spared(): Sim {
  const sim = new Sim(land());
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  sim.issue({ type: 'spare', on: true });
  run(sim, 0.1);
  return sim;
}
const animals = (sim: Sim) => [...sim.deposits.values()].filter((d) => d.source === 'hunt');

test('nobody hunts while the animals are protected, neither citizens nor soldiers', () => {
  const sim = spared();
  const [man, archer] = [sim.addUnit('england', 'citizen', at(2), at(2)), sim.addUnit('england', 'archer', at(-3), at(3))];
  sim.takeEvents();
  for (const d of animals(sim)) {
    sim.issue({ type: 'gather', owner: 'england', units: [man.id], deposit: d.id });
    sim.issue({ type: 'stalk', owner: 'england', units: [archer.id], deposit: d.id });
  }
  run(sim, 20);
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'spared' });
  expect([man.gather, archer.prey]).toEqual([null, undefined]);
  for (const d of animals(sim)) expect(d.animal!.health).toBeGreaterThan(0);
});

test('who is hunting stops at once, and what lies dead already is taken away', () => {
  const sim = new Sim(land());
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  const man = sim.addUnit('england', 'citizen', at(2.2), 0);
  sim.issue({ type: 'gather', owner: 'england', units: [man.id], deposit: animals(sim).find((d) => d.key.startsWith('sheep'))!.id });
  for (let i = 0; i < 600 && animals(sim).every((d) => d.animal); i++) sim.tick();
  expect(animals(sim).some((d) => !d.animal)).toBe(true);
  sim.issue({ type: 'spare', on: true });
  run(sim, 0.2);
  expect(animals(sim).every((d) => d.animal)).toBe(true);
  expect(man.gather).toBeNull();
});

test('a blast frightens them but does not hurt them, and wolves stay away', () => {
  const sim = spared();
  const deer = animals(sim)[0]!;
  sim.addUnit('england', 'infantry', at(8), at(8));
  const keg = sim.addBuilding('england', 'powder', deer.x + at(1), deer.z + at(1), 0);
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, 15);
  expect(sim.buildings.has(keg.id)).toBe(false);
  expect(deer.animal!.health).toBeGreaterThan(0);
  sim.issue({ type: 'wolves', on: true });
  run(sim, 0.2);
  expect(animals(sim).some((d) => isWolf(d.key))).toBe(false);
});

test('it is saved, and the computer lives on berries and fields', () => {
  const berries = [0, 1, 2].map((i) => ({ key: `berries:${i}`, resource: 'food' as const, source: 'forage' as const, x: at(-14 + i), z: at(5), r: at(0.4), amount: 200 }));
  const trees = Array.from({ length: 20 }, (_, i) => ({ key: `oak:${i}`, resource: 'wood' as const, source: 'wood' as const, x: at(-16 + (i % 5) * 1.3), z: at(-8 - Math.floor(i / 5) * 1.3), r: at(0.3), amount: 200 }));
  const sim = new Sim(land({ deposits: [beast('deer:0', -11, 2), beast('sheep:0', -13, 3), ...berries, ...trees] as never }));
  sim.addBuilding('england', 'town_center', at(-14), 0, 0);
  for (let i = 0; i < 5; i++) sim.addUnit('england', 'citizen', at(-12), at(i - 2));
  sim.issue({ type: 'spare', on: true });
  run(sim, 0.1);
  expect(Sim.restore(land(), JSON.parse(JSON.stringify(sim.save()))).spared).toBe(true);
  const [player, refused] = [new Opponent('england', 'normal', () => true), new Set<string>()];
  for (let i = 0; i < 3000; i++) { player.think(sim); sim.tick(); for (const e of sim.takeEvents()) if (e.type === 'refused') refused.add(e.reason); }
  expect(refused.has('spared')).toBe(false);
  expect(animals(sim).every((d) => d.animal)).toBe(true);
});

/** A closed wall from one end of the map to the other, and a tunnel from the west. */
function tunnel(): { sim: Sim; sap: ReturnType<Sim['addBuilding']>; spy: ReturnType<Sim['addUnit']> } {
  const sim = new Sim({ halfSize: at(14), circles: [], boxes: [], deposits: [] });
  for (let i = -14; i < 14; i++) sim.addBuilding('france' as Civ, 'wall', 0, at(i + 0.5), 0);
  const wall = [...sim.buildings.values()].find((b) => Math.abs(b.z) < at(1))!;
  const sap = sim.addBuilding('england', 'sap', at(-5), 0, 0);
  const spy = sim.addUnit('england', 'spy', at(-9), at(2));
  sim.issue({ type: 'dig', owner: 'england', building: sap.id, target: wall.id });
  return { sim, sap, spy };
}
const creep = (sim: Sim, spy: number, sap: number) => sim.issue({ type: 'sabotage', owner: 'england', units: [spy], target: sap });

test('a spy creeps through a finished tunnel below the wall, and back again', () => {
  const { sim, sap, spy } = tunnel();
  run(sim, 2);
  creep(sim, spy.id, sap.id);
  run(sim, 0.2);
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'unready' });
  run(sim, 30);
  creep(sim, spy.id, sap.id);
  run(sim, 30);
  expect(spy.x).toBeGreaterThan(at(0.4));
  expect(spy.x).toBeLessThan(at(4));
  expect(sim.isUnseen(spy)).toBe(true);
  expect(sap.dig!.lit).toBeUndefined();
  creep(sim, spy.id, sap.id);
  run(sim, 30);
  expect(spy.x).toBeLessThan(at(-2));
});

test('nobody can hit him below the ground, and only spies fit in', () => {
  const { sim, sap, spy } = tunnel();
  const man = sim.addUnit('england', 'infantry', at(-9), at(-2));
  run(sim, 30);
  sim.issue({ type: 'sabotage', owner: 'england', units: [spy.id, man.id], target: sap.id });
  let below = 0;
  for (let i = 0; i < 300; i++) { sim.tick(); if (sim.isBelow(spy)) below++; }
  expect(below).toBeGreaterThan(20);
  expect(man.x).toBe(at(-9));
  expect(spy.health).toBe(FIGHTERS.england.spy!.health);
  expect(SPY.creep).toBeGreaterThan(0);
});
