import { expect, test } from 'vitest';
import { readCommand } from '../net/commands';
import { FIGHTERS, RAILGUN, SCALE, TICKS_PER_SECOND } from './rules';
import { Sim, type Terrain } from './sim';

const S = SCALE;
const empty: Terrain = { halfSize: 32 * S, circles: [], boxes: [], deposits: [], from: 4 };
function valley(gold = 1000) {
  const sim = new Sim(empty);
  const [a, b] = [sim.addBuilding('england', 'station', -12 * S, 0, 0), sim.addBuilding('england', 'station', 12 * S, 4 * S, 1)];
  sim.stock.england = { food: 0, wood: 1000, gold, stone: 0 };
  const wait = (seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
  const arm = (id = a.id) => { sim.issue({ type: 'railgun', owner: 'england', building: id }); wait(0.2); };
  return { sim, a, b, wait, arm };
}

test('a train gets one gun, whichever of its stations it is asked at', () => {
  const { sim, a, b, wait, arm } = valley();
  arm();
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'norail' });
  wait(3);
  arm(b.id);
  expect(sim.lineOf(a)!.line.gun).toBeDefined();
  expect(sim.stock.england.wood).toBe(1000 - RAILGUN.cost.wood);
  arm();
  expect(sim.stock.england.wood).toBe(1000 - RAILGUN.cost.wood);
});

test('nothing without gold', () => {
  const { sim, a, wait, arm } = valley(10);
  wait(3);
  arm();
  expect(sim.lineOf(a)!.line.gun).toBeUndefined();
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'resources' });
});

test('it fires far at men and at buildings, and not without a gun', () => {
  const damage = (armed: boolean) => {
    const { sim, wait, arm } = valley();
    wait(3);
    if (armed) arm();
    const house = sim.addBuilding('france', 'house', -10 * S, 14 * S, 0);
    const man = sim.addUnit('france', 'citizen', -7 * S, -8 * S);
    // somebody has to see them for the gunners
    sim.addUnit('england', 'scout', -9 * S, 7 * S);
    sim.addUnit('england', 'scout', -10 * S, -6 * S);
    wait(30);
    return [house.damage, FIGHTERS.france.citizen!.health - (sim.units.get(man.id)?.health ?? 0)];
  };
  expect(damage(false)).toEqual([0, 0]);
  for (const n of damage(true)) expect(n).toBeGreaterThan(0);
});

test('saved, in the checksum, over the net', () => {
  const { sim, a, wait, arm } = valley();
  wait(3);
  arm();
  const again = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
  expect(again.lineOf(again.buildings.get(a.id)!)!.line.gun).toBe(sim.lineOf(a)!.line.gun);
  expect(again.checksum()).toBe(sim.checksum());
  expect(readCommand({ type: 'railgun', owner: 'england', building: 3 }, 'england')).toEqual({ type: 'railgun', owner: 'england', building: 3 });
});
