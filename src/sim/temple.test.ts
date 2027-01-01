import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { FIGHTERS, SCALE, TEMPLE, type BuildingType, type Civ } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = () => new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [] });
const run = (sim: Sim, seconds: number, player?: Opponent) => { for (let i = 0; i < seconds * 10; i++) { player?.think(sim); sim.tick(); } };
const full = (civ: Civ, kind: string) => FIGHTERS[civ][kind]!.health;
/** What a wounded unit has gained after ten seconds next to a building. */
function gain(civ: Civ, building: BuildingType, kind: string, z = 0, owner = civ) {
  const sim = field();
  sim.addBuilding(owner, building, 0, 0, 0);
  const unit = sim.addUnit(civ, kind, at(4), at(z));
  unit.health = 100;
  run(sim, 10);
  return unit.health - 100;
}

test('the wounded get well next to their temple', () => {
  expect(gain('england', 'temple', 'infantry')).toBe(10 * TEMPLE.life);
  expect(gain('england', 'temple', 'citizen')).toBe(10 * TEMPLE.life);
});

test('not far from it, not at the one of somebody else, and no machines', () => {
  expect(gain('england', 'temple', 'infantry', 15)).toBe(0);
  expect(gain('england', 'temple', 'ram')).toBe(0);
  expect(gain('england', 'house', 'infantry')).toBe(0);
  const sim = field();
  sim.addBuilding('france', 'temple', 0, 0, 0);
  const unit = sim.addUnit('england', 'citizen', at(4), 0);
  unit.health = 100;
  run(sim, 5);
  expect(unit.health).toBe(100);
});

test('who has no temple gets well at the town center', () => {
  expect(gain('vikings', 'town_center', 'infantry')).toBe(10 * TEMPLE.life);
  expect(gain('england', 'town_center', 'infantry')).toBe(0);
});

test('nobody gets well while he is being hit, nor above his full health', () => {
  const sim = field();
  sim.addBuilding('england', 'temple', 0, 0, 0);
  const unit = sim.addUnit('england', 'infantry', at(4), 0);
  unit.health = 100;
  unit.sore = sim.time;
  run(sim, TEMPLE.wait - 1);
  expect(unit.health).toBe(100);
  run(sim, 90);
  expect(unit.health).toBe(full('england', 'infantry'));
});

test('the computer takes its wounded hero out of the fight and sends it back when it is well', () => {
  const sim = field();
  Object.assign(sim.stock.france, { food: 0, wood: 0, gold: 0, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-22), 0, 0);
  const temple = sim.addBuilding('france', 'temple', at(-20), at(8), 0);
  sim.addBuilding('england', 'town_center', at(20), 0, 0);
  const hero = sim.addUnit('france', 'hero', at(5), 0);
  for (let i = 0; i < 8; i++) sim.addUnit('france', 'infantry', at(6), at(i * 0.7 - 2));
  const player = new Opponent('france', 'normal', () => true, -400 * 10);
  run(sim, 2, player);
  hero.health = 250;
  run(sim, 40, player);
  expect(Math.hypot(hero.x - temple.x, hero.z - temple.z)).toBeLessThan(at(TEMPLE.reach + 2));
  expect(hero.health).toBeGreaterThan(250);
  run(sim, 100, player);
  expect(hero.health).toBeGreaterThanOrEqual(full('france', 'hero') * 0.9);
  expect(player.save().resting).toEqual([]);
});
