import { expect, test } from 'vitest';
import { groupRoutes } from './routes';

const leg = (x: number, z: number, fight = false) => ({ x, z, fight });

test('a group that walks together gets one line through the middle of its places', () => {
  const lines = groupRoutes([
    { x: 0, z: 0, route: [leg(9, 0), leg(9, 9, true)] },
    { x: 2, z: 0, route: [leg(11, 0), leg(11, 9, true)] },
  ]);
  expect(lines).toEqual([
    { from: { x: 1, z: 0 }, to: { x: 10, z: 0 }, fight: false },
    { from: { x: 10, z: 0 }, to: { x: 10, z: 9 }, fight: true },
  ]);
});

test('who is further along has a line of its own, who stands has none', () => {
  expect(groupRoutes([{ x: 0, z: 0, route: [leg(1, 0), leg(2, 0)] }, { x: 1, z: 0, route: [leg(2, 0)] }, { x: 5, z: 5, route: [] }])).toHaveLength(3);
});
