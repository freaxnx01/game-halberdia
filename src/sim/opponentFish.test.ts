import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds a dock, trains boats, and they bring home fish', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  Object.assign(sim.stock.france, { food: 2000, wood: 2000 });
  const player = new Opponent('france', 'normal');
  const fish = () => [...sim.deposits.values()].reduce((n, d) => n + (d.source === 'fish' ? d.left : 0), 0);
  const before = fish();
  let docks = 0;
  // to look for a place for the dock everywhere takes too long for one tick
  let [tries, most] = [0, 0];
  const canPlace = sim.canPlace.bind(sim);
  sim.canPlace = (...where) => { tries++; return canPlace(...where); };
  for (let i = 0; i < 12 * 600; i++) {
    tries = 0;
    player.think(sim);
    most = Math.max(most, tries);
    sim.tick();
    docks = Math.max(docks, [...sim.buildings.values()].filter((b) => b.type === 'dock').length);
  }
  expect(docks).toBe(1);
  expect(most).toBeLessThan(3000);
  expect([...sim.units.values()].filter((u) => u.kind === 'fishing_boat')).toHaveLength(4);
  expect(before - fish()).toBeGreaterThan(200);
});
