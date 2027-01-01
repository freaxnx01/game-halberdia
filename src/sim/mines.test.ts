import { beforeEach, expect, test } from 'vitest';
import { FIGHTERS, MINE, SCALE, TRAINING } from './rules';
import { Sim, type SimEvent, type SimUnit, type Terrain } from './sim';
import { readCommand } from '../net/commands';

const at = (n: number) => Math.round(n * SCALE);
const terrain = (): Terrain => ({ halfSize: at(32), circles: [], boxes: [], deposits: [], water: [{ x: 0, z: 0, r: at(20) }], from: 4 });
let sim: Sim;
let events: SimEvent[];
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); } };
const ship = (kind: string, x: number, owner: 'england' | 'france' = 'england', z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const go = (unit: SimUnit, x: number, z = 0) => sim.issue({ type: 'move', owner: unit.owner, units: [unit.id], targets: [[at(x), at(z)]] });
const lay = (unit: SimUnit) => { sim.issue({ type: 'mine', owner: unit.owner, units: [unit.id] }); run(0.2); };
beforeEach(() => { events = []; sim = new Sim(terrain()); sim.stock.england = { food: 0, wood: 0, gold: 500, stone: 0 }; });

test('a minelayer drops mines for gold, not too close to each other', () => {
  const layer = ship('minelayer', 0);
  expect(TRAINING.england.minelayer).toMatchObject({ building: 'dock', age: 4 });
  lay(layer);
  expect(sim.mines).toHaveLength(1);
  expect(sim.stock.england.gold).toBe(500 - MINE.gold);
  lay(layer);
  expect(sim.mines).toHaveLength(1);
  expect(events).toContainEqual({ type: 'refused', owner: 'england', reason: 'minefield' });
  lay(ship('cruiser', 5));
  expect(sim.mines).toHaveLength(1);
});

test('nobody can lay what they cannot pay', () => {
  sim.stock.england.gold = MINE.gold - 1;
  lay(ship('minelayer', 0));
  expect(sim.mines).toHaveLength(0);
  expect(events).toContainEqual({ type: 'refused', owner: 'england', reason: 'resources' });
});

test('the enemy strikes it and is hurt, own ships pass', () => {
  const layer = ship('minelayer', 0);
  lay(layer);
  go(layer, -8);
  run(20);
  const own = ship('warship', 5);
  go(own, -5);
  run(40);
  expect(sim.mines).toHaveLength(1);
  expect(own.health).toBe(FIGHTERS.england.warship!.health);
  go(own, -8, 8);
  sim.units.delete(own.id);
  sim.units.delete(layer.id);
  const enemy = ship('cruiser', 6, 'france');
  go(enemy, -6);
  run(20);
  expect(sim.mines).toHaveLength(0);
  expect(events.some((e) => e.type === 'blast' && e.what === 'seamine')).toBe(true);
  expect(enemy.health).toBeLessThan(FIGHTERS.france.cruiser!.health * 0.85);
  expect(enemy.health).toBeGreaterThan(0);
});

test('a hostile minelayer finds mines and clears them unhurt', () => {
  lay(ship('minelayer', 0));
  sim.units.clear();
  expect(sim.knowsMine('france', sim.mines[0]!)).toBe(false);
  expect(sim.knowsMine('england', sim.mines[0]!)).toBe(true);
  const sweeper = ship('minelayer', 3, 'france');
  run(1);
  expect(sim.knowsMine('france', sim.mines[0]!)).toBe(true);
  go(sweeper, -4);
  run(20);
  expect(sim.mines).toHaveLength(0);
  expect(events).toContainEqual({ type: 'swept', owner: 'france', x: 0, z: 0 });
  expect(sweeper.health).toBe(FIGHTERS.france.minelayer!.health);
});

test('mines are saved, counted in the checksum and allowed over the net', () => {
  const bare = sim.checksum();
  lay(ship('minelayer', 0));
  expect(sim.checksum()).not.toBe(bare);
  const again = Sim.restore(terrain(), JSON.parse(JSON.stringify(sim.save())));
  expect(again.mines).toEqual(sim.mines);
  expect(again.checksum()).toBe(sim.checksum());
  expect(readCommand({ type: 'mine', owner: 'england', units: [1] }, 'england')).toEqual({ type: 'mine', owner: 'england', units: [1] });
});
