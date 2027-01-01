import { expect, test } from 'vitest';
import { BUILT, CHANGES, VERSION } from './changelog';

test('the newest version stands first and is the one that is shown', () => {
  const numbers = CHANGES.map((c) => Number(c.version.split('.')[1]));
  expect(numbers).toEqual([...numbers].sort((a, b) => b - a));
  expect(new Set(numbers).size).toBe(numbers.length);
  expect(VERSION).toBe(CHANGES[0]!.version);
  const days = CHANGES.map((c) => c.day);
  expect(days).toEqual([...days].sort().reverse());
});

test('it is known when this build was made', () => {
  expect(Number.isNaN(BUILT.getTime())).toBe(false);
  expect(Math.abs(Date.now() - BUILT.getTime())).toBeLessThan(24 * 3600_000);
});
