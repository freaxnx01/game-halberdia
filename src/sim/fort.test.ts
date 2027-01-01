import { expect, test } from 'vitest';
import { FORT, GARRISON, healthOfType, RESEARCH, SCALE, TICKS_PER_SECOND, TOWERS } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const village = () => {
  const sim = new Sim({ halfSize: at(24), circles: [], deposits: [], boxes: [] });
  Object.assign(sim.stock.france, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  return sim;
};

test('a star fort shoots with cannons, further than a tower, and stands longer', () => {
  const sim = village();
  sim.addBuilding('france', 'fort', 0, 0, 0);
  const foe = sim.addUnit('england', 'infantry', at(2.5 + TOWERS.france.range + 1), 0)!;
  foe.hold = true;
  const before = foe.health;
  for (let i = 0; i < 4 * TICKS_PER_SECOND; i++) sim.tick();
  expect(foe.health).toBeLessThan(before - 40);
  expect(FORT.range).toBeGreaterThan(TOWERS.france.range);
  expect(healthOfType('france', 'fort')).toBeGreaterThan(3 * healthOfType('france', 'town_center'));
});

test('soldiers inside shoot as well, and there is room for more of them than in a tower', () => {
  const sim = village();
  const fort = sim.addBuilding('france', 'fort', 0, 0, 0)!;
  const men = Array.from({ length: GARRISON + 2 }, (_, i) => sim.addUnit('france', 'archer', at(-4 - (i % 3) * 0.5), at(i * 0.4 - 2))!);
  sim.issue({ type: 'board', owner: 'france', units: men.map((u) => u.id), ship: fort.id });
  for (let i = 0; i < 12 * TICKS_PER_SECOND; i++) sim.tick();
  expect(fort.aboard).toHaveLength(GARRISON);
  sim.addUnit('england', 'infantry', at(4.5), 0)!.hold = true;
  const missiles = new Set<string | null>();
  for (let i = 0; i < 4 * TICKS_PER_SECOND; i++) { sim.tick(); for (const shot of sim.shots) missiles.add(shot.missile); }
  expect([...missiles].sort()).toEqual(['arrow', 'cannon']);
});

test('it can only be built in the age of gunpowder, and never in the viking age', () => {
  const sim = village();
  const man = sim.addUnit('france', 'citizen', at(8), 0)!;
  const order = () => { sim.issue({ type: 'place', owner: 'france', units: [man.id], building: 'fort', x: 0, z: 0, turns: 0, queue: false }); sim.tick(); sim.tick(); };
  order();
  expect(sim.buildings.size).toBe(0);
  sim.age.france = RESEARCH.gunpowder!.age as 2;
  order();
  expect([...sim.buildings.values()].map((b) => b.type)).toEqual(['fort']);
  expect(sim.lastAge('vikings')).toBe(1);
});
