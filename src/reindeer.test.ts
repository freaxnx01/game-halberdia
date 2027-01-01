import { expect, test, vi } from 'vitest';
import * as THREE from 'three';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=sweden&rival=poland&season=winter' } }); });
import { beastFigure, isBeast } from './animals';
import { creativeName } from './creative';
import { HAS_REINDEER } from './layout';

const size = (name: string) => new THREE.Box3().setFromObject(beastFigure(name)).getSize(new THREE.Vector3());

test('in the winter of the north there are reindeer; the cows carry antlers too, the calves do not', () => {
  expect(HAS_REINDEER).toBe(true);
  for (const name of ['deer', 'hind', 'fawn']) expect(isBeast(name)).toBe(true);
  const [bull, cow, calf] = [size('deer'), size('hind'), size('fawn')];
  expect(bull.x).toBeGreaterThan(cow.x);
  expect(cow.x).toBeGreaterThan(calf.x * 1.3);
  expect(calf.y).toBeLessThan(cow.y * 0.7);
  expect(new THREE.Box3().setFromObject(beastFigure('deer')).min.y).toBeCloseTo(0, 1);
  expect(creativeName('deer')).toBe('Rentier');
});
