import { expect, test } from 'vitest';
import { ageSteps } from './hud';

const steps = (html: string) => [...html.matchAll(/<u class="(\w*)">/g)].map((m) => m[1]);
test('one step for each age: reached, on the way, or still to come', () => {
  const of = (age: 1 | 2 | 3, last: 1 | 2 | 3, left: number | null) => steps(ageSteps({ civ: 'england', age, ages: { last, percent: 0, left } }));
  expect(of(1, 3, null)).toEqual(['full', '', '']);
  expect(of(1, 3, 40)).toEqual(['full', 'now', '']);
  expect(of(3, 3, null)).toEqual(['full', 'full', 'full']);
  expect(of(1, 1, null)).toEqual([]);
});
