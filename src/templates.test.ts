import { expect, test } from 'vitest';
import { emptyPlan, writePlan } from './plan';
import { MOST_TEMPLATES, readTemplates, Templates, type Setup } from './templates';

const setup: Setup = { sides: { own: 'scots', rival: 'england', more: ['france'] }, season: 'winter', water: 'random', time: 'night', play: 'battle', weather: 'fair', seed: 1234, wonder: true, from: 2, size: 'large' };
function store() {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
}

test('what was chosen comes back under its name', () => {
  const kept = store();
  const all = new Templates(kept);
  expect(all.put('Winterabend', setup)).toBe(true);
  expect(new Templates(kept).list()).toEqual([{ name: 'Winterabend', setup }]);
  all.put('Winterabend', { ...setup, season: 'summer' });
  expect(all.list()).toHaveLength(1);
  expect(all.list()[0]!.setup.season).toBe('summer');
  all.remove('Winterabend');
  expect(all.list()).toEqual([]);
});

test('a drawn map travels along, and without it the template is worth nothing', () => {
  const plan = writePlan(emptyPlan('small', 2));
  const drawn: Setup = { ...setup, sides: { own: 'swiss', rival: 'habsburg' }, water: 'drawn', plan };
  expect(readTemplates(JSON.stringify([{ name: 'a', setup: drawn }]))[0]!.setup.plan).toBe(plan);
  expect(readTemplates(JSON.stringify([{ name: 'a', setup: { ...drawn, plan: 'x' } }]))).toEqual([]);
});

test('nothing odd gets in', () => {
  const read = (change: object) => readTemplates(JSON.stringify([{ name: 'a', setup: { ...setup, ...change } }]));
  for (const change of [{ season: 'autumn' }, { water: 'off' }, { time: 1 }, { play: 'draw' }, { from: 9 }, { size: 'huge' }, { sides: null }, { sides: { own: 'x', rival: 'england' } }, { sides: { own: 'scots', rival: 'vikings' } }, { sides: { own: 'scots', rival: 'scots' } }]) expect(read(change), JSON.stringify(change)).toEqual([]);
  expect(read({ rules: '<b>' })[0]!.setup.rules).toBeUndefined();
  expect(read({ start: 'castle' })[0]!.setup.start).toBeUndefined();
  expect(read({ start: 'nothing' })[0]!.setup.start).toBe('nothing');
  expect(read({ seed: 'x' })[0]!.setup.seed).toBeUndefined();
  for (const text of [null, '', '{', '{}', '[null,1,{"name":"a"}]']) expect(readTemplates(text)).toEqual([]);
  expect(readTemplates(JSON.stringify([{ name: 'x'.repeat(99), setup }]))).toEqual([]);
});

test('there is an end to it, and no room is told', () => {
  const all = new Templates(store());
  for (let i = 0; i < MOST_TEMPLATES; i++) expect(all.put(`T${i}`, setup)).toBe(true);
  expect(all.put('one more', setup)).toBe(false);
  expect(all.put('T0', setup)).toBe(true);
  expect(new Templates({ getItem: () => null, setItem: () => { throw new Error('full'); } }).put('a', setup)).toBe(false);
});
