import * as THREE from 'three';
import { expect, test } from 'vitest';
import { frameOf } from './portraits';

test('nothing touches the border of a small picture, and it stands in the middle', () => {
  const [right, up, centre] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  for (const [wide, high] of [[1, 4], [6, 1], [1, 1]] as const) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 1));
    box.position.set(3, 2, 0);
    const f = frameOf(box, right, up, centre, 1.84)!;
    expect((f.left + f.right) / 2).toBeCloseTo(3);
    expect((f.top + f.bottom) / 2).toBeCloseTo(2);
    expect((f.right - f.left) / (f.top - f.bottom)).toBeCloseTo(1.84);
    expect(wide / (f.right - f.left)).toBeLessThan(0.75);
    expect(high / (f.top - f.bottom)).toBeLessThan(0.83);
  }
});
