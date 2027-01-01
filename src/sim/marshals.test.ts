import { describe, expect, test } from 'vitest';
import { ALL_CIVS, BARRAGE, DRILL, FIGHTERS, HERO_REST, LAST_AGE, LOW, RESEARCH, SCALE, SPEEDS, TICKS_PER_SECOND, TRAINING, heroKind, isHero, isSoldier, specialOf, type Age, type Civ } from './rules';
import { Sim, type SimEvent, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = (from?: Age): Terrain => ({ halfSize: at(24), circles: [], deposits: [], boxes: [], ...(from && { from }) });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < ticks; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };
const call = (sim: Sim, hero: SimUnit, x = hero.x, z = hero.z) => { sim.issue({ type: 'special', owner: hero.owner, hero: hero.id, x, z }); return run(sim, 1); };
const LATE = ALL_CIVS.filter((civ) => LAST_AGE[civ] >= 3);

test('everybody who sees the third age has somebody new to lead there', () => {
  for (const civ of ALL_CIVS) {
    expect('marshal' in TRAINING[civ], civ).toBe(LATE.includes(civ));
    expect([heroKind(civ, 1), heroKind(civ, 3)]).toEqual(['hero', LATE.includes(civ) ? 'marshal' : 'hero']);
  }
  for (const civ of LATE) {
    expect(FIGHTERS[civ].marshal).toMatchObject({ mounted: true });
    expect(SPEEDS[civ].marshal).toBeGreaterThan(0.8);
    expect(isSoldier(civ, 'marshal')).toBe(isSoldier(civ, 'hero'));
  }
  for (const civ of LATE) {
    expect(heroKind(civ, 4)).toBe('general');
    expect(FIGHTERS[civ].general!.health).toBeGreaterThan(FIGHTERS[civ].marshal!.health);
    expect(SPEEDS[civ].general).toBeGreaterThan(SPEEDS[civ].marshal!);
    expect(specialOf(civ, 'general')).not.toBe(specialOf(civ, 'marshal'));
  }
  expect([isHero('hero'), isHero('marshal'), isHero('cavalry')]).toEqual([true, true, false]);
  expect(LATE.map((civ) => specialOf(civ, 'marshal'))).toEqual(LATE.map((civ) => ({ england: 'low', france: 'barrage', habsburg: 'banner', sweden: 'charge', swiss: 'survey' })[civ as 'england']));
});

test('only one of the two can be trained, whichever fits the age', () => {
  for (const [from, wanted, other] of [[1, 'hero', 'marshal'], [2, 'hero', 'marshal'], [3, 'marshal', 'hero'], [4, 'general', 'marshal']] as const) {
    const sim = new Sim(land(from));
    const centre = sim.addBuilding('france', 'town_center', 0, 0, 0)!;
    centre.done = true;
    Object.assign(sim.stock.france, { food: 5000, gold: 5000 });
    for (const kind of [other, wanted]) sim.issue({ type: 'train', owner: 'france', building: centre.id, kind, count: 3 });
    run(sim, 1);
    expect(centre.queue).toEqual([wanted]);
    expect(sim.heroMissing('france')).toBe('hero');
  }
});

test('when the third age begins, the new one takes over from the old one, as hurt as he was', () => {
  const sim = new Sim(land(2));
  const centre = sim.addBuilding('france', 'town_center', 0, 0, 0)!;
  centre.done = true;
  const [joan, other] = [add(sim, 'france', 'hero', 5), add(sim, 'england', 'hero', -9)];
  joan.health = FIGHTERS.france.hero!.health / 2;
  const step = Object.keys(RESEARCH).find((kind) => RESEARCH[kind]!.age === 3)!;
  centre.queue.push(step);
  for (let i = 0; i < 5000 && sim.age.france < 3; i++) run(sim, 1);
  expect(joan.kind).toBe('marshal');
  expect(joan.health).toBe(Math.round(FIGHTERS.france.marshal!.health / 2));
  expect(other.kind).toBe('hero');
});

test('with industry the command changes once more', () => {
  const sim = new Sim(land(3));
  const centre = sim.addBuilding('sweden', 'town_center', 0, 0, 0)!;
  centre.done = true;
  const charles = add(sim, 'sweden', 'marshal', 5);
  centre.queue.push(Object.keys(RESEARCH).find((kind) => RESEARCH[kind]!.age === 4)!);
  for (let i = 0; i < 5000 && sim.age.sweden < 4; i++) run(sim, 1);
  expect(charles.kind).toBe('general');
  expect(charles.health).toBe(FIGHTERS.sweden.general!.health);
  sim.issue({ type: 'train', owner: 'sweden', building: centre.id, kind: 'marshal', count: 1 });
  run(sim, 1);
  expect(centre.queue).toEqual([]);
});

