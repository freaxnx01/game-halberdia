import { expect, test } from 'vitest';
import { baseHeight, groundHeight, hitGround } from './ground';
import { HILLS, MAP_SIZE, startUnits, VILLAGES, CIVS } from './layout';
import { SCALE } from './sim/rules';

const [hill] = HILLS;
const [x, z, top] = [hill!.x / SCALE, hill!.z / SCALE, hill!.height / SCALE];

test('the pointer hits the hill and not the plain behind it', () => {
  const down = { x: 0.5, y: -0.6, z: 0.5 };
  const from = { x: x - down.x * 40, y: top - down.y * 40, z: z - down.z * 40 };
  const hit = hitGround(from, down)!;
  expect(hit.x).toBeCloseTo(x, 2);
  expect(hit.z).toBeCloseTo(z, 2);
  expect(hitGround(from, { x: 0, y: 0.5, z: 0 })).toBeNull();
});

test('on level ground it is the usual place', () => {
  const v = VILLAGES.england;
  const hit = hitGround({ x: v.x, y: 30, z: v.z - 30 }, { x: 0, y: -1, z: 1 })!;
  expect(hit.x).toBeCloseTo(v.x, 3);
  expect(hit.z).toBeCloseTo(v.z, 3);
});

test('buildings stand on their lowest corner', () => {
  expect(baseHeight(x, z, 0.5, 0.5)).toBeCloseTo(top);
  const slope = x + (hill!.top + hill!.r) / 2 / SCALE;
  expect(baseHeight(slope, z, 0.5, 0.5)).toBeLessThan(groundHeight(slope, z));
});

test('hills are the same for both sides, inside the map, and leave the villages level', () => {
  for (const h of HILLS) {
    expect(HILLS.some((o) => o.x === -h.x && o.z === -h.z && o.r === h.r && o.top === h.top && o.height === h.height)).toBe(true);
    expect(Math.max(Math.abs(h.x), Math.abs(h.z)) + h.r).toBeLessThanOrEqual((MAP_SIZE / 2) * SCALE);
  }
  for (const civ of CIVS) {
    const v = VILLAGES[civ];
    for (let i = -7; i <= 7; i++) for (let k = -6; k <= 6; k++) expect(groundHeight(v.x + i, v.z + k)).toBe(0);
    for (const u of startUnits(civ)) expect(groundHeight(u.x, u.z)).toBe(0);
  }
});
