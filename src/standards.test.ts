import { expect, test, vi } from 'vitest';
import * as THREE from 'three';

vi.mock('./bannerCloth', () => ({ bannerTexture: () => null }));
const { ENOUGH, lordsOf, placeBy, Standards } = await import('./standards');

let next = 0;
const row = (n: number, civ: 'swiss' | 'habsburg', x: number, shape = 'wall') => Array.from({ length: n }, (_, i) => ({ id: next++, civ, x: x + (i % 4) * 0.4, z: Math.floor(i / 4) * 0.4, heading: 0, shape }));

test('every formation that is big enough has one banner, behind its last row', () => {
  const lords = lordsOf([...row(12, 'swiss', 0), ...row(12, 'swiss', 9), ...row(8, 'habsburg', 0), ...row(ENOUGH - 1, 'swiss', 20), ...row(6, 'swiss', 9, 'wedge')]);
  expect(lords.map((l) => l.civ).sort()).toEqual(['habsburg', 'swiss', 'swiss', 'swiss']);
  const first = lords.find((l) => l.key === 'form0')!;
  expect(first.x).toBeCloseTo(0.6);
  expect(first.z).toBeCloseTo(0);
  expect(new Set(lords.map((l) => l.key)).size).toBe(4);
});

test('he looks for a place where nobody stands', () => {
  const lord = { key: 'hero1', civ: 'swiss' as const, x: 5, z: 5, heading: 0, falls: false };
  expect(placeBy(lord, () => true)!.z).toBeLessThan(5);
  const right = placeBy(lord, (x) => x < 5)!;
  expect(right.x).toBeLessThan(5);
  expect(placeBy(lord, () => false)).toBeNull();
});

test('he follows his hero, stands still beside him, and falls with him', () => {
  const all = new Standards(new THREE.Scene(), {}, () => 'late');
  const lord = { key: 'hero1', civ: 'swiss' as const, x: 0, z: 0, heading: 0, falls: false };
  const go = (seconds: number, change: object = {}) => { for (let i = 0; i < seconds * 30; i++) all.update(1 / 30, [Object.assign(lord, change)], () => true); return all.list[0]!; };
  expect(go(1).action).toBe('idle');
  for (let i = 0; i < 100; i++) go(1 / 30, { x: i * 0.03 });
  const bearer = go(3);
  expect(Math.hypot(bearer.x - lord.x, bearer.z - lord.z)).toBeLessThan(1.1);
  expect(bearer.action).toBe('idle');
  expect(go(0.2, { falls: true }).action).toBe('death');
  all.update(0.1, [], () => true);
  expect(all.list).toEqual([]);
});
