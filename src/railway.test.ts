import { expect, test } from 'vitest';
import { SCALE } from './sim/rules';
import { laidOf, trackOf } from './track';

test.each([20, 20.05, 20.13, 20.19, 27.4])('no gap between the rails of the stations and a line of %d map units', (long) => {
  const laid = laidOf(trackOf([[0, 0], [Math.round(long * SCALE), 0]]));
  // the stations bring the first and the last four
  expect(laid[0]!.x).toBeLessThanOrEqual(4);
  expect(laid.at(-1)!.x).toBeGreaterThanOrEqual(long - 4);
  expect(laid[0]!.x).toBeGreaterThan(3.5);
  expect(laid.at(-1)!.x).toBeLessThan(long - 3.4);
});
