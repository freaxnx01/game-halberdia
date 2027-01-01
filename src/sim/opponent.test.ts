import { describe, expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements, VILLAGES } from '../layout';
import { Opponent, type Level } from './opponent';
import { SCALE, type Civ } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 }); // whole games of many minutes

const look = { trees: ['oak'], bush: true, ores: ['gold', 'stone'] };

/** `later`: the computer starts so many ticks later. That is enough for a game to go another way, so a single one proves little. */
function game(levels: Partial<Record<Civ, Level>>, later = 0) {
  const sim = new Sim(terrainFor(look));
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  for (let i = 0; i < later; i++) { sim.tick(); sim.takeEvents(); }
  const players = Object.entries(levels).map(([civ, level]) => new Opponent(civ as Civ, level));
  const refused: string[] = [];
  const run = (minutes: number, until = () => false) => {
    for (let i = 0; i < minutes * 600 && !until(); i++) {
      for (const player of players) player.think(sim);
      sim.tick();
      for (const e of sim.takeEvents()) if (e.type === 'refused') refused.push(`${e.owner} ${e.reason}`);
    }
  };
  const count = (civ: Civ, what: 'citizen' | 'soldier') => [...sim.units.values()].filter((u) => u.owner === civ && u.kind !== 'fishing_boat' && (u.kind === 'citizen') === (what === 'citizen')).length;
  const has = (civ: Civ, type: string) => [...sim.buildings.values()].filter((b) => b.owner === civ && b.type === type && b.done).length;
  return { sim, run, count, has, refused };
}

test.each(['england', 'france'] as const)('%s grows on its own: citizens, soldiers, and fields or boats', (civ) => {
  const { sim, run, count, has, refused } = game({ [civ]: 'normal' });
  run(3.9);
  expect(count(civ, 'citizen')).toBeGreaterThanOrEqual(8);
  run(7);
  expect(count(civ, 'citizen')).toBeGreaterThanOrEqual(12);
  const lasting = () => has(civ, 'farm') + has(civ, 'dock');
  run(5, () => lasting() > 0); // when berries and deer run short
  expect(lasting()).toBeGreaterThan(0);
  expect([...sim.units.values()].filter((u) => u.owner === civ && u.kind === 'citizen' && u.state === 'idle').length).toBeLessThan(3);
  expect(refused.length).toBeLessThan(12);
});

test.each(['england', 'france'] as const)('%s reaches the age of gunpowder and uses it', (civ) => {
  // in about one game of ten one of the three kinds does not get its turn in time: then the next game has to show it
  const wanted = ['gunner', 'cavalier', 'cannon'];
  let missing = wanted;
  for (const later of [0, 10]) {
    const { sim, run, has } = game({ [civ]: 'normal' }, later);
    // whoever falls in an attack counts as well
    const seen = new Set<string>();
    const kinds = () => { for (const u of sim.units.values()) if (u.owner === civ) seen.add(u.kind); return seen; };
    run(17, () => sim.age[civ] === 2); // first an army, then the next age
    expect(sim.age[civ]).toBe(2);
    // the hero is paid for in between, and guards stay at home
    run(12, () => wanted.every((k) => kinds().has(k)));
    expect(has(civ, 'siege_workshop')).toBe(1);
    missing = wanted.filter((k) => !kinds().has(k));
    if (!missing.length) break;
  }
  expect(missing).toEqual([]);
}, 600_000);

test('later it reaches the age of revolutions too, and uses that', () => {
  const { sim, run } = game({ france: 'normal' });
  const seen = new Set<string>();
  const kinds = () => { for (const u of sim.units.values()) if (u.owner === 'france') seen.add(u.kind); return seen; };
  run(40, () => sim.age.france === 3 && ['line', 'hussar', 'fieldgun'].every((k) => kinds().has(k)));
  expect(sim.age.france).toBe(3);
  for (const kind of ['line', 'hussar', 'fieldgun']) expect(kinds()).toContain(kind);
});

describe('attacks', () => {
  test.each([['normal', 3, 9], ['easy', 7, 15]] as const)('%s leaves some peace first, then comes', (level, peace, late) => {
    const { sim, run, count } = game({ france: level });
    const near = () => [...sim.units.values()].some((u) => u.owner === 'france' && u.kind !== 'citizen'
      && Math.hypot(u.x / SCALE - VILLAGES.england.x, u.z / SCALE - VILLAGES.england.z) < 13); // in front of the wall and its towers
    run(peace, near);
    expect(near()).toBe(false);
    run(late - peace, near);
    expect(near()).toBe(true);
    expect(count('france', 'soldier')).toBeGreaterThan(4);
  });

  test('a player who does nothing is beaten in the end', () => {
    const { sim, run } = game({ france: 'normal' });
    run(30, () => sim.isBeaten('england'));
    expect(sim.isBeaten('england')).toBe(true);
    expect(sim.isBeaten('france')).toBe(false);
  });

  test('soldiers at home defend the village', () => {
    const { sim, run } = game({ france: 'easy' });
    const v = VILLAGES.france;
    const raider = sim.addUnit('england', 'infantry', (v.x + 1) * SCALE, (v.z + 5) * SCALE);
    run(1.5);
    expect(sim.units.has(raider.id)).toBe(false);
  });
});

test('a destroyed barracks is built again', () => {
  const { sim, run, has } = game({ england: 'normal' });
  run(1);
  [...sim.buildings.values()].find((b) => b.owner === 'england' && b.type === 'barracks')!.damage = 1e6;
  const barracks = [...sim.buildings.values()].find((b) => b.owner === 'england' && b.type === 'barracks')!;
  sim.issue({ type: 'attack', owner: 'france', units: [sim.addUnit('france', 'infantry', barracks.x + 1.6 * SCALE, barracks.z).id], target: barracks.id });
  run(0.2);
  expect(has('england', 'barracks')).toBe(0);
  run(5);
  expect(has('england', 'barracks')).toBeGreaterThan(0);
});

