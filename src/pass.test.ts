import { describe, expect, test, vi } from 'vitest';
import { bedHeight, groundHeight, hitGround } from './ground';
import { CIVS, HILLS, MAP_SIZE, PASSES, ROCKS, startUnits, terrainFor, villagePlacements, VILLAGES, WATER } from './layout';
import { Opponent } from './sim/opponent';
import { SCALE } from './sim/rules';
import { Sim } from './sim/sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=pass&own=england&rival=france' } }); });
vi.setConfig({ testTimeout: 100_000 });

const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function start(): Sim {
  const sim = new Sim(terrain);
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  return sim;
}
/** A citizen with his way from one village to the other, as places in map units. */
function cross(sim: Sim, seconds = 90): { x: number; z: number }[] {
  const { x, z } = VILLAGES.france;
  const unit = sim.addUnit('england', 'citizen', -4.5 * SCALE, 2 * SCALE);
  sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[(x - 8) * SCALE, z * SCALE]] });
  const way = [];
  for (let i = 0; i < seconds * 10; i++) {
    sim.tick();
    unit.health = 1e6;
    way.push({ x: unit.x / SCALE, z: unit.z / SCALE });
  }
  return way;
}

describe('the mountains', () => {
  test('are the same for both sides and leave room for villages, mines, trees and people', () => {
    expect(WATER).toHaveLength(0);
    for (const c of ROCKS) expect(ROCKS.some((o) => o.x === -c.x && o.z === -c.z && o.r === c.r)).toBe(true);
    const sim = start();
    const clear = (x: number, z: number, more: number) => ROCKS.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + more);
    for (const b of sim.buildings.values()) expect(clear(b.x, b.z, SCALE)).toBe(true);
    for (const u of sim.units.values()) expect(clear(u.x, u.z, 0)).toBe(true);
    for (const d of terrain.deposits) expect(clear(d.x, d.z, d.r)).toBe(true);
    for (const h of HILLS) expect(clear(h.x, h.z, h.r)).toBe(true);
    for (const side of [1, -1]) expect(terrain.deposits.filter((d) => d.source === 'gold' && d.x * side > 0)).toHaveLength(4);
  });

  test('are high, steep, and end where one can walk', () => {
    const top = Math.max(...ROCKS.map((c) => groundHeight(c.x / SCALE, c.z / SCALE)));
    expect(top).toBeGreaterThan(3);
    for (let x = -MAP_SIZE / 2; x < MAP_SIZE / 2; x += 0.5) {
      for (let z = -MAP_SIZE / 2; z < MAP_SIZE / 2; z += 0.5) {
        expect(Number.isFinite(bedHeight(x, z))).toBe(true);
        if (ROCKS.every((c) => Math.hypot(x - c.x / SCALE, z - c.z / SCALE) > c.r / SCALE)) expect(groundHeight(x, z)).toBeLessThanOrEqual(2.21);
      }
    }
  });

  test('stop the pointer', () => {
    const peak = ROCKS[0]!;
    const [x, z] = [peak.x / SCALE, peak.z / SCALE];
    const y = groundHeight(x, z);
    const hit = hitGround({ x: x - 20, y: y + 24, z: z - 20 }, { x: 0.5, y: -0.6, z: 0.5 })!;
    expect(hit.y).toBeGreaterThan(1);
  });

  test('nobody walks over them or builds on them, but the passes are open', () => {
    const sim = start();
    const way = cross(sim);
    for (const p of way) expect(ROCKS.every((c) => Math.hypot(p.x - c.x / SCALE, p.z - c.z / SCALE) > c.r / SCALE - 0.2)).toBe(true);
    expect(way.at(-1)!.x).toBeGreaterThan(3);
    for (const c of ROCKS) expect(sim.canPlace('england', 'house', Math.round(c.x / 5000) * 5000, Math.round(c.z / 5000) * 5000, 0)).toBe(false);
    for (const c of ROCKS) expect(sim.carries('citizen', c.x, c.z)).toBe(false);
  });

  test('a wall may lean against the rock, a gate or a house may not', () => {
    const sim = start();
    expect(sim.canPlace('england', 'wall', 0.5 * SCALE, 1.5 * SCALE, 0)).toBe(true);
    expect(sim.canPlace('england', 'gate', 0.5 * SCALE, 1.5 * SCALE, 0)).toBe(false);
    expect(sim.canPlace('england', 'house', 0.5 * SCALE, 1.5 * SCALE, 0)).toBe(false);
    expect(sim.canPlace('england', 'wall', 0.5 * SCALE, 4.5 * SCALE, 0)).toBe(false);
  });

  test('walls across all passes shut the enemy out', () => {
    expect(PASSES).toHaveLength(3);
    const sim = start();
    for (const { x, z, width } of PASSES) {
      for (let k = -Math.ceil(width); k <= Math.ceil(width); k++) {
        const [wx, wz] = [(Math.round(x) + 0.5) * SCALE, (Math.round(z) + k + 0.5) * SCALE];
        if (sim.canPlace('france', 'wall', wx, wz, 0)) sim.addBuilding('france', 'wall', wx, wz, 0);
      }
    }
    expect([...sim.buildings.values()].filter((b) => b.type === 'wall').length).toBeLessThan(12 + 16);
    const goal = sim.addUnit('france', 'citizen', 4 * SCALE, -1 * SCALE);
    const unit = sim.addUnit('england', 'citizen', -4.5 * SCALE, 2 * SCALE);
    expect(sim.reaches(unit, goal)).toBe(false);
    expect(sim.reaches(sim.addUnit('france', 'citizen', 5 * SCALE, 1 * SCALE), goal)).toBe(true);
  });
});

