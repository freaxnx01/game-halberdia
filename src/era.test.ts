import { expect, test } from 'vitest';
import { agesOf, firstAge, isStocked, readEra, startOf, upToDate } from './era';
import { ALL_CIVS, everTrains, FIGHTERS, LAST_AGE, SCALE, TICKS_PER_SECOND, TRAINING } from './sim/rules';
import { Opponent } from './sim/opponent';
import { Sim } from './sim/sim';
import { CIVS, startUnits, terrainFor, villagePlacements } from './layout';
import { placeOf, missionOf } from './campaign';

test('the address tells the year or the first age, and nonsense is ignored', () => {
  expect(readEra('?year=1386')).toEqual({ year: 1386 });
  expect(readEra('?from=3')).toEqual({ from: 3 });
  expect(readEra('?start=centre&from=2')).toEqual({ from: 2, start: 'centre' });
  expect([startOf('?start=nothing'), startOf('?own=england&start=castle'), startOf('?start=nothing&mode=siege'), startOf('?start=centre&year=1386')]).toEqual(['nothing', 'village', 'village', 'village']);
  expect(readEra('?from=3&start=village')).toEqual({ from: 3, start: 'village' });
  for (const bad of ['?own=england', '?from=1', '?from=9', '?from=x', '?own=swiss&year=-3', '?map=lakes&year=1.5', '?map=lakes&year=99999']) expect(readEra(bad), bad).toEqual({});
});

test('who comes without having chosen anything begins with a town centre, an older address keeps its village', () => {
  expect(['', '?look=own', '?fog=off'].map(startOf)).toEqual(['centre', 'centre', 'centre']);
  expect(['?own=england&rival=france', '?map=drawn&plan=1s', '?daily=5', '?mode=creative', '?year=1386'].map(startOf)).toEqual(Array(5).fill('village'));
});

test('old battles know no revolution, new ones begin with it', () => {
  expect(agesOf({ year: 1386 })).toEqual({ until: 2 });
  expect(agesOf({ year: 1798 })).toEqual({ from: 3, until: 3 });
  expect(agesOf({ year: 1900 })).toEqual({ from: 4 });
  expect([agesOf({}), agesOf({ from: 2 })]).toEqual([{}, { from: 2 }]);
  expect(agesOf({ year: missionOf(placeOf('napoleon.0')!).year })).toEqual({ from: 3, until: 3 });
});

test('the first soldiers belong to their time', () => {
  expect((['infantry', 'archer', 'citizen'] as const).map((kind) => upToDate('england', kind, 3))).toEqual(['line', 'rifleman', 'citizen']);
  expect(upToDate('france', 'archer', 3)).toBe('line');
  expect(upToDate('france', 'infantry', 4)).toBe('fusilier');
  expect(upToDate('france', 'archer', 2)).toBe('gunner');
  expect(upToDate('ottomans', 'archer', firstAge('ottomans', 3))).toBe('archer');
  expect(upToDate('england', 'infantry', 1)).toBe('infantry');
  for (const kind of ['line', 'rifleman', 'hussar', 'fieldgun', 'liner']) expect(TRAINING.habsburg[kind] && FIGHTERS.habsburg[kind]).toBeTruthy();
});

test('everybody starts in the chosen age, and the computer makes use of it', () => {
  const sim = new Sim({ ...terrainFor({ trees: ['tree'], bush: false, ores: ['gold', 'stone'] }), from: 3 });
  expect([sim.age.england, sim.age.france, sim.age.habsburg, sim.age.ottomans, sim.age.vikings]).toEqual([3, 3, 3, LAST_AGE.ottomans, 1]);
  expect(sim.progress('france', 'revolution')).toBe('done');
  const civ = CIVS[1]!;
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
    for (const { kind, x, z } of startUnits(side, 3)) sim.addUnit(side, kind, Math.round(x * SCALE), Math.round(z * SCALE));
  }
  const computer = new Opponent(civ, 'normal');
  const kinds = new Set<string>();
  for (let i = 0; i < 15 * 60 * TICKS_PER_SECOND && !(kinds.has('hussar') && kinds.has('fieldgun')); i++) {
    computer.think(sim);
    sim.tick();
    if (i % 50 === 0) for (const u of sim.units.values()) if (u.owner === civ) kinds.add(u.kind);
  }
  expect([...kinds]).toEqual(expect.arrayContaining(['line', 'hussar', 'fieldgun']));
  expect(kinds.has('infantry')).toBe(false);
});

test('in no age do the soldiers see each other before anybody has given an order', () => {
  for (const age of [1, 2, 3, 4] as const) {
    const sim = new Sim(terrainFor({ trees: ['tree'], bush: false, ores: ['gold', 'stone'] }));
    for (const side of CIVS) for (const { kind, x, z } of startUnits(side, age)) sim.addUnit(side, kind, Math.round(x * SCALE), Math.round(z * SCALE));
    for (let i = 0; i < 100; i++) sim.tick();
    expect([...sim.units.values()].filter((u) => u.foe !== null).map((u) => u.kind), `age ${age}`).toEqual([]);
  }
});

test('the computer may train everything its people has, up to the last age', () => {
  for (const civ of ALL_CIVS) for (const kind of Object.keys(TRAINING[civ])) expect(everTrains(civ, kind), `${civ} ${kind}`).toBe(true);
  expect(TRAINING.france.fusilier!.age).toBe(4);
});

test('whoever begins in a later age has more in store, but not in missions', () => {
  const stock = (from: 1 | 2 | 3 | 4, civ: 'france' | 'scots' = 'france', stocked = true) => new Sim({ halfSize: 32 * SCALE, circles: [], boxes: [], deposits: [], from, stocked }).stock[civ];
  expect(stock(1)).toEqual({ food: 400, wood: 300, gold: 100, stone: 200 });
  for (const age of [2, 3, 4] as const) expect(stock(age).gold).toBeGreaterThan(stock(age - 1 as 1).gold);
  expect(stock(4, 'scots')).toEqual(stock(2)); // they do not get any further
  expect(stock(4, 'france', false)).toEqual(stock(1));
  expect(['?own=england&from=4', '?year=1870', '?campaign=steam.0', '?daily=5&from=3', '?mode=siege&from=2'].map(isStocked)).toEqual([true, true, false, false, false]);
});
