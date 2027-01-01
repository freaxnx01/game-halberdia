import { expect, test, vi } from 'vitest';
import { Opponent, type Level } from './opponent';
import { SCALE } from './rules';
import { Sim, type SimBuilding, type Terrain } from './sim';

vi.setConfig({ testTimeout: 600_000 });
const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(30), circles: [], deposits: [], boxes: [] };

/** An English town behind walls, and a few Frenchmen in front of it. */
function siege(level: Level, moat = false) {
  const sim = new Sim(empty);
  Object.assign(sim.stock.france, { food: 0, wood: 400, gold: 0, stone: 0 });
  sim.addBuilding('france', 'town_center', at(-14), 0, 0);
  const goal = sim.addBuilding('england', 'town_center', at(12), 0, 0);
  for (let i = -5; i <= 5; i++) for (const [x, z] of [[i, -5], [i, 5], [-5, i], [5, i]] as const) sim.addBuilding('england', 'wall', goal.x + at(x), at(z), 0);
  if (moat) for (let i = -8; i <= 8; i++) sim.addBuilding('england', 'moat', at(5.5), at(i + 0.5), 0);
  for (const z of [0, 1, 2]) sim.addUnit('france', 'citizen', at(-6), at(z));
  for (let i = 0; i < 6; i++) sim.addUnit('france', 'infantry', at(2), at(i * 0.6 - 2));
  return { sim, player: new Opponent('france', level, () => true, -400 * 10) };
}
/** What happened, until the ground gave way. */
function watch({ sim, player }: ReturnType<typeof siege>, seconds: number) {
  const seen = { saps: 0, fell: false, breach: false };
  for (let i = 0; i < seconds * 10 && !seen.fell; i++) {
    player.think(sim);
    sim.tick();
    seen.saps = Math.max(seen.saps, [...sim.buildings.values()].filter((b) => b.type === 'sap').length);
    const now = sim.takeEvents();
    seen.fell = now.some((e) => e.type === 'cavein');
    seen.breach = seen.fell && now.some((e) => e.type === 'destroyed' && e.building === 'wall');
  }
  return seen;
}

test('shut out in the middle ages, the computer digs a tunnel and brings the wall down', () => {
  expect(watch(siege('normal'), 180)).toEqual({ saps: 1, fell: true, breach: true });
});

test('the easy one does not think of it', () => {
  expect(watch(siege('easy'), 120).saps).toBe(0);
});

test('it never orders a tunnel under a moat, only once that is filled up', () => {
  const { sim, player } = siege('normal', true);
  const wall = [...sim.buildings.values()].find((b) => b.type === 'wall')!;
  expect(sim.tunnelTo({ x: at(3.5), z: wall.z }, wall)).toBe('flooded');
  let refused = 0;
  for (let i = 0; i < 1200; i++) { player.think(sim); sim.tick(); refused += sim.takeEvents().filter((e) => e.type === 'refused' && e.owner === 'france' && ['flooded', 'far'].includes(e.reason)).length; }
  expect(refused).toBe(0);
});

test('its soldiers go for the way into an enemy tunnel, once it is found', () => {
  for (const near of [true, false]) {
    const sim = new Sim(empty);
    sim.addBuilding('france', 'town_center', at(-14), 0, 0);
    sim.addBuilding('england', 'town_center', at(24), at(24), 0);
    const sap = sim.addBuilding('england', 'sap', at(near ? -4.5 : 6.5), at(0.5), 0);
    for (let i = 0; i < 4; i++) sim.addUnit('france', 'infantry', at(-9), at(i - 2));
    const player = new Opponent('france', 'normal');
    for (let i = 0; i < 300; i++) { player.think(sim); sim.tick(); }
    expect(sim.buildings.has(sap.id)).toBe(!near);
  }
});

test('behind its walls the computer listens, and digs against the miners in time', () => {
  for (const level of ['normal', 'easy'] as const) {
    const sim = new Sim({ ...empty, halfSize: at(40) });
    const home = sim.addBuilding('france', 'town_center', at(-20), 0, 0);
    const gate = sim.addBuilding('france', 'gate', at(-11.5), at(0.5), 1);
    sim.addBuilding('england', 'town_center', at(34), at(34), 0);
    for (let i = 0; i < 28; i++) sim.addUnit('france', 'citizen', at(-22 + (i % 7) * 0.5), at(4 + Math.floor(i / 7) * 0.5));
    for (const type of ['barracks', 'stable'] as const) sim.addBuilding('france', type, home.x, at(type === 'barracks' ? 10 : -10), 0);
    const player = new Opponent('france', level);
    let countered = 0;
    let sap: SimBuilding | undefined;
    for (let i = 0; i < 1800; i++) {
      Object.assign(sim.stock.france, { food: 0, wood: 900, gold: 0, stone: 0 });
      player.think(sim);
      sim.tick();
      countered += sim.takeEvents().filter((e) => e.type === 'countered' && e.owner === 'france').length;
      if (i === 900) {
        sap = sim.addBuilding('england', 'sap', at(-3.5), at(0.5), 0);
        sim.issue({ type: 'dig', owner: 'england', building: sap.id, target: gate.id });
      }
    }
    expect(countered).toBe(level === 'easy' ? 0 : 1);
    expect(sim.buildings.has(sap!.id)).toBe(level === 'easy');
  }
});
