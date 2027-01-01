import { expect, test } from 'vitest';
import { arrayed, BattleOrders, MOST_ORDERS, roleOf, USUAL, type Fighter, type Role } from './battleOrder';

const men = (role: Role | null, count: number): Fighter[] => Array.from({ length: count }, (_, i) => ({ role, x: i * 0.1, z: 5, gap: role === 'horse' ? 0.8 : 0.5 }));
// drawn from the left to the right wing they look to -z
const [left, right] = [{ x: 0, z: 0 }, { x: 10, z: 0 }];
const depth = (p: { z: number }) => Math.abs(p.z);

test('the classic one: melee in front, archers behind, riders beside them on both sides', () => {
  const troop = [...men('shot', 6), ...men('foot', 8), ...men('horse', 6), ...men(null, 2)];
  const places = arrayed(USUAL[0]!, troop, left, right);
  const of = (role: Role | null) => places.filter((_, i) => troop[i]!.role === role);
  expect(places).toHaveLength(troop.length);
  expect(Math.max(...of('foot').map(depth))).toBeLessThan(Math.min(...of('shot').map(depth)));
  expect(Math.max(...of('shot').map(depth))).toBeLessThan(Math.min(...of(null).map(depth)));
  const inside = [...of('foot'), ...of('shot')].map((p) => p.x);
  expect(of('horse').filter((p) => p.x < Math.min(...inside))).toHaveLength(3);
  expect(of('horse').filter((p) => p.x > Math.max(...inside))).toHaveLength(3);
  // nobody stands in somebody else
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.35);
});

test('riders alone simply make a line', () => {
  const places = arrayed(USUAL[0]!, men('horse', 5), left, right);
  expect(new Set(places.map((p) => Math.round(depth(p) * 100))).size).toBe(1);
});

test('who is what', () => {
  const plain = { kind: 'infantry', mounted: false, engine: false, hero: false, peaceful: false, range: 0.6, weapon: 'sword' };
  expect([roleOf(plain), roleOf({ ...plain, weapon: 'pike' }), roleOf({ ...plain, range: 5 }), roleOf({ ...plain, range: 5, mounted: true }), roleOf({ ...plain, engine: true }), roleOf({ ...plain, hero: true, mounted: true }), roleOf({ ...plain, peaceful: true })])
    .toEqual(['foot', 'pike', 'shot', 'horse', 'engine', 'hero', null]);
});

test('changing a usual one makes an own one, which is kept, renamed and removed', () => {
  const kept = new Map<string, string>();
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  const orders = new BattleOrders(store);
  expect(orders.set('horse', 'back')).toBe(true);
  orders.rename('  Zange ');
  orders.setAlways(true);
  expect(USUAL[0]!.posts.horse).toBe('wings');
  const again = new BattleOrders(store);
  expect([again.now.name, again.now.posts.horse, again.always]).toEqual(['Zange', 'back', true]);
  again.remove();
  expect([again.now.name, again.own.length]).toEqual(['Klassisch', 0]);
  for (let i = 0; i <= MOST_ORDERS; i++) { again.choose(0); again.set('foot', 'back'); }
  expect(again.own).toHaveLength(MOST_ORDERS);
  kept.set('rts.array', '{"own":[{"name":"<b>","posts":{}}],"chosen":9}');
  expect(new BattleOrders(store).now.name).toBe('Klassisch');
});
