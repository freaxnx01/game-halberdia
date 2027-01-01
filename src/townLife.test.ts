import { expect, test } from 'vitest';
import { seededRandom } from './random';
import { PathGrid } from './sim/paths';
import { SCALE } from './sim/rules';
import { gatherings, outside, Town, TOWNSFOLK, type Place, type Townsman } from './townLife';

const place = (id: number, type: string, x: number, z: number, half = 0.75, turns = 0): Place => ({ id, type, civ: 'swiss', x, z, halfX: half, halfZ: half, turns });
const VILLAGE = [place(1, 'house', -4, 0), place(2, 'house', 0, -4, 0.75, 1), place(3, 'house', 4, 1), place(4, 'well', 0, 0, 0.3), place(5, 'market', 0, 5, 1.25), place(6, 'brewery', -5, 5, 1.25)];

function start(places = VILLAGE, guestsOnly = false) {
  const grid = new PathGrid(20 * SCALE);
  const inBox = (x: number, z: number, room = 0) => places.some((p) => Math.abs(x - p.x) < p.halfX + room && Math.abs(z - p.z) < p.halfZ + room);
  for (const p of places) grid.blockBox(p.x * SCALE, p.z * SCALE, p.halfX * SCALE, p.halfZ * SCALE);
  const town = new Town(seededRandom(3), guestsOnly);
  town.settle(places);
  const run = (seconds: number, hour: number, each: (p: Townsman) => void = () => {}) => {
    for (let i = 0; i < seconds * 10; i++) {
      town.update(0.1, hour, (a, b) => grid.find(Math.round(a.x * SCALE), Math.round(a.z * SCALE), Math.round(b.x * SCALE), Math.round(b.z * SCALE)).path.map(([x, z]) => ({ x: x / SCALE, z: z / SCALE })), (x, z) => !inBox(x, z, 0.1));
      town.people.forEach(each);
    }
  };
  return { town, run, inBox };
}

test('by day they fetch water, go to the market and talk, and walk around the houses', () => {
  const { town, run } = start();
  const seen = new Set<string>();
  run(300, 0, (p) => {
    if (p.inside) return;
    if (p.tool) seen.add(p.tool);
    if (p.load) seen.add(p.load);
    if (p.child) seen.add('child');
    if (p.runs) seen.add('runs');
    if (p.sits) seen.add('sits');
    // only through the own door, never through the middle of a strange house
    const strange = VILLAGE.find((b) => b.type === 'house' && b.id !== p.home.id && Math.abs(p.x - b.x) < b.halfX - 0.1 && Math.abs(p.z - b.z) < b.halfZ - 0.1);
    expect(strange).toBeUndefined();
  });
  expect([...seen].sort()).toEqual(['bucket', 'child', 'runs', 'sack']);
  expect(town.people.length).toBeGreaterThanOrEqual(6);
});

test('in the evening they sit at the tables of the brewery, each on his own seat, and children are at home', () => {
  const { town, run } = start();
  let most = 0;
  run(60, 1);
  run(120, 1, () => {
    const sitting = town.people.filter((p) => p.sits);
    most = Math.max(most, sitting.length);
    expect(new Set(sitting.map((p) => p.seat)).size).toBe(sitting.length);
    for (const p of sitting) expect([p.tool, p.child]).toEqual(['mug', false]);
  });
  expect(most).toBeGreaterThanOrEqual(3);
  expect(town.people.filter((p) => p.child).every((p) => p.inside)).toBe(true);
});

test('in a battle there are only guests, and only in the evening', () => {
  const { town, run } = start(VILLAGE, true);
  expect(town.people).toHaveLength(5);
  run(60, 0, (p) => expect(Math.hypot(p.x + 5, p.z - 5)).toBeLessThan(1.6));
  expect(town.people.filter((p) => p.sits)).toHaveLength(0);
  run(60, 1);
  expect(town.people.filter((p) => p.sits).length).toBeGreaterThanOrEqual(2);
});

test('who loses the house moves away, and who was on the way somewhere thinks of something else', () => {
  const { town, run } = start();
  run(100, 1);
  town.settle(VILLAGE.filter((p) => p.id !== 1 && p.id !== 6));
  expect(town.people.some((p) => p.home.id === 1 || p.sits)).toBe(false);
  run(30, 1, (p) => expect(p.sits).toBe(false));
});

test('a blast sends them home', () => {
  const { town, run } = start();
  run(40, 0);
  expect(town.people.some((p) => !p.inside)).toBe(true);
  town.startle({ x: 0, z: 0 });
  run(11, 0);
  expect(town.people.filter((p) => !p.inside).length).toBeLessThanOrEqual(1);
});

test('there are boys and girls', () => {
  const { town } = start(Array.from({ length: 8 }, (_, i) => place(i + 1, 'house', i * 2 - 8, 0)));
  const children = town.people.filter((p) => p.child);
  expect(children.length).toBeGreaterThanOrEqual(5);
  expect(new Set(children.map((p) => p.woman)).size).toBe(2);
});

test('a town has only so many, and directions turn with the house', () => {
  const { town } = start(Array.from({ length: 40 }, (_, i) => place(i + 1, 'house', (i % 8) * 2 - 8, Math.floor(i / 8) * 2 - 5)));
  expect(town.people).toHaveLength(TOWNSFOLK);
  const near = (p: { x: number; z: number }, x: number, z: number) => { expect(p.x).toBeCloseTo(x); expect(p.z).toBeCloseTo(z); };
  near(outside(place(1, 'house', 0, 0), 0, 1), 0, 1);
  near(outside(place(1, 'house', 0, 0, 1, 1), 0, 1), 1, 0);
  near(outside(place(1, 'house', 0, 0, 1, 2), 1, 0), -1, 0);
});

test('who stands together talks, also with somebody who walks by; who is alone or a child does not', () => {
  const one = (x: number, more = {}) => ({ x, z: 0, inside: false, walks: false, child: false, ...more });
  expect(gatherings([one(0), one(1), one(2), one(9), one(3, { walks: true }), one(4, { walks: true }), one(1.2, { child: true }), one(9.5, { inside: true })])).toEqual([{ x: 1.5, z: 0, count: 4 }]);
});
