import { describe, expect, test } from 'vitest';
import { isWoman } from './women';
import { changeSpeed, Groups, nextIdle, SPEEDS } from './groups';

describe('groups', () => {
  test('are saved, called up, enlarged, and forget the dead', () => {
    const groups = new Groups();
    groups.save(1, [5, 6]);
    groups.add(1, [6, 7]);
    groups.add(2, [9]);
    expect(groups.get(1, () => true)).toEqual([5, 6, 7]);
    expect(groups.get(1, (id) => id !== 6)).toEqual([5, 7]);
    expect(groups.get(2, () => true)).toEqual([9]);
    expect(groups.get(3, () => true)).toEqual([]);
    groups.save(1, [8]);
    expect(groups.get(1, () => true)).toEqual([8]);
  });

  test('show who is alive, and find a free number for a new one', () => {
    const groups = new Groups();
    const all = () => true;
    groups.save(0, [1, 2]);
    groups.save(1, [3, 4]);
    groups.save(2, [5]);
    expect(groups.living((id) => id !== 5 && id !== 3)).toEqual([{ key: 1, units: [4] }, { key: 0, units: [1, 2] }]);
    expect(groups.freeFor([1, 3], all)).toBe(3);
    expect(groups.freeFor([1, 3], (id) => id !== 5)).toBe(2);
    expect(groups.freeFor([4, 3], all)).toBe(null);
    expect(groups.freeFor([1], all)).toBe(null);
    groups.remove(1);
    expect(groups.freeFor([4, 3], all)).toBe(1);
  });

  test('pressing the same number twice quickly jumps there', () => {
    const groups = new Groups();
    expect(groups.pressed(1, 1000)).toBe(false);
    expect(groups.pressed(1, 1300)).toBe(true);
    expect(groups.pressed(1, 1500)).toBe(false);
    expect(groups.pressed(2, 1600)).toBe(false);
    expect(groups.pressed(2, 2600)).toBe(false);
  });
});

test('idle units are taken in turn', () => {
  expect(nextIdle([3, 8, 12], null)).toBe(3);
  expect(nextIdle([3, 8, 12], 3)).toBe(8);
  expect(nextIdle([3, 8, 12], 9)).toBe(12);
  expect(nextIdle([3, 8, 12], 12)).toBe(3);
  expect(nextIdle([], 4)).toBeUndefined();
});

test('the speed goes up and down in steps and stops at both ends', () => {
  expect(changeSpeed(1, 1)).toBe(2);
  expect(changeSpeed(2, -1)).toBe(1);
  expect(changeSpeed(1, -1)).toBe(0.5);
  expect(changeSpeed(SPEEDS[0]!, -1)).toBe(SPEEDS[0]);
  expect(changeSpeed(SPEEDS.at(-1)!, 1)).toBe(SPEEDS.at(-1));
});

test('about half of the citizens are women, and each stays who she is', () => {
  const women = (ids: number[]) => ids.filter((id) => isWoman('citizen', id)).length;
  expect(women(Array.from({ length: 200 }, (_, id) => id))).toBe(100);
  expect(women([1, 2, 3, 4, 5])).toBeGreaterThan(1);
  expect(isWoman('archer', 1) || isWoman('archer', 2)).toBe(false);
});
