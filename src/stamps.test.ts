import { expect, test } from 'vitest';
import { GRID, SCALE, type BuildingType } from './sim/rules';
import { layStamp, MOST_STAMPS, readStamps, STAMP_LIMIT, stampOf, Stamps, STAMPS_KEY, turnStamp } from './stamps';

const at = (n: number) => Math.round(n * SCALE);
const b = (type: BuildingType, x: number, z: number, turns = 0) => ({ type, x: at(x), z: at(z), turns });
const store = () => { const kept = new Map<string, string>(); return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }; };

test('what is stamped where it was stands exactly as before', () => {
  const built = [b('wall', 3, 4), b('wall', 4, 4), b('tower', 5, 4), b('house', 7.5, 9, 0.5)];
  const parts = stampOf(built)!;
  const middle = parts.find((p) => p.x === 0 && p.z === 0)!;
  const was = built.find((one) => one.type === middle.type && built.some((o) => o === one))!;
  const laid = layStamp(parts, was);
  for (const one of built) expect(laid).toContainEqual({ building: one.type, x: one.x, z: one.z, turns: one.turns });
  expect(laid).toHaveLength(4);
});

test('it is held by a wall when there is one, so that it keeps in step with other walls', () => {
  const parts = stampOf([b('house', 0, 0), b('wall', 5, 0), b('wall', 6, 0)])!;
  expect(parts.find((p) => p.x === 0 && p.z === 0)!.type).toBe('wall');
});

test('houses of the first village stand between the lines of the grid, and are saved all the same', () => {
  const shelf = store();
  const parts = stampOf([b('town_center', -13.1, 2.2), b('house', -14.2, -0.5), b('stable', -9.9, 0.2)])!;
  expect(parts.every((p) => p.x % GRID === 0 && p.z % GRID === 0)).toBe(true);
  new Stamps(shelf).add(parts);
  expect(new Stamps(shelf).list()).toHaveLength(1);
});

test('four quarter turns lead back, and one turns the places the same way as the houses', () => {
  const parts = stampOf([b('wall', 0, 0), b('house', 2, 0, 1.5)])!;
  const once = turnStamp(parts, 1);
  const [wall, house] = [once.find((p) => p.type === 'wall')!, once.find((p) => p.type === 'house')!];
  // what lay to the right now lies behind, as a model turned by a quarter does
  expect([house.x - wall.x, house.z - wall.z, house.turns, wall.turns]).toEqual([0, at(-2), 2.5, 0]);
  expect(turnStamp(parts, 4)).toEqual(parts);
});

test('a drawbridge brings its moat along, and the moat is dug first', () => {
  const laid = layStamp(stampOf([b('drawbridge', 2, 2.5), b('moat', 2, 4)])!, { x: 0, z: 0 });
  expect(laid.map((p) => p.building)).toEqual(['moat', 'moat', 'moat', 'drawbridge']);
  const bridge = laid.at(-1)!;
  expect(laid.slice(0, 3).map((p) => [p.x - bridge.x, p.z - bridge.z])).toEqual(expect.arrayContaining([[0, at(-0.5)], [0, at(0.5)]]));
  const across = layStamp(turnStamp(stampOf([b('drawbridge', 2, 2.5)])!, 1), { x: 0, z: 0 });
  expect(across.slice(0, 2).map((p) => [Math.abs(p.x - across[2]!.x), p.z - across[2]!.z])).toEqual([[at(0.5), 0], [at(0.5), 0]]);
});

test('wonders, bridges and kegs cannot be stamped, and nothing makes no stamp', () => {
  expect(stampOf([b('wonder', 0, 0), b('powder', 3, 3), b('bridge', 6, 6)])).toBeNull();
  expect(stampOf([])).toBeNull();
  expect(stampOf(Array.from({ length: STAMP_LIMIT + 30 }, (_, i) => b('wall', i, 0)))).toHaveLength(STAMP_LIMIT);
});

test('they are kept under a name of their own, renamed and thrown away', () => {
  const shelf = store();
  const stamps = new Stamps(shelf);
  const parts = stampOf([b('wall', 0, 0), b('tower', 1, 0)])!;
  const name = stamps.add(parts)!;
  expect(stamps.add(parts)).not.toBe(name);
  expect(stamps.rename(name, 'Tor mit Türmen')).toBe(true);
  expect(stamps.rename('Tor mit Türmen', ' ')).toBe(false);
  expect(stamps.rename('Tor mit Türmen', stamps.list()[1]!.name)).toBe(false);
  expect(new Stamps(shelf).list().map((s) => s.name)[0]).toBe('Tor mit Türmen');
  expect(stamps.list()[0]!.parts).toEqual(parts);
  stamps.remove('Tor mit Türmen');
  expect(stamps.list()).toHaveLength(1);
  while (stamps.list().length < MOST_STAMPS) stamps.add(parts);
  expect(stamps.add(parts)).toBeNull();
});

test('nothing odd is read, whatever is in the browser or in a file', () => {
  const good = { name: 'A', parts: [{ type: 'wall', x: 0, z: 0, turns: 0 }] };
  const odd = [null, 3, {}, { name: 'x', parts: [] }, { name: '', parts: good.parts }, { name: 'x'.repeat(99), parts: good.parts },
    { name: 'b', parts: [{ type: 'constructor', x: 0, z: 0, turns: 0 }] }, { name: 'c', parts: [{ type: 'wall', x: 0.5, z: 0, turns: 0 }] },
    { name: 'd', parts: [{ type: 'wall', x: at(999), z: 0, turns: 0 }] }, { name: 'e', parts: [{ type: 'wall', x: 0, z: 0, turns: 9 }] }, { name: 'f', parts: [{ type: 'wonder', x: 0, z: 0, turns: 0 }] }];
  expect(readStamps(JSON.stringify([...odd, good]))).toEqual([good]);
  expect(readStamps('{')).toEqual([]);
  const shelf = store();
  shelf.kept.set(STAMPS_KEY, '"oops"');
  expect(new Stamps(shelf).list()).toEqual([]);
});
