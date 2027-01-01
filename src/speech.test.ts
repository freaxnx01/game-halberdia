import { expect, test } from 'vitest';
import { Manners, QUIET, heroVoice, speakerOf, voiceOf, voicesOf, type Marks } from './speech';
import { ALL_CIVS, TRAINING, isBoat } from './sim/rules';

import MARKS from '../sound/voices.json';

const marks = MARKS as unknown as Record<string, Marks>;

test('men, women and soldiers have their own voices, machines have none', () => {
  expect(speakerOf('england', 'citizen', 1, false)).toBe('man');
  expect(speakerOf('england', 'citizen', 2, false)).toBe('woman');
  expect(speakerOf('england', 'archer', 2, false)).toBe('soldier');
  expect(speakerOf('vikings', 'shieldmaid', 1, false)).toBe('maid');
  expect(speakerOf('france', 'hero', 1, false)).toBe('maid');
  expect(speakerOf('england', 'catapult', 1, false)).toBeNull();
  expect(speakerOf('england', 'transport', 1, true)).toBeNull();
});

test('every people has a line for whoever it trains, and the lines do not overlap', () => {
  for (const civ of ALL_CIVS) {
    for (const kind of ['citizen', ...Object.keys(TRAINING[civ])]) for (const id of Array.from({ length: 20 }, (_, i) => i)) {
      const who = speakerOf(civ, kind, id, isBoat(kind));
      if (!who) continue;
      for (const occasion of ['select', 'go', kind === 'citizen' ? 'work' : 'attack'] as const) expect(marks[voiceOf(civ, kind, id)]?.[who]?.[occasion]?.length, `${civ} ${who} ${occasion}`).toBeGreaterThan(1);
    }
    for (const voice of voicesOf(civ)) {
    const all = Object.values(marks[voice]!).flatMap((o) => Object.values(o!).flat()).sort((a, b) => a[0] - b[0]);
    for (const [i, [start, length]] of all.entries()) {
      expect(length).toBeGreaterThan(0.15);
      expect(length).toBeLessThan(3.5);
      if (i) expect(start).toBeGreaterThanOrEqual(all[i - 1]![0] + all[i - 1]![1]);
    }
    }
  }
});

test('nobody talks over another or greets at every click', () => {
  const manners = new Manners();
  const first = manners.choose('man', 'select', [1, 1, 1], 0, 0);
  expect(first).toBe(0);
  expect(manners.choose('man', 'select', [1, 1, 1], 1.5, 0)).toBe(-1);
  expect(manners.choose('man', 'go', [1, 1], 0.5, 0)).toBe(-1);
  expect(manners.choose('man', 'go', [1, 1], 1.1, 0)).toBe(0);
  expect(manners.choose('man', 'go', [1, 1], 2.2, 0)).toBe(1);
  expect(manners.choose('man', 'select', [1, 1, 1], QUIET + 1, 0.99)).toBe(2);
  expect(manners.choose('man', 'select', [], 99, 0)).toBe(-1);
});

test('the Swiss come from all over the country, mostly from where German is spoken, and stay who they are', () => {
  const count: Record<string, number> = {};
  for (let id = 0; id < 160; id++) for (const kind of ['citizen', 'infantry']) count[voiceOf('swiss', kind, id)] = (count[voiceOf('swiss', kind, id)] ?? 0) + 1;
  expect(count).toEqual({ swiss: 192, 'swiss-fr': 64, 'swiss-it': 32, 'swiss-rm': 32 });
  for (const voice of ['swiss-fr', 'swiss-it', 'swiss-rm']) expect(new Set(Array.from({ length: 20 }, (_, id) => id).filter((id) => voiceOf('swiss', 'citizen', id) === voice).map((id) => speakerOf('swiss', 'citizen', id, false)))).toEqual(new Set(['man', 'woman']));
  expect([voiceOf('swiss', 'general', 1), voiceOf('swiss', 'tell', 2), voiceOf('france', 'citizen', 3)]).toEqual(['swiss-fr', 'swiss', 'france']);
  expect(marks['swiss-fr']?.maid?.cry).toHaveLength(1);
});

test('Winkelried, Tell and Bubenberg have a word of their own', () => {
  for (const kind of ['hero', 'tell', 'bubenberg']) expect(marks.swiss?.[heroVoice('swiss', kind)!]?.cry, kind).toHaveLength(1);
  expect([heroVoice('swiss', 'royaume'), heroVoice('scots', 'hero'), heroVoice('swiss', 'infantry')]).toEqual([null, null, null]);
});
