import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { geometryOf, LongLegs, PLANS, reach, type Species } from './longlegs';

const names = Object.keys(PLANS) as Species[];
const still = (a: LongLegs) => ({ feet: a.stand(), up: 0, pitch: 0, roll: 0, neck: 0, look: 0, head: 0, tail: 0, ears: 0 });

describe('long legs', () => {
  test.each(names)('%s has a whole skin, stands on the ground and is as high as it should be', (name) => {
    const shape = geometryOf(name);
    for (const key of Object.keys(shape.attributes)) expect(Array.from(shape.getAttribute(key).array).every(Number.isFinite), key).toBe(true);
    const weight = shape.getAttribute('skinWeight');
    for (let i = 0; i < weight.count; i++) expect(weight.getX(i) + weight.getY(i)).toBeCloseTo(1, 4);
    shape.computeBoundingBox();
    expect(shape.boundingBox!.min.y).toBeCloseTo(0, 1);
    const [low, high] = { giraffe: [4, 4.8], calf: [3.5, 4.2], camel: [1.9, 2.4] }[name] as [number, number];
    expect(shape.boundingBox!.max.y).toBeGreaterThan(low);
    expect(shape.boundingBox!.max.y).toBeLessThan(high);
  });

  test('a leg gets its foot to where it is wanted, or stretches towards it', () => {
    for (const bend of [1, -1] as const) for (const to of [[0, -1.6, 0.3], [0.4, -1.2, -0.4], [-0.6, -1.4, 0.1]] as const) {
      const { out, upper, lower } = reach(to, 1, 0.8, bend);
      const [down, z] = [Math.cos(upper) + 0.8 * Math.cos(lower), Math.sin(upper) + 0.8 * Math.sin(lower)];
      expect(Math.sin(out) * down).toBeCloseTo(to[0], 3);
      expect(-Math.cos(out) * down).toBeCloseTo(to[1], 3);
      expect(z).toBeCloseTo(to[2], 3);
    }
    expect(Object.values(reach([0, -9, 0], 1, 0.8, 1)).every(Number.isFinite)).toBe(true);
  });

  test('the skin stays where it was while nothing bends', () => {
    const animal = new LongLegs('giraffe', 1), place = animal.mesh.geometry.getAttribute('position'), at = new THREE.Vector3();
    animal.set(still(animal));
    animal.mesh.updateMatrixWorld(true);
    animal.mesh.skeleton.update();
    for (let i = 0; i < place.count; i += 37) {
      const was = at.fromBufferAttribute(place, i).clone();
      expect(animal.mesh.applyBoneTransform(i, at).distanceTo(was)).toBeLessThan(0.02);
    }
  });
});

describe.each(['savanna', 'oasis'] as const)('the water of the %s', (map) => {
  beforeAll(() => { vi.stubGlobal('location', { search: '?map=' + map + '&own=france&rival=ottomans&season=winter&weather=showers' }); vi.resetModules(); });
  afterAll(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  test('they drink from it, the calf follows and trips, and nobody walks into the water', async () => {
    const { Oasis, BOW } = await import('./oasis');
    const { WATER } = await import('./layout');
    const { shoreDistance, WATER_LEVEL, groundHeight } = await import('./ground');
    const { isWinter, isRainy, gales } = await import('./season');
    expect([isWinter, isRainy, gales]).toEqual([false, false, 'sand']); // no rain and no snow here, only sandstorms
    const oasis = new Oasis(new THREE.Scene(), map, WATER.map((c) => ({ x: c.x / 10000, z: c.z / 10000, r: c.r / 10000 })), () => true);
    const [mother, calf] = oasis.animals as [typeof oasis.animals[0], typeof oasis.animals[0]];
    const drank = new Set<number>();
    let [trips, far] = [0, 0];
    for (let i = 0; i < 9000; i++) {
      oasis.update(0.05, () => true);
      if (calf.trip < 0.05) trips++;
      if (i > 400) far = Math.max(far, Math.hypot(mother.x - calf.x, mother.z - calf.z));
      oasis.animals.forEach((a, k) => {
        expect(shoreDistance(a.x, a.z)).toBeGreaterThan(0.02);
        if (a.doing !== 'drink' || a.since < 1 || i % 10) return;
        drank.add(k);
        const mouth = a.body.muzzle().multiplyScalar(a.body.mesh.scale.x);
        expect(Math.abs(mouth.y + groundHeight(a.x, a.z) - WATER_LEVEL)).toBeLessThan(0.06);
        const [x, z] = [a.x + Math.sin(a.heading) * mouth.z, a.z + Math.cos(a.heading) * mouth.z];
        expect(shoreDistance(x, z)).toBeLessThan(0.08);
        expect(BOW[a.species].edge).toBeGreaterThan(0);
      });
    }
    expect(oasis.animals.some((a) => a.species === (map === 'oasis' ? 'camel' : 'giraffe'))).toBe(true);
    expect(drank.size).toBeGreaterThan(oasis.animals.length - 2);
    if (map === 'oasis') return;
    expect(drank.has(1)).toBe(true);
    expect(trips).toBeGreaterThan(3);
    expect(far).toBeLessThan(4.5);
  }, 30_000);

  test('there is room for the villages, wood near them, and nothing stands in the water', async () => {
    const { CIVS, scenerySpots, startUnits, VILLAGES, WATER } = await import('./layout');
    const spots = scenerySpots({ trees: map === 'oasis' ? ['palm', 'acacia'] : ['acacia', 'baobab'], bush: true, ores: ['gold', 'stone'] });
    const wet = (x: number, z: number) => WATER.some((c) => Math.hypot(c.x / 10000 - x, c.z / 10000 - z) < c.r / 10000 + 0.1);
    for (const [name, list] of spots) if (name !== 'fish') for (const s of list) expect(wet(s.x, s.z), name).toBe(false);
    expect(['mushroom', 'boar', 'roe'].some((name) => spots.has(name))).toBe(false);
    for (const civ of CIVS) {
      for (const u of startUnits(civ)) expect(wet(u.x, u.z)).toBe(false);
      const near = (map === 'oasis' ? ['palm', 'acacia'] : ['acacia']).flatMap((name) => spots.get(name)!).filter((s) => Math.hypot(s.x - VILLAGES[civ].x, s.z - VILLAGES[civ].z) < 14);
      expect(near.length).toBeGreaterThan(30);
    }
  });
});
