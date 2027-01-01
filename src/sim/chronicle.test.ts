import { expect, test } from 'vitest';
import { Chronicle, SAMPLE_TICKS } from './chronicle';
import { healthOfType, SCALE } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const wood = { key: 'tree', resource: 'wood' as const, x: at(5), z: 0, r: at(0.3), amount: 500 };
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [wood], boxes: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('counts who fell and who did it, what was torn down and what was brought home', () => {
  const sim = new Sim(empty);
  const knights = [0, 1, 2].map((i) => sim.addUnit('england', 'cavalry', at(-6), at(i * 0.7)));
  sim.addUnit('france', 'citizen', at(-7), 0);
  const house = sim.addBuilding('france', 'house', at(-10), 0, 0);
  house.damage = healthOfType('france', 'house') - 60;
  sim.addBuilding('england', 'settlement', at(8), 0, 0);
  const man = sim.addUnit('england', 'citizen', at(6), 0);
  sim.issue({ type: 'gather', owner: 'england', units: [man.id], deposit: [...sim.deposits.keys()][0]! });
  run(sim, 40);
  sim.issue({ type: 'attack', owner: 'england', units: knights.map((u) => u.id), target: house.id });
  run(sim, 40);
  expect(sim.chronicle.of('england')).toMatchObject({ lost: 0, beaten: 1, razed: 1 });
  expect(sim.chronicle.of('france')).toMatchObject({ lost: 1, beaten: 0, razed: 0 });
  expect(sim.chronicle.of('england').deeds).toMatchObject({ 'beat:citizen': 1, 'razed:house': 1 });
  expect(sim.chronicle.of('france').deeds).toMatchObject({ 'lost:citizen': 1, 'down:house': 1 });
  expect(sim.chronicle.of('england').gathered.wood).toBeGreaterThan(5);
  sim.issue({ type: 'kill', owner: 'england', units: [man.id] }); // sent home, not fallen
  run(sim, 1);
  expect(sim.chronicle.of('england').lost).toBe(0);
});

test('takes samples of all sides on the map and survives saving', () => {
  const sim = new Sim(empty);
  sim.addUnit('england', 'infantry', 0, 0);
  sim.addUnit('france', 'citizen', at(9), at(9));
  run(sim, 25);
  const { samples } = sim.chronicle;
  expect(samples).toHaveLength(3);
  expect(samples[0]!.sides.england![0]).toBeGreaterThan(0);
  expect(samples[0]!.sides.france).toEqual([0, 1, 0]);
  const saved = JSON.parse(JSON.stringify(sim.save()));
  expect(Sim.restore(empty, saved).chronicle.save()).toEqual(sim.chronicle.save());
  delete saved.chronicle; // from before there was one
  expect(Sim.restore(empty, saved).chronicle.samples).toEqual([]);
});

test('a long game does not grow without end', () => {
  const chronicle = new Chronicle();
  for (let time = 0; time < 100000; time++) if (time % chronicle.every === 0) chronicle.sample(time, {});
  expect(chronicle.samples.length).toBeLessThanOrEqual(240);
  expect(chronicle.every).toBeGreaterThan(SAMPLE_TICKS);
  const gaps = chronicle.samples.slice(1).map((s, i) => s.time - chronicle.samples[i]!.time);
  expect(new Set(gaps).size).toBeLessThanOrEqual(2);
});
