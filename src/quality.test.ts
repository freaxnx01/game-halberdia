import { expect, test } from 'vitest';
import { LEVELS, Quality, readQuality } from './quality';

/** Plays for so many seconds on a machine that needs `cost(level)` ms for a picture. */
function play(quality: Quality, seconds: number, cost: (level: number) => number): number[] {
  const seen = [quality.level];
  for (let t = 0; t < seconds;) {
    const s = cost(quality.level) / 1000;
    t += s;
    if (quality.picture(s)) seen.push(quality.level);
  }
  return seen;
}

test('a machine that is fast enough keeps the best pictures', () => {
  expect(play(new Quality(), 60, () => 17)).toEqual([0]);
});

test('slow pictures lead to simpler ones, until it is smooth', () => {
  expect(play(new Quality(), 60, (level) => [60, 40, 20, 15][level]!)).toEqual([0, 1, 2]);
  expect(play(new Quality(), 60, (level) => 120 - level * 25)).toEqual([0, 1, 2, 3]);
});

test('when simpler pictures do not help it goes back and stays there', () => {
  const quality = new Quality();
  expect(play(quality, 60, () => 33.3)).toEqual([0, 1, 2, 3, 0]);
  expect(quality.settled).toBe(true);
  // one step that does nothing is not the end
  expect(play(new Quality(), 60, (level) => [70, 70, 70, 20][level]!)).toEqual([0, 1, 2, 3]);
});

test('loading, one slow moment and a page in the background do not count', () => {
  const quality = new Quality();
  for (let i = 0; i < 30; i++) expect(quality.picture(0.1)).toBe(false); // loading
  for (let i = 0; i < 40; i++) expect(quality.picture(3)).toBe(false); // in the background
  play(quality, 3, () => 17);
  play(quality, 1.4, () => 60);
  play(quality, 20, () => 17);
  expect(quality.level).toBe(0);
});

test('the choice is found again', () => {
  expect(readQuality(null)).toEqual({ wanted: 'auto', level: 0 });
  expect(readQuality('settled')).toEqual({ wanted: 'auto', level: 0, settled: true });
  expect(readQuality('2')).toEqual({ wanted: 'auto', level: 2 });
  expect(readQuality('fast')).toEqual({ wanted: 'fast', level: LEVELS.length - 1 });
  for (const bad of ['', 'x', '9', '-1', '1.5']) expect(readQuality(bad), bad).toEqual({ wanted: 'auto', level: 0 });
});
