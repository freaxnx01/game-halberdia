import { expect, test } from 'vitest';
import { healthOfType, REPAIR, SCALE, type Civ } from './rules';
import { healthOf, Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
function damaged(owner: Civ, crew: number, damage = 500) {
  const sim = new Sim(empty);
  const house = sim.addBuilding(owner, 'house', 0, 0, 0);
  house.damage = damage;
  const units = Array.from({ length: crew }, (_, i) => sim.addUnit(owner, 'citizen', at(1.2), at((i - 1) / 2)));
  sim.issue({ type: 'construct', owner, units: units.map((u) => u.id), building: house.id, queue: false });
  return { sim, house, units };
}

test.each(['england', 'france'] as const)('citizens of %s repair a damaged building and are free afterwards', (owner) => {
  const { sim, house, units } = damaged(owner, 1);
  run(sim, 5);
  expect(house.damage).toBeLessThan(500);
  expect(house.damage).toBeGreaterThan(500 - 6 * REPAIR);
  run(sim, 500 / REPAIR + 3);
  expect(healthOf(house)).toBe(healthOfType(owner, 'house'));
  expect(units[0]!.state).toBe('idle');
});

test('more citizens repair faster', () => {
  const [one, three] = [damaged('france', 1), damaged('france', 3)];
  for (const { sim } of [one, three]) run(sim, 6);
  expect(three.house.damage).toBeLessThan(one.house.damage);
});

test('there is nothing to do at a building without damage', () => {
  const { sim, units } = damaged('france', 1, 0);
  run(sim, 2);
  expect(units[0]!.state).toBe('idle');
});

test('damaged buildings go on training', () => {
  const sim = new Sim(empty);
  const centre = sim.addBuilding('france', 'town_center', 0, 0, 0);
  centre.damage = 100;
  const unit = sim.addUnit('france', 'citizen', at(2), 0);
  sim.issue({ type: 'construct', owner: 'france', units: [unit.id], building: centre.id, queue: false });
  sim.issue({ type: 'train', owner: 'france', building: centre.id, kind: 'citizen', count: 1 });
  run(sim, 26);
  expect(sim.units.size).toBe(2);
  expect(sim.takeEvents().filter((e) => e.type === 'finished')).toEqual([]);
});
