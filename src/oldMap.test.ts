import { expect, test } from 'vitest';
import { readEdge } from './oldMap';

test('there is an old map around the field until somebody wants it plain', () => {
  expect(readEdge(null)).toBe('old');
  expect(readEdge('old')).toBe('old');
  expect(readEdge('plain')).toBe('plain');
});
