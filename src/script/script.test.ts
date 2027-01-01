import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import { CIVS, startUnits, terrainFor, VILLAGES, villagePlacements } from '../layout';
import { Opponent } from '../sim/opponent';
import { SCALE, type Civ } from '../sim/rules';
import { Sim, type SimEvent } from '../sim/sim';
import { DryRun } from './dryRun';
import { findMistake, loadEngine } from './engine';
import { ScriptHost, type Stage } from './host';
import { SAMPLES } from './samples';
import { hasScript, packScript, unpackScript } from './pack';
import { OwnScripts } from './store';
import { briefing } from './words';

let quick: QuickJSWASMModule;
beforeEach(async () => { quick = await loadEngine(); });
const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function start(): Sim {
  const sim = new Sim(terrain);
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  return sim;
}
const place = { own: 'england' as Civ, sides: CIVS, home: (side: Civ) => VILLAGES[side], can: () => true };
const run = (text: string, sim = start(), players: Opponent[] = []) => new DryRun(quick, text, sim, players, place);
const said = (r: DryRun) => r.notes.filter((n) => n.kind === 'say').map((n) => n.text);
const wrong = (r: DryRun) => r.notes.filter((n) => n.kind === 'trouble');

test('on a slow device scripts start as well: getting ready does not count as work of the script', () => {
  let now = 0;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 5000));
  try {
    expect(() => run("on('start', () => say('a'));")).not.toThrow();
  } finally { clock.mockRestore(); }
  // but whatever never ends is still stopped
  const r = run('while (true) {}');
  r.go(1);
  expect(wrong(r).length).toBeGreaterThan(0);
});

describe('hooks', () => {
  test('start comes once, every again and again, after once', () => {
    const r = run("on('start', () => say('a')); every(10, () => say('b' + time())); after(15, () => say('c'));");
    r.go(310);
    expect(said(r)).toEqual(['a', 'b10', 'c', 'b20', 'b30']);
  });
  test('what happens in the game reaches the script, only what it asked for', () => {
    const sim = start();
    const r = run("on('destroyed', { side: rival, type: 'house' }, (e) => say(e.type)); on('destroyed', { side: own }, () => say('no')); on('fallen', { side: own, kind: ['archer'] }, (e) => say(e.kind)); on('attacked', { side: rival }, (e) => say('au ' + e.type));", sim);
    r.go(10);
    const house = [...sim.buildings.values()].find((b) => b.owner === 'france' && b.type === 'house')!;
    house.damage += 5;
    r.go(5);
    sim.units.delete([...sim.units.values()].find((u) => u.owner === 'england' && u.kind === 'archer')!.id);
    sim.units.delete([...sim.units.values()].find((u) => u.owner === 'england' && u.kind === 'infantry')!.id);
    sim.issue({ type: 'demolish', owner: 'france', building: [...sim.buildings.values()].find((b) => b.owner === 'france' && b.type === 'tower')!.id });
    r.go(20);
    expect(said(r)).toEqual(['au house', 'archer']);
  });
  test('who is in a tower has not fallen', () => {
    const sim = start();
    const r = run("on('fallen', () => say('no'));", sim);
    const tower = [...sim.buildings.values()].find((b) => b.owner === 'england' && b.type === 'tower')!;
    sim.issue({ type: 'board', owner: 'england', units: [...sim.units.values()].filter((u) => u.owner === 'england' && u.kind === 'archer').map((u) => u.id), ship: tower.id });
    r.go(600);
    expect(tower.aboard?.length).toBeGreaterThan(0);
    expect(said(r)).toEqual([]);
  });
  test('whoever comes into an area is told, not who stands there already', () => {
    const sim = start();
    const r = run("const [x, z] = home(own); on('enters', { side: own, area: [0, 0, 3] }, (u) => say('in ' + u.kind)); on('leaves', { side: own, area: [0, 0, 3] }, () => say('out')); on('enters', { area: [x, z, 8] }, () => say('no'));"
      + "on('start', () => { state.who = spawn(own, 'cavalry', [6, 0]); move(state.who, [0, 0]); }); after(20, () => move(state.who, [9, 0]));", sim);
    r.go(400);
    expect(wrong(r)).toEqual([]);
    expect(said(r)).toEqual(['in cavalry', 'out']);
  });
});

