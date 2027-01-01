import { expect, test, vi } from 'vitest';
import { Opponent, type Level } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });
const at = (n: number) => Math.round(n * SCALE);
/** A French village without walls that lacks nothing but a castle, and a quarry beside it. */
function village(level: Level = 'normal', winter = false) {
  const sim = new Sim({ halfSize: at(32), circles: [], boxes: [], ...(winter ? { winter } : {}), deposits: [{ key: 'stone:1', resource: 'stone', amount: 5000, x: at(-20), z: at(-14), r: at(0.8) }, { key: 'gold:1', resource: 'gold', amount: 5000, x: at(-26), z: at(-14), r: at(0.8) },
    ...Array.from({ length: 8 }, (_, i) => ({ key: `tree:${i}`, resource: 'wood' as const, amount: 2000, x: at(-30), z: at(8 + i * 1.5), r: at(0.3) }))] });
  sim.addBuilding('england', 'town_center', at(26), 0, 0);
  for (const [type, x, z] of [['town_center', -20, 0], ['barracks', -20, 7], ['stable', -28, -7], ['siege_workshop', -26, 7], ['temple', -28, 1], ['settlement', -23, -12], ['town_center', -27, 14], ['barracks', -20, 14], ['tower', -14, 9]] as const) sim.addBuilding('france', type, at(x), at(z), 0);
  for (let i = 0; i < 24; i++) sim.addUnit('france', 'citizen', at(-16 + (i % 6) * 0.5), at(3 + Math.floor(i / 6) * 0.5));
  for (let i = 0; i < 4; i++) sim.addUnit('france', 'archer', at(-13), at(i * 0.6 - 1));
  Object.assign(sim.stock.france, { food: 100, wood: 300, gold: 200, stone: 0 });
  const player = new Opponent('france', level);
  const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { player.think(sim); sim.tick(); } };
  const all = (type: string) => [...sim.buildings.values()].filter((b) => b.owner === 'france' && b.type === type);
  const cutters = () => [...sim.units.values()].filter((u) => sim.deposits.get(u.gather ?? -1)?.source === 'stone').length;
  return { sim, run, all, cutters };
}

test('the computer sends more people to the quarry until it has enough for a castle', () => {
  const { sim, run, cutters } = village();
  sim.age.france = 2;
  sim.stock.france.stone = 100;
  run(90);
  expect(cutters()).toBeGreaterThanOrEqual(3);
  const easy = village('easy');
  easy.sim.age.france = 2;
  easy.sim.stock.france.stone = 100;
  easy.run(90);
  expect(easy.cutters()).toBeLessThan(cutters());
});

test('it builds one castle on the side of the enemy, with a moat around it and a drawbridge', () => {
  const { sim, run, all } = village();
  Object.assign(sim.stock.france, { wood: 1500, stone: 900, gold: 800 });
  run(660);
  expect(all('keep')).toHaveLength(1);
  const [keep] = all('keep');
  expect(keep!.done).toBe(true);
  expect(keep!.x).toBeGreaterThan(at(-20));
  expect(all('moat').filter((b) => b.done)).toHaveLength(18);
  expect(all('drawbridge').filter((b) => b.done)).toHaveLength(1);
  // and one gets in over the bridge
  const man = sim.addUnit('france', 'archer', at(-8), at(12));
  sim.issue({ type: 'board', owner: 'france', units: [man.id], ship: keep!.id });
  for (let i = 0; i < 600 && !keep!.aboard?.some((u) => u.id === man.id); i++) sim.tick();
  expect(keep!.aboard?.some((u) => u.id === man.id)).toBe(true);
});

test('it holds the bridge up while enemies stand before it, and lets it down afterwards', () => {
  const { sim, run, all } = village();
  Object.assign(sim.stock.france, { wood: 1500, stone: 900, gold: 800 });
  run(660);
  const [bridge] = all('drawbridge');
  const foes = Array.from({ length: 4 }, (_, i) => sim.addUnit('england', 'infantry', bridge!.x + at(i * 0.4), bridge!.z + at(4)));
  run(1);
  expect(bridge!.raised).toBe(true);
  for (const u of foes) u.health = 1;
  run(60);
  expect(bridge!.raised).toBeFalsy();
});

test('in winter the ground is frozen: a castle without a moat', () => {
  const { sim, run, all } = village('normal', true);
  Object.assign(sim.stock.france, { wood: 1500, stone: 900, gold: 800 });
  run(300);
  expect([all('keep').length, all('moat').length]).toEqual([1, 0]);
});

test('it finds the time for it although there is always something else to build', () => {
  const { sim, run, all } = village();
  for (let i = 0; i < 30 && !all('keep').length; i++) {
    Object.assign(sim.stock.france, { food: 900, wood: 900, stone: 900, gold: 900 });
    sim.addBuilding('france', 'house', at(-30 + (i % 10) * 1.5), at(-26 + Math.floor(i / 10) * 1.5), 0);
    run(10);
  }
  expect(all('keep')).toHaveLength(1);
});
