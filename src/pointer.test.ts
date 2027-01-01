import { expect, test } from 'vitest';
import { cursorOf, SIGNS, signFor, type Sign } from './pointer';
import type { Source } from './sim/rules';

test('every sign makes its own small cursor whose tip is the place that is meant', () => {
  const all = (Object.keys(SIGNS) as Sign[]).map(cursorOf);
  expect(new Set(all).size).toBe(all.length);
  for (const cursor of all) {
    expect(cursor).toMatch(/^url\("data:image\/svg\+xml,[^"#<>]*"\) 2 2, default$/);
    expect(cursor.length).toBeLessThan(2500);
  }
});

test('one sees what will be gathered', () => {
  const sources: Source[] = ['wood', 'gold', 'stone', 'farm', 'forage', 'hunt', 'fish'];
  expect(sources.map(signFor)).toEqual(['axe', 'pick', 'pick', 'sickle', 'berries', 'spear', 'spear']);
});
