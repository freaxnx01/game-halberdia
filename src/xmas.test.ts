import { expect, test } from 'vitest';
import { hasTree, TRIMMINGS } from './xmas';

test('the tree stands from the first of December to Epiphany', () => {
  const on = (month: number, day: number) => hasTree('', new Date(2026, month - 1, day));
  expect([on(11, 30), on(12, 1), on(12, 24), on(1, 6), on(1, 7), on(7, 1)]).toEqual([false, true, true, true, false, false]);
  expect(hasTree('?xmas=on', new Date(2026, 6, 1))).toBe(true);
  expect(hasTree('?xmas=off', new Date(2026, 11, 24))).toBe(false);
});

test('what hangs on it hangs at the ends of the branches', () => {
  expect(TRIMMINGS.length).toBeGreaterThan(15);
  for (const [x, y, z] of TRIMMINGS) expect(Math.hypot(x, z)).toBeLessThan(0.85 * (1 - y / 2.4) + 0.1);
});
