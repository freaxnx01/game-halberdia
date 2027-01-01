import { expect, test } from 'vitest';
import { articles, battlesOf, listFor, matchups, search } from './guide';
import { ALL_CIVS, FIGHTERS } from './sim/rules';

const pages = [...articles().values()];

test('every page has a title, words, and links that lead somewhere', () => {
  expect(pages.length).toBeGreaterThan(300);
  for (const page of pages) {
    expect(page.title, page.id).toBeTruthy();
    expect(page.gallery ?? page.sayings ?? page.text.join(''), page.id).toBeTruthy();
    expect(JSON.stringify(page), page.id).not.toMatch(/undefined|NaN/);
    for (const link of page.links) expect(articles().has(link), `${page.id} -> ${link}`).toBe(true);
    if (page.civ && !page.sayings) expect(page.tale, page.id).toBeTruthy();
  }
});

test('the list shows what the chosen people has', () => {
  const swiss = listFor('swiss');
  expect(swiss.Völker).toHaveLength(ALL_CIVS.length);
  expect(swiss.Truppen!.map((a) => a.title)).toContain('Hellebardier');
  expect(swiss.Truppen!.map((a) => a.id)).not.toContain('unit:swiss:cavalry');
  expect(swiss.Gebäude!.map((a) => a.title)).toContain('Berner Münster');
  expect(swiss.Fortschritt!.map((a) => a.id)).toContain('tech:industry');
  expect(listFor('scots').Fortschritt!.map((a) => a.id)).not.toContain('tech:revolution');
  expect(listFor('england').Fortschritt!.map((a) => a.id)).toContain('tech:revolution');
  expect(listFor('vikings').Fortschritt!.map((a) => a.id)).not.toContain('tech:gunpowder');
});

test('finds pages without accents, own ones first', () => {
  expect(search('huskarl', 'swiss')[0]!.id).toBe('unit:saxons:infantry');
  expect(search('turm', 'poland')[0]!.id).toBe('building:poland:tower');
  expect(search('jan zizka', 'england').map((a) => a.id)).toContain('unit:hussites:hero');
  expect(search('sultan wien', 'england').map((a) => a.id)).toContain('unit:ottomans:hero');
  expect(search('  ', 'england')).toEqual([]);
  expect(search('xyzzy', 'england')).toEqual([]);
});

test('strengths follow the rules of the fight', () => {
  expect(matchups(FIGHTERS.england.archer!).strong[0]).toMatch(/Schwert/);
  expect(matchups(FIGHTERS.england.archer!).weak[0]).toMatch(/Lanze/);
  expect(matchups(FIGHTERS.swiss.pikeman!).strong).toContain('alle Reiter');
  expect(matchups(FIGHTERS.france.cavalry!).weak).toContain('Spiesse und Bajonette');
  expect(matchups(FIGHTERS.england.ram!).strong[0]).toMatch(/Gebäude/);
});

test('knows the battles of a people', () => {
  expect(battlesOf('swiss')).toContain('Sempach 1386');
});

test('the questions about the game itself stand at the end, for every people', () => {
  for (const civ of ['england', 'swiss'] as const) expect(listFor(civ).FAQ!.map((a) => a.id)).toEqual(['faq:name', 'faq:children', 'faq:origin', 'faq:model']);
  expect(articles().get('faq:model')!.text.join(' ')).toContain('Empires: Dawn of the Modern World');
  expect(search('Name', 'england').map((a) => a.id)).toContain('faq:name');
});
