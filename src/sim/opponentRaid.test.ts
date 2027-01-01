import { expect, test } from 'vitest';
import { Opponent, type Level } from './opponent';
import { SCALE } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);

/** England has a house and a field off to the side, France comes with a whole army. */
function raid(level: Level, winter = false) {
  const terrain: Terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [], winter };
  const sim = new Sim(terrain);
  sim.addBuilding('england', 'town_center', at(-14), 0, 0);
  const field = sim.addBuilding('england', 'farm', at(-13), at(12), 0)!;
  sim.addBuilding('france', 'town_center', at(14), 0, 0);
  for (let i = 0; i < 8; i++) sim.addUnit('france', i < 4 ? 'cavalry' : 'infantry', at(8), at(i * 0.7 - 2));
  const player = new Opponent('france', level, () => false, -9000);
  const raiders = new Set<string>();
  let burnt = false;
  for (let i = 0; i < 700; i++) {
    player.think(sim);
    sim.tick();
    for (const u of sim.units.values()) if (u.owner === 'france' && u.foe === field.id) raiders.add(`${u.id} ${u.kind}`);
    burnt ||= !!field.blaze;
  }
  const house = [...sim.buildings.values()].find((b) => b.owner === 'england' && b.type === 'town_center');
  return { raiders: [...raiders], burnt, hit: !house || house.damage > 0 };
}

test('some riders of the computer set fields on fire while the others attack the town', () => {
  const { raiders, burnt, hit } = raid('normal');
  expect(raiders).toHaveLength(3);
  for (const r of raiders) expect(r).toContain('cavalry');
  expect(burnt).toBe(true);
  expect(hit).toBe(true);
});

test('nobody rides to the fields on the easy level, or when snow lies on them', () => {
  expect(raid('easy').raiders).toEqual([]);
  expect(raid('normal', true).raiders).toEqual([]);
});
