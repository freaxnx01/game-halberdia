import { expect, test } from 'vitest';
import { bandOf, BANDS } from './fieldMusic';
import { articles, listFor, search } from './guide';
import { battleMusic, villageMusic } from './music';
import { ALL_CIVS } from './sim/rules';
import { clock, isBand, SONGS, wavOf } from './songs';

const ids = SONGS.flatMap(([, songs]) => songs.map((s) => s.id));

test('the reference book has every piece that plays anywhere, each once', () => {
  const heard = ALL_CIVS.flatMap((civ) => [battleMusic({ civ }), bandOf(civ), ...([1, 2, 3, 4] as const).flatMap((age) => (['day', 'night'] as const).flatMap((time) => villageMusic({ civ, age, time })))]);
  expect([...new Set(heard)].filter((id) => !ids.includes(id))).toEqual([]);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.filter(isBand)).toHaveLength(BANDS.length);
});

test('the page is in the list of every people and found by the name of a piece', () => {
  const page = [...articles().values()].find((a) => a.songs)!;
  for (const civ of ALL_CIVS) expect(Object.values(listFor(civ)).flat()).toContain(page);
  expect(search('Nordwind', 'swiss')).toContain(page);
});

test('a computed tune becomes a sound file', async () => {
  const bytes = new DataView(await wavOf(new Float32Array([0, 1, -2]), 8000).arrayBuffer());
  expect([bytes.byteLength, bytes.getUint32(24, true), bytes.getInt16(46, true), bytes.getInt16(48, true)]).toEqual([50, 8000, 32767, -32767]);
  expect([clock(0), clock(125.7)]).toEqual(['0:00', '2:05']);
});
