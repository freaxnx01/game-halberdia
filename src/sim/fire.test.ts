import { describe, expect, test } from 'vitest';
import { BUILDINGS, FIRE, SCALE, type Civ } from './rules';
import type { Hill } from './heights';
import { Sim, type SimBuilding, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const hill: Hill = { x: 0, z: 0, top: at(1.5), r: at(6), height: at(1.5) };
const hilly: Terrain = { ...empty, hills: [hill] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const attack = (sim: Sim, unit: SimUnit, target: number) => sim.issue({ type: 'attack', owner: unit.owner, units: [unit.id], target });
const trenches = (sim: Sim, count: number, x = 0): SimBuilding[] => Array.from({ length: count }, (_, i) => sim.addBuilding('england', 'trench', at(x), at(i), 0));

describe('a trench', () => {
  test('is dug in a line and one can walk through it', () => {
    const sim = new Sim(empty);
    const citizen = add(sim, 'england', 'citizen', -2);
    const wood = sim.stock.england.wood;
    sim.issue({ type: 'wall', piece: 'trench', owner: 'england', units: [citizen.id], cells: [[0, 0], [0, at(1)]], queue: false });
    run(sim, 60);
    const dug = [...sim.buildings.values()];
    expect(dug.map((b) => [b.type, b.done])).toEqual([['trench', true], ['trench', true]]);
    expect(sim.stock.england.wood).toBe(wood - 2 * BUILDINGS.england.trench.cost.wood!);
    sim.issue({ type: 'kill', owner: 'england', units: [citizen.id] }); // or he would be attacked
    const walker = add(sim, 'france', 'infantry', -3);
    sim.issue({ type: 'move', owner: 'france', units: [walker.id], targets: [[at(3), 0]] });
    run(sim, 1);
    expect(walker.path).toHaveLength(1); // straight on
    run(sim, 12);
    expect(walker.x).toBe(at(3));
    expect(walker.health).toBe(350);
  });

  test('is lit by an own archer, burns along the line and then has to be filled again', () => {
    const sim = new Sim(empty);
    const line = trenches(sim, 4);
    const archer = add(sim, 'england', 'archer', -5);
    attack(sim, archer, line[0]!.id);
    run(sim, 3);
    expect(line[0]!.burning).toBeGreaterThan(sim.time);
    run(sim, 3);
    expect(line.every((b) => b.burning)).toBe(true);
    expect(archer.state).toBe('idle'); // one arrow is enough
    run(sim, FIRE.seconds + 1);
    expect(line.map((b) => [b.done, b.burning ?? null])).toEqual(line.map(() => [false, null]));
    const wood = sim.stock.england.wood;
    sim.issue({ type: 'cancel', owner: 'england', building: line[0]!.id });
    run(sim, 1);
    expect(sim.stock.england.wood).toBe(wood); // it has been used
    const citizen = add(sim, 'england', 'citizen', -2, 1);
    sim.issue({ type: 'construct', owner: 'england', units: [citizen.id], building: line[1]!.id, queue: false });
    run(sim, 40);
    expect(line[1]!.done).toBe(true);
  });

  test('cannot be lit by swords or by citizens', () => {
    for (const kind of ['infantry', 'citizen', 'gunner']) {
      const sim = new Sim(empty);
      const [trench] = trenches(sim, 1);
      const unit = add(sim, 'england', kind, -2);
      attack(sim, unit, trench!.id);
      run(sim, 10);
      expect(trench!.burning ?? null).toBeNull();
      expect(trench!.damage).toBe(0);
    }
  });

  test('the enemy can light it too', () => {
    const sim = new Sim(empty);
    const [trench] = trenches(sim, 1);
    attack(sim, add(sim, 'france', 'archer', -4), trench!.id);
    run(sim, 3);
    expect(trench!.burning).toBeTruthy();
  });

  test('burns everybody inside, whoever owns it, and nobody beside it', () => {
    const sim = new Sim(empty);
    const [trench] = trenches(sim, 1);
    sim.ignite(trench!);
    const inside = [add(sim, 'france', 'cavalry', 0), add(sim, 'england', 'cavalry', 0.2)];
    const beside = add(sim, 'france', 'cavalry', 0, 1.5);
    const full = [...inside, beside].map((u) => u.health);
    for (const u of [...inside, beside]) u.hold = true;
    run(sim, 2);
    inside.forEach((u, i) => expect(u.health).toBeLessThan(full[i]! - 50));
    expect(beside.health).toBe(full[2]);
  });

  test('who is idle steps out of it', () => {
    const sim = new Sim(empty);
    const [trench] = trenches(sim, 1);
    const unit = add(sim, 'england', 'infantry', 0.1);
    sim.ignite(trench!);
    run(sim, 4);
    expect(Math.abs(unit.x) > at(0.5) || Math.abs(unit.z) > at(0.5)).toBe(true);
    expect(unit.health).toBeGreaterThan(0);
  });
});

describe('a burning ball', () => {
  const roll = (sim: Sim, ball: SimBuilding, x: number, z: number) => sim.issue({ type: 'roll', owner: ball.owner, building: ball.id, x: at(x), z: at(z) });

  test('can only stand high up', () => {
    const sim = new Sim(hilly);
    expect(sim.canPlace('england', 'fireball', 0, 0, 0)).toBe(true);
    expect(sim.canPlace('england', 'fireball', at(10), 0, 0)).toBe(false);
  });

  test('rolls down towards the click, hits who is in the way and burns out', () => {
    const sim = new Sim(hilly);
    const ball = sim.addBuilding('england', 'fireball', at(1), 0, 0);
    const hit = add(sim, 'france', 'infantry', 7);
    const safe = add(sim, 'france', 'infantry', 7, 3);
    for (const u of [hit, safe]) u.hold = true;
    roll(sim, ball, 9, 0);
    sim.tick();
    expect(sim.buildings.has(ball.id)).toBe(false);
    expect(sim.rollers).toHaveLength(1);
    let fastest = 0;
    for (let i = 0; i < 200 && sim.rollers.length; i++) {
      fastest = Math.max(fastest, sim.rollers[0]!.speed);
      sim.tick();
    }
    expect(sim.rollers).toHaveLength(0);
    expect(fastest).toBeGreaterThan(at(0.2)); // more than two map units per second
    expect(hit.health).toBeLessThanOrEqual(350 - FIRE.ball);
    expect(safe.health).toBe(350);
    expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'burst' }));
  });

  test('does not roll uphill', () => {
    const sim = new Sim(hilly);
    const ball = sim.addBuilding('england', 'fireball', at(3), 0, 0);
    roll(sim, ball, -9, 0);
    sim.tick();
    expect(sim.rollers).toHaveLength(0);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'uphill' });
    expect(sim.buildings.has(ball.id)).toBe(true);
  });

  test('lights trenches on its way and stops at a wall', () => {
    const sim = new Sim(hilly);
    const ball = sim.addBuilding('england', 'fireball', at(1), 0, 0);
    const [trench] = trenches(sim, 1, 7);
    const wall = sim.addBuilding('france', 'wall', at(9), 0, 0);
    roll(sim, ball, 12, 0);
    run(sim, 10);
    expect(trench!.burning).toBeTruthy();
    expect(wall.damage).toBe(FIRE.wall);
    expect(sim.rollers).toHaveLength(0);
  });

  test('does not slip through the joint between two pieces of a wall', () => {
    const sim = new Sim(hilly);
    const ball = sim.addBuilding('england', 'fireball', at(1), at(0.5), 0);
    for (const z of [0, 1]) sim.addBuilding('france', 'wall', at(9), at(z), 0);
    roll(sim, ball, 12, 0.5);
    let furthest = 0;
    for (let i = 0; i < 100; i++) {
      sim.tick();
      furthest = Math.max(furthest, sim.rollers[0]?.x ?? 0);
    }
    expect(furthest).toBeGreaterThan(at(7));
    expect(furthest).toBeLessThan(at(9.5));
  });

  test('goes on alike after saving', () => {
    const sim = new Sim(hilly);
    const ball = sim.addBuilding('england', 'fireball', at(1), 0, 0);
    const [trench] = trenches(sim, 2, 7);
    sim.ignite(trench!);
    roll(sim, ball, 12, 0);
    run(sim, 1);
    const other = Sim.restore(hilly, JSON.parse(JSON.stringify(sim.save())));
    for (const s of [sim, other]) run(s, 5);
    expect(other.checksum()).toBe(sim.checksum());
  });
});

test('a side that only has trenches and balls left is beaten', () => {
  const sim = new Sim(hilly);
  trenches(sim, 1, 8);
  sim.addBuilding('england', 'fireball', 0, 0, 0);
  expect(sim.isBeaten('england')).toBe(true);
});

test('one can see beforehand how far a burning ball rolls, and it stops right there', () => {
  const sim = new Sim(hilly);
  sim.put('england', 'fireball', at(4), 0, 0);
  const ball = [...sim.buildings.values()][0]!;
  expect(sim.rollsTo(ball, at(-9), 0)).toBeNull();
  const sum = sim.checksum();
  const end = sim.rollsTo(ball, at(12), 0)!;
  expect(sim.checksum()).toBe(sum);
  expect(end.x).toBeGreaterThan(at(5));
  sim.issue({ type: 'roll', owner: 'england', building: ball.id, x: at(12), z: 0 });
  sim.tick();
  let last = sim.rollers[0]!;
  for (let i = 0; i < 600 && sim.rollers.length; i++) { last = sim.rollers[0]!; sim.tick(); }
  expect(sim.rollers).toHaveLength(0);
  expect({ x: last.x, z: last.z }).toEqual(end);
});
