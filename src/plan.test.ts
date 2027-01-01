import { expect, test } from 'vitest';
import { beastsOf, MOST_HERDS, wildOf, moveZone, nameZone, resizeZone, withoutZone, withZone, zoneAt, dab, emptyPlan, erase, fieldsOfPlan, MOST_TREES, moveVillage, planMap, put, randomPlan, readPlan, spanOf, treesOf, villagesOf, warnings, withLand, withVillages, writePlan, type Kind, type Plan } from './plan';

const add = (plan: Plan, kind: Kind, x: number, z: number, r = 3, even = false): Plan => {
  const next = put(plan, { kind, x, z, r }, even);
  if (typeof next === 'string') throw new Error(next);
  return next;
};

test('a map goes into the address and comes back the same', () => {
  let plan = emptyPlan('small', 2);
  plan = add(plan, 'water', 0, 20, 4, true);
  plan = add(plan, 'fish', 0, 20, 1, true);
  plan = add(plan, 'hill', 0, 3.33, 5);
  plan = add(plan, 'wood', -25.27, 22, 4.1, true);
  plan = add(plan, 'gold', -26, -15);
  const code = writePlan(plan);
  expect(code).toMatch(/^[a-z0-9]+$/);
  expect(readPlan(code)).toEqual(plan);
  for (const seed of [1, 2, 3, 4, 5]) for (const sides of [2, 4]) for (const size of ['small', 'medium', 'large'] as const) {
    const made = randomPlan(seed, sides, size);
    expect(made.items.length, `${seed}`).toBeGreaterThan(20);
    expect(readPlan(writePlan(made)), `${seed} ${sides} ${size}`).toEqual(made);
    expect(writePlan(made).length).toBeLessThan(5000);
  }
}, 30_000); // thirty maps, and the computer may be busy

test('what is no map gives none, and what cannot be is left out', () => {
  for (const wrong of ['', 'x', '<b>', '2s', '1s', '1q', writePlan(emptyPlan('small', 2)).slice(0, -3), `1s${'v0000z'.repeat(2)}`]) expect(readPlan(wrong), wrong).toBeNull();
  const code = writePlan(emptyPlan('small', 2));
  // a lake over a village, and fish on land
  const [home] = emptyPlan('small', 2).villages as [{ x: number; z: number }];
  const at = (n: number) => Math.round((n + 64) * 10).toString(36).padStart(2, '0');
  expect(readPlan(`${code}w${at(home.x)}${at(home.z)}g`)!.items).toEqual([]);
  expect(readPlan(`${code}f${at(0)}${at(0)}4`)!.items).toEqual([]);
  expect(readPlan(`${code}9zzzzz`)).toBeNull();
});

test('with the same for all, everybody gets a turned copy', () => {
  const two = add(emptyPlan('small', 2), 'hill', -3, 20, 5, true);
  expect(two.items.map(({ x, z }) => [x, z])).toEqual([[-3, 20], [3, -20]]);
  const four = add(emptyPlan('medium', 4), 'gold', -5, 33, 1, true);
  expect(four.items.map(({ x, z }) => [x, z])).toEqual([[-5, 33], [5, -33], [5, 33], [-5, -33]]);
  // on the axis it is its own copy
  expect(add(emptyPlan('small', 2), 'hill', 0, 0, 5, true).items.length).toBe(1);
});

test('villages keep their room, and nothing lies under water', () => {
  const plan = emptyPlan('small', 2);
  const [home] = plan.villages as [{ x: number; z: number }];
  expect(typeof put(plan, { kind: 'water', x: home.x + 8, z: home.z, r: 3 }, false)).toBe('string');
  expect(typeof put(plan, { kind: 'fish', x: 0, z: 0, r: 1 }, false)).toBe('string');
  expect(typeof put(plan, { kind: 'gold', x: 31.5, z: 0, r: 1 }, false)).toBe('string');
  let lake = add(add(plan, 'gold', 0, 20), 'water', 0, 20, 4);
  expect(lake.items.map((i) => i.kind)).toEqual(['water']);
  expect(typeof put(lake, { kind: 'stone', x: 1, z: 20, r: 1 }, false)).toBe('string');
  lake = add(lake, 'fish', 0, 20);
  // who takes the water away takes the fish as well
  expect(erase(lake, { x: 3.5, z: 20 }, 1, false).items).toEqual([]);
  expect(add(lake, 'hill', 0, 22, 5).items.map((i) => i.kind)).toEqual(['hill']);
});

