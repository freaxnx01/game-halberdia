import { expect, test } from 'vitest';
import { gearOf, kneelsFor } from './gear';
import { PIECES } from './own/sculptor';

const names = (gear: [number, number]) => gear.map((i) => PIECES[i]);
const at = (gather: Parameters<typeof gearOf>[1], load: Parameters<typeof gearOf>[0]['load'] = null, state: 'walk' | 'work' | 'idle' | 'attack' = 'walk', jobs: number[] = []) => names(gearOf({ state, jobs, load }, gather));

test('everybody has the tool for his work', () => {
  expect([at('wood'), at('gold'), at('stone'), at('farm'), at('forage'), at('hunt'), at(null, null, 'work', [4]), at(null)].map(([tool]) => tool)).toEqual(['axe', 'pick', 'pick', 'sickle', '', 'spear', 'hammer', 'axe']);
  expect(names(gearOf({ state: 'walk', jobs: [4], load: null }, null, true))[0]).toBe('bucket');
});

test('one sees what is brought home, but not while he works or for a handful', () => {
  expect(['wood', 'gold', 'stone', 'food'].map((resource) => at(null, { resource: resource as 'wood', amount: 10 })[1])).toEqual(['logs', 'ore', 'stones', 'sack']);
  expect(at('wood', { resource: 'wood', amount: 10 }, 'work')[1]).toBe('');
  expect(at('wood', { resource: 'wood', amount: 1 })[1]).toBe('');
});

test('the spear for the hunt, the knife for the meat', () => {
  expect(at('hunt', null, 'work')[0]).toBe('knife');
  expect(at('hunt', null, 'attack')[0]).toBe('spear');
});

test('berries and mushrooms are picked by hand and on the knees, a tree is not', () => {
  expect(at('forage', null, 'work')).toEqual(['', '']);
  expect(kneelsFor('forage')).toBe('gather');
  expect(kneelsFor('hunt')).toBe('kneel');
  expect([kneelsFor('wood'), kneelsFor('stone'), kneelsFor('farm'), kneelsFor(null)]).toEqual([false, false, false, false]);
});