describe('what a script can do', () => {
  test('gives, brings soldiers and wins', () => {
    const sim = start();
    const wood = sim.stock.england.wood;
    const r = run("give(own, { wood: 50, gold: -9999 }); const ids = spawn(rival, 'gunner', [0, 0], 7); say(units({ side: rival, kind: 'gunner', area: [0, 0, 6] }).length + ' ' + ids.length); win('Fertig'); lose('no');", sim);
    expect(sim.stock.england).toMatchObject({ wood: wood + 50, gold: 0 });
    expect(said(r)).toEqual(['7 7']);
    expect(r.notes.at(-1)).toMatchObject({ kind: 'end', won: true, text: 'Fertig' });
    const at = [...sim.units.values()].slice(-7).map((u) => `${u.x} ${u.z}`);
    expect(new Set(at).size).toBe(7);
  });
  test('never brings more than there is room for', () => {
    const sim = start();
    run("for (let i = 0; i < 9; i++) spawn(rival, 'infantry', [0, 0], 100);", sim);
    expect([...sim.units.values()].filter((u) => u.owner === 'france').length).toBeLessThanOrEqual(400);
  });
});

describe('mistakes', () => {
  test.each([
    ["on('start', () => {", 'fehlt noch etwas', 1],
    ["say('a", 'Anführungszeichen', 1],
    ['const a = 1 2;', 'Schreibfehler', 1],
    ["\non('strat', () => {});", 'Meinst Du „start“?', 2],
    ["\n\nspawn(rival, 'infantery', [0, 0]);", 'Meinst Du „infantry“?', 3],
    ["on('finished', { typ: 'house' }, () => {});", 'kennt kein „typ“', 1],
    ["on('enters', () => {});", 'braucht ein Gebiet', 1],
    ['sya(1);', 'Unbekannt: sya', 1],
    ['\nwhile (true) {}', 'Endet eine Schleife nie?', 0],
    ['const all = []; for (;;) all.push(new Array(1000).fill(1));', '', 0],
    ["give('vikings', {});", 'spielt hier nicht mit', 1],
    ['every(0, () => {});', 'mindestens 0.5', 1],
  ])('%s', (text, message, line) => {
    const r = run(text);
    r.go(20);
    expect(wrong(r)).toHaveLength(1);
    expect(wrong(r)[0]!.text).toContain(message);
    if (line) expect(wrong(r)[0]).toMatchObject({ line });
  });
  test('one bad hook does not stop the others, and is told once', () => {
    const r = run("every(1, () => { nothing.at.all; });\nevery(1, () => say('still here'));");
    r.go(35);
    expect(wrong(r)).toHaveLength(1);
    expect(said(r)).toHaveLength(3);
    expect([...r.fired.values()].map((f) => [f.line, f.times])).toEqual([[1, 3], [2, 3]]);
  });
  test('are found while one is typing, and nothing is run', () => {
    expect(findMistake(quick, 'say("a");\nif (')).toMatchObject({ line: 2 });
    expect(findMistake(quick, 'while (true) {}')).toBeNull();
  });
});

test('without end in a hook, and too much memory, stop the script for good', () => {
  for (const bad of ['for (;;);', 'const all = []; for (;;) all.push(new Array(1000).fill(1));', 'const all = []; for (;;) all.push({ a: 1 });']) {
    const began = performance.now();
    const r = run(`every(1, () => { ${bad} });`);
    r.go(60);
    expect(wrong(r)).toHaveLength(1);
    expect([...r.fired.values()][0]!.times).toBe(1);
    expect(performance.now() - began).toBeLessThan(4000);
  }
});

test('a script sees nothing of the page', () => {
  const r = run("say([typeof window, typeof document, typeof fetch, typeof localStorage, typeof globalThis.ask, typeof process, typeof setTimeout, typeof require].join());");
  expect(new Set(said(r)[0]!.split(','))).toEqual(new Set(['undefined']));
  // not even around the corner
  const out = run("say(typeof say.constructor('return this')().fetch + typeof on.constructor.constructor('return typeof document')());");
  expect(wrong(out).length + Number(said(out)[0]?.includes('object') ?? false)).toBeLessThanOrEqual(1);
  expect(said(out)[0] ?? '').not.toContain('object');
});

