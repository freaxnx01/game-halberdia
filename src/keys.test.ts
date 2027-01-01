import { expect, test } from 'vitest';
import { FINGERS, KEYS } from './keys';

test('the list of keys stays short: one line each, every key once in its group', () => {
  for (const { name, rows } of [...KEYS, FINGERS]) {
    expect(rows.length, name).toBeLessThanOrEqual(12);
    expect(new Set(rows.map(([keys]) => keys)).size).toBe(rows.length);
    for (const [keys, does] of rows) expect(does.length, keys).toBeLessThanOrEqual(35);
  }
});
