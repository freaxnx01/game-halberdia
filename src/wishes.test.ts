import { expect, test } from 'vitest';
import { DECORATION } from './layout';
import { KINDS } from './petLife';
import { seededRandom } from './random';
import { BUILDINGS } from './sim/rules';
import { RANKS, rankOf, WISHES, Wishes } from './wishes';

const FOLK = [{ id: 1, child: false }, { id: 2, child: false }];
const start = (saved?: { granted: number; recent: string[] }, offered: (item: string) => boolean = () => true) => new Wishes(seededRandom(4), offered, saved);
const until = (w: Wishes, now: Record<string, number>, people = FOLK) => { for (let i = 0; i < 200 && !w.open; i++) w.update(1, now, people); return w.open!; };

test('they wish only for things that exist, and say it shortly', () => {
  const known = new Set<string>(['wood', 'forage', 'paving', ...KINDS, ...Object.keys(DECORATION), ...Object.keys(BUILDINGS.england)]);
  for (const w of WISHES) {
    expect(known.has(w.what), w.what).toBe(true);
    expect(w.says.length, w.says).toBeLessThan(70);
    expect(w.thanks.length, w.thanks).toBeLessThan(45);
  }
  expect(new Set(WISHES.map((w) => w.id)).size).toBe(WISHES.length);
});

test('after a while somebody has a wish, it comes true when enough is there, and then there is a pause', () => {
  const wishes = start();
  expect(wishes.update(1, {}, FOLK)).toBeNull();
  expect(wishes.open).toBeNull();
  const wish = until(wishes, { [WISHES[0]!.what]: 0 });
  expect([1, 2]).toContain(wishes.by);
  expect(wish.child).toBeUndefined();
  expect(wishes.update(1, { [wish.what]: wish.many - 1 }, FOLK)).toBeNull();
  expect(wishes.update(1, { [wish.what]: wish.many }, FOLK)).toEqual({ granted: wish, rises: false });
  expect([wishes.granted, wishes.open]).toEqual([1, null]);
  wishes.update(1, {}, FOLK);
  expect(wishes.open).toBeNull();
});

test('only what is new counts, but taking something away does not make it harder', () => {
  const wishes = start();
  const all = Object.fromEntries(WISHES.filter((w) => !w.once).map((w) => [w.what, 10]));
  const wish = until(wishes, all);
  wishes.update(1, { ...all, [wish.what]: wish.once ? 0 : 10 }, FOLK);
  expect(wishes.have).toBe(0);
  wishes.update(1, { ...all, [wish.what]: 0 }, FOLK);
  expect(wishes.update(1, { ...all, [wish.what]: wish.many }, FOLK)?.granted).toBe(wish);
});

test('children have wishes of their own, nobody asks for what is not to be had or is there already, and nothing comes twice in a row', () => {
  const wishes = start(undefined, (item) => item !== 'dog');
  const heard: string[] = [];
  for (let i = 0; i < 12; i++) { heard.push(until(wishes, {}, [{ id: 3, child: true }]).id); wishes.skip(); }
  expect(heard.every((id) => id.endsWith(':child') && !id.startsWith('dog'))).toBe(true);
  for (let i = 1; i < heard.length; i++) expect(heard[i]).not.toBe(heard[i - 1]);
  const grown = start();
  for (let i = 0; i < 40; i++) { expect(['market', 'temple']).not.toContain(until(grown, { market: 1, temple: 1 }).id); grown.skip(); }
  expect(grown.granted).toBe(0);
});

test('with every few wishes the place gets a better name, and it is kept', () => {
  expect(RANKS.map(([, from]) => rankOf(from))).toEqual(RANKS.map((_, i) => i));
  const wishes = start({ granted: 2, recent: [] });
  const wish = until(wishes, {});
  expect(wishes.update(1, { [wish.what]: wish.many }, FOLK)?.rises).toBe(true);
  expect(rankOf(start(wishes.save()).granted)).toBe(1);
});
