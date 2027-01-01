import { beforeEach, expect, test } from 'vitest';
import { BUILDINGS, canStandAskew, groundOf, isMovable, isTurn, SCALE, turnedBy } from './rules';
import { Sim, type SimBuilding } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let barracks: SimBuilding;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const move = (x: number, z: number, turns = 0, building = barracks.id) => sim.issue({ type: 'relocate', owner: 'england', building, x: at(x), z: at(z), turns });
const only = () => [...sim.buildings.values()].filter((b) => b.type === 'barracks');
beforeEach(() => {
  sim = new Sim({ halfSize: at(40), circles: [], boxes: [], deposits: [] });
  sim.addBuilding('england', 'town_center', at(-10), 0, 0);
  barracks = sim.addBuilding('england', 'barracks', 0, 0, 0);
  sim.addUnit('england', 'citizen', at(4), at(4));
});

test('it is taken down and built again elsewhere, for nothing and in half the time', () => {
  const before = { ...sim.stock.england };
  barracks.queue = ['archer'];
  move(10, 5, 1);
  run(1);
  expect(only()).toMatchObject([{ x: at(10), z: at(5), turns: 1, done: false, queue: ['archer'] }]);
  expect(only()[0]!.needed * 2).toBe(barracks.needed);
  run(BUILDINGS.england.barracks.seconds);
  expect(only()[0]!.done).toBe(true);
  expect(sim.stock.england).toEqual(before);
});

test('it may overlap its own old place, but nothing else', () => {
  expect(sim.canPlace('england', 'barracks', at(1), 0, 0)).toBe(false);
  expect(sim.canPlace('england', 'barracks', at(1), 0, 0, barracks.id)).toBe(true);
  move(-10, 0);
  run(1);
  expect(only()).toEqual([barracks]);
});

test('giving up afterwards brings no more than tearing down', () => {
  const { wood } = sim.stock.england;
  for (const u of sim.units.values()) sim.units.delete(u.id);
  move(10, 5);
  run(1);
  sim.issue({ type: 'cancel', owner: 'england', building: only()[0]!.id });
  run(1);
  expect(sim.stock.england.wood - wood).toBe(Math.floor(BUILDINGS.england.barracks.cost.wood! / 2));
});

test('not while it burns, and neither walls nor wonders', () => {
  barracks.blaze = 1e6;
  move(10, 5);
  run(1);
  expect(only()[0]!.x).toBe(0);
  expect((['wall', 'gate', 'wonder', 'bridge'] as const).some(isMovable)).toBe(false);
});

test('any angle in steps of 15 degrees, but only for houses and their like', () => {
  const [w, d] = groundOf([4, 3], 0.5);
  expect(w).toBe(d);
  const all = Array.from({ length: 24 }, (_, i) => turnedBy(0, i));
  expect(all.every(isTurn)).toBe(true);
  expect([turnedBy(all.at(-1)!, 1), turnedBy(1, 3), isTurn(0.4), isTurn(4)]).toEqual([0, 1.5, false, false]);
  // a quarter turn swaps the sides
  for (const t of all) expect(groundOf([4, 3], t)).toEqual([...groundOf([4, 3], turnedBy(t, 6))].reverse());
  expect(groundOf([4, 3], 1)).toEqual([at(1.5), at(2)]);
  expect([canStandAskew('house'), canStandAskew('wall'), canStandAskew('dock')]).toEqual([true, false, false]);
  expect([sim.canPlace('england', 'house', at(10), at(10), 0.5), sim.canPlace('england', 'farm', at(10), at(10), 0.5)]).toEqual([true, false]);
});
