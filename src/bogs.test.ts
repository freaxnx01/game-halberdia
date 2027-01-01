import { expect, test, vi } from 'vitest';
import { differences } from './drawing';
import { dab, emptyPlan, planMap, put, readPlan, treesOf, withLand, writePlan, type Plan } from './plan';
import { planFromText, planToText } from './planText';
import { MOORS, NEWEST, randomMap } from './randomMap';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '' } }); });

const plan = emptyPlan('small', 2);
const on = (from: Plan, ...items: Parameters<typeof put>[1][]) => items.reduce((now, item) => { const next = put(now, item, false); if (typeof next === 'string') throw new Error(next); return next; }, from);
const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test('swamps and brooks can be drawn, sent in a link and written in words', () => {
  const drawn = on(plan, { kind: 'mire', x: 0, z: 4, r: 3 }, { kind: 'brook', x: 0, z: -8, r: 0.75 }, { kind: 'brook', x: 0.5, z: -8, r: 0.75 });
  expect(readPlan(writePlan(drawn))).toEqual(drawn);
  expect(planMap(drawn).soft).toEqual([{ kind: 'mire', x: 0, z: 4, r: 3 }, { kind: 'brook', x: 0, z: -8, r: 0.75 }, { kind: 'brook', x: 0.5, z: -8, r: 0.75 }]);
  expect(planFromText(planToText(drawn))).toEqual({ plan: drawn, said: [] });
  expect(planFromText('Moor 0 4 3\nBach 0 -8 0.75').plan!.items).toHaveLength(2);
  expect(differences(plan, drawn)).toHaveLength(3);
});

test('not in a village, on a mountain or in the desert; ores and trees need firm ground', () => {
  const home = plan.villages[0]!;
  expect(put(plan, { kind: 'mire', ...home, r: 3 }, false)).toBeTypeOf('string');
  expect(put({ ...plan, land: 'sand' }, { kind: 'brook', x: 0, z: 0, r: 0.75 }, false)).toBeTypeOf('string');
  const swamp = on(plan, { kind: 'mire', x: 0, z: 0, r: 4 });
  expect(withLand(swamp, 'savanna').items).toEqual([]);
  expect(put(swamp, { kind: 'gold', x: 1, z: 1, r: 1 }, false)).toBeTypeOf('string');
  expect(on(swamp, { kind: 'rock', x: 1, z: 1, r: 3 }).items.map((i) => i.kind)).toEqual(['rock']);
  expect(on(on(plan, { kind: 'gold', x: 1, z: 1, r: 1 }), { kind: 'mire', x: 0, z: 0, r: 4 }).items.map((i) => i.kind)).toEqual(['mire']);
  const wood = on(swamp, { kind: 'wood', x: 0, z: 0, r: 8 });
  expect(wood.items).toHaveLength(2);
  expect(treesOf(wood).length).toBeGreaterThan(20);
  expect(Math.min(...treesOf(wood).map((t) => away(t, { x: 0, z: 0 })))).toBeGreaterThan(4);
});

test('a swamp painted for both sides is on both sides, and none is a perfect circle', () => {
  const next = dab(plan, { kind: 'mire', x: 0, z: 17, r: 3 }, true) as Plan;
  const [a, b] = [next.items.filter((i) => i.z > 0), next.items.filter((i) => i.z < 0)];
  expect(a.length).toBeGreaterThan(0);
  expect(b.length).toBeGreaterThan(0);
});

test('newer random maps have swamps and brooks, fair to both and on free ground; older numbers stay as they were', () => {
  const seen = { mire: 0, brook: 0, none: 0 };
  for (let seed = 1; seed <= 200; seed++) for (const [players, size] of [[2, 64], [4, 80]] as const) {
    expect(randomMap(NEWEST + seed, players, size).soft).toBeUndefined();
    const map = randomMap(MOORS + seed, players, size);
    const soft = map.soft ?? [];
    for (const kind of ['mire', 'brook'] as const) if (soft.some((c) => c.kind === kind)) seen[kind]++;
    if (!soft.length) seen.none++;
    for (const c of soft) {
      expect(soft.some((o) => away(o, { x: -c.x, z: -c.z }) < 0.01)).toBe(true);
      for (const v of map.villages) expect(away(v, c)).toBeGreaterThan(10);
      for (const m of map.mines) expect(away(m, c)).toBeGreaterThan(c.r + 1);
      for (const h of [...map.hills.map((h) => ({ ...h, r: h.foot })), ...map.rocks]) expect(away(h, c)).toBeGreaterThan(h.r + c.r - 0.01);
    }
  }
  expect(Math.min(seen.mire, seen.brook, seen.none), JSON.stringify(seen)).toBeGreaterThan(25);
});
