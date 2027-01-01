import { expect, test } from 'vitest';
import { dailyFor, dailyIn, dayName, dayOf, readWins, streak, withWin } from './daily';
import { allOf } from './sides';
import { periodOf } from './sim/rules';

const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10));

test('every day has its own game, the same whenever one asks', () => {
  expect(dailyFor('2026-12-25')).toEqual(dailyFor('2026-12-25'));
  const all = days.map(dailyFor);
  expect(new Set(all.map((d) => d.seed)).size).toBe(days.length);
  expect(new Set(all.map((d) => d.sides.own)).size).toBe(13);
  for (const { sides, day, season, seed } of all) {
    const civs = allOf(sides);
    expect(new Set(civs).size, day).toBe(civs.length);
    expect(new Set(civs.map(periodOf)).size, day).toBe(1);
    expect(season).toBe(['12', '01', '02'].includes(day.slice(5, 7)) ? 'winter' : 'summer');
    expect(seed).toBeLessThan(3_000_000);
  }
});

test('it only counts on the right map with the right sides', () => {
  const { seed, sides } = dailyFor('2026-12-25');
  const search = '?daily=2026-12-25&map=random';
  expect(dailyIn(search, seed, sides)?.day).toBe('2026-12-25');
  expect(dailyIn(search, seed + 1, sides)).toBe(null);
  expect(dailyIn(search, seed, { own: sides.rival, rival: sides.own })).toBe(null);
  expect(dailyIn('?daily=2026-12-25&map=lakes', seed, sides)).toBe(null);
  expect(dailyIn(`${search}&mode=creative`, seed, sides)).toBe(null);
  for (const wrong of ['?map=random', '?map=random&daily=x', '?map=random&daily=2026-99-99']) expect(dailyIn(wrong, seed, sides)).toBe(null);
});

test('the best time stays, and days in a row are counted', () => {
  let { wins, best } = withWin({}, '2026-12-31', 900);
  expect(best).toBe(true);
  ({ wins, best } = withWin(wins, '2026-12-31', 1000));
  expect([best, wins['2026-12-31']]).toEqual([false, 900]);
  ({ wins, best } = withWin(wins, '2027-01-01', 700));
  expect(streak(wins, '2027-01-01')).toBe(2);
  expect(streak(wins, '2027-01-02')).toBe(2);
  expect(streak(wins, '2027-01-03')).toBe(0);
  expect(readWins(JSON.stringify(wins))).toEqual(wins);
  for (const broken of [null, '', '[', '3', 'null', '{"x":4,"2026-12-25":"a"}']) expect(readWins(broken)).toEqual({});
});

test('days have names', () => {
  expect(dayOf(new Date(2026, 11, 25, 23, 59))).toBe('2026-12-25');
  expect(dayName('2026-12-25')).toBe('25. Dezember');
});
