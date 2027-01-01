import { expect, test, vi } from 'vitest';
import { bedHeight, deckHeight, groundHeight, hitGround, WATER_LEVEL } from './ground';
import { CIVS, CROSSINGS, HILLS, RIVERBED, startUnits, terrainFor, villagePlacements, VILLAGES, WATER } from './layout';
import { Opponent } from './sim/opponent';
import { SCALE } from './sim/rules';
import { Sim } from './sim/sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=river&own=scots&rival=england' } }); });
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
const [bridge, ford] = CROSSINGS;
/** How many ticks somebody needs from bank to bank, and which way he goes. */
function cross(at: { x: number; z: number }) {
  const sim = new Sim(terrain);
  const unit = sim.addUnit('scots', 'infantry', (at.x - 4) * SCALE, at.z * SCALE)!;
  sim.issue({ type: 'move', owner: 'scots', units: [unit.id], targets: [[(at.x + 4) * SCALE, at.z * SCALE]] });
  const way: { x: number; z: number }[] = [];
  while (unit.x < (at.x + 3.8) * SCALE && way.length < 1000) { sim.tick(); way.push({ x: unit.x / SCALE, z: unit.z / SCALE }); }
  return way;
}

test('the river is the same for both sides and leaves room for villages, mines and hills', () => {
  for (const c of WATER) expect(WATER.some((o) => o.x === -c.x && o.z === -c.z && o.r === c.r)).toBe(true);
  const sim = start();
  const clear = (x: number, z: number, more: number) => RIVERBED.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + more);
  for (const b of sim.buildings.values()) expect(clear(b.x, b.z, SCALE)).toBe(true);
  for (const u of sim.units.values()) expect(clear(u.x, u.z, 0)).toBe(true);
  for (const d of terrain.deposits) if (d.source !== 'fish') expect(clear(d.x, d.z, 0)).toBe(true);
  for (const h of HILLS) expect(clear(h.x, h.z, h.top)).toBe(true);
});

test('one gets over the bridge and through the fords, but nowhere else; wading takes longer', () => {
  const [dry, wet] = [cross(bridge!), cross(ford!)];
  for (const [way, at] of [[dry, bridge!], [wet, ford!]] as const) {
    expect(way.length).toBeLessThan(400);
    for (const p of way) expect(Math.abs(p.z - at.z)).toBeLessThan(at.wide / 2 + 0.6);
  }
  expect(wet.length).toBeGreaterThan(dry.length * 1.15);
  // somewhere else there is a long way round
  const round = cross({ x: -1.4, z: 8 });
  expect(Math.max(...round.map((p) => Math.abs(p.z - 8)))).toBeGreaterThan(5);
  // on the bridge nobody hangs over the water
  for (const p of dry) if (Math.abs(p.x) < 1.9) expect(deckHeight(p.x, p.z)).not.toBeNull();
});

test('the bridge is dry and above the water, a ford is shallow, the river is deep', () => {
  expect(deckHeight(0, 0)).toBeGreaterThan(0.25);
  expect(groundHeight(0, 0)).toBe(deckHeight(0, 0));
  expect(bedHeight(0, 0)).toBeLessThan(WATER_LEVEL - 0.2);
  const wade = groundHeight(ford!.x, ford!.z);
  expect(wade).toBeLessThan(WATER_LEVEL);
  expect(wade).toBeGreaterThan(WATER_LEVEL - 0.1);
  expect(groundHeight(-1.4, 8)).toBe(WATER_LEVEL);
  // the pointer hits the boards, not the water below
  const hit = hitGround({ x: 0, y: 10, z: 10 }, { x: 0, y: -1, z: -1 })!;
  expect(groundHeight(hit.x, hit.z)).toBeCloseTo(hit.y, 2);
});

test('nobody builds on a crossing', () => {
  const sim = start();
  for (const c of CROSSINGS) for (const type of ['wall', 'house', 'farm'] as const) expect(sim.canPlace('scots', type, Math.round(c.x) * SCALE, Math.round(c.z) * SCALE, 0)).toBe(false);
});

test.each(['scots', 'england'] as const)('the computer comes over the river as %s', (civ) => {
  const sim = start();
  const player = new Opponent(civ, 'normal');
  const across = () => [...sim.units.values()].some((u) => u.owner === civ && Math.sign(u.x) !== Math.sign(VILLAGES[civ].x) && Math.abs(u.x) > 4 * SCALE);
  for (let i = 0; i < 10 * 600 && !across(); i++) { player.think(sim); sim.tick(); }
  expect(across()).toBe(true);
});
