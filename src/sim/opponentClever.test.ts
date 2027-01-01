import { expect, test, vi } from 'vitest';
import { Opponent, type Level } from './opponent';
import { SCALE, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

vi.setConfig({ testTimeout: 600_000 });
const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const go = (sim: Sim, player: Opponent, seconds: number, until = () => false, gifts?: Civ) => { for (let i = 0; i < seconds * 10 && !until(); i++) { if (gifts && i % 100 === 0) sim.stock[gifts] = { food: 0, wood: 1500, gold: 1500, stone: 0 }; player.think(sim); sim.tick(); } };

/** Ten soldiers against a village with one guard: do they set out? */
function setsOut(terrain: Partial<Terrain>, owner: Civ = 'france', kind = 'infantry') {
  const sim = new Sim({ ...empty, ...terrain });
  Object.assign(sim.stock[owner], { food: 0, wood: 0, gold: 0, stone: 0 });
  if (kind === 'gunner') sim.age[owner] = 2;
  sim.addBuilding(owner, 'town_center', at(-20), 0, 0);
  sim.addBuilding('england', 'town_center', at(20), 0, 0);
  for (let i = 0; i < 10; i++) sim.addUnit(owner, kind, at(-16), at(i * 0.7 - 3));
  sim.addUnit('england', 'infantry', at(16), 0);
  go(sim, Opponent.restore(owner, { ...new Opponent(owner, 'normal').save(), waves: 1, nextAttack: 600 }), 30);
  return [...sim.units.values()].some((u) => u.owner === owner && u.x > at(0));
}

test('nobody sets out in a snowstorm, except those who know it from home', () => {
  expect(setsOut({ gales: 'snow', sky: 'good' })).toBe(true);
  expect(setsOut({ gales: 'snow', sky: 'bad' })).toBe(false);
  expect(setsOut({ gales: 'snow', sky: 'bad' }, 'sweden')).toBe(true);
});
test('gunners wait for dry powder, swordsmen do not mind the rain', () => {
  expect(setsOut({ showers: true, sky: 'bad' }, 'france', 'gunner')).toBe(false);
  expect(setsOut({ showers: true, sky: 'good' }, 'france', 'gunner')).toBe(true);
  expect(setsOut({ showers: true, sky: 'bad' })).toBe(true);
});

/** A French village with a gate towards the English one. */
function village(riders: number, from: 1 | 4 = 1, level: Level = 'normal') {
  const sim = new Sim({ ...empty, from });
  sim.addBuilding('england', 'town_center', at(26), 0, 0);
  for (const [type, x, z] of [['town_center', -20, 0], ['barracks', -20, 6], ['stable', -20, -6], ['siege_workshop', -25, 6], ['temple', -25, -6], ['settlement', -26, 0], ['town_center', -27, 12], ['barracks', -22, 12]] as const) sim.addBuilding('france', type, at(x), at(z), 0);
  const gate = sim.addBuilding('france', 'gate', at(-12), 0, 0);
  for (const z of [-3, -2, 2, 3]) sim.addBuilding('france', 'wall', at(-11.5), at(z + 0.5), 0);
  for (let i = 0; i < 18; i++) sim.addUnit('france', 'citizen', at(-17), at(i * 0.6 - 5));
  for (let i = 0; i < riders; i++) sim.addUnit('england', 'cavalry', at(28), at(i));
  Object.assign(sim.stock.france, { food: 0, wood: 900, gold: 600, stone: 0 });
  const player = new Opponent('france', level);
  return { sim, gate, player, of: (type: string) => [...sim.buildings.values()].filter((b) => b.type === type) };
}

test('caltrops before the gate when the enemy has riders, wire in the days of industry', () => {
  const horses = village(4);
  go(horses.sim, horses.player, 200, () => horses.of('caltrops').length > 0, 'france');
  expect(horses.of('caltrops').length).toBeGreaterThan(4);
  expect(horses.of('caltrops').every((b) => b.x > horses.gate.x)).toBe(true);
  const none = village(0);
  go(none.sim, none.player, 200, undefined, 'france');
  expect(none.of('caltrops')).toHaveLength(0);
  const late = village(0, 4);
  go(late.sim, late.player, 200, () => late.of('wire').length > 0, 'france');
  expect(late.of('wire').length).toBeGreaterThan(4);
});

test('two castles are joined by a passage, and the garrison comes to help', () => {
  const sim = new Sim(empty);
  sim.addBuilding('england', 'town_center', at(-24), 0, 0);
  sim.addBuilding('france', 'town_center', at(28), at(28), 0);
  const [quiet, loud] = [sim.addBuilding('england', 'keep', at(-16), at(-12), 0), sim.addBuilding('england', 'keep', at(2), at(-12), 0)];
  const men = [0, 1, 2].map((i) => sim.addUnit('england', 'archer', at(-13), at(-12 + i * 0.5)));
  sim.issue({ type: 'board', owner: 'england', units: men.map((u) => u.id), ship: quiet.id });
  for (let i = 0; i < 100; i++) sim.tick();
  expect(quiet.aboard).toHaveLength(3);
  Object.assign(sim.stock.england, { food: 0, wood: 400, gold: 200, stone: 0 });
  const player = new Opponent('england', 'normal');
  go(sim, player, 90, () => !!quiet.passage && quiet.passage.gone >= quiet.passage.long);
  expect(quiet.passage?.to).toBe(loud.id);
  expect(loud.aboard ?? []).toHaveLength(0);
  for (let i = 0; i < 6; i++) sim.addUnit('france', 'infantry', at(6), at(-14 + i * 0.7));
  go(sim, player, 30, () => (loud.aboard?.length ?? 0) > 0);
  expect(loud.aboard!.length).toBeGreaterThan(0);
});

test('a citizen blows up rails of the enemy where nobody watches', () => {
  const sim = new Sim({ ...empty, from: 4 });
  sim.addBuilding('france', 'town_center', at(-24), at(-24), 0);
  sim.addBuilding('england', 'town_center', at(26), at(26), 0);
  const station = sim.addBuilding('england', 'station', at(-14), at(8), 0);
  sim.addBuilding('england', 'station', at(16), at(8), 0);
  for (let i = 0; i < 18; i++) sim.addUnit('france', 'citizen', at(-24 + i * 0.6), at(-18));
  const player = new Opponent('france', 'normal');
  for (let i = 0; i < 40; i++) sim.tick();
  const { line } = sim.lineOf(station)!;
  let cut = false;
  go(sim, player, 240, () => (cut ||= !!line.broken), 'france');
  expect(cut).toBe(true);
});
