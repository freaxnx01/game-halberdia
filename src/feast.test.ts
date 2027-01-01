import { expect, test } from 'vitest';
import { FEAST, hop, launches, ROCKET, rocketAt } from './feast';

test('the feast has a beginning and an end, and rockets one after the other', () => {
  const all = launches(true);
  expect(all.length).toBeGreaterThan(20);
  expect(all[0]!.at).toBeLessThan(1);
  for (let i = 1; i < all.length; i++) expect(all[i]!.at).toBeGreaterThan(all[i - 1]!.at);
  expect(all.at(-1)!.at + ROCKET).toBeLessThan(FEAST);
  for (const { x, z } of all) expect(Math.hypot(x, z)).toBeLessThan(9);
  expect(launches(true)).toEqual(all);
});

test('before there is gunpowder a few burning arrows have to do', () => {
  expect(launches(false).length).toBeGreaterThan(2);
  expect(launches(false).length).toBeLessThan(8);
});

test('people jump for joy, each at his own time, and stand on the ground in the end', () => {
  for (let s = 0; s < FEAST; s += 0.05) expect(hop(7, s)).toBeGreaterThanOrEqual(0);
  const highest = (id: number) => Math.max(...Array.from({ length: 100 }, (_, i) => hop(id, 2 + i * 0.05)));
  for (const id of [1, 2, 3, 40]) expect(highest(id)).toBeGreaterThan(0.05);
  const jumps = (id: number) => Array.from({ length: 60 }, (_, i) => hop(id, 2 + i * 0.1).toFixed(2)).join();
  expect(jumps(1)).not.toBe(jumps(2));
  expect([hop(5, 0), hop(5, FEAST), hop(5, FEAST + 3)]).toEqual([0, 0, 0]);
});

test('a rocket rises, bursts, and its sparks fall', () => {
  expect(rocketAt(0).height).toBe(0);
  const top = rocketAt(1.1);
  expect(top.height).toBeGreaterThan(4);
  expect(top.sparks).toBe(0);
  expect(rocketAt(1.5).sparks).toBeGreaterThan(1);
  expect(rocketAt(2.5).drop).toBeGreaterThan(rocketAt(1.5).drop);
  expect(rocketAt(ROCKET).light).toBe(0);
});
