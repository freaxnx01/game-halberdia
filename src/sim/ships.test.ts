import { beforeEach, describe, expect, test } from 'vitest';
import { FIGHTERS, POPULATION_START, SCALE, SEATS } from './rules';
import { Sim, type SimEvent, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
/** A strait from edge to edge that nobody can walk around. */
const terrain = (): Terrain => ({ halfSize: at(32), circles: [], boxes: [], deposits: [], water: Array.from({ length: 33 }, (_, i) => ({ x: 0, z: at(-32 + i * 2), r: at(4) })) });
let sim: Sim;
let events: SimEvent[];
const run = (seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); each(); } };
const ship = (kind = 'transport', x = -2, z = 0, owner: 'england' | 'france' = 'england') => sim.addUnit(owner, kind, at(x), at(z));
const troop = (n: number, kind = 'infantry', x = -7) => Array.from({ length: n }, (_, i) => sim.addUnit('england', kind, at(x), at(i * 0.5 - 1)));
const board = (units: SimUnit[], to: SimUnit) => sim.issue({ type: 'board', owner: 'england', units: units.map((u) => u.id), ship: to.id });
const unload = (from: SimUnit, x: number, z = 0) => sim.issue({ type: 'unload', owner: from.owner, units: [from.id], x: at(x), z: at(z) });
beforeEach(() => { events = []; sim = new Sim(terrain()); });

describe('transport', () => {
  test('takes soldiers over the water', () => {
    const boat = ship();
    const men = troop(4);
    board(men, boat);
    run(25);
    expect(sim.units.size).toBe(1);
    expect(boat.aboard!.map((u) => u.id).sort()).toEqual(men.map((u) => u.id).sort());
    expect(sim.population('england')).toEqual({ now: 5, limit: POPULATION_START.england });
    unload(boat, 7);
    run(40);
    expect(boat.aboard).toHaveLength(0);
    for (const man of men) {
      expect(sim.units.get(man.id)).toBe(man);
      expect(man.x).toBeGreaterThan(at(4));
      expect(man.state).toBe('idle');
    }
  });

  test('lets only some out: one, two when asked twice, or all of a kind', () => {
    const boat = ship();
    board([...troop(3), ...troop(2, 'archer', -8)], boat);
    run(30);
    expect(boat.aboard).toHaveLength(5);
    const out = (kind: string, all?: true) => sim.issue({ type: 'unload', owner: 'england', units: [boat.id], x: boat.x, z: boat.z, kind, ...(all ? { all } : {}) });
    const left = () => ['infantry', 'archer'].map((kind) => boat.aboard!.filter((u) => u.kind === kind).length);
    out('infantry');
    run(5);
    expect([left(), boat.landing, boat.outs]).toEqual([[2, 2], null, undefined]);
    out('archer');
    out('archer');
    run(8);
    expect(left()).toEqual([2, 0]);
    out('infantry', true);
    run(8);
    expect(left()).toEqual([0, 0]);
  });

  test('after one has got out, a click on the land still lets everybody out', () => {
    const boat = ship();
    board(troop(3), boat);
    run(30);
    sim.issue({ type: 'unload', owner: 'england', units: [boat.id], x: boat.x, z: boat.z, kind: 'infantry' });
    sim.tick();
    unload(boat, 7);
    run(40);
    expect(boat.aboard).toHaveLength(0);
  });

  test('comes to the shore for them by itself', () => {
    const boat = ship('transport', 3, 6);
    board(troop(2), boat);
    run(40);
    expect(boat.aboard).toHaveLength(2);
  });

  test('has a limited number of seats, and engines need more of them', () => {
    const boat = ship();
    board(troop(SEATS + 2), boat);
    run(40);
    expect(boat.aboard).toHaveLength(SEATS);
    expect(sim.units.size).toBe(3);
    expect(events).toContainEqual({ type: 'refused', owner: 'england', reason: 'seats' });
    const other = ship('transport', -2, 8);
    board([...sim.units.values()].filter((u) => u.kind === 'infantry').concat(sim.addUnit('england', 'ram', at(-6), at(8))), other);
    run(40);
    expect(sim.seatsLeft(other)).toBe(SEATS - 2 - 3);
  });

  test('does not carry ships, strangers or enemies', () => {
    const boat = ship();
    const enemy = sim.addUnit('france', 'citizen', at(-5), 0);
    board([ship('warship', -1, 3), enemy], boat);
    sim.issue({ type: 'board', owner: 'france', units: [enemy.id], ship: boat.id });
    run(10);
    expect(boat.aboard ?? []).toHaveLength(0);
  });

  test('those on board go down with it, also the hero', () => {
    const boat = ship();
    board([...troop(2), sim.addUnit('england', 'hero', at(-6), at(2))], boat);
    run(25);
    expect(boat.aboard).toHaveLength(3);
    expect(sim.heroMissing('england')).toBe('hero');
    sim.issue({ type: 'kill', owner: 'england', units: [boat.id] });
    run(1);
    expect(sim.units.size).toBe(0);
    expect(sim.heroMissing('england')).toBe('mourning');
    expect(events).toContainEqual({ type: 'fallen', owner: 'england' });
  });

  test('says no where there is no shore, and keeps everybody on board', () => {
    const boat = ship();
    for (let z = -32; z < 32; z++) sim.addBuilding('france', 'wall', at(4.75), at(z + 0.5), 0);
    board(troop(1), boat);
    run(20);
    unload(boat, 4.6, 0);
    sim.issue({ type: 'stop', owner: 'england', units: [boat.id] });
    run(1);
    expect(boat.aboard).toHaveLength(1);
    expect(boat.landing ?? null).toBeNull();
  });

  test('another order calls it off for those still on land', () => {
    const boat = ship();
    const [man] = troop(1, 'infantry', -20);
    board([man!], boat);
    run(1);
    sim.issue({ type: 'move', owner: 'england', units: [man!.id], targets: [[at(-25), 0]] });
    run(30);
    expect(boat.aboard ?? []).toHaveLength(0);
    expect(man!.x).toBe(at(-25));
  });

  test('goes on alike after saving, with people on board and more on the way', () => {
    const boat = ship();
    board([...troop(2), ...troop(2, 'archer', -14)], boat);
    run(12);
    expect(boat.aboard!.length).toBeGreaterThan(0);
    const other = Sim.restore(terrain(), JSON.parse(JSON.stringify(sim.save())));
    for (const s of [sim, other]) s.issue({ type: 'unload', owner: 'england', units: [boat.id], x: at(8), z: at(3) });
    for (let i = 0; i < 500; i++) { sim.tick(); other.tick(); }
    expect(other.checksum()).toBe(sim.checksum());
    expect(other.units.size).toBe(sim.units.size);
  });
});