test('the computer finds its way through a pass and attacks', () => {
  const sim = start();
  Object.assign(sim.stock.france, { food: 1500, wood: 1500, gold: 1500 });
  const player = new Opponent('france', 'normal');
  let hurt = false;
  for (let i = 0; i < 9 * 600 && !hurt; i++) {
    player.think(sim);
    sim.tick();
    hurt = [...sim.buildings.values()].some((b) => b.owner === 'england' && b.damage > 0);
  }
  expect(hurt).toBe(true);
});

test('the computer shuts the narrow passes and leaves the middle one open', () => {
  const sim = start();
  Object.assign(sim.stock.france, { food: 1500, wood: 1500, gold: 1500, stone: 600 });
  const player = new Opponent('france', 'normal');
  const guards = () => [...sim.buildings.values()].some((b) => b.owner === 'france' && b.type === 'tower' && b.done && Math.abs(b.z) < 6 * SCALE && Math.abs(b.x) < 5 * SCALE);
  // the tower stands after seven to twelve and a half minutes, depending on how the game goes
  for (let i = 0; i < 15 * 600 && !(i >= 12 * 600 && i % 50 === 0 && guards()); i++) {
    // nobody shall fall, so that the village can go on
    if (i % 50 === 0) for (const b of sim.buildings.values()) b.damage = 0;
    player.think(sim);
    sim.tick();
  }
  const own = (type: string) => [...sim.buildings.values()].filter((b) => b.owner === 'france' && b.type === type && b.done);
  const middle = PASSES.find((p) => p.width > 3)!;
  expect(own('wall').filter((b) => Math.abs(b.x / SCALE - middle.x) < 2 && Math.abs(b.z / SCALE - middle.z) < 4)).toHaveLength(0);
  expect(guards()).toBe(true);
  const one = sim.addUnit('england', 'citizen', -3 * SCALE, 0);
  const other = sim.addUnit('france', 'citizen', 3 * SCALE, 0);
  expect(sim.reaches(one, other)).toBe(true);
  // with the middle one shut too, there is no way left
  for (let k = -4; k <= 4; k++) if (sim.canPlace('france', 'wall', 0.5 * SCALE, (k + 0.5) * SCALE, 0)) sim.addBuilding('france', 'wall', 0.5 * SCALE, (k + 0.5) * SCALE, 0);
  sim.tick();
  expect(sim.reaches(one, other)).toBe(false);
});
