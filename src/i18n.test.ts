import { expect, test } from 'vitest';
import page from '../index.html?raw';
import { EN } from './en';
import { fill, keyOf, t } from './i18n';
import { forFingers, hand } from './touch';

const sources = import.meta.glob<string>(['./*.ts', './script/*.ts', './net/*.ts', './sim/*.ts', '!./sim/*.test.ts', '!./*.test.ts', '!./script/*.test.ts', '!./net/*.test.ts'], { query: '?raw', import: 'default', eager: true });

/** All texts marked with t in a piece of code, also those within others. */
function marked(code: string): string[] {
  const found: string[] = [];
  /** From behind the opening quote to behind the closing one. */
  const template = (from: number, wanted: boolean): number => {
    let [i, text, holes] = [from, '', 0];
    while (code[i] !== '`') {
      if (code[i] === '\\') { text += code.slice(i, i + 2); i += 2; }
      else if (code.startsWith('${', i)) { text += `{${holes++}}`; i = plain(i + 2, true) + 1; }
      else text += code[i++];
    }
    if (wanted) found.push(text);
    return i + 1;
  };
  const isMark = (at: number) => /(^|[^\w.$])t\(?$/.test(code.slice(Math.max(0, at - 4), at));
  const plain = (from: number, inside: boolean): number => {
    let [i, depth] = [from, 0];
    while (i < code.length) {
      const c = code[i]!;
      if (code.startsWith('//', i)) { i = code.indexOf('\n', i); if (i < 0) return code.length; }
      else if (code.startsWith('/*', i)) i = code.indexOf('*/', i) + 2;
      else if (c === '/' && /([(,=:[!&|?{};]\s*|return\s*)$/.test(code.slice(Math.max(0, i - 12), i))) {
        let set = false;
        for (i++; code[i] !== '/' || set; i++) {
          if (code[i] === '\\') i++;
          else if (code[i] === '[') set = true;
          else if (code[i] === ']') set = false;
        }
        i++;
      } else if (c === '\'' || c === '"') {
        let end = i + 1;
        while (code[end] !== c) end += code[end] === '\\' ? 2 : 1;
        if (code[i - 1] === '(' && isMark(i)) found.push(code.slice(i + 1, end).replace(/\\'/g, '\''));
        i = end + 1;
      } else if (c === '`') i = template(i + 1, code[i - 1] === 't' && isMark(i));
      else {
        if (c === '{') depth++;
        if (c === '}' && depth-- === 0 && inside) return i;
        i++;
      }
    }
    return i;
  };
  plain(0, false);
  return found;
}
const used = new Set(Object.entries(sources).flatMap(([, code]) => marked(code)));
const body = page.slice(page.indexOf('<body'));
for (const [, text] of body.matchAll(/(?:data-hint|data-name|data-key-name|aria-label|title)="([^"]+)"/g)) used.add(text!);
for (const [, text] of body.matchAll(/>([^<>]+)</g)) used.add(text!.trim());

const holes = (text: string) => [...text.matchAll(/\{\d\}/g)].map(([hole]) => hole).sort().join('');

test('the marked texts are found in the code', () => {
  expect(marked('a = t(\'Eins\') + t`Zwei ${b ? t(\'Drei\') : `x${1}`} vier`; // t(\'nein\')\n assert(\'nein\')')).toEqual(['Eins', 'Drei', 'Zwei {0} vier']);
  expect(used.size).toBeGreaterThan(1200);
});

test('no text stands twice in the lists', () => {
  const lists = Object.values(import.meta.glob<Record<string, Record<string, string>>>(['./en/*.ts', '!./en/index.ts'], { eager: true })).flatMap((m) => Object.values(m));
  expect(lists.reduce((n, list) => n + Object.keys(list).length, 0)).toBe(Object.keys(EN).length);
});

test('every marked text has an English one', () => {
  // what looks the same in both languages need not be listed: names, keys, numbers
  const missing = [...used].filter((text) => /[A-Za-zÄÖÜäöü]{2}/.test(text) && !(text in EN) && text !== 'Esc');
  expect(missing).toEqual([]);
});

test('the English texts fill in the same things, and none is left over', () => {
  for (const [german, english] of Object.entries(EN)) {
    expect(holes(english), german).toBe(holes(german));
    expect(english.trim(), german).not.toBe('');
  }
  expect(Object.keys(EN).filter((text) => !used.has(text))).toEqual([]);
});

test('German is what stands in the code', () => {
  expect(t('Bürger~many')).toBe('Bürger');
  expect(t`Noch ${3} Minuten, ${'x'}!`).toBe('Noch 3 Minuten, x!');
  expect(keyOf(['a', 'b', ''])).toBe('a{0}b{1}');
  expect(fill('{1} vor {0}', ['A', 'B'])).toBe('B vor A');
});

test('the English texts also speak of fingers', () => {
  hand.on = true;
  try {
    // the names of keys are never shown there
    for (const [german, english] of Object.entries(EN)) if (!german.startsWith('Strg + {')) expect(forFingers(english, 'en')).not.toMatch(/right-click|Shift:|Ctrl \+|Key [A-Z]\b/i);
  } finally { hand.on = false; }
});
