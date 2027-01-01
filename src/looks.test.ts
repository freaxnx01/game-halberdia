import { expect, test } from 'vitest';
import { lookOf } from './looks';
import { Builder } from './own/builder';
import { GILDED_MODELS } from './own/gilded';
import { OWN_MODELS } from './own/models';

test('every age shows its own look, or that of the age before', () => {
  const looks = new Map([['england|house', 'thatch'], ['england|house|later', 'brick'], ['england|house|modern', 'sash'], ['france|tower', 'slate'], ['swiss|house', 'stone'], ['swiss|house|later', 'rich']]);
  expect(([1, 2, 3] as const).map((age) => lookOf(looks, 'england|house', age))).toEqual(['thatch', 'brick', 'sash']);
  expect(([1, 2, 3] as const).map((age) => lookOf(looks, 'france|tower', age))).toEqual(['slate', 'slate', 'slate']);
  expect(lookOf(looks, 'swiss|house', 3)).toBe('rich');
  expect(lookOf(looks, 'swiss|barn', 3)).toBeUndefined();
  expect([lookOf(looks, 'england|house', 4), lookOf(new Map([...looks, ['england|house|steam', 'bay']]), 'england|house', 4)]).toEqual(['sash', 'bay']);
});

test.each(['georgian', 'empire', 'theresian', 'bernese', 'federal', 'victorian', 'haussmann', 'ringstrasse', 'jugend'])('the %s buildings stand on the ground, fit their place and show the team', (manner) => {
  for (const [name, half] of [['house', 0.75], ['house_wide', 0.75], ['hall', 1.35], ['barracks', 1.35], ['stable', 1.35], ['workshop', 1.35]] as const) {
    const b = new Builder(1);
    ({ ...OWN_MODELS, ...GILDED_MODELS })[`${name}_${manner}`]!(b);
    expect(b.buffers.has('team')).toBe(true);
    const all = [...b.buffers.values()].flatMap((buffer) => buffer.position);
    const [x, y, z] = [0, 1, 2].map((axis) => all.filter((_, i) => i % 3 === axis)) as [number[], number[], number[]];
    const [low, high] = [Math.min(...y), Math.max(...y)];
    expect(low, name).toBeGreaterThan(-0.05);
    expect(high, name).toBeLessThan(2.6);
    expect(Math.max(...x.map(Math.abs)), name).toBeLessThan(half);
    expect(Math.max(...z.map(Math.abs)), name).toBeLessThan(half);
  }
});