test('a saved game goes on where the script was', () => {
  const text = "state.n = 0; on('start', () => { say('start'); after(3, () => say('lost')); }); every(10, () => { state.n++; say('n' + state.n); }); after(12, () => say('once'));";
  const log: string[] = [];
  const stage: Stage = { ...place, say: (t) => log.push(t), talk: () => undefined, goals: () => undefined, end: () => undefined, trouble: (t) => log.push(t.message) };
  const sim = start();
  const step = (s: Sim, h: ScriptHost, n: number) => { for (let i = 0; i < n; i++) { s.tick(); h.step(s.takeEvents()); } };
  const host = new ScriptHost(quick, 'x', text, sim, stage);
  step(sim, host, 20);
  const early = host.save();
  step(sim, host, 130);
  expect(log).toEqual(['start', 'lost', 'n1', 'once']);
  const [saved, memory] = JSON.parse(JSON.stringify([sim.save(), host.save()])) as [ReturnType<Sim['save']>, ReturnType<ScriptHost['save']>];
  const again = Sim.restore(terrain, saved);
  const next = new ScriptHost(quick, 'x', memory.text, again, stage, memory);
  expect(next.lost).toBe(0);
  step(again, next, 100);
  expect(log.slice(4)).toEqual(['n2']);
  // a timer that a hook has made is not kept, but the player is told
  expect(new ScriptHost(quick, 'x', early.text, Sim.restore(terrain, saved), stage, early).lost).toBe(1);
});

test.each(SAMPLES)('the sample „$name“ works', ({ text }) => {
  const sim = start();
  const r = run(text, sim, CIVS.map((civ) => new Opponent(civ, 'easy')));
  r.go(1300);
  expect(wrong(r)).toEqual([]);
  expect(r.notes.filter((n) => n.kind === 'check').every((n) => n.kind === 'check' && n.right)).toBe(true);
}, 600_000);

test('the busy village grows on its own, and with a house when there is no more room', () => {
  const sim = start();
  const count = (kind: string) => [...sim.units.values()].filter((u) => u.owner === 'england' && u.kind === kind).length;
  const houses = () => [...sim.buildings.values()].filter((b) => b.owner === 'england' && b.type === 'house').length;
  const { now, limit } = sim.population('england');
  for (let i = now; i < limit; i++) sim.addUnit('england', 'infantry', (VILLAGES.england.x + (i % 6)) * SCALE, (VILLAGES.england.z + 6 + Math.floor(i / 6)) * SCALE);
  expect(sim.population('england').now).toBe(limit);
  const [citizens, homes] = [count('citizen'), houses()];
  const r = run(SAMPLES.find((s) => s.name === 'Fleissiges Dorf')!.text, sim);
  r.go(3000);
  expect(wrong(r)).toEqual([]);
  expect(houses()).toBeGreaterThan(homes);
  expect(count('citizen')).toBeGreaterThan(citizens + 1);
  expect([...sim.units.values()].filter((u) => u.owner === 'england' && u.kind === 'citizen' && u.state === 'idle').length).toBeLessThan(2);
}, 600_000);

test('the fireball trap waits until enough have passed both places', () => {
  const { x, z } = VILLAGES.england;
  const sim = new Sim({ halfSize: 60 * SCALE, circles: [], deposits: [], boxes: [], hills: [{ x: (x + 8) * SCALE, z: z * SCALE, top: 1.5 * SCALE, r: 6 * SCALE, height: 1.5 * SCALE }] });
  const ball = sim.addBuilding('england', 'fireball', (x + 9) * SCALE, z * SCALE, 0);
  // somebody has to see them, here from the air
  for (const [i, away] of [14, 18, 22, 26].entries()) sim.surveys.push({ id: 9000 + i, owner: 'england', x: (x + away) * SCALE, z: z * SCALE, start: 0, end: 1e6 });
  const men = Array.from({ length: 9 }, (_, i) => sim.addUnit('france', 'infantry', (x + 24 + (i % 3) * 0.7) * SCALE, (z + Math.floor(i / 3) * 0.7) * SCALE));
  const r = run(SAMPLES.find((s) => s.name === 'Brandkugel-Falle')!.text, sim);
  r.go(20);
  expect(sim.buildings.has(ball.id)).toBe(true);
  sim.issue({ type: 'move', owner: 'france', units: men.map((u) => u.id), targets: men.map((u) => [u.x - 7 * SCALE, u.z] as [number, number]) });
  r.go(300);
  expect(wrong(r)).toEqual([]);
  expect(sim.buildings.has(ball.id)).toBe(false);
  expect(r.notes.some((n) => n.kind === 'say' && n.text === 'Die Kugeln rollen!')).toBe(true);
});

