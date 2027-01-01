import { expect, test } from 'vitest';
import type { Hill } from './heights';
import { SCALE, TRIP, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const hill: Hill = { x: 0, z: 0, top: at(1.5), r: at(6), height: at(1.5) };
const hilly: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [], hills: [hill] };

function scene(many: number) {
  const sim = new Sim(hilly);
  const ball = sim.addBuilding('england', 'fireball', at(1), 0, 0);
  sim.issue({ type: 'trip', owner: 'england', building: ball.id, many });
  const stand = (owner: Civ, count: number, x: number, z = 0) => Array.from({ length: count }, (_, i) => { const u = sim.addUnit(owner, 'infantry', at(x + (i % 3) * 0.7), at(z + Math.floor(i / 3) * 0.7)); u.hold = true; return u; });
  const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
  return { sim, ball, stand, run, waits: () => sim.buildings.has(ball.id) };
}

test('a watched ball rolls by itself once enough enemies are in its way', () => {
  const { sim, stand, run, waits } = scene(5);
  const first = stand('france', 3, 6);
  run(4);
  expect(waits()).toBe(true);
  stand('france', 3, 6, 0.8);
  run(8);
  expect(waits()).toBe(false);
  expect(first.some((u) => u.health < 350)).toBe(true);
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'tripped', owner: 'england' }));
});

test('nobody told it to: it stays; and it can be told to stay again', () => {
  const { sim, ball, stand, run, waits } = scene(0);
  stand('france', 6, 6);
  run(4);
  expect(ball.trip).toBeUndefined();
  expect(waits()).toBe(true);
  sim.issue({ type: 'trip', owner: 'france', building: ball.id, many: 1 });
  run(2);
  expect(waits()).toBe(true); // not theirs
});

test('waits while own people stand in the way', () => {
  const { sim, stand, run, waits } = scene(3);
  stand('france', 3, 7);
  const own = [-0.6, 0, 0.6].map((z) => { const u = sim.addUnit('england', 'infantry', at(4), at(z)); u.hold = true; u.health = 30_000; return u; });
  run(1);
  expect(waits()).toBe(true);
  for (const u of own) sim.units.delete(u.id);
  run(2);
  expect(waits()).toBe(false);
});

test('meets a troop that walks past, not the place where it was', () => {
  const { sim, stand, run, waits } = scene(4);
  const men = stand('france', 6, 7, -9);
  for (const u of men) u.hold = false;
  sim.issue({ type: 'move', owner: 'france', units: men.map((u) => u.id), targets: men.map((u) => [u.x, u.z + at(18)] as [number, number]) });
  run(25);
  expect(waits()).toBe(false);
  expect(men.some((u) => u.health < 350)).toBe(true);
});

test('its guard sees as far as it needs, and it is kept in a saved game', () => {
  const { sim, ball, run } = scene(5);
  run(2);
  expect(sim.sight.england.sees(at(1 + TRIP.sight - 1), 0)).toBe(true);
  const again = Sim.restore(hilly, sim.save());
  expect(again.buildings.get(ball.id)!.trip).toBe(5);
  expect(again.checksum()).toBe(sim.checksum());
});

const flat: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
function guarded(type: 'powder' | 'trench', many: number, tiles = 1) {
  const sim = new Sim(flat);
  const traps = Array.from({ length: tiles }, (_, i) => sim.addBuilding('england', type, 0, at(i), 0));
  sim.issue({ type: 'trip', owner: 'england', building: traps[0]!.id, many });
  const stand = (owner: Civ, x: number, z: number) => { const u = sim.addUnit(owner, 'infantry', at(x), at(z)); u.hold = true; return u; };
  const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
  return { sim, traps, stand, run };
}

test('a watched keg goes off once enough enemies stand around it, but not with own people there', () => {
  const { sim, traps: [keg], stand, run } = guarded('powder', 3);
  stand('france', 1.5, 0); stand('france', 1.5, 1);
  run(2);
  expect(sim.buildings.has(keg!.id)).toBe(true);
  const friend = stand('england', -2, 0);
  friend.health = 30_000;
  const third = stand('france', 1.5, -1);
  run(1);
  expect(sim.buildings.has(keg!.id)).toBe(true);
  sim.units.delete(friend.id);
  run(2);
  expect(sim.buildings.has(keg!.id)).toBe(false);
  expect(third.health).toBeLessThan(350);
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'tripped', what: 'powder' }));
});

test('a watched trench counts along the whole line, burns, and is on watch again once filled', () => {
  const { sim, traps, stand, run } = guarded('trench', 3, 6);
  run(1);
  expect(traps.map((b) => b.trip)).toEqual([3, 3, 3, 3, 3, 3]);
  stand('france', 0, 0); stand('france', 0, 2);
  run(1);
  expect(traps.some((b) => b.burning)).toBe(false);
  stand('france', 0, 5);
  run(1);
  expect(traps.some((b) => b.burning)).toBe(true);
  expect(sim.takeEvents().filter((e) => e.type === 'tripped')).toHaveLength(1);
  run(25);
  expect(traps.map((b) => [b.done, b.trip])).toEqual(traps.map(() => [false, 3]));
});

test('only the line that was chosen is watched', () => {
  const { sim, run } = guarded('trench', 3, 2);
  const other = sim.addBuilding('england', 'trench', at(8), 0, 0);
  run(1);
  expect(other.trip).toBeUndefined();
});