test('villages move, keep their distance, and clear the ground they come to', () => {
  const plan = add(emptyPlan('small', 2), 'water', -18, -18, 3);
  const moved = moveVillage(plan, 0, { x: -18, z: -14 }, true);
  expect(moved.villages).toEqual([{ x: -18, z: -14 }, { x: 18, z: 14 }]);
  expect(moved.items).toEqual([]);
  expect(moveVillage(plan, 1, { x: 18, z: 14 }, true).villages).toEqual(moved.villages);
  // not on top of each other, and not over the edge
  expect(moveVillage(plan, 0, { x: 2, z: 0 }, true)).toBe(plan);
  expect(moveVillage(plan, 0, { x: -40, z: -40 }, false).villages[0]).toEqual({ x: -20, z: -20 });
  for (const size of ['small', 'medium', 'large'] as const) for (const n of [2, 3, 4]) {
    expect(withVillages(emptyPlan(size, 2), n).villages.length).toBe(n);
    expect(readPlan(writePlan(withVillages(emptyPlan(size, 2), n)))).not.toBeNull();
  }
});

test('trees stand where the woods are, the same on both sides, and never too many', () => {
  let plan = add(emptyPlan('small', 2), 'wood', -20, 20, 5, true);
  const trees = treesOf(plan);
  expect(trees.length).toBeGreaterThan(50);
  expect(trees.every((t) => Math.min(Math.hypot(t.x + 20, t.z - 20), Math.hypot(t.x - 20, t.z + 20)) < 6)).toBe(true);
  for (const t of trees) expect(trees.some((o) => Math.hypot(o.x + t.x, o.z + t.z) < 1e-6)).toBe(true);
  plan = emptyPlan('large', 2);
  let refused = '';
  for (let x = -60; x <= 60 && !refused; x += 8) for (let z = -60; z <= 60 && !refused; z += 8) {
    const next = put(plan, { kind: 'wood', x, z, r: 8 }, false);
    if (typeof next === 'string') refused = next; else plan = next;
  }
  expect(refused).toMatch(/Wald/);
  expect(treesOf(plan).length).toBeLessThanOrEqual(MOST_TREES);
});

test('the same spot painted again and again stays one spot', () => {
  let plan = add(emptyPlan('small', 2), 'wood', 0, 20, 4);
  expect(put(plan, { kind: 'wood', x: 0.5, z: 20, r: 4 }, false)).toBe(plan);
  plan = add(plan, 'wood', 0, 20, 6);
  expect(plan.items.length).toBe(1);
});

test('says what a village lacks', () => {
  let plan = emptyPlan('small', 2);
  expect(warnings(plan).join()).toMatch(/Wald/);
  for (const [x, z] of [[-18, 20], [-6, 22]] as const) plan = add(plan, 'wood', x, z, 4, true);
  expect(warnings(plan)).toEqual([]);
  let sea = plan, wall = plan;
  for (let z = -32; z <= 32; z += 2) [sea, wall] = [add(sea, 'water', 0, z, 3), add(wall, 'rock', 0, z, 3)];
  expect(warnings(sea).join()).toMatch(/Schiffen/);
  expect(warnings(wall).join()).toMatch(/nicht erreichbar/);
});

test('as the game wants it', () => {
  const plan = randomPlan(3, 2, 'medium');
  const map = planMap(plan);
  expect(map.villages).toEqual(plan.villages);
  expect(fieldsOfPlan(plan)).toBe(96);
  expect(map.hills.every((h) => h.top < h.foot && h.height > 0)).toBe(true);
  expect(map.lakes.length + map.rocks.length + map.hills.length + map.mines.length).toBeGreaterThan(8);
  expect(villagesOf(writePlan(plan))).toBe(2);
});

/** From the north to the south at x = 0; `lean` 1 goes from corner to corner. */
const river = (plan: Plan, r: number, lean = 0): Plan => {
  let now = plan;
  for (let z = -32; z <= 32; z++) now = add(now, 'water', lean * z, z, r);
  return now;
};

