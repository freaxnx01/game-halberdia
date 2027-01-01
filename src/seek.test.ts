import { expect, test } from 'vitest';
import { seek, type Find } from './seek';

const find = (civ: Find['civ'], item: string, name: string, people: string): Find => ({ civ, item, name, people });
const ALL = [
  find('england', 'powder', 'Pulverfässer', 'England'), find('france', 'powder', 'Pulverfässer', 'Frankreich'), find('england', 'tower', 'Turm', 'England'),
  find('france', 'towngate', 'Torturm', 'Frankreich'), find('sweden', 'vasa', 'Vasa', 'Schweden'), find('sweden', 'tower', 'Turm', 'Schweden'),
];
const names = (words: string, own: Find['civ'] = 'england') => seek(words, ALL, own).map((f) => `${f.civ} ${f.item}`);

test('a few letters are enough, whatever people has it, and nothing comes twice', () => {
  expect(names('pulv')).toEqual(['england powder']);
  expect(names('PULVERFÄSS')).toEqual(['england powder']);
  expect(names('pulverturm')).toEqual([]);
  expect(names('fass')).toEqual(['england powder']);
  expect(names('vas')).toEqual(['sweden vasa']);
  expect(names('turm')).toEqual(['england tower', 'france towngate']);
  expect(names('  ')).toEqual([]);
});
test('the people one is playing comes first', () => expect(names('pulv', 'france')).toEqual(['france powder']));
test('the name of a people shows all it has, also together with a word', () => {
  expect(names('schwed')).toEqual(['sweden vasa', 'sweden tower']);
  expect(names('schweden turm')).toEqual(['sweden tower']);
});
