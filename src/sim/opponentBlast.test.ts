import { expect, test, vi } from 'vitest';
import { Opponent } from './opponent';
import { BLAST, SCALE } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

vi.setConfig({ testTimeout: 600_000 });
const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(30), circles: [], deposits: [], boxes: [] };
function run(sim: Sim, player: Opponent, ticks: number, until = () => false): SimEvent[] {
  const all: SimEvent[] = [];
  for (let i = 0; i < ticks && !until(); i++) { player.think(sim); sim.tick(); all.push(...sim.takeEvents()); }
  return all;
}

test('the computer runs away from a burning fuse', () => {
  const sim = new Sim(empty);
  sim.addBuilding('france', 'town_center', at(-20), at(-20), 0);
  const keg = sim.addBuilding('england', 'powder', 0, 0, 0);
  const men = [1, 1.5, -1.5].map((x) => sim.addUnit('france', 'infantry', at(x), at(1))!);
  const health = men.map((m) => m.health);
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  const events = run(sim, new Opponent('france', 'normal'), 60);
  expect(events.some((e) => e.type === 'blast')).toBe(true);
  expect(men.map((m) => m.health)).toEqual(health);
});

test('its bowmen set off kegs when enemies stand beside them, but not as long as their own people are near', () => {
  for (const own of [false, true]) {
    const sim = new Sim(empty);
    sim.addBuilding('france', 'town_center', at(-10), at(-8), 0);
    const keg = sim.addBuilding('england', 'powder', at(0), 0, 0);
    for (const z of [-1, 0, 1]) sim.addUnit('england', 'citizen', at(1.2), at(z));
    const mine = own ? sim.addUnit('france', 'citizen', at(-1.4), 0) : null;
    const health = mine?.health;
    sim.addUnit('france', 'archer', at(-4.6), 0);
    const events = run(sim, new Opponent('france', 'normal'), 60);
    expect(events.some((e) => e.type === 'blast')).toBe(true);
    expect(sim.buildings.has(keg.id)).toBe(false);
    // it waits until its own man is out of the way
    if (mine) expect(mine.health).toBe(health);
  }
});

test('shut out, it blows a hole into the wall with a petard', () => {
  const sim = new Sim(empty);
  sim.age.france = 2;
  Object.assign(sim.stock.france, { food: 0, wood: 1200, gold: 400, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-14), 0, 0);
  const goal = sim.addBuilding('england', 'town_center', at(12), 0, 0);
  for (let i = -5; i <= 5; i++) for (const [x, z] of [[i, -5], [i, 5], [-5, i], [5, i]] as const) sim.addBuilding('england', 'wall', goal.x + at(x), at(z), 0);
  const citizens = [0, 1, 2].map((z) => sim.addUnit('france', 'citizen', at(-6), at(z))!);
  for (let i = 0; i < 8; i++) sim.addUnit('france', 'infantry', at(2), at(i * 0.6 - 2));
  const player = new Opponent('france', 'normal', () => true, -400 * 10);
  let blast = false;
  const events: SimEvent[] = [];
  for (let i = 0; i < 1500 && !blast; i++) { player.think(sim); sim.tick(); const now = sim.takeEvents(); events.push(...now); blast = now.some((e) => e.type === 'blast' && e.what === 'petard'); }
  expect(blast).toBe(true);
  expect(events.some((e) => e.type === 'destroyed' && e.building === 'wall')).toBe(true);
  // everybody has stepped back in time
  expect(citizens.every((u) => sim.units.has(u.id))).toBe(true);
  expect([...sim.units.values()].filter((u) => u.kind === 'infantry').length).toBeGreaterThanOrEqual(7);
  expect(BLAST.petard.wall).toBeGreaterThan(0);
});
