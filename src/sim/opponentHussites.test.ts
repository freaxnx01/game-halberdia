import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=habsburg&rival=hussites' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds up the Hussites with flails, guns and wagons', () => {
  expect(CIVS).toEqual(['habsburg', 'hussites']);
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.hussites, { food: 3000, wood: 3000, gold: 2500, stone: 500 });
  const player = new Opponent('hussites', 'normal');
  const wanted = ['citizen', 'infantry', 'pikeman', 'archer', 'gunner', 'hero', 'wagon'];
  const seen = new Set<string>();
  for (let i = 0; i < 15 * 600 && !wanted.every((kind) => seen.has(kind)); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'hussites') seen.add(e.kind);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
});

test('in a fight the computer chains its wagons together', () => {
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent('hussites', 'normal');
  sim.addUnit('hussites', 'hero', -SCALE, 0);
  for (let i = 0; i < 6; i++) sim.addUnit('hussites', 'infantry', SCALE, i * 6000);
  const wagons = [0, 1].map((i) => sim.addUnit('hussites', 'wagon', -SCALE, (2 + i * 2) * SCALE)!);
  for (let i = 0; i < 6; i++) sim.addUnit('habsburg', 'infantry', 2 * SCALE, i * 5000);
  let chained = false;
  for (let i = 0; i < 80; i++) { player.think(sim); sim.tick(); chained ||= wagons.some((w) => sim.isChained(w)); }
  expect(chained).toBe(true);
});
