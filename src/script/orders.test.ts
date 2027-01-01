import { beforeEach, describe, expect, test } from 'vitest';
import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import { CIVS, startUnits, terrainFor, VILLAGES, villagePlacements } from '../layout';
import { SCALE, type Civ } from '../sim/rules';
import { Sim } from '../sim/sim';
import { DryRun } from './dryRun';
import { loadEngine } from './engine';
import { ScriptHost, type Knob } from './host';
import { Recorder } from './record';

let quick: QuickJSWASMModule;
beforeEach(async () => { quick = await loadEngine(); });
const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function start(rich = true): Sim {
  const sim = new Sim(terrain);
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  if (rich) Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  return sim;
}
const home = (side: Civ) => VILLAGES[side];
const place = { own: 'england' as Civ, sides: CIVS, home, can: () => true };
const run = (text: string, sim = start()) => new DryRun(quick, text, sim, [], place);
const said = (r: DryRun) => r.notes.filter((n) => n.kind === 'say').map((n) => n.text);
const wrong = (r: DryRun) => r.notes.flatMap((n) => (n.kind === 'trouble' ? [n.text] : []));
const count = (sim: Sim, what: (u: { owner: Civ; type?: string; kind?: string }) => boolean) => [...sim.buildings.values(), ...sim.units.values()].filter(what).length;
const houses = (sim: Sim) => count(sim, (b) => b.owner === 'england' && b.type === 'house');

describe('orders of a script', () => {
  test('builds, also beside a place that is taken', () => {
    const sim = start();
    const before = houses(sim);
    const r = run("on('start', () => { say(String(build(own, 'house', near(own, 7, 7)))); }); after(2, () => build(own, 'house', near(own, 7, 7)));", sim);
    r.go(60);
    expect(wrong(r)).toEqual([]);
    expect(said(r)).toEqual(['true']);
    expect(houses(sim)).toBe(before + 2);
  });
  test('says no when there is not enough for it', () => {
    const sim = start(false);
    sim.stock.england.wood = 0;
    const r = run("on('start', () => { say(build(own, 'house', near(own, 7, 7)) + ' ' + train(own, 'archer', 99)); });", sim);
    r.go(10);
    expect(said(r)).toEqual(['false false']);
  });
  test('trains, gathers and takes others the second time', () => {
    const sim = start();
    const r = run("on('start', () => { const a = take(own, 'citizen', 2), b = take(own, { citizen: 2 }); say(new Set([...a, ...b]).size + ''); gather(a, 'wood'); gather(b, 'food'); train(own, 'archer', 2); });", sim);
    r.go(1200);
    expect(wrong(r)).toEqual([]);
    expect(said(r)).toEqual(['4']);
    expect([...sim.units.values()].filter((u) => u.owner === 'england' && u.gather && sim.deposits.get(u.gather)?.source === 'wood').length).toBeGreaterThanOrEqual(2);
    expect(count(sim, (u) => u.owner === 'england' && u.kind === 'archer')).toBe(4);
  });
  test('the same one a hundred thousand times is one', () => {
    const sim = start();
    const r = run("on('start', () => { const [one] = units({ side: own, kind: 'infantry' }); const many = new Array(1e5).fill(one.id); form(many, 'wedge'); move(many, [0, 0]); build(own, 'house', near(own, 7, 7), many); });", sim);
    const heard: number[] = [];
    const straight = sim.issue.bind(sim);
    sim.issue = (c) => { if ('units' in c) heard.push(c.units.length); straight(c); };
    r.go(10);
    expect(wrong(r)).toEqual([]);
    expect(heard).toEqual([1, 1, 1, 2]);
  });
  test('draws a wall and lets soldiers form up', () => {
    const sim = start();
    const r = run("on('start', () => { wall(own, near(own, 10, 6), near(own, 10, 10)); form(spawn(own, 'infantry', near(own, 9, 9), 5), 'wedge', [0, 0]); });", sim);
    r.go(20);
    expect(wrong(r)).toEqual([]);
    expect(count(sim, (b) => b.owner === 'england' && b.type === 'wall')).toBeGreaterThanOrEqual(3);
    expect([...sim.units.values()].filter((u) => u.form?.shape === 'wedge')).toHaveLength(5);
  });
  test.each([["build(own, 'hous', [0, 0]);", 'Meinst Du „house“?'], ["take(own, 'archr', 2);", 'Meinst Du „archer“?'], ["gather([], 'iron');", 'wood'], ["form([], 'ball');", 'wedge'], ["routine('a', [1]);", 'Schritt'], ["button('a');", 'fehlt die Funktion']])('%s', (text, message) => {
    const r = run(text);
    r.go(5);
    expect(wrong(r)[0]).toContain(message);
  });
});

