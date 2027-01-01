import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent, type Level } from './opponent';
import { RESEARCH, SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

const learned = (level: Level, minutes: number) => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent('france', level);
  for (let i = 0; i < minutes * 600; i++) { player.think(sim); sim.tick(); }
  return { techs: sim.techs.france, soldiers: [...sim.units.values()].filter((u) => u.owner === 'france' && u.kind !== 'citizen').length };
};

test('the computer finds out something, from its own stores, and still has an army', () => {
  const { techs, soldiers } = learned('normal', 20);
  expect(techs.length).toBeGreaterThanOrEqual(3);
  expect(techs.some((t) => ['axes', 'plough', 'mining'].includes(t))).toBe(true);
  expect(techs.some((t) => RESEARCH[t]!.building === 'barracks')).toBe(true);
  expect(new Set(techs).size).toBe(techs.length);
  expect(soldiers).toBeGreaterThan(5);
});

test('the easy one stops after four', () => {
  expect(learned('easy', 14).techs.length).toBeLessThanOrEqual(4);
});
