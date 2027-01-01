import { describe, expect, test } from 'vitest';
import { buildStage, STAGES } from './buildStage';
import { HILLS, MAP_SIZE, WATER, CIVS, scenerySpots, snapToGrid, startUnits, terrainFor, villagePlacements, VILLAGES } from './layout';
import { FORAGE, FORTIFICATIONS, GRID, SCALE, type Civ } from './sim/rules';
import { Sim } from './sim/sim';

const look = { trees: ['oak'], bush: true, ores: ['gold', 'stone'] };

describe('map', () => {
  test('both villages start with buildings the simulation knows', () => {
    for (const civ of ['england', 'france'] as const) {
      const types = villagePlacements(civ).flatMap((p) => (p.type ? [p.type] : []));
      expect(types).toContain('town_center');
      expect(types.filter((t) => t === 'house')).toHaveLength(4);
    }
  });

  test('trees, ores and wells block building, open ground does not', () => {
    const sim = new Sim(terrainFor(look));
    const free = (x: number, z: number) => sim.canPlace('england', 'house', snapToGrid(x), snapToGrid(z), 0);
    const tree = scenerySpots(look).get('oak')![0]!;
    const v = VILLAGES.england;
    expect(free(tree.x, tree.z)).toBe(false);
    expect(free(v.x - 5.4, v.z + 0.4)).toBe(false); // gold
    expect(free(v.x + 0.4, v.z + 2.3)).toBe(false); // well
    expect(free(0, 0)).toBe(true);
  });

  test('things a look does not show do not block', () => {
    const v = VILLAGES.england;
    const sim = new Sim(terrainFor({ trees: [], bush: false, ores: [] }));
    expect(sim.canPlace('england', 'house', snapToGrid(v.x - 5.4), snapToGrid(v.z + 0.4), 0)).toBe(true);
  });

  test('trees and ores are deposits, named after what is drawn', () => {
    const { deposits } = terrainFor(look);
    const spots = scenerySpots(look);
    expect(deposits.filter((d) => d.resource === 'wood')).toHaveLength(spots.get('oak')!.length);
    expect(deposits.filter((d) => d.resource === 'gold').map((d) => d.key).slice(0, 2)).toEqual(['gold:0', 'gold:1']);
    expect(deposits.some((d) => d.key.startsWith('bush'))).toBe(false);
  });

  test('there is more gold and stone further away, the same for both sides, and everybody can get there', () => {
    const terrain = terrainFor(look);
    const sim = new Sim(terrain);
    for (const kind of ['gold', 'stone'] as const) {
      const places = terrain.deposits.filter((d) => d.resource === kind);
      expect(places).toHaveLength(8);
      const away = (civ: Civ) => places.map((d) => Math.hypot(d.x / SCALE - VILLAGES[civ].x, d.z / SCALE - VILLAGES[civ].z)).sort((a, b) => a - b);
      away('england').forEach((n, i) => expect(Math.abs(n - away('france')[i]!)).toBeLessThan(5));
    }
    const others = [...terrain.circles, ...terrain.deposits];
    for (const d of terrain.deposits.filter((o) => o.resource === 'gold' || o.resource === 'stone').filter((o) => Number(o.key.split(':')[1]) > 1)) {
      expect(others.every((o) => o === d || Math.hypot(o.x - d.x, o.z - d.z) > o.r + d.r)).toBe(true);
      const id = [...sim.deposits.values()].find((o) => o.key === d.key)!.id;
      const unit = sim.addUnit('england', 'citizen', -12 * SCALE, 6 * SCALE);
      sim.issue({ type: 'gather', owner: 'england', units: [unit.id], deposit: id });
      sim.tick();
      expect([d.key, unit.gather]).toEqual([d.key, id]);
    }
    // saved games know deposits by their number: new ones come last
    expect(terrain.deposits.findIndex((d) => d.key === 'gold:2')).toBeGreaterThan(terrain.deposits.findIndex((d) => d.key === 'deer:15'));
  });

  test('both sides find berries near the village and deer on open ground', () => {
    const terrain = terrainFor(look);
    for (const [source, count, near] of [['forage', 5, 9], ['hunt', 8, 15]] as const) {
      const food = terrain.deposits.filter((d) => d.source === source && !/sheep|boar|roe|mushroom/.test(d.key));
      for (const civ of CIVS) {
        const v = VILLAGES[civ];
        expect(food.filter((d) => Math.hypot(d.x / SCALE - v.x, d.z / SCALE - v.z) < near)).toHaveLength(count);
      }
      expect(food.every((d) => d.resource === 'food')).toBe(true);
    }
    const blocked = [...terrain.circles, ...terrain.deposits.filter((d) => d.source !== 'hunt')];
    for (const deer of terrain.deposits.filter((d) => d.source === 'hunt')) {
      expect(blocked.every((b) => Math.hypot(b.x - deer.x, b.z - deer.z) > b.r + 0.2 * SCALE)).toBe(true);
    }
  });

  test('sheep behind the houses, two boars and a family of roe deer further out, on every side', () => {
    const { deposits } = terrainFor(look);
    for (const civ of CIVS) {
      const v = VILLAGES[civ];
      const near = (kind: string, r: number) => deposits.filter((d) => d.key.startsWith(`${kind}:`) && Math.hypot(d.x / SCALE - v.x, d.z / SCALE - v.z) < r).length;
      expect(near('sheep', 8.5)).toBe(5);
      expect([near('boar', 9), near('boar', 19)]).toEqual([0, 2]);
      expect([near('roe', 9), near('roe', 19)]).toEqual([0, 3]);
    }
    expect(deposits.at(-1)!.key).toMatch(/^mushroom/);
  });

  test('mushrooms grow in the wood, right beside a tree, on every side', () => {
    const { deposits } = terrainFor(look);
    const found = deposits.filter((d) => d.key.startsWith('mushroom:'));
    const trees = deposits.filter((d) => d.source === 'wood');
    for (const m of found) {
      expect([m.resource, m.source, m.amount]).toEqual(['food', 'forage', FORAGE.mushroom]);
      expect(Math.min(...trees.map((t) => Math.hypot(t.x - m.x, t.z - m.z)))).toBeLessThan(SCALE);
    }
    for (const civ of CIVS) {
      const v = VILLAGES[civ];
      expect(found.filter((d) => Math.hypot(d.x / SCALE - v.x, d.z / SCALE - v.z) < 18).length).toBeGreaterThanOrEqual(3);
    }
  });

  test('all deer can move and be reached', () => {
    const sim = new Sim(terrainFor(look));
    const before = new Map([...sim.deposits.values()].filter((d) => d.animal).map((d) => [d.id, `${d.x}|${d.z}`]));
    for (let i = 0; i < 900; i++) sim.tick();
    for (const [id, place] of before) expect(`${sim.deposits.get(id)!.x}|${sim.deposits.get(id)!.z}`).not.toBe(place);
    for (const id of before.keys()) {
      const unit = sim.addUnit('england', 'citizen', 0, 0);
      sim.issue({ type: 'gather', owner: 'england', units: [unit.id], deposit: id });
    }
    sim.tick();
    expect([...sim.units.values()].every((u) => u.gather !== null)).toBe(true);
  });

  test('the armies do not see each other at the start', () => {
    const sim = new Sim(terrainFor(look));
    for (const civ of CIVS) for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
    for (let i = 0; i < 100; i++) sim.tick();
    expect(sim.units.size).toBe(20);
    expect([...sim.units.values()].every((u) => u.state === 'idle')).toBe(true);
  });

  test('the wall stops units, the gate lets them through', () => {
    const sim = new Sim(terrainFor(look));
    const v = VILLAGES.england;
    for (const { type, x, z, turns } of villagePlacements('england')) if (type) sim.addBuilding('england', type, x * SCALE, z * SCALE, turns);
    const [x, z] = [v.x * SCALE, v.z * SCALE];
    const unit = sim.addUnit('england', 'cavalry', x + 5.5 * SCALE, z + 1.5 * SCALE);
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[x + 8.5 * SCALE, z + 1.5 * SCALE]] });
    let crossing = NaN;
    for (let i = 0; i < 100; i++) {
      const before = unit.x;
      sim.tick();
      if (before < x + 6.5 * SCALE && unit.x >= x + 6.5 * SCALE) crossing = (unit.z - z) / SCALE;
    }
    expect(Math.abs(crossing)).toBeLessThan(0.36); // half the opening of the gate model
    expect(unit.x).toBe(x + 8.5 * SCALE);
  });

  test('there is room for the walls of the villages', () => {
    const sim = new Sim(terrainFor(look));
    for (const civ of CIVS) {
      for (const p of villagePlacements(civ)) {
        if (!p.type) continue;
        if (FORTIFICATIONS.includes(p.type)) expect([p, sim.canPlace(civ, p.type, p.x * SCALE, p.z * SCALE, p.turns)]).toEqual([p, true]);
        sim.addBuilding(civ, p.type, p.x * SCALE, p.z * SCALE, p.turns);
      }
    }
  });

  test('the pointer snaps to the building grid', () => {
    expect(snapToGrid(1.3)).toBe(1.5 * SCALE);
    expect(snapToGrid(-0.2)).toBe(0);
    expect(Object.is(snapToGrid(-0.2), -0)).toBe(false);
    expect(snapToGrid(-7.77) % GRID).toBeCloseTo(0);
  });
});