test('a bridge finds its own way over a narrow river, whichever way it runs', () => {
  const plan = river(emptyPlan('small', 2), 1.5);
  const over = add(plan, 'bridge', 0.2, -20.1);
  expect(over.items.at(-1)).toMatchObject({ kind: 'bridge', x: 0, z: -20 });
  expect(spanOf(over.items.at(-1)!)).toMatchObject({ turned: false, long: 4.8 });
  expect(readPlan(writePlan(over))).toEqual(over);
  // in the very middle it is its own copy
  expect(add(plan, 'bridge', 0, 0, 1, true).items.filter((i) => i.kind === 'bridge').length).toBe(1);
  let flat = emptyPlan('small', 2);
  for (let x = -12; x <= 12; x++) flat = add(flat, 'water', x, 22, 1.75);
  expect(spanOf(add(flat, 'bridge', 0, 22).items.at(-1)!).turned).toBe(true);
  const slanting = add(river({ ...emptyPlan('small', 2), villages: [{ x: -18, z: 18 }, { x: 18, z: -18 }] }, 1.5, 1), 'bridge', 0, 0);
  expect(spanOf(slanting.items.at(-1)!).long).toBeGreaterThan(5.5);
  // too wide, or no river at all
  expect(put(add(emptyPlan('small', 2), 'water', 0, 20, 5), { kind: 'bridge', x: 0, z: 20, r: 1 }, false)).toMatch(/schmal/);
  expect(put(emptyPlan('small', 2), { kind: 'ford', x: 0, z: 20, r: 1 }, false)).toMatch(/schmal/);
  // who fills in the river has no bridge
  expect(erase(over, { x: 0, z: -20 }, 1.5, false).items.some((i) => i.kind === 'bridge')).toBe(false);
  expect(add(over, 'water', 2, -20, 4).items.some((i) => i.kind === 'bridge')).toBe(false);
});

test('over a bridge or a ford one gets to the other village', () => {
  let plan = river(emptyPlan('small', 2), 1.5);
  for (const [x, z] of [[-18, 20], [-8, 22]] as const) plan = add(plan, 'wood', x, z, 4, true);
  expect(warnings(plan).join()).toMatch(/Schiffen/);
  expect(warnings(add(plan, 'ford', 0, 14, 1, true))).toEqual([]);
});

test('animals stand on dry land, and only where they live', () => {
  const plan = add(add(emptyPlan('small', 2), 'boar', 0, 20), 'deer', 5, 24, 1, true);
  expect(plan.items.length).toBe(3);
  expect(withLand(plan, 'savanna').items.map((i) => i.kind)).toEqual(['deer', 'deer']);
  expect(put(withLand(plan, 'sand'), { kind: 'roe', x: -4, z: 22, r: 1 }, false)).toMatch(/lebt/);
  expect(add(plan, 'water', 0, 20, 3).items.map((i) => i.kind)).toEqual(['deer', 'deer', 'water']);
  for (const land of ['sand', 'savanna'] as const) for (const size of ['small', 'medium', 'large'] as const) {
    const dry = randomPlan(5, 2, size, land);
    expect(readPlan(writePlan(dry))).toEqual(dry);
  }
});

