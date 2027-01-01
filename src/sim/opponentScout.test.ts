import { expect, test, vi } from 'vitest';

// the sides come from the address, before the map is made
vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=france' } }); });
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent, type Level } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

function village(level: Level, soldiers = 12): { sim: Sim; player: Opponent } {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const centre = [...sim.buildings.values()].find((b) => b.owner === 'france' && b.type === 'town_center')!;
  for (let i = 0; i < soldiers; i++) sim.addUnit('france', 'infantry', centre.x + (i % 6) * SCALE, centre.z + 5 * SCALE + Math.floor(i / 6) * SCALE);
  sim.stock.france = { food: 3000, wood: 3000, gold: 3000, stone: 3000 };
  return { sim, player: new Opponent('france', level) };
}
const scoutsOf = (sim: Sim) => [...sim.units.values()].filter((u) => u.owner === 'france' && u.kind === 'scout');
function play({ sim, player }: ReturnType<typeof village>, seconds: number, until = () => false): void {
  for (let i = 0; i < seconds * 10 && !until(); i++) { player.think(sim); sim.tick(); }
}

test('the computer sends one scout out, the easy one does without', () => {
  const [normal, easy] = [village('normal'), village('easy')];
  play(normal, 120, () => scoutsOf(normal.sim).some((u) => u.scout));
  expect(scoutsOf(normal.sim)).toHaveLength(1);
  play(easy, 120);
  expect(scoutsOf(easy.sim)).toHaveLength(0);
});

test('when the soldiers set out he goes with them, and a dead one is not replaced at once', () => {
  const made = village('normal', 20);
  const { sim, player } = made;
  Object.assign(player, { nextAttack: 40 });
  play(made, 150, () => scoutsOf(sim).some((u) => u.ward !== undefined));
  const [scout] = scoutsOf(sim);
  expect(sim.units.get(scout!.ward!)!.owner).toBe('france');
  sim.units.delete(scout!.id);
  play(made, 30);
  expect(scoutsOf(sim)).toHaveLength(0);
});
