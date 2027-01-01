import { expect, test } from 'vitest';
import { OwnMaps } from './ownMaps';
import { emptyPlan, writePlan } from './plan';

const store = () => {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
};
const [one, two] = [writePlan(emptyPlan('small', 2)), writePlan(emptyPlan('large', 4))];

test('maps are kept under their name, and the same name replaces the old one', () => {
  const s = store();
  const maps = new OwnMaps(s);
  expect(maps.list()).toEqual([]);
  expect(maps.put('Fjord', one)).toBe(true);
  maps.put('Heide', two);
  maps.put('Fjord', two);
  expect(new OwnMaps(s).list()).toEqual([{ name: 'Fjord', code: two }, { name: 'Heide', code: two }]);
  maps.remove('Fjord');
  expect(maps.list().map((m) => m.name)).toEqual(['Heide']);
  expect(maps.freeName()).toBe('Karte 2');
  maps.put('Karte 2', one);
  expect(maps.freeName()).toBe('Karte 3');
});

test('nothing breaks without room, or with something odd in the browser', () => {
  expect(new OwnMaps({ getItem: () => null, setItem: () => { throw new Error('full'); } }).put('a', one)).toBe(false);
  expect(new OwnMaps({ getItem: () => '{"a":1}', setItem: () => undefined }).list()).toEqual([]);
  expect(new OwnMaps({ getItem: () => JSON.stringify([{ name: 'x', code: 'nonsense' }, null, { name: 'y', code: one }]), setItem: () => undefined }).list()).toEqual([{ name: 'y', code: one }]);
  expect(new OwnMaps(null).list()).toEqual([]);
});

test('what is being drawn is still there after closing the page', () => {
  const s = store();
  new OwnMaps(s).draft = one;
  expect(new OwnMaps(s).draft).toBe(one);
  expect(new OwnMaps(null).draft).toBeNull();
});

test('a script stays with its map, also when either gets another name or shape', () => {
  const maps = new OwnMaps(store());
  maps.put('Fjord', one, 'x');
  expect([maps.bind('Fjord', 'Wellen'), maps.bind('Heide', 'Wellen')]).toEqual([true, false]);
  maps.put('Fjord', two);
  expect(maps.list()).toEqual([{ name: 'Fjord', code: two, rules: 'x', script: 'Wellen' }]);
  maps.scriptRenamed('Andere', null);
  maps.scriptRenamed('Wellen', 'Flut');
  expect(maps.list()[0]!.script).toBe('Flut');
  maps.scriptRenamed('Flut', null);
  expect(maps.list()).toEqual([{ name: 'Fjord', code: two, rules: 'x' }]);
});
