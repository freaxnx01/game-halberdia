import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=vikings&rival=saxons' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE, type Civ } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test('both sides of the viking age stand on the map', () => {
  expect(CIVS).toEqual(['vikings', 'saxons']);
});

test.each<[Civ, string[]]>([
  ['vikings', ['citizen', 'infantry', 'berserker', 'shieldmaid', 'archer', 'hero']],
  ['saxons', ['citizen', 'pikeman', 'infantry', 'archer', 'hero']],
])('the computer builds up the %s, trains all their soldiers and stays in its age', (civ, wanted) => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  // with a full store it need not wait a quarter of an hour
  Object.assign(sim.stock[civ], { food: 3000, wood: 3000, gold: 2000, stone: 500 });
  const player = new Opponent(civ, 'normal');
  const seen = new Set<string>();
  const built = new Set<string>();
  for (let i = 0; i < 15 * 600 && !wanted.every((kind) => seen.has(kind)); i++) {
    player.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === civ) seen.add(e.kind);
    for (const b of sim.buildings.values()) if (b.owner === civ) built.add(b.type);
  }
  expect([...seen]).toEqual(expect.arrayContaining(wanted));
  expect(sim.age[civ]).toBe(1);
  expect(built.has('stable') || built.has('temple')).toBe(false);
});
