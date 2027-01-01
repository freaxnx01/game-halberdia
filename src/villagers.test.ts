import { expect, test } from 'vitest';
import { SCALE } from './sim/rules';
import { Sim, type Terrain } from './sim/sim';
import { Villagers } from './villagers';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
/** The same numbers every time. */
const dice = () => { let n = 7; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
const live = (sim: Sim, seconds: number, busy = new Set<number>(), each = () => {}, random = dice()) => {
  const villagers = new Villagers('england', random);
  for (let i = 0; i < seconds * 10; i++) { villagers.live(sim, busy); sim.tick(); each(); }
};
const add = (sim: Sim, kind: string, x: number, z: number) => sim.addUnit('england', kind, at(x), at(z))!;

test('somebody with nothing to do takes a walk in the village, and does not leave it', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'house', 0, 0, 0);
  const people = [add(sim, 'citizen', 2, 0), add(sim, 'citizen', -2, 0), add(sim, 'citizen', 0, 2.5)];
  const walked = new Set<number>();
  let farthest = 0;
  live(sim, 90, new Set(), () => { for (const u of people) { if (u.state === 'walk') walked.add(u.id); farthest = Math.max(farthest, Math.hypot(u.x, u.z) / SCALE); } });
  expect(walked.size).toBe(3);
  expect(farthest).toBeLessThan(9);
  // most of the time they stand somewhere
  expect(farthest).toBeGreaterThan(2);
});

test('they finish what is being built, and till the fields', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  const field = sim.addBuilding('england', 'farm', at(5), 0, 0)!;
  const builder = add(sim, 'citizen', 3, 3);
  sim.stock.england = { food: 1000, wood: 1000, gold: 1000, stone: 1000 };
  sim.issue({ type: 'place', owner: 'england', building: 'house', x: at(-5), z: 0, turns: 0, units: [builder.id], queue: false });
  sim.tick();
  sim.issue({ type: 'stop', owner: 'england', units: [builder.id] });
  sim.tick();
  const site = [...sim.buildings.values()].find((b) => b.type === 'house')!;
  expect(site.done).toBe(false);
  let tilled = false;
  live(sim, 200, new Set(), () => { tilled ||= sim.deposits.get(builder.gather ?? -1)?.farm === field.id; });
  expect(site.done).toBe(true);
  expect(tilled).toBe(true);
});

test('nobody cuts down the trees or hunts the animals', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  sim.plant('oak', 'wood', at(3), at(3), at(0.3));
  sim.plant('deer:0', 'hunt', at(-4), at(3), at(0.3));
  const left = () => [...sim.deposits.values()].reduce((n, d) => n + d.left, 0);
  const before = left();
  expect(before).toBeGreaterThan(0);
  for (let i = 0; i < 4; i++) add(sim, 'citizen', 3, i - 5);
  live(sim, 90);
  expect(left()).toBe(before);
});

test('soldiers stay where they are, and so does whoever the player has in hand', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'house', 0, 0, 0);
  const [soldier, chosen] = [add(sim, 'infantry', 3, 0), add(sim, 'citizen', -3, 0)];
  live(sim, 60, new Set([chosen.id]));
  expect([soldier.x, chosen.x]).toEqual([at(3), at(-3)]);
});

test('who has built a storehouse next to a wood does not start to cut it down', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  for (let i = 0; i < 5; i++) sim.plant('oak', 'wood', at(8), at(i - 2), at(0.3));
  const builder = add(sim, 'citizen', 4, 0);
  sim.stock.england = { food: 1000, wood: 1000, gold: 1000, stone: 1000 };
  sim.issue({ type: 'place', owner: 'england', building: 'settlement', x: at(6), z: 0, turns: 0, units: [builder.id], queue: false });
  sim.tick();
  sim.issue({ type: 'stop', owner: 'england', units: [builder.id] });
  sim.tick();
  live(sim, 150);
  expect([...sim.buildings.values()].every((b) => b.done)).toBe(true);
  expect([...sim.deposits.values()].reduce((n, d) => n + d.left, 0)).toBe(500);
});

test('two do not want the same field at the same moment', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  sim.addBuilding('england', 'farm', at(5), 0, 0);
  for (let i = 0; i < 12; i++) add(sim, 'citizen', 3 + (i % 4) * 0.5, 3 + Math.floor(i / 4) * 0.5);
  let refused = 0;
  live(sim, 120, new Set(), () => { refused += sim.takeEvents().filter((e) => e.type === 'refused').length; }, () => 0.1);
  expect(refused).toBe(0);
});
