import { expect, test } from 'vitest';
import { BATTLES, chapters } from './battles';
import { allOf } from './sides';
import { PERIODS, periodOf } from './sim/rules';

test('every suggested game has different sides of the same period', () => {
  for (const { name, sides } of BATTLES) {
    const all = allOf(sides);
    expect(new Set(all).size, name).toBe(all.length);
    for (const civ of all) expect(periodOf(civ), name).toBe(periodOf(sides.own));
  }
});

test('there is one for every side, in the order of time', () => {
  const own = BATTLES.map((b) => b.sides.own);
  for (const { civs } of Object.values(PERIODS)) for (const civ of civs) expect(own).toContain(civ);
  const years = BATTLES.map((b) => b.year);
  expect(years).toEqual([...years].sort((a, b) => a - b));
});

test('in both periods there is one with more than two sides, on a map with room for them', () => {
  const big = BATTLES.filter((b) => b.sides.more?.length);
  expect(new Set(big.map((b) => periodOf(b.sides.own))).size).toBe(2);
  for (const { map, name } of big) expect(map, name).toBe('lakes');
});

test('every battle is in exactly one chapter, and no chapter is long', () => {
  const all = chapters();
  expect(all.flatMap((c) => c.battles).map((b) => b.name).sort()).toEqual(BATTLES.map((b) => b.name).sort());
  for (const { battles, from, to } of all) {
    expect(battles.length).toBeLessThanOrEqual(9);
    expect(battles.every((b) => b.year >= from && b.year <= to)).toBe(true);
  }
});
