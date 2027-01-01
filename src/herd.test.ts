import { expect, test } from 'vitest';
import { Brood, BROODS, Fawns, mothersOf, roleOf, type Deer } from './herd';
import type { PetKind } from './petLife';

const deer = (id: number, x: number, z = 0, alive = true): Deer => ({ id, x, z, heading: 0, alive });
const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test('three deer in a row are a stag, a hind with a fawn, and a hind', () => {
  expect([3, 4, 5].map(roleOf)).toEqual(['stag', 'mother', 'hind']);
  expect([6, 7, 8].map(roleOf)).toEqual(['stag', 'mother', 'hind']);
});

test('a fawn stays close to its mother, also when she runs', () => {
  const fawns = new Fawns();
  const mother = deer(4, 0);
  for (let i = 0; i < 100; i++) fawns.update([deer(3, 2), mother], 0.05);
  expect(fawns.all).toHaveLength(1);
  expect(away(fawns.all[0]!, mother)).toBeLessThan(0.6);
  let far = 0;
  for (let i = 0; i < 100; i++) {
    mother.x += 0.08;
    fawns.update([mother], 0.05);
    far = Math.max(far, away(fawns.all[0]!, mother));
  }
  expect(far).toBeLessThan(1.5);
  expect(fawns.all[0]!.speed).toBeGreaterThan(1);
});

test('without its mother it goes to another deer', () => {
  const fawns = new Fawns();
  fawns.update([deer(4, 0), deer(5, 3)], 0.05);
  for (let i = 0; i < 200; i++) fawns.update([deer(4, 0, 0, false), deer(5, 3)], 0.05);
  expect(fawns.all).toHaveLength(1);
  expect(away(fawns.all[0]!, { x: 3, z: 0 })).toBeLessThan(0.6);
});

test('the last one runs off into the wood and is never hurt', () => {
  const fawns = new Fawns();
  fawns.update([deer(4, 0)], 0.05);
  const start = { ...fawns.all[0]! };
  for (let i = 0; i < 30; i++) fawns.update([deer(4, 0, 0, false)], 0.05);
  expect(away(fawns.all[0]!, start)).toBeGreaterThan(2);
  for (let i = 0; i < 100; i++) fawns.update([deer(4, 0, 0, false)], 0.05);
  expect(fawns.all).toHaveLength(0);
  fawns.update([deer(4, 0, 0, false)], 0.05);
  expect(fawns.all).toHaveLength(0);
});

const mother = (kind: PetKind, x = 0, z = 0) => ({ kind, x, z, heading: 0 });
const grown = (brood: Brood, m: { x: number; z: number; heading: number }, seconds: number) => { for (let i = 0; i < seconds * 20; i++) brood.update(m, 0.05); };

test('every second hen has chicks, but not in winter; lambs are there all year', () => {
  const flock = ['a', 'b', 'c', 'd'].map((key) => [key, { kind: 'hen' as PetKind }] as const);
  expect(mothersOf(new Map(flock), false)).toEqual(['a', 'c']);
  expect(mothersOf(new Map(flock), true)).toEqual([]);
  expect(mothersOf(new Map([['s', { kind: 'sheep' as PetKind }], ['x', { kind: 'cat' as PetKind }], ['t', { kind: 'cow' as PetKind }]]), true)).toEqual(['s', 't']);
});

test('chicks stay around the hen, and do not all sit in one place', () => {
  const hen = mother('hen');
  const brood = new Brood('hen', hen);
  expect(brood.all).toHaveLength(BROODS.hen!.many);
  hen.x = 3;
  grown(brood, hen, 8);
  for (const chick of brood.all) expect(away(chick, hen)).toBeLessThan(0.6);
  const [a, b] = [brood.all[0]!, brood.all[1]!];
  expect(away(a, b)).toBeGreaterThan(0.03);
});

test('ducklings swim one behind the other', () => {
  const duck = { ...mother('duck'), heading: Math.PI / 2 };
  const brood = new Brood('duck', duck);
  for (let i = 0; i < 160; i++) { duck.x += 0.02; brood.update(duck, 0.05); }
  const row = brood.all.map((d) => duck.x - d.x);
  for (let i = 1; i < row.length; i++) expect(row[i]!).toBeGreaterThan(row[i - 1]! + 0.04);
  expect(row[0]!).toBeGreaterThan(0.05);
  expect(row.at(-1)!).toBeLessThan(1.4);
});

test('the row of ducklings is not drawn with a ruler, and it breaks up when the duck rests', () => {
  const duck = { ...mother('duck'), heading: Math.PI / 2 };
  const brood = new Brood('duck', duck);
  let widest = 0;
  for (let i = 0; i < 400; i++) {
    duck.x += 0.012;
    brood.update(duck, 0.05);
    if (i > 100) widest = Math.max(widest, ...brood.all.map((d) => Math.abs(d.z - duck.z)));
  }
  expect(widest).toBeGreaterThan(0.04);
  expect(widest).toBeLessThan(0.3);
  const gaps = brood.all.slice(1).map((d, i) => away(d, brood.all[i]!));
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.02);
  grown(brood, duck, 12);
  for (const d of brood.all) expect(away(d, duck)).toBeLessThan(0.45);
  const sides = brood.all.map((d) => Math.atan2(d.z - duck.z, d.x - duck.x));
  expect(Math.max(...sides) - Math.min(...sides)).toBeGreaterThan(1);
});
