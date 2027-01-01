import { expect, test } from 'vitest';
import { MILL, SCALE, START_STOCK, TICKS_PER_SECOND, takes, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = (more: Partial<Terrain> = {}): Terrain => ({ halfSize: at(20), circles: [], deposits: [], boxes: [], ...more });
const lake = { water: [{ x: at(8), z: 0, r: at(3) }] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };

/** Food in the bag of a farmer after a while. */
function harvest(prepare: (sim: Sim) => void, owner: Civ = 'england'): number {
  const sim = new Sim(land());
  sim.addBuilding(owner, 'farm', 0, 0, 0);
  prepare(sim);
  const farmer = sim.addUnit(owner, 'citizen', 0, 0);
  sim.issue({ type: 'gather', owner, units: [farmer.id], deposit: [...sim.deposits.values()][0]!.id });
  run(sim, 24);
  return farmer.load?.amount ?? 0;
}

test('fields near an own mill bring more, and only one mill counts', () => {
  const plain = harvest(() => {});
  const milled = harvest((sim) => sim.addBuilding('england', 'mill', at(4), 0, 0));
  expect(plain).toBeGreaterThan(4);
  expect(milled / plain).toBeGreaterThan(1 + MILL.more / 100 - 0.12);
  expect(harvest((sim) => { sim.addBuilding('england', 'mill', at(4), 0, 0); sim.addBuilding('england', 'mill', at(-4), 0, 0); })).toBe(milled);
  expect(harvest((sim) => sim.addBuilding('england', 'mill', at(MILL.reach + 2), 0, 0))).toBe(plain);
  expect(harvest((sim) => sim.addBuilding('france', 'mill', at(4), 0, 0))).toBe(plain);
  expect(harvest((sim) => { Object.assign(sim.addBuilding('england', 'mill', at(4), 0, 0), { done: false, work: 0 }); })).toBe(plain);
});

test('a mill takes food, but no wood', () => {
  expect([takes('citizen', 'mill', 'food'), takes('citizen', 'mill', 'wood'), takes('citizen', 'settlement', 'wood'), takes('fishing_boat', 'mill', 'food'), takes('fishing_boat', 'dock', 'food')]).toEqual([true, false, true, false, true]);
  const sim = new Sim(land());
  const mill = sim.addBuilding('england', 'mill', 0, 0, 0);
  const [cook, woodcutter] = (['food', 'wood'] as const).map((resource, i) => Object.assign(sim.addUnit('england', 'citizen', at(3), at(i)), { load: { resource, amount: 5 } }));
  sim.issue({ type: 'deliver', owner: 'england', units: [cook!.id, woodcutter!.id], building: mill.id });
  run(sim, 8);
  expect(sim.stock.england).toEqual({ ...START_STOCK, food: START_STOCK.food + 5 });
  expect(woodcutter!.load?.amount).toBe(5);
});

test('it is a water mill close to open water', () => {
  const sim = new Sim(land(lake));
  expect([sim.byWater(at(3.5), 0), sim.byWater(at(-4), 0)]).toEqual([true, false]);
  expect(new Sim(land({ ice: lake.water })).byWater(at(3.5), 0)).toBe(false);
});

test('in the time of the vikings nobody has wind mills yet', () => {
  const sim = new Sim(land(lake));
  expect([sim.canPlace('saxons', 'mill', at(3.5), 0, 0), sim.canPlace('saxons', 'mill', at(-4), 0, 0)]).toEqual([true, false]);
  expect([sim.canPlace('england', 'mill', at(3.5), 0, 0), sim.canPlace('england', 'mill', at(-4), 0, 0)]).toEqual([true, true]);
});
