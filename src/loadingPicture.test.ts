import { expect, test } from 'vitest';
import source from '../app/loading.js?raw';
import { PERIODS } from './sim/rules';

const pictureFor = new Function(`${source.slice(source.indexOf('function pictureFor'))}; return pictureFor;`)() as (search: string, stored: Record<string, string | null>) => string;
const isTitle = new Function(`${source.slice(source.indexOf('function isTitle'), source.indexOf('/** Which one fits'))}; return isTitle;`)() as (at: { search: string; hash: string }, kept: (key: string) => string | null, again: boolean) => boolean;

test('the picture while loading fits the game that comes', () => {
  const none = {};
  expect(pictureFor('', none)).toBe('dorf');
  expect(pictureFor('?own=vikings&rival=saxons&season=winter', none)).toBe('wikinger');
  expect(pictureFor('?map=savanna&season=winter', none)).toBe('savanne');
  expect(pictureFor('?map=oasis', none)).toBe('oase');
  expect(pictureFor('?map=drawn&plan=1ev00', none)).toBe('savanne');
  expect(pictureFor('?map=drawn&plan=1bv00', none)).toBe('oase');
  expect(pictureFor('?map=drawn&plan=1mv00', none)).toBe('dorf');
  expect(pictureFor('?season=winter', none)).toBe('winter');
  expect(pictureFor('?time=night', none)).toBe('nacht');
  expect(pictureFor('?own=swiss&rival=habsburg&year=1386', none)).toBe('schlacht');
  expect(pictureFor('?campaign=swiss-1', none)).toBe('schlacht');
  expect(pictureFor('?mode=siege&map=savanna', none)).toBe('sturm');
  expect(pictureFor('?mode=creative', none)).toBe('dorf');
});

test('mountains, water and the evening have paintings of their own', () => {
  expect(pictureFor('?map=pass', {})).toBe('berge');
  expect(pictureFor('?map=islands', {})).toBe('wasser');
  expect(pictureFor('?map=pass&time=evening', {})).toBe('abend');
});

test('the main menu comes with the plain address, once', () => {
  const titled = (search: string, kept: Record<string, string> = {}, again = false, hash = '') => isTitle({ search, hash }, (key) => kept[key] ?? null, again);
  expect(titled('')).toBe(true);
  expect(titled('?own=swiss&rival=habsburg')).toBe(false);
  expect(titled('?demo=3', { 'rts.visit': 'yes' })).toBe(true); // the demonstration opens over it
  expect(titled('?demo=3&still')).toBe(false);
  expect(titled('', {}, false, '#s=abc')).toBe(false);
  expect(titled('', { 'rts.visit': 'yes' })).toBe(false);
  expect(titled('', { 'rts.visit': 'yes' }, true)).toBe(true); // loaded again by hand
  for (const way of ['rts.load', 'rts.openMaps', 'rts.begin']) expect(titled('', { 'rts.visit': 'yes', [way]: '1' }, true)).toBe(false);
});

test('without an address it is what was played last, and the address counts more', () => {
  const stored = { 'rts.sides': 'picts|vikings', 'rts.season': 'winter', 'rts.map': 'lakes', 'rts.daytime': 'night' };
  expect(pictureFor('', stored)).toBe('wikinger');
  expect(pictureFor('?own=england', stored)).toBe('winter');
  expect(pictureFor('?own=england&season=summer&time=day', stored)).toBe('dorf');
});

test('it knows everybody from the time of the vikings', () => {
  for (const civ of PERIODS.viking.civs) expect(pictureFor(`?own=${civ}`, {})).toBe('wikinger');
  for (const civ of PERIODS.late.civs) expect(pictureFor(`?own=${civ}`, {})).toBe('dorf');
});
