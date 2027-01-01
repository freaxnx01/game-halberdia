import { expect, test } from 'vitest';
import { readPlan, warnings, writePlan } from './plan';
import { READY_MAPS } from './readyMaps';

test.each(READY_MAPS.map((m) => [m.name, m] as const))('%s can be read as a whole and is fair to play', (_, { code }) => {
  const plan = readPlan(code)!;
  expect(writePlan(plan)).toBe(code); // nothing was left out
  expect(warnings(plan)).toEqual([]);
  // gold and stone are as near for everybody
  for (const ore of ['gold', 'stone']) {
    const ways = plan.villages.map((v) => Math.min(...plan.items.filter((i) => i.kind === ore).map((i) => Math.hypot(i.x - v.x, i.z - v.z))));
    expect(Math.max(...ways) - Math.min(...ways)).toBeLessThan(6);
    expect(Math.max(...ways)).toBeLessThan(28);
  }
});

test('every ready map has a name of its own', () => {
  expect(new Set(READY_MAPS.map((m) => m.name)).size).toBe(READY_MAPS.length);
});