describe('buttons and routines', () => {
  const host = (text: string, sim: Sim, saved?: ReturnType<ScriptHost['save']>) => {
    let knobs: Knob[] = [];
    const lines: string[] = [];
    const it = new ScriptHost(quick, '', text, sim, { ...place, say: (s) => void lines.push(s), talk: () => undefined, goals: () => undefined, end: () => undefined, trouble: (t) => void lines.push(`! ${t.message}`), knobs: (all) => { knobs = all.map((k) => ({ ...k })); } }, saved);
    const go = (ticks: number) => { for (let i = 0; i < ticks; i++) { sim.tick(); it.step(sim.takeEvents()); } };
    return { it, lines, go, get knobs() { return knobs; } };
  };
  test('a button calls its function every time it is pressed', () => {
    const h = host("button('Hallo', () => say('ja'));", start());
    expect(h.knobs).toEqual([{ id: 0, name: 'Hallo', runs: false }]);
    h.go(10); h.it.press(0); h.go(5); h.it.press(0); h.go(5);
    expect(h.lines).toEqual(['ja', 'ja']);
  });
  test('a routine goes step by step, waits while a step says no, and can be stopped', () => {
    const h = host("state.ready = false; after(5, () => { state.ready = true; }); routine('Los', [[0, () => say('a')], [1, () => state.ready && (say('b'), true)], [1, () => say('c')]]);", start());
    h.it.press(0); // the timer comes first in the script, but is no button
    h.it.press(h.knobs[0]!.id); h.go(30);
    expect([h.lines, h.knobs[0]!.runs]).toEqual([['a'], true]);
    h.go(60);
    expect([h.lines, h.knobs[0]!.runs]).toEqual([['a', 'b', 'c'], false]);
    h.it.press(h.knobs[0]!.id); h.go(5); h.it.press(h.knobs[0]!.id); h.go(50);
    expect([h.lines.length, h.knobs[0]!.runs]).toEqual([4, false]);
  });
  test('goes on where it was after a saved game', () => {
    const text = "routine('Los', [[0, () => say('a')], [3, () => say('b')]]);";
    const sim = start();
    const h = host(text, sim);
    h.it.press(h.knobs[0]!.id); h.go(10);
    const later = host(text, sim, h.it.save());
    expect(later.knobs[0]!.runs).toBe(true);
    later.go(40);
    expect([h.lines, later.lines]).toEqual([['a'], ['b']]);
  });
  test('press starts it from the script, and a test presses all by itself', () => {
    const r = run("const go = routine('Los', [[0, () => say('a')]]); after(5, () => press(go)); button('x', () => say('x'));");
    r.go(100);
    expect(said(r)).toEqual(['x', 'a', 'a']);
  });
});

