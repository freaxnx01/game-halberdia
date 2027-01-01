import { expect, test } from 'vitest';
import { BANDS, bandOf, marchLoop, type Band } from './fieldMusic';
import { ALL_CIVS } from './sim/rules';

const RATE = 8000;
const steady = () => { let seed = 7; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; };

test('every people has its own field music', () => {
  for (const civ of ALL_CIVS) expect(BANDS).toContain(bandOf(civ));
  expect(bandOf('scots')).toBe('pipes');
  expect(bandOf('irish')).toBe('pipes');
  expect(bandOf('swiss')).toBe('fife');
  expect(bandOf('picts')).toBe('carnyx');
});

test.each(BANDS as readonly Band[])('%s: sounds, stays within bounds and can be repeated without a click', (band) => {
  const wave = marchLoop(band, RATE, steady());
  expect(wave.length / RATE).toBeGreaterThan(5);
  expect(wave.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)).toBe(true);
  expect(Math.max(...Array.from({ length: 40 }, (_, i) => Math.abs(wave[Math.floor((i * wave.length) / 40)]!)))).toBeGreaterThan(0.02);
  const jumps = Array.from(wave.slice(1), (v, i) => Math.abs(v - wave[i]!)).sort((a, b) => a - b);
  expect(Math.abs(wave[0]! - wave.at(-1)!)).toBeLessThanOrEqual(jumps.at(-1)!);
});