test('a fallen marshal is mourned like any hero', () => {
  const sim = new Sim(land(3));
  const wellington = add(sim, 'england', 'marshal', 0);
  sim.issue({ type: 'kill', owner: 'england', units: [wellington.id] });
  expect(run(sim, 1)).toContainEqual({ type: 'fallen', owner: 'england', kind: 'marshal' });
  expect(sim.heroMissing('england')).toBe('mourning');
});

describe('Napoleon', () => {
  test('calls down cannon balls that hurt soldiers and buildings, but nobody of his own', () => {
    const sim = new Sim(land(3));
    const napoleon = add(sim, 'france', 'marshal', 0);
    const [foe, own] = [add(sim, 'england', 'citizen', BARRAGE.range - 1), add(sim, 'france', 'citizen', BARRAGE.range - 1, 0.6)];
    const house = sim.addBuilding('england', 'house', at(BARRAGE.range - 1), at(-1.8), 0)!;
    house.done = true;
    const before = [foe.health, own.health];
    call(sim, napoleon, at(BARRAGE.range - 1), 0);
    run(sim, BARRAGE.delay - 2);
    expect(foe.health).toBe(before[0]);
    run(sim, BARRAGE.ticks + 4);
    expect(foe.health).toBeLessThan(before[0]!);
    expect(house.damage).toBeGreaterThan(0);
    expect(own.health).toBe(before[1]);
    expect(sim.hails).toHaveLength(0);
  });

  test('cannot shoot beyond the range and has to rest', () => {
    const sim = new Sim(land(3));
    const napoleon = add(sim, 'france', 'marshal', 0);
    expect(call(sim, napoleon, at(BARRAGE.range + 1), 0)).toContainEqual({ type: 'refused', owner: 'france', reason: 'far' });
    call(sim, napoleon, at(3), 0);
    expect(napoleon.rested).toBeGreaterThan(sim.time + (HERO_REST - 1) * TICKS_PER_SECOND);
  });
});

describe('Wellington', () => {
  test('has his men lie down: balls and bullets do less, sabres do not', () => {
    const lost = (low: boolean, kind: string, x: number) => {
      const sim = new Sim(land(3));
      const wellington = add(sim, 'england', 'marshal', -3);
      const man = add(sim, 'england', 'line', 0);
      man.hold = true;
      const foe = add(sim, 'france', kind, x);
      if (low) call(sim, wellington); else run(sim, 1);
      sim.issue({ type: 'attack', owner: 'france', units: [foe.id], target: man.id });
      const full = man.health;
      for (let i = 0; i < LOW.ticks - 5 && man.health === full; i++) run(sim, 1);
      return full - man.health;
    };
    expect(lost(true, 'line', 4)).toBe(Math.floor((lost(false, 'line', 4) * LOW.taken) / 100));
    expect(lost(true, 'hussar', 0.8)).toBe(lost(false, 'hussar', 0.8));
  });

  test('men with guns load faster near him', () => {
    const shots = (x: number) => {
      const sim = new Sim(land(3));
      add(sim, 'england', 'marshal', x, 3);
      const man = add(sim, 'england', 'line', 0);
      man.hold = true;
      const wall = sim.addBuilding('france', 'town_center', at(4.6), 0, 0)!;
      wall.done = true;
      sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: wall.id });
      let count = 0;
      for (let i = 0; i < 600; i++) { run(sim, 1); if (man.struck === sim.time) count++; }
      return count;
    };
    expect(DRILL).toBeLessThan(100);
    expect(shots(-1)).toBeGreaterThan(shots(-20));
  });
});

test('Charles XII sends everybody forward, also those on foot, and the guns stay', () => {
  const sim = new Sim(land(3));
  const charles = add(sim, 'sweden', 'marshal', 0);
  const [man, rider, gun, far] = [add(sim, 'sweden', 'line', 1), add(sim, 'sweden', 'hussar', 2), add(sim, 'sweden', 'fieldgun', -1), add(sim, 'sweden', 'line', 12)];
  call(sim, charles);
  expect([man, rider, gun, far].map((u) => sim.gallops(u))).toEqual([true, true, false, false]);
});

test('all of it survives saving', () => {
  const sim = new Sim(land(3));
  const [napoleon, wellington] = [add(sim, 'france', 'marshal', 0), add(sim, 'england', 'marshal', 8)];
  for (let i = 0; i < 4; i++) add(sim, 'england', 'line', 7, i);
  call(sim, napoleon, at(7), 0);
  call(sim, wellington);
  const again = Sim.restore(land(3), structuredClone(sim.save()));
  for (const s of [sim, again]) run(s, 40);
  expect(again.checksum()).toBe(sim.checksum());
});
