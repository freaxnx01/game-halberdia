import { expect, test } from 'vitest';
import { ballOf, PORTS, spreadOf } from './broadside';

const guns = PORTS.map((_, i) => i);
test('every gun of a broadside sends its own ball, one after the other', () => {
  const shot = { start: 100, end: 110 };
  expect(guns.filter((i) => ballOf(i, 100, shot) !== null)).toEqual([0]);
  const midway = guns.map((i) => ballOf(i, 105, shot)!);
  expect(midway.every((part, i) => part > 0 && part < 1 && (!i || part < midway[i - 1]!))).toBe(true);
  expect(guns.map((i) => ballOf(i, 110, shot)!).every((part) => part > 0.999)).toBe(true);
});
test('close by all of them still fire before the shot is over', () => {
  for (const long of [1, 2, 3]) expect(guns.every((i) => ballOf(i, 50 + long, { start: 50, end: 50 + long }) !== null)).toBe(true);
});
test('the balls strike side by side', () => {
  expect(new Set(guns.map(spreadOf)).size).toBe(PORTS.length);
  expect(Math.max(...guns.map((i) => Math.abs(spreadOf(i))))).toBeLessThan(0.5);
});