test('two computer players play the same game every time', () => {
  const play = () => {
    const { sim, run } = game({ england: 'normal', france: 'normal' });
    run(6);
    return sim.checksum();
  };
  expect(play()).toBe(play());
});

test('an army that is shut out breaks through the wall', () => {
  const { sim, run } = game({ france: 'normal' });
  const v = VILLAGES.england;
  const ring = 11;
  for (let i = -ring; i <= ring; i++) {
    for (const [x, z] of [[i, -ring], [i, ring], [-ring, i], [ring, i]] as const) sim.addBuilding('england', 'wall', (v.x + x) * SCALE, (v.z + z) * SCALE, 0);
  }
  const walls = () => [...sim.buildings.values()].filter((b) => b.owner === 'england' && b.type === 'wall').length;
  const before = walls();
  run(14, () => walls() < before);
  expect(walls()).toBeLessThan(before);
});

test('when the gold at home runs out, a settlement is built at the next mine', () => {
  const { sim, run } = game({ france: 'normal' });
  const v = VILLAGES.france;
  const mines = () => [...sim.deposits.values()].filter((d) => d.source === 'gold');
  const home = mines().find((d) => Math.hypot(d.x / SCALE - v.x, d.z / SCALE - v.z) < 8)!;
  home.left = 60;
  const digging = () => [...sim.units.values()].some((u) => u.owner === 'france' && u.state === 'work' && sim.deposits.get(u.gather ?? -1)?.source === 'gold');
  run(4, () => !sim.deposits.has(home.id));
  expect(sim.deposits.has(home.id)).toBe(false);
  run(6);
  expect(digging()).toBe(true);
  const mine = mines().find((d) => [...sim.units.values()].some((u) => u.gather === d.id))!;
  expect([...sim.buildings.values()].some((b) => b.type === 'settlement' && b.done && Math.hypot(b.x - mine.x, b.z - mine.z) < 6 * SCALE)).toBe(true);
});

describe('rams', () => {
  const rich = () => {
    const all = game({ france: 'normal' });
    Object.assign(all.sim.stock.france, { food: 3000, wood: 3000, gold: 3000 });
    return { ...all, rams: () => [...all.sim.units.values()].filter((u) => u.owner === 'france' && u.kind === 'ram') };
  };

  test('it builds some, but not too many', () => {
    const { run, rams } = rich();
    let most = 0;
    run(14, () => { most = Math.max(most, rams().length); return false; });
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(3);
  });

  test('it sends them against buildings', () => {
    const { sim, run, rams } = rich();
    // the idle village falls before the first one is built, so one is there from the start
    sim.addUnit('france', 'ram', VILLAGES.france.x * SCALE, (VILLAGES.france.z + 6) * SCALE);
    const hits = () => rams().some((u) => u.state === 'attack' && sim.buildings.has(u.foe ?? -1));
    run(14, hits);
    expect(hits()).toBe(true);
  });
});

test('after the first waves it posts guards on its gate and in its towers, and leaves them there', () => {
  const { sim, run, refused } = game({ france: 'normal' });
  const guards = () => [...sim.units.values()].filter((u) => u.owner === 'france' && u.post);
  const inside = () => [...sim.buildings.values()].filter((b) => b.owner === 'france').flatMap((b) => b.aboard ?? []);
  run(20, () => guards().length >= 2 && inside().length >= 1);
  expect(guards().length).toBeGreaterThanOrEqual(2);
  expect(inside().length).toBeGreaterThanOrEqual(1);
  const gate = [...sim.buildings.values()].find((b) => b.owner === 'france' && b.type === 'gate')!;
  for (const u of guards()) expect(u.post!.wall).toBe(gate.id);
  const before = guards().map((u) => u.id);
  run(2);
  expect(guards().map((u) => u.id)).toEqual(expect.arrayContaining(before));
  expect(refused.filter((r) => r.endsWith('rampart'))).toEqual([]);
});

test('the hard one plays better than the normal one, with nothing given to it', () => {
  // England has the worse place to start from
  // it wins clearly in eight or nine games of ten, so two of three have to be won
  let [clear, played] = [0, 0];
  for (const later of [0, 10, 20]) {
    const { sim, run } = game({ england: 'hard', france: 'normal' }, later);
    run(24, () => sim.isBeaten('france'));
    const army = (civ: Civ) => sim.standings()[civ]?.[0] ?? 0;
    if (army('england') > 2 * army('france')) clear++;
    if (++played - clear === 2 || clear === 2) break;
  }
  expect(clear).toBe(2);
}, 600_000);

test('a builder with nothing else to do is not sent away to work in the same moment', () => {
  const { sim, run } = game({ france: 'normal' });
  run(1);
  const player = new Opponent('france', 'normal');
  const home = [...sim.buildings.values()].find((b) => b.owner === 'france' && b.type === 'town_center')!;
  for (const u of sim.units.values()) if (u.owner === 'france') sim.issue({ type: 'stop', owner: 'france', units: [u.id] });
  sim.issue({ type: 'place', owner: 'france', building: 'market', x: home.x + 4 * SCALE, z: home.z + 6 * SCALE, turns: 0, units: [], queue: false });
  sim.stock.france.wood = 900;
  sim.tick();
  const site = [...sim.buildings.values()].find((b) => b.owner === 'france' && !b.done);
  expect(site).toBeDefined();
  sim.time += (10 - (sim.time % 10)) % 10;
  player.think(sim);
  sim.tick();
  expect([...sim.units.values()].some((u) => u.jobs.includes(site!.id))).toBe(true);
});
