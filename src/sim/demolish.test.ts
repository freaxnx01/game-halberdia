import { beforeEach, expect, test } from 'vitest';
import { BUILDINGS, SCALE, TRAINING } from './rules';
import { Sim, healthOf, type SimBuilding } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let stable: SimBuilding;
const wood = BUILDINGS.england.stable.cost.wood!;
const tearDown = (b: SimBuilding, owner: 'england' | 'france' = 'england') => { sim.issue({ type: 'demolish', owner, building: b.id }); sim.tick(); };
beforeEach(() => {
  sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [] });
  sim.addBuilding('england', 'town_center', 0, 0, 0);
  stable = sim.addBuilding('england', 'stable', at(10), 0, 0);
  Object.assign(sim.stock.england, { food: 1000, wood: 1000, gold: 1000, stone: 1000 });
});

test('half of what a building cost comes back', () => {
  expect(sim.salvage(stable).wood).toBe(Math.floor(wood / 2));
  tearDown(stable);
  expect(sim.buildings.has(stable.id)).toBe(false);
  expect(sim.stock.england.wood).toBe(1000 + Math.floor(wood / 2));
});

test('a damaged one gives less, and only its owner may do it', () => {
  stable.damage = Math.round(healthOf(stable) / 2);
  tearDown(stable, 'france');
  expect(sim.buildings.has(stable.id)).toBe(true);
  tearDown(stable);
  expect(sim.stock.england.wood).toBe(1000 + Math.floor(wood / 4));
});

test('what was paid for in the queue comes back whole', () => {
  sim.issue({ type: 'train', owner: 'england', building: stable.id, kind: 'cavalry', count: 1 });
  sim.tick();
  expect(sim.stock.england.food).toBe(1000 - (TRAINING.england.cavalry!.cost.food ?? 0));
  tearDown(stable);
  expect(sim.stock.england.food).toBe(1000 + (sim.salvage(stable).food ?? 0));
});

test('nobody tears down the last building and loses by mistake', () => {
  tearDown(stable);
  const [last] = [...sim.buildings.values()];
  tearDown(last!);
  expect(sim.buildings.has(last!.id)).toBe(true);
  expect(sim.isBeaten('england')).toBe(false);
});

test('all of it, if that was chosen before the game', () => {
  sim.issue({ type: 'whole', on: true });
  tearDown(stable);
  expect(sim.stock.england.wood).toBe(1000 + wood);
  expect(JSON.parse(JSON.stringify(sim.save())).whole).toBe(true);
});

test('a camp is packed up and moves on: all of its cost comes back', () => {
  const camp = sim.addBuilding('england', 'settlement', at(-10), 0, 0);
  expect(sim.salvage(camp)).toEqual(BUILDINGS.england.settlement.cost);
});
