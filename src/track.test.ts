import { expect, test } from 'vitest';
import { placeOn, trackOf } from './track';

test('curves are round, and both ends stay where they are', () => {
  const track = trackOf([[0, 0], [40000, 0], [60000, 0], [90000, 80000], [90000, 120000]]);
  expect(track.points[0]!.toArray()).toEqual([0, 0]);
  expect(track.points.at(-1)!.distanceTo({ x: 9, y: 12 } as never)).toBeLessThan(0.21);
  let sharpest = 0;
  for (let i = 2; i < track.points.length; i++) {
    const [a, b, c] = track.points.slice(i - 2, i + 1) as [typeof track.points[0], typeof track.points[0], typeof track.points[0]];
    const [p, q] = [b!.clone().sub(a!), c!.clone().sub(b!)];
    sharpest = Math.max(sharpest, Math.abs(p.angleTo(q)));
  }
  expect(sharpest).toBeLessThan(0.35);
  expect(placeOn(track, 2).x).toBeCloseTo(2);
  expect(placeOn(track, -1).x).toBeCloseTo(-1); // the tail may still stand behind the platform
});
