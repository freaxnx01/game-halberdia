import { beforeEach, expect, test } from 'vitest';
import { CANTER, SCALE } from './rules';
import { Sim, type SimUnit } from './sim';

let sim: Sim;
beforeEach(() => { sim = new Sim({ halfSize: 60 * SCALE, circles: [], deposits: [], boxes: [] }); });
const go = (units: SimUnit[], to: number, together = false) =>
  sim.issue({ type: 'move', owner: 'england', units: units.map((u) => u.id), targets: units.map((_, i): [number, number] => [to * SCALE, i * SCALE]), together });
const steps = (unit: SimUnit, ticks: number) => Array.from({ length: ticks }, () => { const from = unit.x; sim.tick(); return unit.x - from; });

test('riders trot off, gallop on a long way and slow down before the goal', () => {
  const rider = sim.addUnit('england', 'cavalry', 0, 0);
  go([rider], 20);
  const pace = steps(rider, 260).filter((s) => s > 0);
  const [trot, gallop] = [pace[2]!, Math.max(...pace)];
  expect(gallop / trot).toBeCloseTo(CANTER.pace / 100, 1);
  expect(pace.at(-3)).toBe(trot);
  expect(rider.x).toBe(20 * SCALE);
  sim.tick();
  expect(rider.trot).toBe(0);
});

test('nobody gallops on a short way or on foot', () => {
  const [rider, man] = [sim.addUnit('england', 'cavalry', 0, 0), sim.addUnit('england', 'infantry', 0, 2 * SCALE)];
  go([rider], 1);
  expect(new Set(steps(rider, 8)).size).toBe(1);
  go([man], 20);
  expect(new Set(steps(man, 60).slice(3)).size).toBe(1);
});

test('riders wait for those on foot when all go together, but gallop among themselves', () => {
  const [a, b, man] = [sim.addUnit('england', 'cavalry', 0, 0), sim.addUnit('england', 'cavalry', 0, SCALE), sim.addUnit('england', 'archer', 0, 2 * SCALE)];
  go([a, b, man], 20, true);
  steps(a, 60);
  expect(sim.canters(a)).toBe(false);
  expect(Math.abs(a.x - man.x)).toBeLessThan(SCALE);
  go([a, b], 40, true);
  steps(a, 60);
  expect(sim.canters(a) && sim.canters(b)).toBe(true);
});
