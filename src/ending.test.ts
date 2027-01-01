import { expect, test } from 'vitest';
import { roundUp, spread } from './ending';

test('the scale ends at a round number that has room for everything', () => {
  expect([0, 3, 7, 10, 37, 210, 1450].map(roundUp)).toEqual([4, 4, 8, 10, 40, 400, 2000]);
});

test('names at the ends of the lines keep apart and in order', () => {
  expect(spread([10, 100], 16, 194)).toEqual([10, 100]);
  expect(spread([190, 188, 194], 16, 194)).toEqual([178, 162, 194]);
});
