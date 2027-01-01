import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=river&own=england&rival=france' } }); });
import { inWinter, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim, type Terrain } from './sim';

vi.setConfig({ testTimeout: 600_000 });
const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(30), circles: [], deposits: [], boxes: [] };

/** A town of the enemy with a closed ring of walls, and an army in front of it. */
function besieged(open: boolean) {
  const sim = new Sim(empty);
  Object.assign(sim.stock.france, { food: 0, wood: 900, gold: 300, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-18), 0, 0);
  sim.addBuilding('france', 'siege_workshop', at(-12), at(5), 0);
  const goal = sim.addBuilding('england', 'town_center', at(12), 0, 0);
  for (let i = -5; i <= 5; i++) for (const [x, z] of [[i, -5], [i, 5], [-5, i], [5, i]] as const) if (!open || z !== 0) sim.addBuilding('england', 'wall', goal.x + at(x), at(z), 0);
  for (let i = 0; i < 9; i++) sim.addUnit('france', 'infantry', at(-3), at(i * 0.6 - 2));
  const player = new Opponent('france', 'normal', (kind) => kind !== 'ram' && kind !== 'catapult', -400 * 10);
  return { sim, player, goal };
}

test('shut out, the computer builds a siege tower and climbs over the wall', () => {
  const { sim, player, goal } = besieged(false);
  const walls = [...sim.buildings.values()].filter((b) => b.type === 'wall').length;
  let [bridged, inside] = [false, false];
  for (let i = 0; i < 2500 && !inside; i++) {
    player.think(sim);
    sim.tick();
    bridged ||= [...sim.units.values()].some((u) => u.kind === 'siege_tower' && u.bridge);
    inside = bridged && [...sim.units.values()].some((u) => u.owner === 'france' && u.kind === 'infantry' && Math.abs(u.x - goal.x) < at(4) && Math.abs(u.z) < at(4));
  }
  expect([bridged, inside]).toEqual([true, true]);
  // over it, and not through it
  expect([...sim.buildings.values()].filter((b) => b.type === 'wall').length).toBe(walls);
  expect([...sim.units.values()].filter((u) => u.kind === 'siege_tower').length).toBe(1);
});

test('through an open gap nobody needs a siege tower', () => {
  const { sim, player } = besieged(true);
  const events = [];
  for (let i = 0; i < 900; i++) { player.think(sim); sim.tick(); events.push(...sim.takeEvents()); }
  expect(events.filter((e) => e.type === 'trained').map((e) => 'kind' in e && e.kind)).not.toContain('siege_tower');
});

const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function broken(winter: boolean) {
  const sim = new Sim(winter ? inWinter(terrain) : terrain);
  for (const { type, x, z, turns } of villagePlacements('france')) if (type) sim.addBuilding('france', type, at(x), at(z), turns);
  for (const { kind, x, z } of startUnits('france')) sim.addUnit('france', kind, at(x), at(z));
  for (let i = 0; i < 8; i++) sim.addUnit('france', 'citizen', at(14 + i * 0.5), at(3));
  Object.assign(sim.stock.france, { food: 600, wood: 1500, gold: 300, stone: 300 });
  sim.ignite(sim.addBuilding('england', 'powder', at(0.5), at(0.5), 0), 1);
  for (let i = 0; i < 3; i++) sim.tick();
  expect(sim.bridgeDown).toBe(true);
  return { sim, player: new Opponent('france', 'normal') };
}

test('it builds a broken bridge again, but not while enemies stand beside it', () => {
  const { sim, player } = broken(false);
  const watch = sim.addUnit('england', 'infantry', at(-3), 0);
  const live = (ticks: number) => { for (let i = 0; i < ticks && sim.bridgeDown; i++) { player.think(sim); sim.tick(); } };
  live(400);
  expect([...sim.buildings.values()].some((b) => b.type === 'bridge')).toBe(false);
  sim.issue({ type: 'kill', owner: 'england', units: [watch.id] });
  live(1800);
  expect(sim.bridgeDown).toBe(false);
});

test('over the ice nobody needs a bridge', () => {
  const { sim, player } = broken(true);
  for (let i = 0; i < 900; i++) { player.think(sim); sim.tick(); }
  expect(sim.bridgeDown).toBe(true);
});
