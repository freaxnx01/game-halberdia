import { expect, test } from 'vitest';
import { readOptions } from './options';

test('with a limit and without questions, until somebody wants it otherwise', () => {
  expect(readOptions(null)).toEqual({ limit: true, sure: false, wolves: true, whole: false, spare: false });
  expect(readOptions('{"limit":false}')).toEqual({ limit: false, sure: false, wolves: true, whole: false, spare: false });
  expect(readOptions('{"limit":"x","sure":true}')).toEqual({ limit: true, sure: true, wolves: true, whole: false, spare: false });
  expect(readOptions('{"wolves":false}').wolves).toBe(false);
  expect(readOptions('null')).toEqual({ limit: true, sure: false, wolves: true, whole: false, spare: false });
});
