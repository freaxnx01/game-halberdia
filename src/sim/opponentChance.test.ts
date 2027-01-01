import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
/** Ten swordsmen at home after their first wave, the next one is due in ten minutes. Do they attack a village with so many guards? */
function attacks(guards: number, waves = 1, level: 'easy' | 'normal' = 'normal') {
  const sim = new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [] });
  Object.assign(sim.stock.france, { food: 0, wood: 0, gold: 0, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-20), 0, 0);
  const goal = sim.addBuilding('england', 'town_center', at(20), 0, 0);
  for (let i = 0; i < 10; i++) sim.addUnit('france', 'infantry', at(-16), at(i * 0.7 - 3));
  for (let i = 0; i < guards; i++) sim.addUnit('england', 'infantry', at(16), at(i * 0.7 - 3));
  const player = Opponent.restore('france', { ...new Opponent('france', level).save(), waves, nextAttack: 600 });
  for (let i = 0; i < 600; i++) { player.think(sim); sim.tick(); }
  return goal.damage > 0 || [...sim.units.values()].some((u) => u.owner === 'france' && u.x > at(5));
}

test('it does not wait for a bigger army when hardly anybody is left over there', () => {
  expect(attacks(1)).toBe(true);
  expect(attacks(8)).toBe(false);
});

test('but the first wave comes when it is due, and the easy one never hurries', () => {
  expect(attacks(1, 0)).toBe(false);
  expect(attacks(1, 1, 'easy')).toBe(false);
});

/** Three of thirteen are already out there attacking, the next wave is far off. How many go in the end? */
function join(guards: number, level: 'easy' | 'normal' = 'normal') {
  const sim = new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [] });
  Object.assign(sim.stock.france, { food: 0, wood: 0, gold: 0, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-20), 0, 0);
  sim.addBuilding('england', 'town_center', at(20), 0, 0);
  const first = [0, 1, 2].map((i) => sim.addUnit('france', 'infantry', at(-4), at(i)).id);
  const home = Array.from({ length: 10 }, (_, i) => sim.addUnit('france', i % 2 ? 'archer' : 'infantry', at(-16), at(i * 0.7 - 3)).id);
  for (let i = 0; i < guards; i++) sim.addUnit('england', 'infantry', at(18), at(i * 0.7 - 3));
  const player = Opponent.restore('france', { ...new Opponent('france', level).save(), waves: 1, nextAttack: 600, attackers: first });
  for (let i = 0; i < 60; i++) { player.think(sim); sim.tick(); }
  return home.filter((id) => (sim.units.get(id)?.x ?? 0) > at(-14)).length;
}

test('once the enemy is nearly beaten, everybody goes and ends it, instead of waiting at home', () => {
  expect(join(1)).toBe(10);
  expect(join(9)).toBe(0);
  expect(join(1, 'easy')).toBe(0);
});
