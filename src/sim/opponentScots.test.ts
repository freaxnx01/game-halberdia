import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=scots' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { MILL, SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('the computer builds up the Scots with spearmen, highlanders, bowmen, riders and guns', () => {
  expect(CIVS).toEqual(['england', 'scots']);
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock.scots, { food: 5000, wood: 5000, gold: 5000, stone: 800 });
  const player = new Opponent('scots', 'normal');
  const wanted = ['citizen', 'pikeman', 'infantry', 'archer', 'cavalry', 'hero', 'gunner', 'guard', 'cannon'];
  const seen = new Set<string>();
  const mills = () => [...sim.buildings.values()].filter((b) => b.owner === 'scots' && b.type === 'mill');
  const fields = () => [...sim.buildings.values()].filter((b) => b.type === 'farm' && b.owner === 'scots' && mills().some((m) => Math.hypot(b.x - m.x, b.z - m.z) <= MILL.reach * SCALE));
  // the mill may come before or after the last kind of soldier
  for (let i = 0; i < 17 * 600 && !(wanted.every((kind) => seen.has(kind)) && fields().length >= 2); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'scots') seen.add(e.kind);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
  // and a mill between the fields
  expect(mills()).toHaveLength(1);
  expect(fields().length).toBeGreaterThanOrEqual(2);
});
