import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=swiss&rival=habsburg' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds up Habsburg with knights on horses and on foot, and reaches the lansquenets', () => {
  expect(CIVS).toEqual(['swiss', 'habsburg']);
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.habsburg, { food: 3000, wood: 3000, gold: 2500, stone: 500 });
  const player = new Opponent('habsburg', 'normal');
  const wanted = ['citizen', 'infantry', 'footknight', 'archer', 'cavalry', 'hero', 'guard'];
  const seen = new Set<string>();
  for (let i = 0; i < 17 * 600 && !wanted.every((kind) => seen.has(kind)); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'habsburg') seen.add(e.kind);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
});

test('in a fight the computer lets the knights get off', () => {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent('habsburg', 'normal');
  sim.addUnit('habsburg', 'hero', -SCALE, 0);
  for (let i = 0; i < 6; i++) sim.addUnit('habsburg', 'cavalry', SCALE, i * 6000);
  for (let i = 0; i < 6; i++) sim.addUnit('swiss', 'pikeman', 2 * SCALE, i * 5000);
  for (let i = 0; i < 80; i++) { player.think(sim); sim.tick(); }
  expect([...sim.units.values()].some((u) => u.kind === 'footknight')).toBe(true);
});
