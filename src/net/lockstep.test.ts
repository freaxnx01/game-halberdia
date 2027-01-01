import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from '../sim/opponent';
import { SCALE, type Civ } from '../sim/rules';
import { Sim, type Command } from '../sim/sim';
import { DELAY, Lockstep, type Turn } from './lockstep';

vi.setConfig({ testTimeout: 600_000 });
const terrain = () => terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });

function start(): Sim {
  const sim = new Sim(terrain());
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  return sim;
}

/** Two browsers; every message takes this many rounds. */
function pair(late: (i: number) => number, settle: (host: Sim) => void = () => undefined) {
  const host = start();
  settle(host);
  const sims = [host, Sim.restore(JSON.parse(JSON.stringify(terrain())), JSON.parse(JSON.stringify(host.save())))] as const;
  const wires: { at: number; text: string }[][] = [[], []];
  let [round, sent] = [0, 0];
  const splits: number[] = [];
  const ends = sims.map((sim, i) => new Lockstep(sim, CIVS[i]!, CIVS[1 - i]!, i === 0, (turn: Turn) => {
    const last = wires[1 - i]!.at(-1)?.at ?? 0;
    wires[1 - i]!.push({ at: Math.max(last, round + late(sent++)), text: JSON.stringify(turn) });
  }, () => splits.push(i)));
  const next = (who = [0, 1]) => {
    round++;
    for (const i of [0, 1]) while (wires[i]![0] && wires[i]![0].at <= round) ends[i]!.receive(JSON.parse(wires[i]!.shift()!.text));
    for (const i of who) if (ends[i]!.ready) ends[i]!.step();
  };
  return { sims, ends, next, splits, wires };
}

test('two browsers play the same game, however long the messages take', () => {
  const { sims, ends, next, splits } = pair((i) => (i * 7) % 5);
  // the computer plays both sides, each in its own browser and through its commands
  const players = sims.map((_, i) => new Opponent(CIVS[i]!, 'normal'));
  const times: number[] = [];
  for (let i = 0; i < 9000; i++) {
    sims.forEach((sim, k) => { if (ends[k]!.ready) players[k]!.think(sim); });
    next();
    if (i % 500 === 0) times.push(sims[0].time);
  }
  expect(sims[0].time).toBeGreaterThan(4000);
  while (sims[0].time !== sims[1].time) next([sims[0].time < sims[1].time ? 0 : 1]);
  expect(sims[1].checksum()).toBe(sims[0].checksum());
  expect(splits).toEqual([]);
  // both really gave orders
  for (const civ of CIVS) expect([...sims[0].buildings.values()].filter((b) => b.owner === civ).length).toBeGreaterThan(villagePlacements(civ).filter((p) => p.type).length);
});

test('an order is carried out in both browsers at the same time', () => {
  const { sims, next } = pair(() => 1);
  const [, france] = CIVS;
  const unit = [...sims[1].units.values()].find((u) => u.owner === france)!;
  sims[1].issue({ type: 'move', owner: france!, units: [unit.id], targets: [[unit.x + 3 * SCALE, unit.z]] });
  const begins = sims.map(() => 0);
  for (let i = 0; i < 20; i++) {
    next();
    sims.forEach((sim, k) => { if (!begins[k] && sim.units.get(unit.id)!.state !== 'idle') begins[k] = sim.time; });
  }
  expect(begins[0]).toBeGreaterThan(0);
  expect(begins[1]).toBe(begins[0]);
});

test('nobody runs ahead when the other one stands still', () => {
  const { sims, ends, next } = pair(() => 0);
  const before = sims[0].time;
  for (let i = 0; i < 50; i++) next([0]);
  expect(sims[0].time - before).toBe(DELAY);
  expect(ends[0]!.ready).toBe(false);
  for (let i = 0; i < 50; i++) next();
  expect(sims[0].time - before).toBeGreaterThan(40);
});

test('orders for the side of the other one and nonsense are not carried out', () => {
  const { sims, next, wires } = pair(() => 0);
  const own = [...sims[0].units.values()].find((u) => u.owner === CIVS[0])!;
  const evil = { type: 'kill', owner: CIVS[0] as Civ, units: [own.id] } as Command;
  for (let i = 0; i < 10; i++) {
    next();
    for (const w of wires[0]!) w.text = JSON.stringify({ ...JSON.parse(w.text), commands: [evil, null, { type: 'x' }] });
  }
  expect(sims[0].units.has(own.id)).toBe(true);
});

test('it notices when the two games are no longer the same', () => {
  const { sims, next, splits } = pair(() => 1);
  for (let i = 0; i < 30; i++) next();
  expect(splits).toEqual([]);
  sims[1].stock[CIVS[0]!].gold += 1;
  for (let i = 0; i < 60; i++) next();
  expect(new Set(splits)).toEqual(new Set([0, 1]));
  expect(splits.length).toBe(2); // once is enough
});

test('given back, the simulation plays alone again', () => {
  const { sims, ends, next } = pair(() => 0);
  for (let i = 0; i < 10; i++) next();
  ends[0]!.end();
  const unit = [...sims[0].units.values()].find((u) => u.owner === CIVS[0])!;
  sims[0].issue({ type: 'kill', owner: CIVS[0]!, units: [unit.id] });
  sims[0].tick();
  expect(sims[0].units.has(unit.id)).toBe(false);
});

test('the host settles the limit and the wolves before the game, and both have them', () => {
  const { sims, next, splits } = pair(() => 1, (host) => { host.issue({ type: 'limit', on: false }); host.issue({ type: 'wolves', on: true }); host.issue({ type: 'whole', on: true }); });
  expect(sims[1].awaits('wolves')).toBe(true);
  for (let i = 0; i < 400; i++) next();
  while (sims[0].time !== sims[1].time) next([sims[0].time < sims[1].time ? 0 : 1]);
  for (const sim of sims) expect([sim.crowd, sim.wolves, sim.whole]).toEqual([true, true, true]);
  expect(sims[1].dens()).toEqual(sims[0].dens());
  expect(sims[0].dens().length).toBeGreaterThan(0);
  expect(sims[1].checksum()).toBe(sims[0].checksum());
  expect(splits).toEqual([]);
});
