import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=ottomans&rival=poland' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds up Poland and Lithuania with riders of all kinds, and reaches the winged hussars', () => {
  expect(CIVS).toEqual(['ottomans', 'poland']);
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.poland, { food: 3000, wood: 3000, gold: 2500, stone: 500 });
  const player = new Opponent('poland', 'normal');
  const wanted = ['citizen', 'infantry', 'pikeman', 'archer', 'horsearcher', 'cavalry', 'hero', 'cavalier'];
  const seen = new Set<string>();
  for (let i = 0; i < 18 * 600 && !wanted.every((kind) => seen.has(kind)); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'poland') seen.add(e.kind);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
});

test('the computer lets its riders gallop before they meet the enemy', () => {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent('poland', 'normal');
  sim.addUnit('poland', 'hero', -SCALE, 0);
  const riders = Array.from({ length: 6 }, (_, i) => sim.addUnit('poland', 'cavalry', 0, i * 7000)!);
  for (let i = 0; i < 6; i++) sim.addUnit('ottomans', 'infantry', 4 * SCALE, i * 5000);
  let fast = false;
  for (let i = 0; i < 80; i++) { player.think(sim); sim.tick(); fast ||= riders.some((r) => sim.gallops(r)); }
  expect(fast).toBe(true);
});