describe('warship', () => {
  test('fights ships that come near, by itself', () => {
    ship('warship');
    const boat = ship('fishing_boat', 1, 4, 'france');
    run(40);
    expect(sim.units.has(boat.id)).toBe(false);
  });

  test('shells soldiers and buildings on the shore, and stays on the water', () => {
    const war = ship('warship', -1);
    const tower = sim.addBuilding('france', 'house', at(8), at(10), 0);
    const man = sim.addUnit('france', 'infantry', at(4.6), 0);
    run(12);
    expect(man.health).toBeLessThan(FIGHTERS.france.infantry!.health);
    sim.issue({ type: 'attack', owner: 'england', units: [war.id], target: tower.id });
    run(40, () => expect(Math.abs(war.x)).toBeLessThan(at(4)));
    expect(tower.damage).toBeGreaterThan(0);
  });

  test('says no when the target is too far inland', () => {
    const war = ship('warship');
    const house = sim.addBuilding('france', 'house', at(20), 0, 0);
    sim.issue({ type: 'attack', owner: 'england', units: [war.id], target: house.id });
    run(30);
    expect(house.damage).toBe(0);
    expect(events).toContainEqual({ type: 'refused', owner: 'england', reason: 'way' });
  });

  test('swords on the shore leave it alone, archers shoot back', () => {
    const war = ship('warship', -2.5);
    const [sword, archer] = [sim.addUnit('france', 'infantry', at(-5.2), at(1)), sim.addUnit('france', 'archer', at(-6), 0)];
    archer.health = sword.health = 100_000;
    run(15, () => expect(sword.x).toBe(at(-5.2)));
    expect(war.health).toBeLessThan(FIGHTERS.england.warship!.health);
  });
});

test('the simulation knows which places only a ship can reach', () => {
  expect(sim.sameShore({ x: at(-9), z: 0 }, { x: at(9), z: 0 })).toBe(false);
  expect(sim.sameShore({ x: at(-9), z: 0 }, { x: at(-9), z: at(20) })).toBe(true);
});
