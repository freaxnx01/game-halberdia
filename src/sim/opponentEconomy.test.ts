import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent, type Level } from './opponent';
import { RESEARCH, SCALE, type Resource } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

/** What the French computer brings in and trains within so many minutes, against somebody who does nothing. */
const run = (level: Level, minutes: number, spare = false) => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  if (spare) sim.issue({ type: 'spare', on: true });
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent('france', level);
  let [income, trained] = [0, 0];
  let was = { ...sim.stock.france };
  const mines = new Set<number>();
  const army: number[] = [];
  for (let i = 0; i < minutes * 600; i++) {
    player.think(sim);
    sim.tick();
    for (const r of Object.keys(was) as Resource[]) income += Math.max(0, sim.stock.france[r] - was[r]);
    was = { ...sim.stock.france };
    for (const e of sim.takeEvents()) if (e.type === 'trained' && e.owner === 'france' && !['citizen', 'fishing_boat'].includes(e.kind)) trained++;
    if (i % 600 === 0) army.push([...sim.units.values()].filter((u) => u.owner === 'france' && !['citizen', 'fishing_boat'].includes(u.kind)).length);
    if (i % 100 === 0) for (const u of sim.units.values()) if (u.owner === 'france' && sim.deposits.get(u.gather ?? -1)?.source === 'gold') mines.add(u.gather!);
  }
  const mine = [...sim.units.values()].filter((u) => u.owner === 'france');
  // what is put aside for the next age does not lie idle
  const aside = player.save().saving ? RESEARCH[sim.age.france === 1 ? 'gunpowder' : 'revolution']!.cost : {};
  const idle = (Object.entries(sim.stock.france) as [Resource, number][]).reduce((sum, [r, n]) => sum + Math.max(0, n - (aside[r] ?? 0)), 0);
  return { army, income, trained, mines: mines.size, left: idle, citizens: mine.filter((u) => u.kind === 'citizen').length, engines: mine.filter((u) => ['ram', 'catapult', 'ballista', 'cannon'].includes(u.kind)).length, soldiers: mine.filter((u) => !['citizen', 'fishing_boat'].includes(u.kind)).length };
};

test('the normal computer earns well, spends it on soldiers and goes to a further mine', () => {
  const { army, income, trained, mines, left, citizens, engines, soldiers } = run('normal', 25);
  // from the sixth to the twelfth minute there is an army as well, whatever falls in between
  const middle = army.slice(6, 13);
  expect(middle.reduce((a, b) => a + b) / middle.length).toBeGreaterThan(6.5);
  expect(citizens).toBeGreaterThanOrEqual(28);
  expect(income).toBeGreaterThan(12_000);
  // the third age costs as much as a dozen soldiers; ten games that began a little later each came to 25 to 34
  expect(trained).toBeGreaterThan(23);
  expect(left).toBeLessThan(income / 5);
  expect(mines).toBeGreaterThanOrEqual(3);
  // it does not put everything into engines
  expect(engines).toBeLessThanOrEqual(soldiers / 3);
});

test('without hunting it lives on fields and is hardly poorer', () => {
  const { income, soldiers, citizens } = run('normal', 12, true);
  const usual = run('normal', 12);
  expect(income).toBeGreaterThan(usual.income * 0.85);
  expect(citizens).toBeGreaterThan(usual.citizens * 0.85);
  expect(soldiers).toBeGreaterThan(0);
});

test('the easy one stays small', () => {
  const { citizens, soldiers, income } = run('easy', 20);
  expect(citizens).toBeLessThanOrEqual(10);
  expect(soldiers).toBeLessThanOrEqual(15);
  expect(income).toBeLessThan(7_000);
});

test('the normal computer gets to the next age within a quarter of an hour, though its waves cost it soldiers', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent('france', 'normal');
  for (let i = 0; i < 15 * 600 && sim.age.france < 2; i++) { player.think(sim); sim.tick(); }
  expect(sim.age.france).toBe(2);
});
