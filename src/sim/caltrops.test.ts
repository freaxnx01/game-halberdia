import { expect, test } from 'vitest';
import { BUILDINGS, SCALE } from './rules';
import { healthOf, Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const cross = (kind: string, spiked = true) => {
  const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 1 });
  if (spiked) for (const x of [0, 1]) sim.addBuilding('england', 'caltrops', at(x), 0, 0);
  const unit = sim.addUnit('france', kind, at(-2), 0);
  const full = unit.health;
  sim.issue({ type: 'move', owner: 'france', units: [unit.id], targets: [[at(8), 0]] });
  for (let i = 0; i < 45; i++) sim.tick();
  return { way: unit.x, lost: full - unit.health, left: [...sim.buildings.values()].filter((b) => b.type === 'caltrops').reduce((sum, b) => sum + healthOf(b), 0) };
};

test('they are there from the first age', () => {
  expect(BUILDINGS.england.caltrops.age ?? 1).toBe(1);
  expect(BUILDINGS.vikings.caltrops.cost).toEqual({ gold: 5 });
});

test('horses suffer far more from them than people', () => {
  const [rider, man] = [cross('cavalry'), cross('infantry')];
  expect(rider.lost).toBeGreaterThan(man.lost * 3);
  expect(rider.way).toBeLessThan(cross('cavalry', false).way * 0.8);
  expect(man.way).toBeGreaterThan(cross('infantry', false).way * 0.75);
});

test('every horse carries some of them away', () => {
  expect(cross('cavalry').left).toBeLessThan(cross('infantry').left);
});
