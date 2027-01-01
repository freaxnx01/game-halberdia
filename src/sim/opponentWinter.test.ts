import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer also gets through the winter', () => {
  const sim = new Sim({ ...terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }), winter: true });
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent('france', 'normal');
  let trained = 0;
  for (let i = 0; i < 12 * 600; i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'france' && !['citizen', 'fishing_boat'].includes(e.kind)) trained++;
  }
  const citizens = [...sim.units.values()].filter((u) => u.owner === 'france' && u.kind === 'citizen').length;
  expect(citizens).toBeGreaterThan(14);
  expect(trained).toBeGreaterThan(8);
});
