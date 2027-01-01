import { expect, test } from 'vitest';
import { stretchOf } from './stretch';
import type { SimBuilding } from './sim/sim';
import { SCALE } from './sim/rules';

const piece = (id: number, x: number, z: number, type = 'palisade', owner = 'swiss') => ({ id, x: x * SCALE, z: z * SCALE, halfX: SCALE / 2, halfZ: SCALE / 2, type, owner }) as SimBuilding;

test('a line goes on as long as pieces of the same kind touch, also round a corner', () => {
  const line = [piece(1, 0, 0), piece(2, 1, 0), piece(3, 2, 1), piece(4, 2, 2)];
  const others = [piece(5, 4, 2), piece(6, 3, 0, 'rampart'), piece(7, 0, 1, 'palisade', 'france')];
  for (const from of line) expect(stretchOf(from, [...others, ...line]).map((b) => b.id).sort()).toEqual([1, 2, 3, 4]);
});

test('houses side by side are no line', () => {
  const houses = [piece(1, 0, 0, 'house'), piece(2, 1, 0, 'house')];
  expect(stretchOf(houses[0]!, houses).map((b) => b.id)).toEqual([1]);
});
