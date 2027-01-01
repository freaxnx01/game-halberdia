import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
/** Six swordsmen attack a village that so many others guard; how many are left after a minute, and where. */
function attack(guards: number) {
  const sim = new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [] });
  Object.assign(sim.stock.france, { food: 0, wood: 0, gold: 0, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-20), 0, 0);
  const goal = sim.addBuilding('england', 'town_center', at(16), 0, 0);
  for (let i = 0; i < 6; i++) sim.addUnit('france', 'infantry', at(2), at(i * 0.7 - 2));
  for (let i = 0; i < guards; i++) sim.addUnit('england', 'infantry', at(10 + (i % 3) * 0.7), at(Math.floor(i / 3) * 0.7 - 2));
  const player = new Opponent('france', 'normal', () => true, -400 * 10);
  for (let i = 0; i < 700; i++) { player.think(sim); sim.tick(); }
  const men = [...sim.units.values()].filter((u) => u.owner === 'france');
  return { men, hurt: goal.damage };
}

test('an attack that has no chance is broken off, and the soldiers go home', () => {
  const { men } = attack(15);
  expect(men.length).toBeGreaterThanOrEqual(2);
  for (const u of men) expect(u.x).toBeLessThan(at(-8));
});

test('against a few guards it goes on', () => {
  expect(attack(2).hurt).toBeGreaterThan(0);
});