test('lakes and mountains are painted unevenly, each side has its own, and in the middle there is only one', () => {
  const paint = (kind: Kind, from: [number, number], to: [number, number], r: number) => {
    let plan = emptyPlan('small', 2);
    // as far from one to the next as the brush does it
    const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (r / 2));
    for (let i = 0; i <= steps; i++) {
      const next = dab(plan, { kind, x: from[0] + ((to[0] - from[0]) * i) / steps, z: from[1] + ((to[1] - from[1]) * i) / steps, r }, true);
      if (typeof next !== 'string') plan = next;
    }
    return plan;
  };
  const range = paint('rock', [-26, 20], [-10, 26], 3);
  const [west, east] = [range.items.filter((i) => i.x < 0), range.items.filter((i) => i.x > 0)];
  expect(west.length).toBeGreaterThan(5);
  expect(east.length).toBeGreaterThan(5);
  expect(new Set(west.map((i) => i.r)).size).toBeGreaterThan(3);
  expect(west.some((w) => east.some((e) => Math.hypot(e.x + w.x, e.z + w.z) < 0.05))).toBe(false);
  // no gap to slip through
  for (const side of [west, east]) for (const one of side) expect(side.some((o) => o !== one && Math.hypot(o.x - one.x, o.z - one.z) < o.r + one.r - 0.8)).toBe(true);
  const wall = paint('rock', [0, -31], [0, 31], 2);
  for (let z = -30; z <= 30; z += 0.25) expect(wall.items.some((i) => Math.abs(i.z - z) < i.r - 0.3), `${z}`).toBe(true);
  // about as much for one as for the other
  const area = (list: typeof west) => list.reduce((sum, i) => sum + i.r ** 2, 0);
  expect(area(west) / area(east)).toBeGreaterThan(0.6);
  expect(area(west) / area(east)).toBeLessThan(1.7);
  expect(paint('water', [0, -1], [0, 1], 3).items.every((i) => Math.hypot(i.x, i.z) < 4.5)).toBe(true);
  // narrow enough for a bridge
  const brook = paint('water', [0, -4], [0, 4], 1.5);
  expect(typeof put(brook, { kind: 'bridge', x: 0, z: 0, r: 1 }, false)).toBe('object');
});

test('areas have names of their own, stay inside, and come along in the address', () => {
  let plan = withZone(emptyPlan('small', 2), { x: 3, z: -4 }, 5);
  plan = withZone(plan, { x: 99, z: 0 }, 3);
  expect(plan.zones).toEqual([{ name: 'Gebiet 1', x: 3, z: -4, r: 5 }, { name: 'Gebiet 2', x: 32, z: 0, r: 3 }]);
  plan = nameZone(plan, 0, ' Förde „Süd“ ');
  expect(nameZone(plan, 1, 'Förde „Süd“')).toBe(plan);
  expect(nameZone(plan, 1, '  ')).toBe(plan);
  expect([zoneAt(plan, { x: 4, z: -4 }), zoneAt(plan, { x: -20, z: 0 })]).toEqual([0, -1]);
  const code = writePlan(plan);
  expect(code).toMatch(/^[a-z0-9]+\.[\w-]+$/);
  expect(readPlan(code)).toEqual(plan);
  expect(writePlan(readPlan(code)!)).toBe(code);
  // names that are missing, broken, or there twice get another one
  for (const bad of ['', '.', '.%%', '.AAAA', '.abc.def']) expect(readPlan(code.split('.')[0] + bad)!.zones.map((z) => z.name)).toEqual(['Gebiet 1', 'Gebiet 2']);
  expect(moveZone(plan, 0, { x: 0, z: 0 }).zones[0]).toMatchObject({ x: 0, z: 0, name: 'Förde „Süd“' });
  expect(resizeZone(plan, 1, 8).zones[1]!.r).toBe(8);
  expect(withoutZone(plan, 0).zones.map((z) => z.name)).toEqual(['Gebiet 2']);
  for (let i = 0; i < 30; i++) plan = withZone(plan, { x: i, z: 0 }, 3);
  expect(plan.zones).toHaveLength(12);
  expect(readPlan(writePlan(plan))).toEqual(plan);
});

test('animals to look at stand where they live, not too many of them, and the game does not know them', () => {
  let plan = withLand(emptyPlan('medium', 2), 'savanna');
  for (let i = 0; i < 12; i++) { const next = put(plan, { kind: 'elephant', x: -40 + i * 7, z: 38, r: 1 }, false); if (typeof next !== 'string') plan = next; }
  expect(plan.items.length).toBe(MOST_HERDS);
  plan = add(plan, 'giraffe', 0, 0);
  expect(put(plan, { kind: 'wolf', x: 4, z: -4, r: 1 }, false)).toMatch(/lebt/);
  expect(beastsOf(plan)).toEqual([]);
  expect(wildOf(plan).filter((w) => w.kind === 'elephant').length).toBe(2 * MOST_HERDS);
  expect(readPlan(writePlan(plan))).toEqual(plan);
  // somebody has written more into the address
  const code = writePlan(plan), one = code.slice(-6);
  expect(readPlan(code + one.repeat(20))!.items.filter((i) => i.kind === 'giraffe').length).toBe(MOST_HERDS);
  expect(withLand(plan, 'green').items).toEqual([]);
});
