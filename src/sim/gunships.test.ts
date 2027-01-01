import { beforeEach, describe, expect, test } from 'vitest';
import { ALL_CIVS, FIGHTERS, LAST_AGE, MEND, SCALE, TRAINING } from './rules';
import { Sim, type SimEvent } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let events: SimEvent[];
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); } };
const ship = (kind: string, x: number, z: number, owner: 'england' | 'france' = 'england') => sim.addUnit(owner, kind, at(x), at(z));
const attack = (unit: number, target: number) => sim.issue({ type: 'attack', owner: 'england', units: [unit], target });
const FULL = FIGHTERS.england.warship!.health;
beforeEach(() => {
  events = [];
  sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [], water: Array.from({ length: 33 }, (_, i) => ({ x: 0, z: at(-32 + i * 2), r: at(5) })) });
});

describe('a dock', () => {
  const dock = (owner: 'england' | 'france' = 'england') => sim.addBuilding(owner, 'dock', at(-5), 0, 1);

  test('mends own ships near it, up to their full life', () => {
    dock();
    const [near, far] = [ship('warship', -2, 0), ship('warship', -2, 15)];
    near.health = far.health = FULL - 1000;
    run(10);
    expect(near.health).toBe(FULL - 1000 + 10 * MEND.life);
    expect(far.health).toBe(FULL - 1000);
    run(30);
    expect(near.health).toBe(FULL);
  });

  test('does nothing for others, nor under fire', () => {
    dock('france');
    const stranger = ship('fishing_boat', -2, 0);
    stranger.health -= 50;
    run(5);
    expect(stranger.health).toBe(FIGHTERS.england.fishing_boat!.health - 50);
    const own = ship('warship', -2, 2, 'france');
    own.health = 1000;
    own.sore = sim.time;
    run(MEND.wait - 1);
    expect(own.health).toBe(1000);
    run(3);
    expect(own.health).toBeGreaterThan(1000);
  });

  test('is reached by a ship that is sent to it', () => {
    const { x, z } = dock();
    const hurt = ship('carrack', 2, 14);
    hurt.health = 1000;
    sim.issue({ type: 'move', owner: 'england', units: [hurt.id], targets: [[x, z]] });
    run(60);
    expect(hurt.health).toBeGreaterThan(2000);
  });
});

test('carrack and fire ship belong to those who know gunpowder, and need it', () => {
  for (const civ of ALL_CIVS) for (const kind of ['carrack', 'fireship']) {
    expect(kind in TRAINING[civ], `${civ} ${kind}`).toBe(LAST_AGE[civ] >= 2);
    expect(kind in FIGHTERS[civ]).toBe(LAST_AGE[civ] >= 2);
    if (TRAINING[civ][kind]) expect(sim.knows(civ, TRAINING[civ][kind]!)).toBe(false);
  }
});

test('a carrack beats a warship', () => {
  const [mine, theirs] = [ship('carrack', 0, 0), ship('warship', 0, 6, 'france')];
  run(120);
  expect(sim.units.has(theirs.id)).toBe(false);
  expect(mine.health).toBeGreaterThan(FIGHTERS.england.carrack!.health / 2);
});

describe('fire ship', () => {
  test('goes up beside the enemy, hurts all ships around and is gone', () => {
    const fire = ship('fireship', 0, -6);
    const [first, second, away] = [ship('transport', 0, 4, 'france'), ship('transport', 1.6, 4, 'france'), ship('transport', 0, 14, 'france')];
    const before = first.health;
    attack(fire.id, first.id);
    run(20);
    expect(sim.units.has(fire.id)).toBe(false);
    expect(events).toContainEqual(expect.objectContaining({ type: 'blast', what: 'fireship' }));
    expect(sim.units.get(first.id)?.health ?? 0).toBeLessThan(before / 3);
    expect(second.health).toBeLessThan(before);
    expect(away.health).toBe(before);
  });

  test('also burns a dock, but does not go for anybody by itself', () => {
    const dock = sim.addBuilding('france', 'dock', at(-5), 0, 1);
    const fire = ship('fireship', 0, 6);
    ship('fishing_boat', 0, 9, 'france');
    run(15);
    expect(sim.units.has(fire.id)).toBe(true);
    attack(fire.id, dock.id);
    run(25);
    expect(sim.units.has(fire.id)).toBe(false);
    expect(dock.damage).toBeGreaterThan(300);
  });
});
