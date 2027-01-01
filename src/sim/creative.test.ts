import { beforeEach, describe, expect, test } from 'vitest';
import { POPULATION_MAX, SCALE } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [], water: [{ x: at(10), z: 0, r: at(4) }], rocks: [{ x: at(-10), z: 0, r: at(3) }] };
let sim: Sim;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const tree = (x: number, z: number) => sim.plant('oak', 'wood', at(x), at(z), at(0.35));

beforeEach(() => {
  sim = new Sim(land);
  sim.gifts = true;
});

describe('everything for nothing', () => {
  test('building and training cost nothing, and there is room for everybody', () => {
    Object.assign(sim.stock.england, { food: 0, wood: 0, gold: 0, stone: 0 });
    const citizen = sim.addUnit('england', 'citizen', 0, 0);
    sim.issue({ type: 'place', owner: 'england', building: 'house', x: at(2), z: 0, turns: 0, units: [citizen.id], queue: false });
    const hall = sim.addBuilding('england', 'town_center', 0, at(-4), 0);
    sim.issue({ type: 'train', owner: 'england', building: hall.id, kind: 'citizen', count: 1 });
    run(1);
    expect([...sim.buildings.values()].map((b) => b.type)).toContain('house');
    expect(hall.queue).toEqual(['citizen']);
    expect(sim.stock.england).toMatchObject({ food: 0, wood: 0, gold: 0, stone: 0 });
    expect(sim.population('england').limit).toBe(POPULATION_MAX);
  });

  test('giving up a site does not make anybody richer', () => {
    const citizen = sim.addUnit('england', 'citizen', 0, 0);
    const before = { ...sim.stock.england };
    sim.issue({ type: 'place', owner: 'england', building: 'house', x: at(2), z: 0, turns: 0, units: [citizen.id], queue: false });
    run(0.2);
    sim.issue({ type: 'cancel', owner: 'england', building: [...sim.buildings.keys()][0]! });
    run(0.2);
    expect(sim.buildings.size).toBe(0);
    expect(sim.stock.england).toEqual(before);
  });
});

describe('planting', () => {
  test('a tree stands in the way, and can be felled like any other', () => {
    const planted = tree(3, 0)!;
    expect(planted.key).toBe(`oak:+${planted.id}`);
    expect(sim.canPlace('england', 'house', at(3), 0, 0)).toBe(false);
    sim.addBuilding('england', 'settlement', 0, at(3), 0);
    const citizen = sim.addUnit('england', 'citizen', at(1), 0);
    sim.issue({ type: 'gather', owner: 'england', units: [citizen.id], deposit: planted.id });
    run(20);
    expect(planted.left).toBeLessThan(100);
  });

  test('trees stand close, but nothing grows in water, rock, houses, people or beyond the edge', () => {
    sim.addBuilding('england', 'house', 0, at(5), 0);
    sim.addUnit('england', 'citizen', at(-3), at(-3));
    expect(tree(3, 0)).not.toBeNull();
    expect(tree(3.5, 0)).not.toBeNull();
    for (const [x, z] of [[3.1, 0], [10, 0], [-10, 0], [0, 5], [-3, -3], [15.9, 15.9]] as const) expect(tree(x, z)).toBeNull();
  });

  test('fish only in the water, and deer walk about', () => {
    expect(sim.plant('fish', 'fish', 0, 0, at(0.4))).toBeNull();
    expect(sim.plant('fish', 'fish', at(10), 0, at(0.4))).not.toBeNull();
    const deer = sim.plant('deer', 'hunt', 0, 0, at(0.2))!;
    run(60);
    expect([deer.x, deer.z]).not.toEqual([0, 0]);
  });
});

describe('ornaments', () => {
  test('stand in the way of buildings and people', () => {
    const well = sim.adorn('well', at(2), 0, at(0.6), at(0.5), 0)!;
    expect(sim.ornaments.get(well.id)).toBe(well);
    expect(sim.canPlace('england', 'house', at(2), 0, 0)).toBe(false);
    expect(tree(2, 0)).toBeNull();
    expect(sim.adorn('well', at(2.2), 0, at(0.6), at(0.5), 0)).toBeNull();
    expect(sim.adorn('well', at(10), 0, at(0.6), at(0.5), 0)).toBeNull();
    const walker = sim.addUnit('england', 'citizen', 0, 0);
    sim.issue({ type: 'move', owner: 'england', units: [walker.id], targets: [[at(4), 0]] });
    let aside = 0;
    for (let i = 0; i < 120; i++) { sim.tick(); aside = Math.max(aside, Math.abs(walker.z)); }
    expect(walker.x).toBe(at(4));
    expect(aside).toBeGreaterThanOrEqual(at(0.25));
  });
});

test('whatever was put there can be taken away again', () => {
  const things = [tree(3, 0)!.id, sim.adorn('well', at(6), at(4), at(0.6), at(0.5), 0)!.id, sim.addBuilding('england', 'house', 0, at(5), 0).id, sim.addUnit('england', 'citizen', 0, 0).id, sim.plant('deer', 'hunt', 0, at(-4), at(0.2))!.id];
  for (const id of things) expect(sim.takeOut(id)).toBe(true);
  expect(sim.takeOut(9999)).toBe(false);
  expect([sim.deposits.size, sim.ornaments.size, sim.buildings.size, sim.units.size]).toEqual([0, 0, 0, 0]);
  expect(sim.canPlace('england', 'house', at(3), 0, 0)).toBe(true);
  run(5);
});

test('who works on something that is taken away stops, and a farm goes with its field', () => {
  const planted = tree(3, 0)!;
  const farm = sim.addBuilding('england', 'farm', 0, at(5), 0);
  const [a, b] = [sim.addUnit('england', 'citizen', at(1), 0), sim.addUnit('england', 'citizen', at(1), at(3))];
  sim.issue({ type: 'gather', owner: 'england', units: [a.id], deposit: planted.id });
  sim.issue({ type: 'gather', owner: 'england', units: [b.id], deposit: [...sim.deposits.values()].find((d) => d.farm === farm.id)!.id });
  run(4);
  sim.takeOut(planted.id);
  sim.takeOut(farm.id);
  run(2);
  expect([a.gather, b.gather]).toEqual([null, null]);
  expect(sim.deposits.size).toBe(0);
});

test('a saved game keeps all of it', () => {
  tree(3, 0);
  sim.plant('deer', 'hunt', 0, at(-4), at(0.2));
  sim.adorn('fence', at(6), at(4), at(1), at(0.1), 1);
  const later = Sim.restore(land, JSON.parse(JSON.stringify(sim.save())));
  expect(later.gifts).toBe(true);
  expect([...later.ornaments.values()]).toEqual([...sim.ornaments.values()]);
  for (let i = 0; i < 100; i++) { sim.tick(); later.tick(); }
  expect(later.checksum()).toBe(sim.checksum());
  expect([...later.deposits.values()]).toEqual([...sim.deposits.values()]);
});
