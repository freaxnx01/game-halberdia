import { expect, test } from 'vitest';
import { mapFor, readSeed, readWater, waterOf } from './water';

test('the address decides, then what was chosen last time, otherwise there are lakes', () => {
  expect(readWater('?water=strait', 'lakes')).toBe('strait');
  expect(readWater('?water=lakes', 'strait')).toBe('lakes');
  expect(readWater('?map=pass', 'strait')).toBe('pass');
  expect(readWater('?map=moon', 'pass')).toBe('lakes');
  expect(readWater('?look=own', 'strait')).toBe('strait');
  expect(readWater('', null)).toBe('lakes');
  expect(readWater('?water=off', 'strait')).toBe('off');
});

test('old saved games keep their map', () => {
  expect(waterOf(undefined)).toBe('off');
  expect(waterOf(false)).toBe('off');
  expect(waterOf(true)).toBe('lakes');
  expect(waterOf('strait')).toBe('strait');
});

test('with more than two sides only the map with lakes has room for all', () => {
  expect(mapFor('strait', 3)).toBe('lakes');
  expect(mapFor('pass', 4)).toBe('lakes');
  expect(mapFor('off', 3)).toBe('off');
  expect(mapFor('pass', 2)).toBe('pass');
  expect(mapFor('random', 4)).toBe('random');
  expect(mapFor('random', 2, true)).toBe('lakes');
});

test('a random map has a number, so that it can be played again', () => {
  expect(readSeed('?map=random&seed=4711')).toBe(4711);
  for (const wrong of ['', '?seed=', '?seed=0', '?seed=-3', '?seed=1.5', '?seed=x', '?seed=4000000']) expect(readSeed(wrong, () => 0.5), wrong).toBe(3500000);
  expect(readSeed('', () => 0.9999999)).toBeLessThan(4e6);
});

test('the practice ground has its own map with a big lake, unless another one is asked for', () => {
  expect(readWater('?mode=practice', 'pass')).toBe('ground');
  expect(readWater('?mode=practice&map=river', null)).toBe('river');
  expect(readWater('?map=ground', null)).toBe('lakes');
  expect(readWater('?own=swiss', 'ground')).toBe('lakes');
});
