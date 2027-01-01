import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { FIGHTERS, MINE, SCALE } from './rules';
import { Sim } from './sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=strait&own=england&rival=france' } }); });
vi.setConfig({ testTimeout: 100_000 });

function start() {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  return sim;
}

test('with gunpowder the computer builds carracks and sends a fire ship against ships', () => {
  const sim = start();
  Object.assign(sim.stock.france, { food: 9000, wood: 9000, gold: 9000, stone: 2000 });
  sim.age.france = 2;
  const player = new Opponent('france', 'normal');
  const seen = new Set<string>();
  let burnt = false;
  // somebody fishes over there
  const boat = () => ![...sim.units.values()].some((u) => u.owner === 'england' && u.kind === 'transport') && sim.addUnit('england', 'transport', 0, 20 * SCALE);
  for (let i = 0; i < 14 * 600 && !burnt; i++) {
    boat();
    player.think(sim);
    sim.tick();
    for (const u of sim.units.values()) if (u.owner === 'france') seen.add(u.kind);
    burnt = sim.takeEvents().some((e) => e.type === 'blast' && e.what === 'fireship');
  }
  expect(seen).toContain('carrack');
  expect(burnt).toBe(true);
});

test('a badly damaged ship comes home to the dock and goes out again when it is mended', () => {
  const sim = start();
  const player = new Opponent('france', 'normal');
  let at: { x: number; z: number } | undefined;
  for (let x = 4; x < 16 && !at; x++) for (let z = -20; z < 20 && !at; z++) for (let turns = 0; turns < 4 && !at; turns++) if (sim.canPlace('france', 'dock', x * SCALE, z * SCALE, turns)) at = sim.addBuilding('france', 'dock', x * SCALE, z * SCALE, turns);
  const { health } = FIGHTERS.france.warship!;
  const ship = sim.addUnit('france', 'warship', 0, 22 * SCALE);
  ship.health = Math.round(health / 5);
  const far = () => Math.hypot(ship.x - at!.x, ship.z - at!.z) / SCALE;
  expect(far()).toBeGreaterThan(8);
  let [home, best, out] = [99, 0, 0];
  for (let i = 0; i < 1500; i++) {
    player.think(sim);
    sim.tick();
    home = Math.min(home, far());
    best = Math.max(best, ship.health);
    if (best > health * 0.95) out = Math.max(out, far());
  }
  expect(home).toBeLessThan(5);
  expect(best).toBeGreaterThan(health * 0.95);
  expect(out).toBeGreaterThan(6);
});

test('in the age of industry the computer mines the water in front of its dock, but not without end', () => {
  const sim = start();
  sim.age.france = 4;
  const player = new Opponent('france', 'normal');
  let dock: { x: number; z: number } | undefined;
  for (let x = 4; x < 16 && !dock; x++) for (let z = -20; z < 20 && !dock; z++) for (let turns = 0; turns < 4 && !dock; turns++) if (sim.canPlace('france', 'dock', x * SCALE, z * SCALE, turns)) dock = sim.addBuilding('france', 'dock', x * SCALE, z * SCALE, turns);
  sim.addUnit('france', 'minelayer', 0, 22 * SCALE);
  for (let i = 0; i < 2400; i++) {
    if (i % 100 === 0) Object.assign(sim.stock.france, { gold: 3000 });
    player.think(sim);
    sim.tick();
  }
  const own = sim.mines.filter((m) => m.owner === 'france');
  expect(own.length).toBeGreaterThanOrEqual(3);
  expect(own.length).toBeLessThanOrEqual(6);
  for (const m of own) expect(Math.hypot(m.x - dock!.x, m.z - dock!.z) / SCALE).toBeLessThan(9);
  for (const [i, m] of own.entries()) for (const n of own.slice(i + 1)) expect(Math.hypot(m.x - n.x, m.z - n.z)).toBeGreaterThanOrEqual(MINE.gap * SCALE);
});
