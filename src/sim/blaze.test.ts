import { describe, expect, test } from 'vitest';
import { BLAZE, healthOfType, SCALE, type BuildingType, type Civ } from './rules';
import type { Hill } from './heights';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const build = (sim: Sim, type: BuildingType, x: number, z = 0, owner: Civ = 'england') => sim.addBuilding(owner, type, at(x), at(z), 0);

describe('a burning building', () => {
  test('suffers, but a single fire does not bring down a sound house', () => {
    const sim = new Sim(empty);
    const house = build(sim, 'house', 0);
    sim.kindle(house);
    expect(sim.takeEvents()).toContainEqual({ type: 'aflame', owner: 'england', building: house.id });
    run(sim, BLAZE.seconds + 2);
    expect(house.blaze).toBeUndefined();
    expect(house.damage).toBeGreaterThan(healthOfType('england', 'house') / 3);
    expect(house.damage).toBeLessThan((healthOfType('england', 'house') * 3) / 4);
    const { damage } = house;
    sim.kindle(house); // nothing left to burn before it is mended
    run(sim, 5);
    expect(house.damage).toBe(damage);
  });

  test('sets its neighbour on fire, but not one further away and nothing of stone', () => {
    const sim = new Sim(empty);
    const [house, next, far, tower] = [build(sim, 'house', 0), build(sim, 'house', 2.5), build(sim, 'house', 8), build(sim, 'tower', 0, 2.5)];
    sim.kindle(house);
    run(sim, BLAZE.spread - 1);
    expect(next.blaze).toBeUndefined();
    run(sim, 2);
    expect([next, far, tower].map((b) => b.blaze !== undefined)).toEqual([true, false, false]);
  });

  test('is put out by citizens who have nothing else to do nearby, and mended', () => {
    const sim = new Sim(empty);
    const house = build(sim, 'house', 0);
    const [near, away, busy] = [sim.addUnit('england', 'citizen', at(3), 0), sim.addUnit('england', 'citizen', at(20), 0), sim.addUnit('england', 'citizen', at(3), at(2))];
    sim.issue({ type: 'move', owner: 'england', units: [busy.id], targets: [[at(-20), at(6)]] });
    run(sim, 1);
    sim.kindle(house);
    run(sim, 2);
    expect([near, away, busy].map((u) => u.jobs)).toEqual([[house.id], [], []]);
    run(sim, 20);
    expect(house.blaze).toBeUndefined();
    run(sim, 30);
    expect([house.damage, near.state]).toEqual([0, 'idle']);
    sim.kindle(house); // good as new, so it can burn again
    expect(house.blaze).toBeDefined();
  });

  test('burns less long in winter', () => {
    const [summer, winter] = [new Sim(empty), new Sim({ ...empty, winter: true })].map((sim) => {
      const house = build(sim, 'house', 0);
      sim.kindle(house);
      run(sim, BLAZE.seconds + 1);
      return house.damage;
    });
    expect(winter).toBeLessThan(summer! * 0.8);
  });
});

describe('what sets fire to a building', () => {
  test('a burning trench beside it', () => {
    const sim = new Sim(empty);
    const [house, trench] = [build(sim, 'house', 0), build(sim, 'trench', 1.5)];
    sim.ignite(trench);
    run(sim, 2);
    expect(house.blaze).toBeDefined();
  });

  test('a burning ball', () => {
    const hill: Hill = { x: 0, z: 0, top: at(1.5), r: at(6), height: at(1.5) };
    const sim = new Sim({ ...empty, hills: [hill] });
    const house = build(sim, 'house', 9, 0, 'france');
    const ball = build(sim, 'fireball', 2);
    sim.issue({ type: 'roll', owner: 'england', building: ball.id, x: house.x, z: house.z });
    run(sim, 6);
    expect(house.blaze).toBeDefined();
  });

  test('Vikings when it is half lost, other soldiers not', () => {
    const burnt = (['vikings', 'saxons'] as const).map((civ) => {
      const sim = new Sim(empty);
      const house = build(sim, 'house', 0, 0, 'irish');
      house.damage = Math.floor(healthOfType('irish', 'house') / 2);
      const man = sim.addUnit(civ, 'infantry', at(1.6), 0);
      sim.issue({ type: 'attack', owner: civ, units: [man.id], target: house.id });
      run(sim, 6);
      return house.blaze !== undefined;
    });
    expect(burnt).toEqual([true, false]);
  });

  test('gunpowder, and a burning house sets off the kegs beside it', () => {
    const sim = new Sim(empty);
    const [house, keg] = [build(sim, 'house', 0), build(sim, 'powder', 1.5)];
    sim.kindle(house);
    run(sim, BLAZE.spread + 2);
    expect(sim.buildings.has(keg.id)).toBe(false);
    const hall = build(sim, 'barracks', 10);
    const other = build(sim, 'powder', 12);
    sim.ignite(other);
    run(sim, 2);
    expect(hall.blaze).toBeDefined();
  });
});

describe('a field on fire', () => {
  const field = (sim: Sim, x = 0, z = 0) => build(sim, 'farm', x, z);

  test('is lost when nobody helps, and lights the next field, but no house', () => {
    const sim = new Sim(empty);
    const [first, second, house] = [field(sim), field(sim, 2), build(sim, 'house', -2.5)];
    sim.kindle(first);
    run(sim, BLAZE.spread + 1);
    expect(second.blaze).toBeDefined();
    run(sim, 60);
    expect([first, second].some((b) => sim.buildings.has(b.id))).toBe(false);
    expect(house.damage).toBe(0);
  });

  test('is put out by whoever works on it, who goes on with the harvest later', () => {
    const sim = new Sim(empty);
    build(sim, 'town_center', 6);
    const land = field(sim);
    const farmer = sim.addUnit('england', 'citizen', 0, 0);
    const corn = [...sim.deposits.values()].find((d) => d.farm === land.id)!;
    sim.issue({ type: 'gather', owner: 'england', units: [farmer.id], deposit: corn.id });
    run(sim, 5);
    sim.kindle(land);
    run(sim, 2);
    expect(farmer.jobs).toEqual([land.id]);
    run(sim, 60);
    expect([sim.buildings.has(land.id), land.blaze, land.damage]).toEqual([true, undefined, 0]);
    expect(farmer.gather).toBe(corn.id);
  });

  test('is lit by soldiers with swords, but not in the snow', () => {
    for (const winter of [false, true]) {
      const sim = new Sim({ ...empty, winter });
      const land = field(sim);
      const soldier = sim.addUnit('france', 'infantry', at(2), 0);
      sim.issue({ type: 'attack', owner: 'france', units: [soldier.id], target: land.id });
      let burnt = false;
      for (let i = 0; i < 300; i++) { sim.tick(); burnt ||= !!land.blaze; }
      expect(burnt).toBe(!winter);
      if (!winter) expect(soldier.foe).toBeNull();
    }
  });
});
