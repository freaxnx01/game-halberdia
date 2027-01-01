import { describe, expect, test } from 'vitest';
import { Opponent } from './opponent';
import { FIGHTERS, ROOM, SCALE, TOWERS } from './rules';
import { Sim, type SimBuilding, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, kind: string, x: number, z = 0, owner: 'england' | 'france' = 'england') => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const enter = (sim: Sim, tower: SimBuilding, ...units: { id: number }[]) => sim.issue({ type: 'board', owner: 'england', units: units.map((u) => u.id), ship: tower.id });
function tower(count = 0, kind = 'archer') {
  const sim = new Sim(empty);
  const site = sim.addBuilding('england', 'tower', 0, 0, 0);
  const men = Array.from({ length: count }, (_, i) => add(sim, kind, -2, i * 0.5 - 1));
  if (count) enter(sim, site, ...men);
  if (count) run(sim, 8);
  return { sim, site, men };
}

describe('soldiers in a tower', () => {
  test('go inside, still count, and come out again on their side', () => {
    const { sim, site, men } = tower(3);
    expect(site.aboard).toHaveLength(3);
    expect(sim.units.size).toBe(0);
    expect(sim.population('england').now).toBe(3);
    sim.issue({ type: 'leave', owner: 'france', building: site.id });
    run(sim, 0.2);
    expect(site.aboard).toHaveLength(3);
    sim.issue({ type: 'leave', owner: 'england', building: site.id });
    run(sim, 0.2);
    expect(site.aboard).toHaveLength(0);
    expect([...sim.units.keys()].sort()).toEqual(men.map((u) => u.id));
    for (const u of sim.units.values()) expect(u.x).toBeLessThan(0);
    expect(new Set([...sim.units.values()].map((u) => `${u.x},${u.z}`)).size).toBe(3);
  });

  test('there is room for five on foot, not for riders and engines, and not in the towers of others', () => {
    const { sim, site } = tower(ROOM + 2);
    expect(site.aboard).toHaveLength(ROOM);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'room' });
    const other = tower();
    enter(other.sim, other.site, add(other.sim, 'cavalry', -2), add(other.sim, 'ram', -3));
    const foreign = add(other.sim, 'archer', 3, 3, 'france');
    other.sim.issue({ type: 'board', owner: 'france', units: [foreign.id], ship: other.site.id });
    run(other.sim, 6);
    expect(other.site.aboard ?? []).toHaveLength(0);
  });

  test('archers shoot from it, further than the tower and as hard as they are', () => {
    const lost = (count: number, kind: string, x: number) => {
      const { sim } = tower(count, kind);
      const foe = add(sim, 'infantry', x, 0, 'france');
      foe.hold = true;
      run(sim, 10);
      return FIGHTERS.france.infantry!.health - foe.health;
    };
    expect(lost(0, 'archer', 5)).toBeGreaterThan(0);
    expect(lost(3, 'archer', 5)).toBeGreaterThan(lost(0, 'archer', 5));
    expect(lost(3, 'infantry', 5)).toBe(lost(0, 'archer', 5));
    const beyond = 0.5 + TOWERS.england.range + 0.6;
    expect(lost(0, 'archer', beyond)).toBe(0);
    expect(lost(1, 'archer', beyond)).toBeGreaterThan(0);
  });

  test('nobody can hurt them, and they get out alive when it falls', () => {
    const { sim, site, men } = tower(2);
    const foe = add(sim, 'infantry', 2, 0, 'france');
    foe.health = 1e6;
    sim.issue({ type: 'attack', owner: 'france', units: [foe.id], target: site.id });
    run(sim, 5);
    expect(site.damage).toBeGreaterThan(0);
    expect(site.aboard!.every((u) => u.health === FIGHTERS.england.archer!.health)).toBe(true);
    site.damage = 1e6;
    run(sim, 5);
    expect(sim.buildings.has(site.id)).toBe(false);
    for (const u of men) expect(sim.units.has(u.id)).toBe(true);
  });

  test('an unfinished tower takes nobody, and another order on the way counts', () => {
    const { sim, site } = tower();
    const man = add(sim, 'archer', -6);
    Object.assign(site, { done: false, work: 0 });
    enter(sim, site, man);
    run(sim, 1);
    expect(man.boards ?? null).toBeNull();
    Object.assign(site, { done: true, work: site.needed });
    enter(sim, site, man);
    run(sim, 2);
    sim.issue({ type: 'move', owner: 'england', units: [man.id], targets: [[at(-6), at(5)]] });
    run(sim, 12);
    expect(sim.units.has(man.id)).toBe(true);
    expect(man.z).toBeGreaterThan(at(4));
  });

  test('a saved game goes on with them inside', () => {
    const { sim } = tower(3);
    add(sim, 'infantry', 6, 0, 'france').hold = true;
    run(sim, 1);
    const later = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
    for (let i = 0; i < 80; i++) { sim.tick(); later.tick(); }
    expect(later.checksum()).toBe(sim.checksum());
    expect(later.population('england').now).toBe(3);
  });

  test('taken away on the practice ground, they are gone too', () => {
    const { sim, site } = tower(2);
    sim.takeAway(site);
    expect(sim.units.size).toBe(0);
  });
});

test('the computer mans its towers after its first attack', () => {
  const sim = new Sim(empty);
  sim.addBuilding('france', 'town_center', at(10), 0, 0);
  const site = sim.addBuilding('france', 'tower', at(5), 0, 0);
  for (let i = 0; i < 4; i++) add(sim, 'archer', 8, i, 'france');
  const player = new Opponent('france', 'normal');
  for (let i = 0; i < 100; i++) { player.think(sim); sim.tick(); }
  expect(site.aboard ?? []).toHaveLength(0);
  Object.assign(player, { waves: 1 });
  for (let i = 0; i < 200; i++) { player.think(sim); sim.tick(); }
  expect(site.aboard).toHaveLength(2);
});

test('one goes out alone, or all of his kind, and the others stay', () => {
  const sim = new Sim({ halfSize: 24 * SCALE, circles: [], boxes: [], deposits: [] });
  const keep = sim.addBuilding('england', 'keep', 0, 0, 0);
  const men = ['archer', 'archer', 'archer', 'infantry'].map((kind, i) => sim.addUnit('england', kind, -3 * SCALE, i * 5000));
  const run = () => { for (let i = 0; i < 100; i++) sim.tick(); };
  sim.issue({ type: 'board', owner: 'england', units: men.map((u) => u.id), ship: keep.id });
  run();
  const inside = () => keep.aboard!.map((u) => u.kind).sort();
  expect(inside()).toEqual(['archer', 'archer', 'archer', 'infantry']);
  sim.issue({ type: 'leave', owner: 'england', building: keep.id, kind: 'archer' });
  run();
  expect([inside(), sim.units.size]).toEqual([['archer', 'archer', 'infantry'], 1]);
  sim.issue({ type: 'leave', owner: 'england', building: keep.id, kind: 'archer', all: true });
  run();
  expect([inside(), sim.units.size]).toEqual([['infantry'], 3]);
});
