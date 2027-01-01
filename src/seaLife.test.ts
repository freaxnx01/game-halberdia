import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

describe('life in the sea', () => {
  beforeAll(() => { vi.stubGlobal('location', { search: '?map=strait&own=vikings&rival=saxons' }); vi.resetModules(); });
  afterAll(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  test('dolphins and the whale stay in deep water, they leap, blow and dive, and seals flee into the sea and come back', async () => {
    const { SEA } = await import('./layout');
    const { SeaLife } = await import('./seaLife');
    const { shoreDistance, WATER_LEVEL } = await import('./ground');
    const life = new SeaLife(new THREE.Scene(), SEA, () => true);
    expect(life.seals.length).toBeGreaterThan(8);
    for (const { land, sea } of life.seals) expect([shoreDistance(land.x, land.z) > 0.1, shoreDistance(sea.x, sea.z) < -0.9]).toEqual([true, true]);
    let [leaps, tail, shown] = [0, -9, 0];
    for (let i = 0; i < 3000; i++) {
      life.update(0.05, () => true, [], []);
      for (const { mesh } of life.dolphins) {
        if (!mesh.visible) continue;
        shown++;
        expect(shoreDistance(mesh.position.x, mesh.position.z)).toBeLessThan(-0.6);
        if (mesh.position.y > WATER_LEVEL + 0.2) leaps++;
      }
      const { position, rotation } = life.whale;
      expect(shoreDistance(position.x, position.z)).toBeLessThan(-1.5);
      tail = Math.max(tail, position.y + 1.1 * Math.sin(rotation.x) - WATER_LEVEL);
    }
    expect(shown).toBeGreaterThan(4000);
    expect(leaps).toBeGreaterThan(300);
    expect(tail).toBeGreaterThan(0.2);
    const [seal] = life.seals;
    const near = [{ x: seal!.land.x + 0.5, z: seal!.land.z }];
    for (let i = 0; i < 80; i++) life.update(0.05, () => true, [], near);
    expect(seal!.mesh.visible).toBe(false);
    for (let i = 0; i < 400; i++) life.update(0.05, () => true, [], []);
    expect([seal!.gone, seal!.mesh.visible]).toEqual([0, true]);
    // under a boat nothing leaps
    const [first] = life.dolphins;
    for (let i = 0; i < 200; i++) {
      life.update(0.05, () => true, [{ x: first!.mesh.position.x, z: first!.mesh.position.z }], []);
      if (i > 2) expect(first!.mesh.position.y).toBeLessThan(WATER_LEVEL);
    }
  });

  test('in winter orcas leap here, and walruses lie between the seals', async () => {
    const { SEA } = await import('./layout');
    const { SeaLife, orca } = await import('./seaLife');
    const life = new SeaLife(new THREE.Scene(), SEA, () => true, true);
    expect(life.dolphins[0]!.mesh.geometry.attributes.position!.count).toBe(orca().attributes.position!.count);
    expect(new Set(life.seals.map(({ head }) => head.position.y)).size).toBe(2);
  });
});

test('there is no sea on the lakes', async () => {
  const { SEA } = await import('./layout');
  expect(SEA).toEqual([]);
});
