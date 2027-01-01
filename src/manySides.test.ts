import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=france&more=swiss,habsburg&map=pass' } }); });

import { CIVS, facing, HILLS, MAP_SIZE, startUnits, terrainFor, VILLAGES, villagePlacements, WATER } from './layout';
import { Opponent } from './sim/opponent';
import { SCALE, type Civ } from './sim/rules';
import { Sim } from './sim/sim';

vi.setConfig({ testTimeout: 60_000 });

const content = { trees: ['oak'], bush: true, ores: ['gold', 'stone'] };
function newGame(): Sim {
  const sim = new Sim(terrainFor(content));
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  return sim;
}
const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test('four villages stand far from each other on a bigger map', () => {
  expect(CIVS).toEqual(['england', 'france', 'swiss', 'habsburg']);
  expect(MAP_SIZE).toBeGreaterThan(64);
  for (const a of CIVS) {
    const v = VILLAGES[a];
    expect(Math.max(Math.abs(v.x), Math.abs(v.z))).toBeLessThan(MAP_SIZE / 2 - 10);
    expect(Math.sign(v.x)).toBe(-facing(a));
    for (const b of CIVS) if (a !== b) expect(near(v, VILLAGES[b]), `${a} ${b}`).toBeGreaterThan(24);
  }
});

test('every village has the same around it: gold, stone, berries, deer and a lake with fish', () => {
  const { deposits } = terrainFor(content);
  const count = (civ: Civ, source: string, reach: number) => deposits.filter((d) => d.source === source && !d.key.startsWith('mushroom') && near({ x: d.x / SCALE, z: d.z / SCALE }, VILLAGES[civ]) < reach).length;
  for (const civ of CIVS) {
    expect(count(civ, 'gold', 8), civ).toBe(1);
    expect(count(civ, 'gold', 19), civ).toBeGreaterThanOrEqual(3);
    expect(count(civ, 'stone', 8), civ).toBe(1);
    expect(count(civ, 'forage', 10), civ).toBe(5);
    expect(count(civ, 'hunt', 14), civ).toBeGreaterThanOrEqual(8);
    expect(count(civ, 'fish', 24), civ).toBeGreaterThanOrEqual(4);
    expect(count(civ, 'wood', 18), civ).toBeGreaterThan(25);
  }
  for (const d of deposits) expect(Math.max(Math.abs(d.x), Math.abs(d.z)) / SCALE, d.key).toBeLessThan(MAP_SIZE / 2);
});

test('no hill or lake lies in a village, and nothing is on top of something else', () => {
  for (const civ of CIVS) {
    const v = { x: VILLAGES[civ].x * SCALE, z: VILLAGES[civ].z * SCALE };
    for (const c of [...WATER, ...HILLS]) expect(near(c, v) - c.r, civ).toBeGreaterThan(6 * SCALE);
  }
  for (const h of HILLS) for (const w of WATER) expect(near(h, w)).toBeGreaterThan(h.r + w.r);
  const { deposits } = terrainFor(content);
  const ores = deposits.filter((d) => d.source === 'gold' || d.source === 'stone');
  for (const a of ores) for (const b of deposits) if (a !== b) expect(near(a, b), `${a.key} ${b.key}`).toBeGreaterThan(0.5 * SCALE);
  for (const o of ores) for (const h of HILLS) expect(near(o, h), o.key).toBeGreaterThan(h.top);
});

test('from every village one can walk to every other', () => {
  const sim = newGame();
  const centres = [...sim.buildings.values()].filter((b) => b.type === 'town_center');
  expect(centres).toHaveLength(4);
  for (const unit of sim.units.values()) if (unit.kind === 'citizen') for (const centre of centres) expect(sim.reaches(unit, centre), `${unit.owner} ${centre.owner}`).toBe(true);
});

const play = (minutes: number) => {
  const sim = newGame();
  const players = CIVS.slice(1).map((civ) => new Opponent(civ, 'normal'));
  const victims = new Map<Civ, Set<Civ>>(CIVS.map((civ) => [civ, new Set()]));
  // lighting the own trench is no attack
  for (let i = 0; i < minutes * 600; i++) {
    for (const player of players) player.think(sim);
    sim.tick();
    if (i % 20 === 0) for (const u of sim.units.values()) {
      const goal = sim.buildings.get(u.foe ?? -1);
      if (goal && goal.type !== 'trench') victims.get(u.owner)!.add(goal.owner);
    }
  }
  return { sim, victims };
};

test('three computers grow side by side, and do not all go for the same one', () => {
  // later on one of them may have been overrun by another
  const { sim } = play(7);
  for (const civ of CIVS.slice(1)) expect([...sim.units.values()].filter((u) => u.owner === civ && u.kind === 'citizen').length, civ).toBeGreaterThanOrEqual(10); // twice as many as at the start
  const { victims } = play(12);
  for (const civ of CIVS.slice(1)) {
    expect(victims.get(civ)!.has(civ)).toBe(false);
    expect(victims.get(civ)!.size, `${civ} attacks somebody`).toBeGreaterThanOrEqual(1);
  }
  expect(new Set([...victims.values()].flatMap((s) => [...s])).size).toBeGreaterThanOrEqual(2);
});

test('a saved game with several computers goes on exactly the same', () => {
  const run = (sim: Sim, players: Opponent[], ticks: number) => { for (let i = 0; i < ticks; i++) { for (const p of players) p.think(sim); sim.tick(); } return sim.checksum(); };
  const [sim, players] = [newGame(), CIVS.slice(1).map((civ) => new Opponent(civ, 'normal'))];
  run(sim, players, 3600);
  const saved = JSON.parse(JSON.stringify({ sim: sim.save(), players: players.map((p) => p.save()) }));
  const again = Sim.restore(terrainFor(content), saved.sim);
  const same = players.map((p, i) => Opponent.restore(p.owner, saved.players[i]));
  expect(run(again, same, 1200)).toBe(run(sim, players, 1200));
});
