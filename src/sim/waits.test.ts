import { expect, test } from 'vitest';
import { SCALE } from './rules';
import { Sim, type Terrain } from './sim';

const empty: Terrain = { halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const pair = (terrain: Terrain) => {
  const sim = new Sim(terrain);
  const [a, b] = [sim.addUnit('england', 'infantry', 0, 0), sim.addUnit('france', 'infantry', 0.6 * SCALE, 0)];
  return { sim, a, b, full: [a.health, b.health] };
};

test('on the practice ground nobody begins a fight, not even side by side', () => {
  const { sim, a, b, full } = pair({ ...empty, calm: true });
  run(sim, 30);
  expect([a.health, b.health]).toEqual(full);
});
test('told to attack they do, and whoever is struck strikes back', () => {
  const { sim, a, b, full } = pair({ ...empty, calm: true });
  sim.issue({ type: 'attack', owner: 'england', units: [a.id], target: b.id });
  run(sim, 8);
  expect(a.health).toBeLessThan(full[0]!);
  expect(b.health).toBeLessThan(full[1]!);
});
test('elsewhere they fight at once, unless they are told to wait', () => {
  const { sim, b, full } = pair(empty);
  run(sim, 5);
  expect(b.health).toBeLessThan(full[1]!);
  const calm = pair(empty);
  for (const u of [calm.a, calm.b]) calm.sim.issue({ type: 'stance', owner: u.owner, units: [u.id], hold: false, waits: true });
  run(calm.sim, 20);
  expect([calm.a.health, calm.b.health]).toEqual(calm.full);
  calm.sim.issue({ type: 'stance', owner: 'england', units: [calm.a.id], hold: false });
  run(calm.sim, 5);
  expect(calm.b.health).toBeLessThan(calm.full[1]!);
});
test('towers leave those alone who only stand there', () => {
  const sim = new Sim({ ...empty, calm: true });
  sim.put('france', 'tower', 0, 0, 0);
  const man = sim.addUnit('england', 'infantry', 3 * SCALE, 0);
  const full = man.health;
  run(sim, 20);
  expect(man.health).toBe(full);
  sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: [...sim.buildings.keys()][0]! });
  run(sim, 15);
  expect(man.health).toBeLessThan(full);
});
