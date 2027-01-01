import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=swiss' } }); });
import { CIVS, startUnits, terrainFor, VILLAGES, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { LUNGE, SCALE } from './rules';
import { Sim, type SimEvent } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the village of the Swiss stands in the east, without a stable', () => {
  expect(CIVS).toEqual(['england', 'swiss']);
  expect(VILLAGES.swiss.x).toBeGreaterThan(0);
  const types = villagePlacements('swiss').map((p) => p.type);
  expect(types).not.toContain('stable');
  expect(types).toContain('barracks');
  expect(startUnits('swiss').some((u) => u.kind === 'pikeman')).toBe(true);
});

test('the computer builds up the Swiss, trains pikemen and Winkelried, and reaches the next age with its guard', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.swiss, { food: 3000, wood: 3000, gold: 2000, stone: 500 });
  const player = new Opponent('swiss', 'normal');
  const seen = new Set<string>();
  for (let i = 0; i < 15 * 600 && !seen.has('guard'); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'swiss') seen.add(e.kind);
    expect([...sim.buildings.values()].some((b) => b.owner === 'swiss' && b.type === 'stable')).toBe(false);
  }
  expect([...seen]).toEqual(expect.arrayContaining(['citizen', 'pikeman', 'infantry', 'archer', 'hero', 'guard']));
});

/** Winkelried, some friends in a fight and a crowd of enemies. */
function battle(friends: number): SimEvent[] {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent('swiss', 'normal');
  sim.addUnit('swiss', 'hero', -SCALE, 0);
  for (let i = 0; i < friends; i++) sim.addUnit('swiss', 'pikeman', SCALE, i * 6000);
  for (let i = 0; i < 6; i++) sim.addUnit('england', 'infantry', 2 * SCALE, i * 5000);
  const events: SimEvent[] = [];
  for (let i = 0; i < 60; i++) {
    player.think(sim);
    sim.tick();
    events.push(...sim.takeEvents());
  }
  return events;
}

test('the computer sacrifices Winkelried only when others can use the gap', () => {
  expect(battle(6).filter((e) => e.type === 'sacrifice')).toHaveLength(1);
  expect(battle(1).filter((e) => e.type === 'sacrifice')).toHaveLength(0);
  expect(LUNGE.radius).toBeGreaterThan(1);
});