describe('missions', () => {
  const areas = [{ name: 'Furt', x: 6, z: 0, r: 3 }];
  test('goals are opened, get on, and are reached or missed once', () => {
    const r = new DryRun(quick, "goal('a', 'Türme', 2); goal('b', 'Halten'); after(1, () => progress('a', 1)); after(2, () => { progress('a', 5); done('a'); say(isDone('a') + ' ' + isDone('a', 'b')); failGoal('b'); });", start(), [], place);
    r.go(40);
    expect(wrong(r)).toEqual([]);
    expect(r.notes.filter((n) => n.kind === 'goal').map((n) => `${n.state} ${n.text}`)).toEqual(['open Türme', 'open Halten', 'done Türme', 'failed Halten']);
    expect(said(r)).toEqual(['true false']);
  });
  test('an area goes by its name wherever a place or an area belongs', () => {
    const r = new DryRun(quick, "on('enters', { side: own, area: 'Furt' }, (u) => say('in ' + u.kind)); say(area('Furt').join()); mark('Furt'); on('start', () => { state.who = spawn(own, 'cavalry', [0, 0]); move(state.who, 'Furt'); }); after(20, () => { say(units({ side: own, area: 'Furt' }).length); say(Math.round(distance('Furt', [0, 0]))); spawn(own, 'archer', 'Fjord'); });", start(), [], { ...place, areas });
    r.go(300);
    expect(said(r)).toEqual(['6,0,3', 'in cavalry', '1', '6']);
    expect(wrong(r)).toMatchObject([{ text: expect.stringContaining('Es gibt: Furt') as string }]);
  });
  test('mistakes are explained', () => {
    const r = run("on('start', () => done('x')); after(1, () => goal('x')); after(2, () => talk('Hallo')); after(3, () => mark('Furt'));");
    r.go(50);
    expect(wrong(r).map((n) => 'text' in n && n.text)).toEqual([expect.stringContaining('gibt es nicht'), expect.stringContaining('Ein Ziel sieht so aus'), expect.stringContaining('gehört eine Seite'), expect.stringContaining('im Karteneditor')]);
  });
  test('are the same after loading, and nothing is given or said twice', () => {
    const heard: string[] = [];
    let list = '';
    const stage: Stage = { ...place, areas, say: (t) => heard.push(t), talk: (side, t) => heard.push(`${side}: ${t}`), goals: (all) => { list = all.map((g) => `${g.name} ${g.have}/${g.need} ${g.state}`).join(); }, end: () => undefined, trouble: (t) => heard.push(t.message) };
    const text = "goal('a', 'A', 3); goal('b', 'B'); mark('Furt'); give(own, { wood: 100 }); talk(rival, 'Ha'); if (isDone('a')) say('no'); on('start', () => { progress('a', 2); done('b'); });";
    const sim = start();
    const host = new ScriptHost(quick, 'x', text, sim, stage);
    for (let i = 0; i < 10; i++) { sim.tick(); host.step(sim.takeEvents()); }
    const [saved, script] = JSON.parse(JSON.stringify([sim.save(), host.save()])) as [ReturnType<Sim['save']>, ReturnType<ScriptHost['save']>];
    list = '';
    const again = Sim.restore(terrain, saved);
    const wood = again.stock.england.wood;
    const next = new ScriptHost(quick, 'x', text, again, stage, script);
    expect(list).toBe('a 2/3 open,b 1/1 done');
    expect(next.marks).toEqual([{ x: 6, z: 0, r: 3 }]);
    expect(again.stock.england.wood).toBe(wood);
    expect(heard).toEqual(['france: Ha']);
  });
  test('the sample can be won', () => {
    const sim = start();
    const r = run(SAMPLES.find((s) => s.name === 'Kleine Mission')!.text, sim);
    r.go(20);
    sim.bring('england', 'cavalry', 0, 0);
    r.go(20);
    for (const dx of [2, 5]) {
      const { id } = sim.addBuilding('england', 'tower', dx * SCALE, 9 * SCALE, 0);
      (sim.waitingEvents as SimEvent[]).push({ type: 'finished', building: id } as SimEvent);
    }
    r.go(60);
    for (const u of [...sim.units.values()]) if (u.owner === 'france') sim.units.delete(u.id);
    r.go(60);
    expect(wrong(r)).toEqual([]);
    expect(r.notes.at(-1)).toMatchObject({ kind: 'end', won: true });
  });
});

