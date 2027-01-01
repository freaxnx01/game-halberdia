import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=scots&map=lakes&mode=storm' } }); });

import { CIVS, startUnits, terrainFor, villagePlacements } from './layout';
import { Defender } from './sim/defender';
import { SCALE, TICKS_PER_SECOND } from './sim/rules';
import { Sim } from './sim/sim';

vi.setConfig({ testTimeout: 60_000 });

const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function newGame(): Sim {
  const sim = new Sim(terrain);
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  Object.assign(sim.stock.scots, { food: 700, wood: 700, gold: 500, stone: 400 });
  return sim;
}
const run = (sim: Sim, town: Defender, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) { town.think(sim); sim.tick(); sim.takeEvents(); } };
const types = (sim: Sim, civ: string) => [...sim.buildings.values()].filter((b) => b.owner === civ).map((b) => b.type);

test('now the town belongs to the other side, and the player has the camp', () => {
  const sim = newGame();
  expect(types(sim, 'scots').filter((t) => t === 'gate')).toHaveLength(4);
  expect(types(sim, 'scots')).toContain('town_center');
  expect(types(sim, 'england')).toEqual(expect.arrayContaining(['barracks', 'stable', 'siege_workshop']));
  expect(types(sim, 'england')).not.toContain('town_center');
  expect(types(sim, 'england')).not.toContain('wall');
});

test('the town arms itself and mans its walls, but stays at home', () => {
  const sim = newGame();
  const town = new Defender('scots', 'normal');
  const before = types(sim, 'england').length;
  run(sim, town, 14 * 60);
  const soldiers = [...sim.units.values()].filter((u) => u.owner === 'scots' && !['citizen'].includes(u.kind));
  const above = [...sim.buildings.values()].reduce((n, b) => n + (b.owner === 'scots' ? b.aboard?.length ?? 0 : 0), 0) + soldiers.filter((u) => u.post).length;
  expect(above).toBeGreaterThan(3);
  expect(soldiers.length).toBeGreaterThan(9);
  expect(soldiers.length).toBeLessThan(26);
  expect(soldiers.every((u) => u.x > -4 * SCALE)).toBe(true);
  expect(types(sim, 'england')).toHaveLength(before);
  expect(types(sim, 'scots').filter((t) => t === 'town_center')).toHaveLength(1);
});

test('the relief comes after a while, and saving does not change the clock or the game', () => {
  const [sim, town] = [newGame(), new Defender('scots', 'normal')];
  expect(town.left(0)).toBe(25 * 60);
  run(sim, town, 100);
  expect(town.left(sim.time)).toBe(25 * 60 - 100);
  const again = Sim.restore(terrain, JSON.parse(JSON.stringify(sim.save())));
  const twin = Defender.bring('scots', JSON.parse(JSON.stringify(town.save())));
  run(sim, town, 100);
  run(again, twin, 100);
  expect(again.checksum()).toBe(sim.checksum());
});

test('behind closed walls the work goes on, and a few in front of them are driven away', () => {
  const sim = newGame();
  const town = new Defender('scots', 'normal');
  run(sim, town, 5 * 60);
  const centre = [...sim.buildings.values()].find((b) => b.owner === 'scots' && b.type === 'town_center')!;
  const foes = Array.from({ length: 4 }, (_, i) => sim.addUnit('england', 'archer', centre.x - 9 * SCALE, centre.z + i * SCALE));
  for (const u of foes) u.hold = true;
  let hidden = 0;
  for (let i = 0; i < 240; i++) { run(sim, town, 1); hidden = Math.max(hidden, sim.sheltered('scots')); }
  expect(hidden).toBe(0);
  expect(foes.filter((u) => sim.units.has(u.id))).toHaveLength(0);
});

test('the relief marches in from the edge of the map, more follow, and they go for the camp', () => {
  const sim = newGame();
  sim.time = 25 * 60 * TICKS_PER_SECOND - 20;
  const town = new Defender('scots', 'normal');
  const soldiers = () => [...sim.units.values()].filter((u) => u.owner === 'scots' && u.kind !== 'citizen');
  const before = new Set(soldiers().map((u) => u.id));
  run(sim, town, 1);
  expect(town.takeNews()).toEqual([]);
  run(sim, town, 2);
  const army = soldiers().filter((u) => !before.has(u.id) && Math.abs(u.z) > 12 * SCALE);
  expect(army.length).toBeGreaterThanOrEqual(12);
  expect(town.takeNews()).toEqual([{ x: expect.any(Number), z: expect.any(Number), count: army.length, first: true }]);
  expect(town.takeNews()).toEqual([]);
  // the next ones are on their way
  expect(town.left(sim.time)).toBeGreaterThan(60);
  const twin = Defender.bring('scots', JSON.parse(JSON.stringify(town.save())));
  expect(twin.left(sim.time)).toBe(town.left(sim.time));
  const camp = () => [...sim.buildings.values()].filter((b) => b.owner === 'england').reduce((n, b) => n + 1 - b.damage / 1e6, 0);
  const whole = camp();
  run(sim, town, 110);
  expect(camp()).toBeLessThan(whole);
  run(sim, town, 60);
  expect(town.takeNews()).toEqual([expect.objectContaining({ first: false })]);
});
