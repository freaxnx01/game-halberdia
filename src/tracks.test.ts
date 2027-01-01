import { expect, test } from 'vitest';
import { ageing, Steps } from './tracks';

const walk = (gait: 'foot' | 'wheel', far: number) => {
  const steps = new Steps();
  return Array.from({ length: 101 }, (_, i) => steps.of([{ id: 1, x: (far * i) / 100, z: 0, heading: Math.PI / 2, gait }])).flat();
};

test('one foot after the other, left and right of the way', () => {
  const marks = walk('foot', 3);
  expect(marks.length).toBeGreaterThan(12);
  expect(marks.length).toBeLessThan(20);
  marks.forEach((m, i) => { if (i) expect(Math.sign(m.z)).toBe(-Math.sign(marks[i - 1]!.z)); });
});

test('an engine leaves two ruts', () => {
  const marks = walk('wheel', 3);
  expect(marks.filter((m) => m.z > 0)).toHaveLength(marks.length / 2);
});

test('who stands or suddenly appears elsewhere leaves nothing', () => {
  expect(walk('foot', 0)).toHaveLength(0);
  const steps = new Steps();
  const at = (x: number) => steps.of([{ id: 1, x, z: 0, heading: 0, gait: 'foot' as const }]);
  at(0);
  expect(at(9)).toHaveLength(0);
  steps.of([]);
  expect(at(9.2)).toHaveLength(0);
});

test('the wind covers footprints in the sand soonest, and only a storm hurries', () => {
  expect(ageing('sand', 1, 0)).toBe(1);
  expect(ageing('snow', 1, 0)).toBe(1);
  expect(ageing('sand', 1, 1)).toBeGreaterThan(ageing('snow', 1, 1));
  expect(ageing('sand', 1, 0.5)).toBeGreaterThan(1);
});

test('nobody walks like a machine: steps differ in length and angle, and two people do not walk in step', () => {
  const of = (id: number) => { const steps = new Steps(); return Array.from({ length: 401 }, (_, i) => steps.of([{ id, x: (12 * i) / 400, z: 0, heading: Math.PI / 2, gait: 'foot' }])).flat(); };
  const [one, two] = [of(1), of(2)];
  const long = one.slice(1).map((m, i) => m.x - one[i]!.x);
  expect(Math.max(...long) - Math.min(...long)).toBeGreaterThan(0.05);
  expect(Math.min(...long)).toBeGreaterThan(0.04);
  expect(new Set(one.map((m) => m.heading.toFixed(3))).size).toBeGreaterThan(20);
  // no step of the one lies beside a step of the other for the whole way
  const beside = one.filter((m) => two.some((n) => Math.abs(n.x - m.x) < 0.01)).length;
  expect(beside / one.length).toBeLessThan(0.4);
  expect(of(1)).toEqual(one);
});
