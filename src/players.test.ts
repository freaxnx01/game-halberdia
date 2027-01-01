import { expect, test } from 'vitest';
import type { Relation } from './sim/pacts';
import { bondsOf, callTo, canTrade, countOf, dealsOf, markOf, moodName, RULERS, type Dealings } from './players';
import { ALL_CIVS } from './sim/rules';

const units = [
  { owner: 'swiss', kind: 'citizen', x: 0 }, { owner: 'swiss', kind: 'pikeman', x: 0 }, { owner: 'swiss', kind: 'hero', x: 0 },
  { owner: 'habsburg', kind: 'citizen', x: 9 }, { owner: 'habsburg', kind: 'cavalry', x: 0 }, { owner: 'habsburg', kind: 'hero', x: 9 }, { owner: 'habsburg', kind: 'transport', x: 0 },
] as const;

test('the own side is counted completely, the other only as far as one sees', () => {
  expect(countOf(units, 'swiss', () => true)).toEqual({ citizens: 1, soldiers: 2, hero: true });
  expect(countOf(units, 'habsburg', (u) => u.x < 5)).toEqual({ citizens: 0, soldiers: 1, hero: false });
});

test('every side has a ruler to show', () => {
  for (const civ of ALL_CIVS) expect(RULERS[civ].length, civ).toBeGreaterThan(20);
});

const dealings: Dealings = { relation: 'war', left: null, offers: null, asked: null, target: false, rich: ['food'] };
const texts = (d: Partial<Dealings>) => dealsOf({ ...dealings, ...d }).filter((x) => x.deal.do !== 'tribute').map((x) => x.text);

test('the card offers what fits: treaties in war, breaking them in peace, an answer when somebody asks', () => {
  expect(texts({})).toEqual(['Waffenruhe anbieten', 'Bündnis anbieten']);
  expect(texts({ relation: 'truce', left: 200 })).toEqual(['Bündnis anbieten', 'Krieg erklären']);
  expect(texts({ relation: 'alliance' })).toEqual(['Kommt mir zu Hilfe!', 'Greift mit mir an! (Noch kein Feind gefunden)', 'Bündnis brechen']);
  expect(texts({ offers: 'truce' })).toEqual(['Waffenruhe annehmen', 'Ablehnen']);
  expect(dealsOf({ ...dealings, asked: 'truce' })[0]).toMatchObject({ off: true });
  // only what is in the store can be given away
  expect(dealsOf(dealings).filter((x) => x.deal.do === 'tribute').map((x) => x.off)).toEqual([false, true, true, true]);
  // breaking a word needs a second click
  expect(dealsOf({ ...dealings, relation: 'truce' }).find((x) => x.text === 'Krieg erklären')!.sure).toBe(true);
});

test('the mark below the picture tells how one stands', () => {
  expect(markOf({ dealings, beaten: false })).toBeNull();
  expect(markOf({ dealings: null, beaten: false })).toBeNull();
  expect(markOf({ dealings: { ...dealings, relation: 'truce', left: 65 }, beaten: false })).toEqual({ text: 'Ruhe 1:05', asks: false });
  expect(markOf({ dealings: { ...dealings, relation: 'alliance' }, beaten: false })!.text).toBe('Bündnis');
  expect(markOf({ dealings: { ...dealings, offers: 'truce' }, beaten: false })!.asks).toBe(true);
  expect(markOf({ dealings: { ...dealings, relation: 'truce', left: 65 }, beaten: true })).toBeNull();
});

test('the mood is told in words, in line with what the computer agrees to', () => {
  expect(moodName(-4)).toBe('feindselig');
  expect(moodName(1)).toBe('abwartend');
  expect(moodName(2)).toContain('Waffenruhe');
  expect(moodName(4)).toContain('Waffenruhe');
  expect(moodName(5)).toContain('Bündnis');
});

test('whoever has a treaty does not sound like an enemy', () => {
  for (const score of [-1, 0, 1, 3, 6]) {
    expect(moodName(score, 'alliance')).toBe('treu');
    expect(moodName(score, 'truce')).toMatch(/hält sich|Bündnis/);
  }
  expect(moodName(5, 'truce')).toBe('offen für ein Bündnis');
  expect(moodName(-4, 'alliance')).toBe('verletzt, aber treu');
  expect(moodName(-4, 'truce')).toBe('feindselig');
});

test('trade is offered only in peace', () => {
  expect(canTrade({ ...dealings })).toBe(false);
  expect(canTrade({ ...dealings, relation: 'truce' })).toBe(true);
  expect(canTrade({ ...dealings, relation: 'alliance' })).toBe(true);
});

test('with more than two sides everybody’s treaties can be read', () => {
  const relation = (a: string, b: string) => (a + b === 'francescots' || a + b === 'scotsfrance' ? 'alliance' : a + b === 'englandscots' || a + b === 'scotsengland' ? 'truce' : 'war') as Relation;
  expect(bondsOf('scots', ['england', 'france', 'scots'], relation)).toEqual([['Verbündet mit', 'france'], ['Waffenruhe mit', 'england']]);
  expect(bondsOf('england', ['england', 'france', 'scots'], relation)).toEqual([['Waffenruhe mit', 'scots'], ['Im Krieg mit', 'france']]);
});

test('allies can be called home, or to an attack once an enemy is known', () => {
  expect(texts({ relation: 'alliance', target: true }).slice(0, 2)).toEqual(['Kommt mir zu Hilfe!', 'Greift mit mir an!']);
  expect(dealsOf({ ...dealings, relation: 'alliance', target: false })[1]).toMatchObject({ off: true });
  expect(texts({ relation: 'truce', target: true })).not.toContain('Kommt mir zu Hilfe!');
  const at = (owner: 'england' | 'france' | 'swiss', type: string, x: number) => ({ owner, type, x, z: 0 });
  const known = [at('england', 'house', -3), at('england', 'town_center', 0), at('france', 'house', 12), at('france', 'town_center', 20), at('swiss', 'town_center', 10)];
  const common = (civ: string) => civ === 'france';
  expect(callTo('home', 'england', known, [], common, 5)).toMatchObject({ x: 0 });
  expect(callTo('home', 'england', known, [{ x: -6, z: 0 }, { x: 15, z: 0 }], common, 5)).toMatchObject({ x: -6 });
  expect(callTo('enemy', 'england', known, [], common, 5)).toMatchObject({ x: 20 });
  expect(callTo('enemy', 'england', known.slice(0, 3), [], common, 5)).toMatchObject({ x: 12 });
  expect(callTo('enemy', 'england', known.slice(0, 2), [], common, 5)).toBe(null);
});
