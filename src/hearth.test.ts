import { expect, test } from 'vitest';
import { hearthOf, shareOf } from './hearth';

const burning = (share: number) => {
  let n = 0;
  for (let id = 1; id <= 40; id++) for (let s = 0; s < 600; s += 2) if (hearthOf(id, s, share) > 0) n++;
  return n / (40 * 300);
};

test('a fire burns now and then, more often when it is dark or cold', () => {
  expect(burning(shareOf(false, 0))).toBeGreaterThan(0.18);
  expect(burning(shareOf(false, 0))).toBeLessThan(0.35);
  expect(burning(shareOf(false, 1))).toBeGreaterThan(burning(shareOf(false, 0)) + 0.15);
  expect(burning(shareOf(true, 1))).toBeGreaterThan(0.7);
});

test('the houses do not all begin together, and the smoke comes and goes softly', () => {
  for (let s = 0; s < 300; s += 10) {
    const lit = Array.from({ length: 30 }, (_, id) => hearthOf(id + 1, s, 0.3)).filter(Boolean).length;
    expect(lit).toBeGreaterThan(1);
    expect(lit).toBeLessThan(20);
  }
  for (let s = 0; s < 400; s += 0.5) expect(Math.abs(hearthOf(5, s + 0.5, 0.3) - hearthOf(5, s, 0.3))).toBeLessThan(0.2);
});
