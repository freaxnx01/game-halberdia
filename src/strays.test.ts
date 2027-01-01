import { expect, test } from 'vitest';
import { Strays } from './strays';
import type { Unit } from './unitBatch';

test('the horse gallops home along the way and is gone when it is there', () => {
  const strays = new Strays();
  const herd: Unit[] = [];
  const rider = { id: 7, x: 0, y: 0, z: 0, civ: 'france', kind: 'cavalry', heading: 0, action: 'death', time: 0, selected: false, struck: 0, beat: 0 } as Unit;
  strays.flee(rider, [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }], herd);
  expect(herd).toHaveLength(1);
  const [horse] = herd;
  expect([horse!.only, horse!.gallops, horse!.action]).toEqual(['horse', true, 'walk']);
  const step = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) strays.update(1 / 30, () => 0.5, () => herd); };
  step(1.5);
  expect(horse!.x).toBeGreaterThan(1);
  expect(horse!.y).toBe(0.5);
  expect(horse!.heading).toBeCloseTo(Math.PI / 2, 1);
  step(5);
  expect(herd).toHaveLength(0);
});
