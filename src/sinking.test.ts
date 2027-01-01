import { expect, test } from 'vitest';
import { fountainsOf } from './sinking';

test('a ship goes down with fountains along its hull, the highest one when the deck goes under', () => {
  const all = fountainsOf('cruiser', 5, 5, 0);
  expect(all.length).toBeGreaterThan(2);
  const highest = all.reduce((a, b) => (b.size > a.size ? b : a));
  expect(highest.at).toBeGreaterThan(3);
  for (const { x, z } of all) {
    expect(x).toBeCloseTo(5);
    expect(Math.abs(z - 5)).toBeLessThan(2.1);
  }
});

test('a small boat makes a small one', () => {
  const [only, ...more] = fountainsOf('fishing_boat', 0, 0, 1);
  expect(more).toHaveLength(0);
  expect(only!.size).toBeLessThan(0.6);
});