describe('recording', () => {
  test('what was played becomes a script that plays the same again', () => {
    const sim = start();
    const recorder = new Recorder(sim, { own: 'england', sides: CIVS, home });
    const go = (ticks: number) => { for (let i = 0; i < ticks; i++) { sim.tick(); sim.takeEvents(); } };
    const issue = (command: Parameters<Sim['issue']>[0]) => { recorder.hear(command); sim.issue(command); };
    const { x, z } = home('england');
    const men = [...sim.units.values()].filter((u) => u.owner === 'england');
    const [citizens, archers] = [men.filter((u) => u.kind === 'citizen'), men.filter((u) => u.kind === 'archer')];
    const tree = [...sim.deposits.values()].filter((d) => d.source === 'wood').sort((a, b) => Math.hypot(a.x - x * SCALE, a.z - z * SCALE) - Math.hypot(b.x - x * SCALE, b.z - z * SCALE))[0]!;
    issue({ type: 'gather', owner: 'england', units: citizens.slice(0, 2).map((u) => u.id), deposit: tree.id });
    go(30);
    issue({ type: 'place', owner: 'england', building: 'house', x: (x + 7) * SCALE, z: (z + 7) * SCALE, turns: 0, units: [citizens[3]!.id], queue: false });
    go(10);
    // nothing comes of this one
    issue({ type: 'place', owner: 'england', building: 'house', x: x * SCALE, z: z * SCALE, turns: 0, units: [citizens[3]!.id], queue: false });
    const barracks = [...sim.buildings.values()].find((b) => b.owner === 'england' && b.type === 'barracks')!;
    for (let i = 0; i < 3; i++) issue({ type: 'train', owner: 'england', building: barracks.id, kind: 'archer', count: 1 });
    go(20);
    // clicked twice: only the second one counts
    for (const far of [3, 0]) { issue({ type: 'move', owner: 'england', units: archers.map((u) => u.id), targets: archers.map(() => [far * SCALE, 0]), fight: true }); go(3); }
    // somebody else
    recorder.hear({ type: 'move', owner: 'france', units: [], targets: [] });
    recorder.hear({ type: 'signal', owner: 'england', x: 0, z: 0 });
    const text = recorder.text('Mein Ablauf');
    expect(text).toContain("routine('Mein Ablauf', [");
    expect(text).toContain("state.group1 = take(own, { citizen: 2 }); return gather(state.group1, 'wood');");
    expect(text).toMatch(/\[3, .*build\(own, 'house', near\(own, 7, 7\)\)/);
    expect(text.match(/build\(/g)).toHaveLength(1);
    expect(text).toContain("train(own, 'archer', 3)");
    expect(text.match(/attack\(/g)).toHaveLength(1);

    const again = start();
    const before = [houses(again), count(again, (u) => u.owner === 'england' && u.kind === 'archer')];
    const r = run(text, again);
    r.go(1500);
    expect(wrong(r)).toEqual([]);
    expect(houses(again)).toBe(before[0]! + 1);
    expect(count(again, (u) => u.owner === 'england' && u.kind === 'archer')).toBe(before[1]! + 3);
    expect([...again.units.values()].filter((u) => u.owner === 'england' && u.kind === 'archer' && Math.hypot(u.x, u.z) < 3 * SCALE)).toHaveLength(archers.length);
  });
  test('who is sent again keeps the name, and what came in between is not lost', () => {
    const sim = start();
    const recorder = new Recorder(sim, { own: 'england', sides: CIVS, home });
    const units = [...sim.units.values()].filter((u) => u.owner === 'england' && u.kind === 'infantry').map((u) => u.id);
    const move = (far: number) => recorder.hear({ type: 'move', owner: 'england', units, targets: units.map(() => [far * SCALE, 0]) });
    move(1); recorder.hear({ type: 'form', owner: 'england', units, shape: 'wedge', toward: units.map(() => [0, 1000]) }); move(2); move(4);
    const codes = recorder.text('x').split('\n').filter((l) => l.startsWith('  ['));
    expect(codes).toHaveLength(3);
    expect(codes[0]).toContain('state.group1 = take(');
    expect(codes[1]).toContain("form(state.group1, 'wedge')");
    expect(codes[2]).toMatch(/move\(state.group1, near\(.*\)\)\],/);
    expect(recorder.text("O'Neil")).toContain("routine('O\\'Neil', [");
  });
  test('nothing played, nothing written', () => {
    expect(new Recorder(start(), { own: 'england', sides: CIVS, home }).steps).toBe(0);
  });
});
