import { expect, test } from 'vitest';
import { ALL_NEWS, mutedFrom, Newsbook, savedFrom, Sightings } from './news';

test('the same again counts up, and after a while it is gone but not forgotten', () => {
  const book = new Newsbook(new Set());
  book.tell('built', 'Haus fertig', '', null, 1, 0);
  book.tell('built', 'Haus fertig', '', { x: 1, z: 2 }, 2, 1000);
  expect(book.current(1000)).toMatchObject([{ times: 2, at: { x: 1, z: 2 } }]);
  expect([book.current(60000).length, book.pieces.length]).toEqual([0, 1]);
  book.tell('built', 'Haus fertig', '', null, 90, 90000);
  expect(book.current(90000)).toMatchObject([{ times: 1 }]);
});

test('only what one wants to hear of comes in', () => {
  const book = new Newsbook(new Set(['trained']));
  expect(book.tell('trained', 'Kaserne', '', null, 0, 0)).toBe(false);
  expect(book.tell('research', 'Bergbau', '', null, 0, 0)).toBe(true);
  expect(book.current(0).map((p) => p.kind)).toEqual(['research']);
});

test('the choice is kept, and broken notes do no harm', () => {
  expect([...mutedFrom(null)]).toEqual(['idle']);
  expect([...mutedFrom('{nonsense')]).toEqual(['idle']);
  const muted = new Set([...mutedFrom(null), 'built' as const]);
  expect(savedFrom(muted)).toBe('{"built":false}');
  expect(mutedFrom(savedFrom(muted))).toEqual(muted);
  expect([...mutedFrom(savedFrom(new Set()))]).toEqual([]);
  expect(savedFrom(new Set(ALL_NEWS))).not.toContain('idle');
});

test('scouts report somebody once, and again when he was gone for a minute', () => {
  const seen = new Sightings(60);
  expect([seen.fresh([1, 2], 0), seen.fresh([1, 2], 30), seen.fresh([1, 3], 80)]).toEqual([[1, 2], [], [3]]);
  // the other one was last seen at 30
  expect(seen.fresh([1, 2], 120)).toEqual([2]);
});
