import { expect, test } from 'vitest';
import { nearRidge, ridgesOf, TALLEST, type Circle } from './ridges';

const chain: Circle[] = Array.from({ length: 8 }, (_, i) => ({ x: i * 4, z: 0, r: 3 }));
/** The highest place across the chain here. */
const top = (circles: Circle[], x: number) => {
  const ridges = ridgesOf(circles);
  let best = 0;
  for (let z = -3; z <= 3; z += 0.1) {
    const inside = Math.max(...circles.map((c) => c.r - Math.hypot(x - c.x, z - c.z)));
    if (inside > 0) best = Math.max(best, nearRidge(ridges, x, z, inside));
  }
  return best;
};

test('mountains beside each other are one chain, not heaps', () => {
  // half way between two circles the ridge goes on
  for (let i = 0; i < 7; i++) expect(top(chain, i * 4 + 2)).toBeGreaterThan(0.5 * Math.min(top(chain, i * 4), top(chain, i * 4 + 4)));
});

test('the peaks are not all of the same height, though the circles are', () => {
  const heights = Array.from({ length: 57 }, (_, i) => top(chain, i * 0.5));
  const peaks = heights.filter((h, i) => i > 0 && i < 56 && h >= heights[i - 1]! && h > heights[i + 1]!);
  expect(peaks.length).toBeGreaterThan(3);
  expect(Math.max(...peaks) / Math.min(...peaks)).toBeGreaterThan(1.3);
});

test('at the foot it is level, and nothing is higher than the highest', () => {
  const ridges = ridgesOf([...chain, { x: 0, z: 40, r: 8.75 }]);
  for (const c of [...chain, { x: 0, z: 40, r: 8.75 }]) for (let a = 0; a < 6; a += 0.3) expect(nearRidge(ridges, c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r, 0)).toBe(0);
  for (let x = -9; x < 9; x += 0.4) for (let z = 31; z < 49; z += 0.4) expect(nearRidge(ridges, x, z, Math.max(0, 8.75 - Math.hypot(x, z - 40)))).toBeLessThanOrEqual(TALLEST);
});

test('a single mountain is long, not round', () => {
  const ridges = ridgesOf([{ x: 5, z: 5, r: 5 }]);
  const ring = Array.from({ length: 24 }, (_, i) => nearRidge(ridges, 5 + Math.cos(i / 24 * 6.283) * 2.2, 5 + Math.sin(i / 24 * 6.283) * 2.2, 2.8));
  expect(Math.max(...ring) / Math.min(...ring)).toBeGreaterThan(1.6);
});

test('a new circle changes only its neighbours, so that the editor need not shape everything anew', () => {
  const more = [...chain, { x: 0, z: 4, r: 3 }];
  const [before, after] = [ridgesOf(chain), ridgesOf(more)];
  for (let x = 13; x < 30; x += 0.5) expect(nearRidge(after, x, 0.4, 1)).toBe(nearRidge(before, x, 0.4, 1));
});

test('a wide mountain is no dome: half way down it is low', () => {
  for (const at of [3, 17, 29]) {
    const ridges = ridgesOf([{ x: at, z: at, r: 7 }]);
    const ring = (far: number) => Array.from({ length: 48 }, (_, i) => nearRidge(ridges, at + Math.cos(i / 48 * 6.283) * far, at + Math.sin(i / 48 * 6.283) * far, 7 - far));
    const mean = (of: number[]) => of.reduce((a, b) => a + b) / of.length;
    expect(mean(ring(3.5))).toBeLessThan(0.55 * Math.max(...ring(0.6), ...ring(0)));
  }
});
