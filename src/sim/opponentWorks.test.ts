import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=france' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('a rich computer fortifies its village and lets steam work for it', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  Object.assign(sim.stock.france, { food: 9000, wood: 9000, gold: 9000, stone: 9000 });
  sim.age.france = 3; // it gets there after 18 minutes
  const player = new Opponent('france', 'normal');
  const built = new Set<string>();
  for (let i = 0; i < 20 * 600 && !(built.has('fort') && built.has('factory')); i++) {
    player.think(sim);
    sim.tick();
    if (i % 100 === 0) for (const b of sim.buildings.values()) if (b.owner === 'france' && b.done) built.add(b.type);
  }
  expect([...built]).toEqual(expect.arrayContaining(['fort', 'factory']));
});

test('a computer with stone to spare makes a tower of its gate', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  for (const side of CIVS) Object.assign(sim.stock[side], { food: 9000, wood: 9000, gold: 9000, stone: 9000 });
    const players = CIVS.map((side) => new Opponent(side, 'normal'));
  const built = new Set<string>();
  for (let i = 0; i < 20 * 600 && !built.has('towngate'); i++) {
    for (const player of players) player.think(sim);
    sim.tick();
    if (i % 100 === 0) for (const b of sim.buildings.values()) if (b.done) built.add(b.type);
  }
  expect(built.has('towngate')).toBe(true);
});
