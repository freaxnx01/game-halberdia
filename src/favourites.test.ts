import { expect, test } from 'vitest';
import { crewFor, Favourites, SLOTS } from './favourites';

const store = (start: Record<string, string> = {}) => {
  const kept = new Map(Object.entries(start));
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } };
};

test('starts with some, and remembers every change', () => {
  const place = store();
  const bar = new Favourites(place, 'f', ['house', 'farm']);
  expect(bar.items).toEqual(['house', 'farm']);
  expect(bar.add('tower')).toBe(true);
  bar.remove('house');
  expect(new Favourites(place, 'f', ['house', 'farm']).items).toEqual(['farm', 'tower']);
});

test('nothing twice, and no more than there are places', () => {
  const bar = new Favourites(store(), 'f', []);
  for (let i = 0; i < SLOTS; i++) expect(bar.add(`b${i}`)).toBe(true);
  expect(bar.add('b0')).toBe(false);
  expect(bar.add('one more')).toBe(false);
  expect(bar.items).toHaveLength(SLOTS);
});

test('dropped on a place it goes there; what is there already moves on, or is replaced when all are taken', () => {
  const bar = new Favourites(store(), 'f', ['a', 'b', 'c']);
  bar.drop('x', 1);
  expect(bar.items).toEqual(['a', 'x', 'b', 'c']);
  bar.drop('c', 0);
  expect(bar.items).toEqual(['c', 'a', 'x', 'b']);
  for (let i = 4; i < SLOTS; i++) bar.add(`b${i}`);
  bar.drop('new', 2);
  expect(bar.items[2]).toBe('new');
  expect(bar.items).toHaveLength(SLOTS);
  expect(bar.items).not.toContain('x');
});

test('rubbish in the browser does no harm, and neither does a browser that keeps nothing', () => {
  for (const text of ['{', '7', '[1,null,"farm"]']) expect(new Favourites(store({ f: text }), 'f', ['house']).items).toEqual(text.includes('farm') ? ['farm'] : ['house']);
  const bar = new Favourites(null, 'f', ['house']);
  bar.add('farm');
  expect(bar.items).toEqual(['house', 'farm']);
});

test('takes only plain names: text dragged in from elsewhere never gets into the page', () => {
  const evil = '"><img src=x onerror=alert(1)>';
  const bar = new Favourites(store({ f: JSON.stringify([evil, 'farm']) }), 'f', []);
  expect(bar.items).toEqual(['farm']);
  expect(bar.add(evil)).toBe(false);
  bar.drop(evil, 0);
  expect(bar.items).toEqual(['farm']);
});

test('without chosen citizens the nearest ones without work build, then those who gather, never those who build already', () => {
  const at = { x: 0, z: 0 };
  const one = (id: number, x: number, more = {}) => ({ id, x, z: 0, state: 'idle', jobs: [] as number[], ...more });
  const [near, far, busy, builds] = [one(1, 50), one(2, 90), one(3, 10, { state: 'work' }), one(4, 1, { jobs: [7] })];
  expect(crewFor([far, near, busy, builds], at, 2)).toEqual([1, 2]);
  expect(crewFor([far, busy, builds], at, 2)).toEqual([2, 3]);
  expect(crewFor([builds], at, 2)).toEqual([4]);
  expect(crewFor([], at, 2)).toEqual([]);
});
