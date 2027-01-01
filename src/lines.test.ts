import { expect, test } from 'vitest';
import { articles, listFor, search } from './guide';
import { linesOf } from './lines';
import { meaningOf } from './meanings';
import SAID from '../scripts/voices.json';
import MARKS from '../sound/voices.json';
import { ALL_CIVS } from './sim/rules';
import { voicesOf } from './speech';

test('every line of every people is written down and can be heard', () => {
  for (const civ of ALL_CIVS) {
    const heard = linesOf(civ).flatMap(({ when }) => when.flatMap(({ lines }) => lines));
    for (const line of heard) {
      expect(line.text, civ).not.toContain('|');
      expect(line.heard.length, `${civ} ${line.text}`).toBeGreaterThan(0);
    }
    const all = voicesOf(civ).flatMap((voice) => Object.values((MARKS as Record<string, object>)[voice]!).flatMap((o) => Object.values(o as Record<string, unknown[]>).flat()));
    expect(heard.flatMap((l) => l.heard), civ).toHaveLength(all.length);
  }
});

test('the lines have a page of their own in the book', () => {
  for (const civ of ALL_CIVS) expect(articles().get(`civ:${civ}`)!.links).toContain(`lines:${civ}:all`);
  expect(listFor('swiss').Sprüche!.map((a) => a.civ)).toEqual([...ALL_CIVS]);
  expect(search('Allegra', 'swiss')[0]?.id).toBe('lines:swiss:all');
});

test('every line in another language has its meaning in German and English', () => {
  for (const [voice, { language, lines }] of Object.entries(SAID)) for (const full of Object.values(lines).flatMap((o) => Object.values(o as Record<string, string[]>).flat())) {
    const line = full.split('|')[0]!;
    if (language !== 'en') expect(meaningOf(line, 'en'), `${voice} ${line}`).toBeTruthy();
    if (voice !== 'habsburg' && !['Ja?', 'Vorwärts, marsch!'].includes(line)) expect(meaningOf(line, 'de'), `${voice} ${line}`).toBeTruthy();
  }
  expect(meaningOf('Zu Diensten.', 'de')).toBeUndefined();
  expect(meaningOf('Forward!', 'en')).toBeUndefined();
});