test('scripts are kept by name, and nothing strange is read', () => {
  const kept = new Map<string, string>();
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  const scripts = new OwnScripts(store);
  expect(scripts.put(scripts.freeName(), 'a')).toBe(true);
  expect(scripts.freeName()).toBe('Skript 2');
  scripts.put('Skript 1', 'b');
  expect(scripts.list()).toEqual([{ name: 'Skript 1', text: 'b' }]);
  expect(scripts.put('zu lang', 'x'.repeat(50_000))).toBe(false);
  scripts.remove('Skript 1');
  expect(scripts.list()).toEqual([]);
  kept.set('rts.scripts', '[{"name":1},null,{"name":"x","text":"y"}]');
  expect(scripts.list()).toEqual([{ name: 'x', text: 'y' }]);
});

test('an AI gets to know the map and the mistakes, and every command that is told exists', () => {
  const text = briefing({ ...place, half: 32, water: [], rocks: [], text: 'say(1);', mistakes: ['Zeile 1: x'] });
  for (const part of ['say(1);', 'Zeile 1: x', 'france', 'archer', "on('enters'"]) expect(text).toContain(part);
  const r = run("say(['on','every','after','stop','check','say','log','give','spawn','move','attack','win','lose','units','buildings','stock','population','home','time','distance','random','talk','goal','progress','done','failGoal','isDone','area','mark'].filter((n) => typeof globalThis[n] !== 'function').join());");
  expect(said(r)).toEqual(['']);
});

test('a script fits into a link and comes out as it was', async () => {
  for (const one of [...SAMPLES, { name: 'Ümlaut „x“', text: "say('🏰 <b>&\\n');\n".repeat(300) }]) {
    const end = await packScript(one);
    expect(end).toMatch(/^#script=1[\w-]+$/);
    expect(await unpackScript(end)).toEqual({ name: one.name, text: one.text });
  }
  const long = await packScript({ name: 'lang', text: SAMPLES.map((s) => s.text).join('\n').repeat(6) });
  expect(long.length).toBeLessThan(6000);
});

test('from a link comes a script or nothing', async () => {
  const good = await packScript({ name: 'a', text: 'say(1)' });
  const pack = async (value: unknown) => packScript(value as { name: string; text: string });
  for (const bad of ['', '#', '#script=', '#script=1', '#script=1%%%', '#script=1AAAA', good.slice(0, -4), good.replace('=1', '=2'), '#other=1abc',
    await pack({ name: '', text: 'x' }), await pack({ name: 'a'.repeat(100), text: 'x' }), await pack({ name: 'a', text: ' ' }), await pack({ name: 'a', text: 5 }), await pack({ name: 'a', text: 'x'.repeat(40_001) }),
    // small on the way, enormous when it is opened
    await pack({ name: 'a', text: ' '.repeat(30_000_000) })]) expect(await unpackScript(bad), bad.slice(0, 40)).toBeNull();
  expect([hasScript(good), hasScript('#map')]).toEqual([true, false]);
}, 600_000);

test('one that is here already is not kept twice, and none pushes another away', () => {
  const kept = new Map<string, string>();
  const scripts = new OwnScripts({ getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) });
  scripts.put('Wellen', 'a');
  expect(scripts.adopt({ name: 'Fremd', text: 'a' })).toBe('Wellen');
  expect(scripts.adopt({ name: 'Wellen', text: 'b' })).toBe('Wellen (2)');
  expect(scripts.adopt({ name: 'Wellen', text: 'c' })).toBe('Wellen (3)');
  expect(scripts.list()).toHaveLength(3);
});
