import { expect, test } from 'vitest';
import { move, type Ground, type Piece } from './debris';

const flat: Ground = () => ({ y: 0, normal: [0, 1, 0], block: 0 });
const piece = (more: Partial<Piece> = {}): Piece => ({ x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, grip: 0.4, resting: false, ...more });
const run = (p: Piece, ground: Ground, seconds: number, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { move(p, ground, 1 / 60); each(); } return p; };

test('flies in a curve, bounces lower and lower, and comes to rest on the ground', () => {
  const p = piece({ vx: 2, vy: 3 });
  const tops: number[] = [];
  let [before, rising] = [p.y, true];
  run(p, flat, 8, () => { if (rising && p.y < before) tops.push(before); rising = p.y > before; before = p.y; expect(p.y).toBeGreaterThanOrEqual(p.size / 2 - 1e-9); });
  expect(tops.length).toBeGreaterThan(1);
  expect(tops).toEqual([...tops].sort((a, b) => b - a));
  expect(p.resting).toBe(true);
  expect(p.x).toBeGreaterThan(1);
  expect(p.y).toBeCloseTo(p.size / 2);
});

test('a stone rolls down a steep slope, a beam stays on a gentle one', () => {
  const slope = (rise: number): Ground => (x) => { const long = Math.hypot(1, rise); return { y: -rise * x, normal: [rise / long, 1 / long, 0], block: 0 }; };
  expect(run(piece({ y: 0.1, grip: 0.3 }), slope(0.6), 3).x).toBeGreaterThan(2);
  const beam = run(piece({ y: 0.1, grip: 0.8 }), slope(0.3), 3);
  expect(beam.x).toBeLessThan(0.3);
  expect(beam.resting).toBe(true);
});

test('bounces off a wall, but flies over it when high enough and may lie on top', () => {
  const wall: Ground = (x) => ({ y: x > 1 && x < 2 ? 1 : 0, normal: [0, 1, 0], block: x > 1 && x < 2 ? 1 : 0 });
  expect(run(piece({ y: 0.4, vx: 4 }), wall, 5).x).toBeLessThan(1);
  expect(run(piece({ y: 2, vx: 6, vy: 3 }), wall, 5).x).toBeGreaterThan(2);
  const top = run(piece({ x: 1.5, y: 2 }), wall, 5);
  expect(top.y).toBeCloseTo(1 + top.size / 2);
});

test('is the same with long and short pictures', () => {
  const [a, b] = [piece({ vx: 2, vy: 3 }), piece({ vx: 2, vy: 3 })];
  for (let i = 0; i < 60; i++) move(a, flat, 1 / 60);
  for (let i = 0; i < 20; i++) move(b, flat, 1 / 20);
  expect(b.x).toBeCloseTo(a.x, 5);
  expect(b.y).toBeCloseTo(a.y, 5);
});
