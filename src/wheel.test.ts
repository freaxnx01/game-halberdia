import { expect, test } from 'vitest';
import { centreFor, placesOn, RADIUS } from './wheel';

test('eight places lie evenly on the ring, the first one on top', () => {
  const places = placesOn(8);
  expect(places).toHaveLength(8);
  expect(places[0]).toEqual({ x: 0, y: -RADIUS });
  expect(places[2]).toEqual({ x: RADIUS, y: 0 });
  for (const p of places) expect(Math.round(Math.hypot(p.x, p.y) / 2)).toBe(Math.round(RADIUS / 2));
});

test('near the edge the ring moves inwards, so that all of it can be reached', () => {
  expect(centreFor({ x: 500, y: 400 }, { width: 1000, height: 800 })).toEqual({ x: 500, y: 400 });
  const { x, y } = centreFor({ x: 3, y: 799 }, { width: 1000, height: 800 });
  expect([x > RADIUS + 20, y < 800 - RADIUS - 20]).toEqual([true, true]);
  // on a tiny screen at least the middle is right
  expect(centreFor({ x: 0, y: 0 }, { width: 200, height: 200 })).toEqual({ x: 100, y: 100 });
});
