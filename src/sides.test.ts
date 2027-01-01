import { expect, test } from 'vitest';
import { readSides } from './sides';

test('the address decides, then what was chosen last time, otherwise England against France', () => {
  expect(readSides('?own=swiss&rival=england', 'france|england')).toEqual({ own: 'swiss', rival: 'england' });
  expect(readSides('', 'swiss|france')).toEqual({ own: 'swiss', rival: 'france' });
  expect(readSides('', null)).toEqual({ own: 'england', rival: 'france' });
  expect(readSides('?own=romans', 'nonsense')).toEqual({ own: 'england', rival: 'france' });
});

test('both are from the same time', () => {
  expect(readSides('?own=vikings', null)).toEqual({ own: 'vikings', rival: 'saxons' });
  expect(readSides('?own=saxons&rival=england', 'england|france')).toEqual({ own: 'saxons', rival: 'vikings' });
  expect(readSides('?own=england', 'vikings|saxons')).toEqual({ own: 'england', rival: 'france' });
});

test('nobody plays against himself', () => {
  expect(readSides('?own=france&rival=france', null)).toEqual({ own: 'france', rival: 'england' });
  expect(readSides('?own=swiss', null)).toEqual({ own: 'swiss', rival: 'habsburg' });
  expect(readSides('?own=france', null).rival).not.toBe('france');
});

test('more than two can play, all from the same time and nobody twice', () => {
  expect(readSides('?own=vikings&rival=saxons&more=picts', null)).toEqual({ own: 'vikings', rival: 'saxons', more: ['picts'] });
  expect(readSides('?own=swiss&rival=habsburg&more=france,england', null).more).toEqual(['france', 'england']);
  expect(readSides('?own=swiss&rival=habsburg&more=swiss,habsburg,picts,romans', null)).toEqual({ own: 'swiss', rival: 'habsburg' });
  expect(readSides('?own=swiss&rival=habsburg&more=france,france', null).more).toEqual(['france']);
  expect(readSides('', 'swiss|france|england')).toEqual({ own: 'swiss', rival: 'france', more: ['england'] });
  // an address with sides says it all
  expect(readSides('?own=swiss&rival=france', 'swiss|france|england')).toEqual({ own: 'swiss', rival: 'france' });
});

test('on the practice ground and in the creative mode there are never more than two', () => {
  expect(readSides('?mode=practice', 'swiss|france|england')).toEqual({ own: 'swiss', rival: 'france' });
  expect(readSides('?mode=creative&own=swiss&rival=france&more=england', null)).toEqual({ own: 'swiss', rival: 'france' });
});
