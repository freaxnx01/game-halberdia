import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, TICKS_PER_SECOND } from './rules';
import { Sim, type Terrain } from './sim';

const S = SCALE;
/** A lake across the whole map, with a mountain behind it. */
const land: Terrain = { halfSize: 32 * S, circles: [], boxes: [], deposits: [], from: 4, water: [-28, -20, -12, -4, 4, 12, 20, 28].map((z) => ({ x: 8 * S, z: z * S, r: 6 * S })), rocks: [{ x: 20 * S, z: 0, r: 3 * S }] };
function field(terrain = land) {
  const sim = new Sim(terrain);
  sim.addBuilding('england', 'town_center', -24 * S, 0, 0);
  sim.addBuilding('france', 'town_center', 28 * S, 24 * S, 0);
  return { sim, wait: (seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); } };
}

test('an aeroplane flies over water and mountains in a straight line', () => {
  const { sim, wait } = field();
  const plane = sim.addUnit('england', 'monoplane', -10 * S, 0);
  sim.issue({ type: 'move', owner: 'england', units: [plane.id], targets: [[26 * S, 0]] });
  wait(1);
  const start = plane.x;
  wait(5);
  expect(Math.abs(plane.z)).toBeLessThan(S / 2);
  expect(plane.x - start).toBeGreaterThan(8 * S);
  wait(20);
  expect(plane.x).toBeGreaterThan(25 * S);
});

test('it looks behind a mountain, a scout does not', () => {
  const { sim, wait } = field();
  sim.addUnit('england', 'scout', 16 * S, 0);
  wait(2);
  expect(sim.sight.england.sees(24 * S, 0)).toBe(false);
  sim.addUnit('england', 'monoplane', 16 * S, 0);
  wait(2);
  expect(sim.sight.england.sees(24 * S, 0)).toBe(true);
});

test('only bullets and arrows reach what flies', () => {
  const { sim, wait } = field();
  const ship = sim.addUnit('england', 'airship', -10 * S, 0);
  const [rider, gunner] = [sim.addUnit('france', 'hussar', -9 * S, 0), sim.addUnit('france', 'fusilier', -12 * S, 0)];
  expect(sim.canAttack(rider, ship)).toBe(false);
  expect(sim.canAttack(sim.addUnit('france', 'mortar', 28 * S, 10 * S), ship)).toBe(false);
  expect(sim.canAttack(sim.addUnit('france', 'quickgun', 28 * S, 12 * S), ship)).toBe(true);
  sim.issue({ type: 'stop', owner: 'france', units: [gunner.id] });
  wait(8);
  expect(rider.foe).toBe(null);
  expect(ship.health).toBeLessThan(FIGHTERS.england.airship!.health);
});

test('the balloon goes along the ground and cannot cross the lake', () => {
  const { sim, wait } = field();
  const balloon = sim.addUnit('england', 'balloon', -8 * S, 0);
  sim.issue({ type: 'move', owner: 'england', units: [balloon.id], targets: [[24 * S, 8 * S]] });
  wait(60);
  expect(balloon.x).toBeLessThan(4 * S);
});

test('powder on the ground does nothing to those above', () => {
  const { sim, wait } = field();
  const plane = sim.addUnit('england', 'monoplane', -10 * S, 0);
  sim.addBuilding('england', 'pit', -10 * S, 0, 0);
  sim.addBuilding('france', 'stakes', -10 * S, S, 0);
  wait(5);
  expect(plane.health).toBe(FIGHTERS.england.monoplane!.health);
});

test('an airfield trains all three, and mends them when they come home', () => {
  const { sim, wait } = field();
  const home = sim.addBuilding('england', 'airfield', -16 * S, 10 * S, 0);
  Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000 });
  for (const kind of ['balloon', 'monoplane']) sim.issue({ type: 'train', owner: 'england', building: home.id, kind, count: 1 });
  wait(90);
  const [balloon, plane] = ['balloon', 'monoplane'].map((kind) => [...sim.units.values()].find((u) => u.kind === kind)!);
  expect([balloon!.kind, plane!.kind]).toEqual(['balloon', 'monoplane']);
  plane!.health = 60;
  wait(40);
  expect(plane!.health).toBeGreaterThan(60);
});

test('it explores by itself', () => {
  const { sim, wait } = field();
  const plane = sim.addUnit('england', 'monoplane', -20 * S, 0);
  wait(1);
  const before = sim.sight.england.unknown().length;
  sim.issue({ type: 'explore', owner: 'england', units: [plane.id] });
  wait(50);
  expect(sim.sight.england.unknown().length).toBeLessThan(before * 0.55);
});

test('an aeroplane drops bombs when told to, also on an armoured car, but starts nothing by itself', () => {
  const { sim, wait } = field();
  const plane = sim.addUnit('england', 'monoplane', -14 * S, 0);
  const car = sim.addUnit('france', 'ambulance', -13 * S, 0);
  wait(10);
  expect(car.health).toBe(FIGHTERS.france.ambulance!.health);
  const tank = sim.addUnit('france', 'howitzer', -10 * S, 0);
  sim.issue({ type: 'attack', owner: 'england', units: [plane.id], target: tank.id });
  wait(12);
  expect(tank.health).toBeLessThan(FIGHTERS.france.howitzer!.health);
  expect(sim.canAttack(plane, sim.addUnit('france', 'armoured_car', 28 * S, 10 * S))).toBe(true);
  expect(sim.canAttack(plane, sim.addUnit('france', 'airship', 28 * S, 12 * S))).toBe(false);
});
