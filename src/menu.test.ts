import { expect, test } from 'vitest';
import { inWords, withOwn, withRival } from './menu';

test('opponents are added and left out again, but one always stays', () => {
  const two = { own: 'swiss', rival: 'habsburg' } as const;
  const three = withRival(two, 'france');
  expect(three).toEqual({ own: 'swiss', rival: 'habsburg', more: ['france'] });
  expect(withRival(three, 'habsburg')).toEqual({ own: 'swiss', rival: 'france' });
  expect(withRival(two, 'habsburg')).toEqual(two);
  expect(withRival(two, 'swiss')).toEqual(two);
});

test('who takes the side of an opponent leaves the own one to him', () => {
  expect(withOwn({ own: 'swiss', rival: 'habsburg', more: ['france'] }, 'france')).toEqual({ own: 'france', rival: 'habsburg', more: ['swiss'] });
  expect(withOwn({ own: 'swiss', rival: 'habsburg' }, 'england')).toEqual({ own: 'england', rival: 'habsburg' });
});

test('names are put together as one says it', () => {
  expect(inWords(['Frankreich'])).toBe('Frankreich');
  expect(inWords(['England', 'Frankreich', 'Habsburg'])).toBe('England, Frankreich und Habsburg');
});
