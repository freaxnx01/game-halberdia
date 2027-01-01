import { describe, expect, test } from 'vitest';
import { TRUCE } from './pacts';
import { SCALE } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
/** France has a village, England has nobody but may still have something in store. */
function start(food: number) {
  const sim = new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [] });
  sim.surrenders = true;
  sim.addBuilding('france', 'town_center', at(-20), 0, 0);
  sim.addUnit('france', 'infantry', at(-14), 0);
  sim.addBuilding('england', 'town_center', at(16), 0, 0);
  sim.addBuilding('england', 'house', at(16), at(8), 0);
  sim.addBuilding('england', 'tower', at(10), 0, 0);
  Object.assign(sim.stock.england, { food, wood: 900, gold: 900, stone: 900 });
  Object.assign(sim.stock.france, { food: 0, wood: 0, gold: 0, stone: 0 });
  return sim;
}
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); return sim; };

describe('a side without people', () => {
  test('gives up when it cannot train anybody any more', () => {
    const sim = run(start(20), 30);
    expect(sim.isBeaten('england')).toBe(true);
    expect(sim.isBeaten('france')).toBe(false);
    expect(sim.takeEvents().filter((e) => e.type === 'surrender')).toEqual([{ type: 'surrender', owner: 'england' }]);
    // what is left there harms nobody and is no target
    expect(sim.hostile('england', 'france')).toBe(false);
    expect(sim.buildings.size).toBe(4);
  });

  test('goes on as long as there is food for a citizen, somebody in training or somebody inside', () => {
    expect(run(start(60), 100).isBeaten('england')).toBe(false);
    const learning = start(50);
    learning.issue({ type: 'train', owner: 'england', building: [...learning.buildings.values()].find((b) => b.owner === 'england')!.id, kind: 'citizen', count: 1 });
    expect(run(learning, 100).isBeaten('england')).toBe(false);
    const hiding = start(20);
    const citizen = hiding.addUnit('england', 'citizen', at(12), 0);
    hiding.issue({ type: 'bell', owner: 'england' });
    expect(run(hiding, 200).isBeaten('england')).toBe(false);
    expect(citizen.id).toBeGreaterThan(0);
  });

  test('may hope for gifts while it has peace with somebody', () => {
    const sim = start(20);
    sim.pacts.ask('england', 'france', 'truce', 0);
    sim.pacts.ask('france', 'england', 'truce', 0);
    expect(run(sim, TRUCE - 10).isBeaten('england')).toBe(false);
    expect(run(sim, 30).isBeaten('england')).toBe(true);
  });

  test('stays beaten in a saved game, and only where it is asked for', () => {
    const terrain = { halfSize: at(30), circles: [], deposits: [], boxes: [] };
    const saved = JSON.parse(JSON.stringify(run(start(20), 30).save()));
    expect(Sim.restore(terrain, saved).isBeaten('england')).toBe(true);
    const siege = start(20);
    siege.surrenders = false;
    expect(run(siege, 100).isBeaten('england')).toBe(false);
  });
});
