import { expect, test } from 'vitest';
import { windowLight } from './windowLight';

const house = (id: number, type = 'house', halfX = 0.9, halfZ = 0.7) => windowLight({ id, type: type as 'house', x: 10, z: -4, halfX, halfZ });

test('light falls from single windows in front of the walls, and never evenly', () => {
  for (let id = 1; id < 40; id++) {
    const spots = house(id);
    expect(spots.length, String(id)).toBeGreaterThan(0);
    for (const { x, z, strength } of spots) {
      expect(Math.abs(x - 10) > 0.9 || Math.abs(z + 4) > 0.7).toBe(true);
      expect(strength).toBeLessThan(0.45);
    }
    expect(new Set(spots.map((s) => s.strength)).size).toBe(spots.length);
  }
  const counts = new Set(Array.from({ length: 40 }, (_, id) => house(id + 1).length));
  expect(counts.size).toBeGreaterThan(2);
  expect(house(7)).toEqual(house(7));
});

test('nothing glows at the foot of towers, walls and gates', () => {
  for (const type of ['tower', 'gate', 'wall', 'fort', 'towngate', 'postern', 'bridge', 'farm']) expect(house(3, type), type).toEqual([]);
});
