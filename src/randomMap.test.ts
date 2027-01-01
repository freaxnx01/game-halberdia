import { expect, test } from 'vitest';
import { NEWER, NEWEST, randomMap } from './randomMap';

const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test('the same number gives the same map, another one a different map', () => {
  expect(randomMap(5, 2, 64)).toEqual(randomMap(5, 2, 64));
  expect(new Set(seeds.map((s) => JSON.stringify(randomMap(s, 2, 64)))).size).toBe(seeds.length);
});

test('every side finds the same around its village', () => {
  for (const [players, size] of [[2, 64], [4, 80]] as const) for (const seed of seeds) {
    const map = randomMap(seed, players, size);
    const around = map.villages.map((v) => [...map.mines, ...map.lakes, ...map.rocks, ...map.hills].map((p) => away(p, v)).sort((a, b) => a - b).map((d) => d.toFixed(6)));
    for (const other of around) expect(other, `${players} ${seed}`).toEqual(around[0]);
  }
});

test('newer numbers have rivers and passes as well, older ones never', () => {
  const kinds = { river: 0, pass: 0, open: 0 };
  for (const seed of seeds) {
    const old = randomMap(seed, 2, 64);
    expect([old.river, old.crossings, old.passes]).toEqual([[], [], []]);
    expect(randomMap(NEWER + seed, 4, 80).river).toEqual([]);
    const map = randomMap(NEWER + seed, 2, 64);
    kinds[map.river.length ? 'river' : map.passes.length ? 'pass' : 'open']++;
    for (const v of map.villages) for (const c of [...map.river, ...map.rocks, ...map.lakes]) expect(away(c, v) - c.r, `${seed}`).toBeGreaterThan(8);
    for (const m of map.mines) for (const c of [...map.river, ...map.rocks, ...map.lakes]) expect(away(c, m) - c.r).toBeGreaterThan(2);
    // no gap but the bridge, the fords and the passes
    const wall = map.river.length ? map.river : map.passes.length ? map.rocks : [];
    const ways = [...map.crossings.map((c) => ({ z: c.z, half: c.wide / 2 + 0.2 })), ...map.passes.map((p) => ({ z: p.z, half: p.width / 2 + 0.2 }))];
    expect(map.mines.filter((m) => m.ore === 'gold').length).toBeGreaterThanOrEqual(4);
    if (wall.length) for (let z = -31.5; z <= 31.5; z += 0.25) if (ways.every((w) => Math.abs(z - w.z) > w.half)) expect(wall.some((c) => Math.abs(z - c.z) < c.r), `${seed} ${z}`).toBe(true);
  }
  for (const [kind, n] of Object.entries(kinds)) expect(n, kind).toBeGreaterThan(20);
});

test('on the newest a sea may part the two, with gold and room on both shores', () => {
  let straits = 0;
  for (const seed of seeds) {
    expect(randomMap(NEWER + seed, 2, 64).strait).toEqual([]);
    expect(randomMap(NEWEST + seed, 4, 80).strait).toEqual([]);
    const { strait, villages, mines, river, passes, shoals, hills, rocks } = randomMap(NEWEST + seed, 2, 64);
    if (!strait.length) continue;
    straits++;
    expect([river, passes]).toEqual([[], []]);
    // no gap, not even a narrow one
    const shore = (z: number) => strait.filter((c) => Math.abs(c.z - z) < c.r).map((c) => ({ x: c.x, half: Math.sqrt(c.r ** 2 - (c.z - z) ** 2) }));
    for (let z = -32; z <= 32; z += 0.25) expect(Math.max(...shore(z).map((s) => s.half)), `${seed} ${z}`).toBeGreaterThan(2.9);
    const west = (p: { x: number; z: number }) => p.x < Math.min(...shore(p.z).map((s) => s.x));
    for (const v of villages) for (const c of strait) expect(away(c, v) - c.r).toBeGreaterThan(9);
    for (const c of [...mines, ...hills.map((h) => ({ ...h, r: h.foot })), ...rocks]) for (const s of strait) expect(away(c, s) - s.r).toBeGreaterThan(0.4);
    expect(mines.filter((m) => m.ore === 'gold' && west(m)).length, `${seed}`).toBeGreaterThanOrEqual(2);
    expect(mines.filter(west).length * 2).toBe(mines.length);
    expect(shoals.length).toBeGreaterThanOrEqual(6);
    for (const s of shoals) expect(strait.some((c) => away(c, s) < c.r - 0.8)).toBe(true);
  }
  expect(straits).toBeGreaterThan(20);
});

test('nothing is in the way of a village, there is gold and stone, and lakes have fish', () => {
  const kinds = { lakes: 0, rocks: 0, hills: 0 };
  for (const [players, size] of [[2, 64], [3, 80]] as const) for (const seed of seeds) {
    const map = randomMap(seed, players, size);
    const wet = [...map.lakes, ...map.rocks];
    for (const v of map.villages) for (const c of [...wet, ...map.hills.map((h) => ({ ...h, r: h.foot }))]) expect(away(c, v) - c.r, `${seed}`).toBeGreaterThan(8);
    for (const m of map.mines) {
      for (const c of wet) expect(away(c, m) - c.r).toBeGreaterThan(2);
      expect(Math.max(Math.abs(m.x), Math.abs(m.z))).toBeLessThan(size / 2 - 1);
    }
    const [one, two] = map.villages as [{ x: number; z: number }, { x: number; z: number }];
    if (players === 2) expect(Math.hypot(two.x - one.x - 17.2, two.z - one.z), `${seed}`).toBeGreaterThan(10.9);
    const copies = players === 2 ? 2 : 4;
    expect(map.mines.filter((m) => m.ore === 'gold').length, `${players} ${seed}`).toBeGreaterThanOrEqual(2 * copies);
    if (map.lakes.length) expect(map.shoals.length).toBeGreaterThanOrEqual(4 * copies);
    if (map.lakes.length) kinds.lakes++; else if (map.rocks.length) kinds.rocks++; else kinds.hills++;
  }
  for (const [kind, n] of Object.entries(kinds)) expect(n, kind).toBeGreaterThan(20);
});
