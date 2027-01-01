import { expect, test, vi } from 'vitest';
import { CIVS, placementsFor, startUnits, terrainFor } from './layout';
import type { Start } from './era';
import { Opponent } from './sim/opponent';
import { SCALE, TICKS_PER_SECOND } from './sim/rules';
import { Sim } from './sim/sim';

vi.setConfig({ testTimeout: 60_000 });
const terrain = () => terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function begin(start: Start): Sim {
  const sim = new Sim(terrain());
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of placementsFor(civ, start)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, Math.round(x * SCALE), Math.round(z * SCALE));
  }
  if (start === 'nothing') sim.founding.push(...CIVS);
  return sim;
}
const [own, rival] = CIVS as [typeof CIVS[0], typeof CIVS[0]];

test('whoever has to build a village first is attacked later', () => {
  const attack = (start: Start) => { const [sim, computer] = [begin(start), new Opponent(rival, 'normal')]; computer.think(sim); return computer.save().nextAttack; };
  expect(attack('centre')).toBeGreaterThan(attack('village') + 100);
});

test('a town centre alone, or nothing at all', () => {
  expect(placementsFor(own, 'centre').map((p) => p.name)).toEqual(['town_center']);
  expect(placementsFor(own, 'nothing')).toEqual([]);
  expect(placementsFor(own, 'village').length).toBeGreaterThan(8);
});

test('without a house nobody is beaten yet, until the last citizen is gone', () => {
  const sim = begin('nothing');
  for (let i = 0; i < 100; i++) sim.tick();
  expect(CIVS.map((civ) => sim.isBeaten(civ))).toEqual([false, false]);
  sim.issue({ type: 'kill', owner: rival, units: [...sim.units.values()].filter((u) => u.owner === rival && u.kind === 'citizen').map((u) => u.id) });
  for (let i = 0; i < 100; i++) sim.tick();
  expect([sim.isBeaten(own), sim.isBeaten(rival)]).toEqual([false, true]);
});

for (const start of ['centre', 'nothing'] as const) test(`the computer makes a village of it: ${start}`, () => {
  const sim = begin(start);
  const computer = new Opponent(rival, 'normal');
  for (let i = 0; i < 9 * 60 * TICKS_PER_SECOND; i++) { computer.think(sim); sim.tick(); }
  const its = [...sim.buildings.values()].filter((b) => b.owner === rival && b.done);
  expect(its.filter((b) => b.type === 'town_center').length).toBeGreaterThan(0);
  expect(its.some((b) => b.type === 'barracks')).toBe(true);
  expect([...sim.units.values()].filter((u) => u.owner === rival && u.kind === 'citizen').length).toBeGreaterThan(10);
  expect(sim.founding).toEqual(start === 'nothing' ? [own] : []);
  const copy = Sim.restore(terrain(), JSON.parse(JSON.stringify(sim.save())));
  expect(copy.founding).toEqual(sim.founding);
});
