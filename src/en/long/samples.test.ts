import { expect, test } from 'vitest';
import { SAMPLES } from '../../script/samples';
import * as english from './samples';

/** Without remarks and texts: what is left is the code. */
const code = (text: string) => text.replace(/\/\/.*/g, '').replace(/(say|goal|talk|win|button|routine|check|\?|:|\+|,|\() ?'[^']*'/g, (all, before: string) => (/ [A-Z]|'[A-Z]|'!| /.test(all) ? before : all)).replace(/\s+/g, ' ');

test('the English samples do the same as the German ones', () => {
  expect(english.SAMPLES.map((s) => code(s.text))).toEqual(SAMPLES.map((s) => code(s.text)));
});
