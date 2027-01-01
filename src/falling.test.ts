import * as THREE from 'three';
import { expect, test } from 'vitest';
import { Falling } from './falling';

const rain = () => new Falling(new THREE.Vector3(2.2, -13, 0.6), new THREE.Vector3(0, -4, 0));
const now = ({ uniforms: { uDrift, uMore } }: Falling) => [...uDrift.value.toArray(), ...uMore.value.toArray()];

test('zooming does not make the drops jump, however long it has rained', () => {
  const falling = rain();
  for (let i = 0; i < 60 * 600; i++) falling.update({ x: 20, z: -15 }, 12, 1 / 60);
  const before = now(falling);
  falling.update({ x: 20, z: -15 }, 13, 0);
  now(falling).forEach((n, i) => expect(n).toBeCloseTo(before[i]!, 9));
});

test('they stay in their place when the view moves', () => {
  const falling = rain();
  falling.update({ x: 0, z: 0 }, 20, 0);
  const size = falling.uniforms.uSize.value.x;
  const before = falling.uniforms.uDrift.value.x * size;
  falling.update({ x: 3, z: 0 }, 20, 0);
  const moved = falling.uniforms.uDrift.value.x * size + 3 - before;
  expect(Math.min(moved % size, size - (moved % size))).toBeCloseTo(0, 6);
});

test('they fall as fast as they should', () => {
  const falling = rain();
  falling.update({ x: 0, z: 0 }, 20, 0);
  falling.update({ x: 0, z: 0 }, 20, 0.5);
  const { uDrift, uMore, uSize } = falling.uniforms;
  expect((1 - uDrift.value.y) * uSize.value.y).toBeCloseTo(6.5);
  expect(uMore.value.y * uSize.value.y).toBeCloseTo(-2);
});
