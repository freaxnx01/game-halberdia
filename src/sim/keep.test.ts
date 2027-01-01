import { expect, test } from 'vitest';
import { FORT, healthOfType, isFortress, KEEP, roomOf, SCALE, TOWERS } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = () => new Sim({ halfSize: at(24), circles: [], deposits: [], boxes: [] });

test('a castle can be built from the start, and stands between tower and star fort', () => {
  const sim = land();
  Object.assign(sim.stock.france, { wood: 5000, gold: 5000, stone: 5000 });
  const man = sim.addUnit('france', 'citizen', at(8), 0);
  sim.issue({ type: 'place', owner: 'france', units: [man.id], building: 'keep', x: 0, z: 0, turns: 0, queue: false });
  sim.tick(); sim.tick();
  expect([...sim.buildings.values()].map((b) => b.type)).toEqual(['keep']);
  expect([TOWERS.france.range < KEEP.range, KEEP.range < FORT.range]).toEqual([true, true]);
  expect([healthOfType('france', 'keep') < healthOfType('france', 'fort'), isFortress('keep'), isFortress('tower')]).toEqual([true, true, false]);
});

test('it shoots arrows, and so do the archers inside', () => {
  const sim = land();
  const keep = sim.addBuilding('france', 'keep', 0, 0, 0);
  const men = Array.from({ length: 4 }, (_, i) => sim.addUnit('france', 'archer', at(-3.5), at(i * 0.4)));
  sim.issue({ type: 'board', owner: 'france', units: men.map((u) => u.id), ship: keep.id });
  for (let i = 0; i < 100; i++) sim.tick();
  expect(keep.aboard).toHaveLength(Math.min(4, roomOf('keep')));
  const foe = sim.addUnit('england', 'infantry', at(2 + KEEP.range - 1), 0);
  foe.hold = true;
  const missiles = new Set<string | null>();
  for (let i = 0; i < 40; i++) { sim.tick(); for (const shot of sim.shots) missiles.add(shot.missile); }
  expect([...missiles]).toEqual(['arrow']);
  expect(foe.health).toBeLessThan(500 - KEEP.attack);
});
