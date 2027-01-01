import { beforeEach, expect, test } from 'vitest';
import { BUILDINGS, FACTORY, SCALE } from './rules';
import { Sim, type SimUnit } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let man: SimUnit;
const terrain = { halfSize: at(40), circles: [], boxes: [], deposits: [] };
const house = (x: number, plan = true) => sim.issue({ type: 'place', owner: 'england', building: 'house', x: at(x), z: at(5), turns: 0, units: [man.id], queue: true, ...(plan ? { plan } : {}) });
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const broke = () => Object.assign(sim.stock.england, { food: 0, wood: 0, gold: 0, stone: 0 });
beforeEach(() => {
  sim = new Sim(terrain);
  man = sim.addUnit('england', 'citizen', 0, 0);
  sim.addBuilding('england', 'town_center', at(-10), 0, 0);
  broke();
});

test('what cannot be paid yet is planned, and built as soon as it can', () => {
  house(5);
  run(6);
  expect([sim.buildings.size, sim.plans.size]).toEqual([1, 1]);
  Object.assign(sim.stock.england, BUILDINGS.england.house.cost);
  run(6);
  expect([sim.buildings.size, sim.plans.size]).toEqual([2, 0]);
  expect(Object.values(sim.stock.england).every((n) => n === 0)).toBe(true);
  run(120);
  expect([...sim.buildings.values()].every((b) => b.done)).toBe(true);
});

test('without the wish for a plan it is refused as before', () => {
  house(5, false);
  run(1);
  expect([sim.buildings.size, sim.plans.size]).toEqual([1, 0]);
});

test('a wall goes on by itself, piece by piece', () => {
  const { cost } = BUILDINGS.england.wall;
  const give = (n: number) => { for (const [r, k] of Object.entries(cost)) sim.stock.england[r as 'stone'] += k * n; };
  give(2);
  sim.issue({ type: 'wall', owner: 'england', units: [man.id], cells: [0, 1, 2, 3, 4].map((x) => [at(x), at(5)]), queue: false, plan: true });
  run(1);
  expect([sim.buildings.size, sim.plans.size]).toEqual([3, 3]);
  give(3);
  run(6);
  expect([sim.buildings.size, sim.plans.size]).toEqual([6, 0]);
});

test('nobody is stopped by a plan, nothing else fits there, and it costs nothing to give it up', () => {
  house(5);
  run(1);
  const [plan] = sim.plans.values();
  expect(sim.canPlace('england', 'house', at(5), at(5), 0)).toBe(false);
  expect(sim.canPlace('france', 'house', at(5), at(5), 0)).toBe(true);
  sim.issue({ type: 'cancel', owner: 'france', building: plan!.id });
  run(1);
  expect(sim.plans.size).toBe(1);
  sim.issue({ type: 'cancel', owner: 'england', building: plan!.id });
  run(1);
  expect(sim.plans.size).toBe(0);
  expect(sim.stock.england.wood).toBe(0);
});

test('what an earlier plan lacks is not spent on a later one', () => {
  sim.issue({ type: 'place', owner: 'england', building: 'barracks', x: at(12), z: at(5), turns: 0, units: [man.id], queue: true, plan: true });
  house(5);
  run(1);
  Object.assign(sim.stock.england, BUILDINGS.england.house.cost);
  run(6);
  expect(sim.plans.size).toBe(2);
});

test('plans are saved', () => {
  house(5);
  run(1);
  const again = Sim.restore(terrain, structuredClone(sim.save()));
  expect([...again.plans.values()]).toEqual([...sim.plans.values()]);
  expect(again.checksum()).toBe(sim.checksum());
});

test('the limit of factories holds for plans, too', () => {
  sim.age.england = 3;
  for (let i = 0; i < FACTORY.most + 2; i++) sim.issue({ type: 'place', owner: 'england', building: 'factory', x: at(-20 + i * 8), z: at(15), turns: 0, units: [man.id], queue: true, plan: true });
  run(1);
  expect(sim.plans.size).toBe(FACTORY.most);
  // others got there first
  for (let i = 0; i < FACTORY.most; i++) sim.addBuilding('england', 'factory', at(-20 + i * 8), at(-15), 0);
  Object.assign(sim.stock.england, { food: 9000, wood: 9000, gold: 9000, stone: 9000 });
  run(20);
  expect([sim.plans.size, [...sim.buildings.values()].filter((b) => b.type === 'factory').length]).toEqual([0, FACTORY.most]);
});

const pieces = (x: number) => [{ building: 'moat', x: at(x), z: at(5), turns: 0 }, { building: 'moat', x: at(x), z: at(6), turns: 0 }, { building: 'drawbridge', x: at(x), z: at(5.5), turns: 0 },
  { building: 'wall', x: at(x + 2), z: at(5), turns: 0 }, { building: 'tower', x: at(x + 3), z: at(5), turns: 0 }] as Extract<Parameters<Sim['issue']>[0], { type: 'stamp' }>['pieces'];

test('a stamp is planned as a whole and built in its order as far as the goods reach', () => {
  sim.issue({ type: 'stamp', owner: 'england', units: [man.id], pieces: pieces(4) });
  run(1);
  expect([sim.buildings.size, sim.plans.size]).toEqual([1, 5]);
  Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  run(6);
  expect(sim.plans.size).toBe(0);
  expect([...sim.buildings.values()].map((b) => b.type).sort()).toEqual(['drawbridge', 'tower', 'town_center', 'wall']);
  run(600);
  expect([...sim.buildings.values()].every((b) => b.done)).toBe(true);
});

test('what does not fit is left out of a stamp, the rest is built, and with goods it begins at once', () => {
  Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  sim.addBuilding('england', 'house', at(6), at(5), 0);
  sim.issue({ type: 'stamp', owner: 'england', units: [man.id], pieces: pieces(4).slice(3) });
  sim.issue({ type: 'stamp', owner: 'france', units: [man.id], pieces: pieces(14) });
  run(1);
  expect([sim.plans.size, [...sim.buildings.values()].filter((b) => !b.done).length]).toEqual([0, 0]);
  sim.issue({ type: 'stamp', owner: 'england', units: [man.id], pieces: pieces(4) });
  run(1);
  expect([...sim.buildings.values()].filter((b) => !b.done).map((b) => b.type)).toEqual(['drawbridge']);
});

test('nobody can stamp what does not belong to their age', () => {
  sim.issue({ type: 'stamp', owner: 'england', units: [man.id], pieces: [{ building: 'factory', x: at(8), z: at(8), turns: 0 }] });
  run(1);
  expect(sim.plans.size).toBe(0);
});
