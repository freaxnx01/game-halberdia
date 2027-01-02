import { expect, test } from 'vitest';
import { battleMusic, isBattle, nextTrack, villageMusic, type Track } from './music';
import { ALL_CIVS } from './sim/rules';

test('the pieces of a village take turns, after the title', () => {
  const list = villageMusic({ civ: 'swiss', age: 1, time: 'day' });
  const played: Track[] = ['titel'];
  for (let i = 0; i < 6; i++) played.push(nextTrack(played, list));
  expect(played).toEqual(['titel', 'aufbau', 'morgen', 'tanz', 'titel', 'aufbau', 'morgen']);
});

test('the same piece never comes twice in a row, whoever plays and whenever', () => {
  for (const civ of ALL_CIVS) for (const age of [1, 2, 3, 4] as const) for (const time of ['day', 'evening', 'night'] as const) {
    const list = villageMusic({ civ, age, time });
    expect(new Set(list).size).toBe(list.length);
    expect(list.some(isBattle)).toBe(false);
    const played: Track[] = ['titel'];
    for (let i = 0; i < 8; i++) played.push(nextTrack(played, list));
    for (let i = 1; i < played.length; i++) expect(played[i]).not.toBe(played[i - 1]);
  }
});

test('people, age and time of the day can be heard', () => {
  expect(villageMusic({ civ: 'vikings', age: 1, time: 'day' })).toContain('nordwind');
  expect(villageMusic({ civ: 'irish', age: 1, time: 'day' })).toContain('pfeifen');
  expect(villageMusic({ civ: 'france', age: 1, time: 'night' })).toContain('harfe');
  expect(villageMusic({ civ: 'france', age: 2, time: 'day' })).toContain('gambe');
  expect(villageMusic({ civ: 'france', age: 3, time: 'day' })).toContain('trommeln');
  expect(villageMusic({ civ: 'france', age: 4, time: 'day' })[0]).toBe('promenade');
  expect(villageMusic({ civ: 'vikings', age: 1, time: 'day' })[0]).toBe('langschiff');
  expect(villageMusic({ civ: 'saxons', age: 1, time: 'day' })).not.toContain('langschiff');
  expect(villageMusic({ civ: 'swiss', age: 4, time: 'day' })[0]).toBe('laendler');
  for (const age of [1, 2, 3] as const) expect(villageMusic({ civ: 'swiss', age, time: 'day' })).not.toContain('laendler');
  expect([battleMusic({ civ: 'scots' }), battleMusic({ civ: 'france' })]).toEqual(['highland', 'schlacht']);
});
