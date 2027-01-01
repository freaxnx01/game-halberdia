import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=vikings&rival=picts' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds up the Picts with spearmen, warriors, crossbows and riders', () => {
  expect(CIVS).toEqual(['vikings', 'picts']);
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.picts, { food: 3000, wood: 3000, gold: 2500, stone: 500 });
  const player = new Opponent('picts', 'normal');
  const wanted = ['citizen', 'pikeman', 'infantry', 'archer', 'cavalry', 'hero'];
  const seen = new Set<string>();
  for (let i = 0; i < 15 * 600 && !wanted.every((kind) => seen.has(kind)); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'picts') seen.add(e.kind);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
});

test('the computer lays its men in ambush before the enemy is there', () => {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent('picts', 'normal');
  sim.addUnit('picts', 'hero', -SCALE, 0);
  const men = Array.from({ length: 6 }, (_, i) => sim.addUnit('picts', 'infantry', -2 * SCALE, i * 6000)!);
  for (let i = 0; i < 6; i++) sim.addUnit('vikings', 'infantry', 4 * SCALE, i * 5000);
  let hidden = 0;
  for (let i = 0; i < 40; i++) { player.think(sim); sim.tick(); hidden = Math.max(hidden, men.filter((m) => sim.isUnseen(m)).length); }
  expect(hidden).toBeGreaterThanOrEqual(4);
});
