import { expect, test } from 'vitest';
import { isMined, Pet } from './petLife';
import { MINE, SCALE } from './sim/rules';

/** Always the same row of numbers from 0 to 1. */
const row = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('a duck swims away from a sea mine and stays away', () => {
  for (const seed of [3, 77, 1234, 99991]) {
    const mines: { x: number; z: number }[] = [];
    const lake = (x: number, z: number) => Math.hypot(x, z) < 8 && !isMined(mines, x, z);
    const duck = new Pet('duck', 0.3, 0.2, row(seed));
    for (let i = 0; i < 600; i++) duck.live(0.05, lake, []);
    mines.push({ x: 0, z: 0 });
    for (let i = 0; i < 200; i++) duck.live(0.05, lake, []);
    for (let i = 0; i < 4000; i++) {
      duck.live(0.05, lake, []);
      expect(Math.hypot(duck.x, duck.z)).toBeGreaterThan(MINE.reach);
    }
  }
});

test('only what is close to a mine counts', () => expect([isMined([{ x: 5 * SCALE, z: 0 }], 4, 0), isMined([{ x: 5 * SCALE, z: 0 }], 0, 0), isMined([], 0, 0)]).toEqual([true, false, false]));
