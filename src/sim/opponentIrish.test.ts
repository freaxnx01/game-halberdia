import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=vikings&rival=irish' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds up the Irish with spearmen, axes, javelins and the guard', () => {
  expect(CIVS).toEqual(['vikings', 'irish']);
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.irish, { food: 3000, wood: 3000, gold: 2500, stone: 500 });
  const player = new Opponent('irish', 'normal');
  const wanted = ['citizen', 'pikeman', 'infantry', 'archer', 'guard', 'hero'];
  const seen = new Set<string>();
  for (let i = 0; i < 15 * 600 && !wanted.every((kind) => seen.has(kind)); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'irish') seen.add(e.kind);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
});

test('the computer blows the horns when the enemy stands around the hero', () => {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent('irish', 'normal');
  sim.addUnit('irish', 'hero', -SCALE, 0);
  for (let i = 0; i < 6; i++) sim.addUnit('irish', 'infantry', -2 * SCALE, i * 6000);
  const foes = Array.from({ length: 6 }, (_, i) => sim.addUnit('vikings', 'infantry', 2 * SCALE, i * 5000)!);
  let most = 0;
  for (let i = 0; i < 60; i++) { player.think(sim); sim.tick(); most = Math.max(most, foes.filter((m) => sim.isScared(m)).length); }
  expect(most).toBeGreaterThanOrEqual(3);
});
