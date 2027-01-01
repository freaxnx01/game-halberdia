import * as THREE from 'three';
import { expect, test, vi } from 'vitest';

// without a browser nothing can be drawn on parchment
vi.hoisted(() => { Object.assign(globalThis, { localStorage: { getItem: () => 'plain' } }); });

import { FogView, withoutFog } from './fog';
import type { Sight } from './sim/sight';

test('a picture taken during a game has no fog on it, and the fog is back afterwards', () => {
  const fog = new FogView(new THREE.Scene());
  const isFoggy = () => (THREE.ShaderLib.lambert!.uniforms.uDrift!.value as THREE.Vector3).z > 0.5;
  const cells = new Uint8Array(1);
  fog.update({ version: 1, side: 1, known: cells, seen: cells } as unknown as Sight, 0.1);
  expect(isFoggy()).toBe(true);
  expect(withoutFog(isFoggy)).toBe(false);
  expect(isFoggy()).toBe(true);
  expect(() => withoutFog(() => { throw new Error('no picture'); })).toThrow();
  expect(isFoggy()).toBe(true);
});