test('a building grows in stages and is complete only at the end', () => {
  expect(buildStage(0, 280)).toBe(0);
  expect(buildStage(56, 280)).toBe(1);
  expect(buildStage(279, 280)).toBe(STAGES - 1);
  expect(buildStage(280, 280)).toBe(STAGES);
});

describe('lakes', () => {
  const terrain = terrainFor(look);
  test('are the same for both sides, inside the map and clear of everything else', () => {
    expect(WATER.length).toBeGreaterThan(0);
    for (const c of WATER) {
      expect(WATER.some((o) => o.x === -c.x && o.z === -c.z && o.r === c.r)).toBe(true);
      expect(Math.max(Math.abs(c.x), Math.abs(c.z)) + c.r).toBeLessThan((MAP_SIZE / 2 - 1) * SCALE);
      for (const h of HILLS) expect(Math.hypot(h.x - c.x, h.z - c.z)).toBeGreaterThan(h.r + c.r);
      for (const d of terrain.deposits) if (d.source !== 'fish') expect(Math.hypot(d.x - c.x, d.z - c.z)).toBeGreaterThan(c.r + d.r);
    }
  });

  test('boats reach every shoal, and there is room for a dock', () => {
    const sim = new Sim(terrain);
    for (const [side, home] of [[1, 'england'], [-1, 'france']] as const) {
      const shoals = [...sim.deposits.values()].filter((d) => d.source === 'fish' && d.z * side > 0);
      expect(shoals).toHaveLength(5);
      let docks = 0;
      for (let x = -20; x <= 0; x += 0.5) for (let z = 15; z <= 30; z += 0.5) for (let t = 0; t < 4; t++) docks += Number(sim.canPlace(home, 'dock', side * x * SCALE, side * z * SCALE, t));
      expect(docks).toBeGreaterThan(5);
      for (const shoal of shoals) {
        const boat = sim.addUnit(home, 'fishing_boat', side * -11.5 * SCALE, side * 23 * SCALE);
        sim.issue({ type: 'gather', owner: home, units: [boat.id], deposit: shoal.id });
        sim.tick();
        expect(boat.gather).toBe(shoal.id);
      }
    }
  });
});
