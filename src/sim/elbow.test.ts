import { expect, test } from 'vitest';
import { ELBOW, SCALE } from './rules';
import { Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); } };
const closest = (units: SimUnit[]) => Math.min(...units.flatMap((a, i) => units.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.z - b.z))));

test('who stands in the same place makes room', () => {
  const sim = new Sim(empty);
  const men = Array.from({ length: 8 }, () => sim.addUnit('england', 'infantry', 0, 0));
  run(sim, 8);
  expect(closest(men)).toBeGreaterThan(ELBOW.foot * 2 * SCALE * 0.9);
  const places = men.map((u) => [u.x, u.z]);
  run(sim, 3);
  expect(men.map((u) => [u.x, u.z])).toEqual(places); // and then keeps still
});

test('who has room enough stays exactly where he was sent', () => {
  const sim = new Sim(empty);
  const men = [0, 1, 2].map((i) => sim.addUnit('england', 'infantry', at(-4), at(i)));
  sim.issue({ type: 'move', owner: 'england', units: men.map((u) => u.id), targets: men.map((_, i) => [0, at(i * 0.5)]) });
  run(sim, 10);
  expect(men.map((u) => [u.x, u.z])).toEqual([[0, 0], [0, at(0.5)], [0, at(1)]]);
});

test('nobody is pushed into a wall or away from his fight', () => {
  const sim = new Sim(empty);
  const wall = sim.addBuilding('england', 'wall', at(0.5), 0, 0);
  const men = Array.from({ length: 5 }, () => sim.addUnit('england', 'infantry', at(-0.4), 0));
  run(sim, 6, () => { for (const u of men) expect(Math.abs(u.x - wall.x) < wall.halfX && Math.abs(u.z - wall.z) < wall.halfZ).toBe(false); });

  const field = new Sim(empty);
  const house = field.addBuilding('france', 'house', 0, 0, 0);
  const crowd = Array.from({ length: 10 }, (_, i) => field.addUnit('england', 'infantry', at(4), at(i * 0.1)));
  field.issue({ type: 'attack', owner: 'england', units: crowd.map((u) => u.id), target: house.id });
  run(field, 7); // the house still stands
  const before = crowd.map((u) => u.state);
  expect(before.every((s) => s === 'attack')).toBe(true);
  expect(closest(crowd)).toBeGreaterThan(ELBOW.foot * SCALE);
  run(field, 3, () => { for (const u of crowd) expect(u.state).toBe('attack'); });
});

test('airships do not stay inside each other, not even with those of the enemy', () => {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const ships = [sim.addUnit('france', 'airship', 0, 0), sim.addUnit('france', 'airship', 0, 0), sim.addUnit('england', 'airship', 1000, 0)];
  for (let i = 0; i < 150; i++) sim.tick();
  for (const a of ships) for (const b of ships) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(4 * SCALE);
});
