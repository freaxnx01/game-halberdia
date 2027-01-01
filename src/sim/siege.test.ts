import { describe, expect, test } from 'vitest';
import { FIGHTERS, SCALE, TRAINING, type Civ } from './rules';
import { Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const attack = (sim: Sim, unit: SimUnit, target: number) => sim.issue({ type: 'attack', owner: unit.owner, units: [unit.id], target });
/** A wall of the French across the whole map. */
function walled() {
  const sim = new Sim(empty);
  const wall = Array.from({ length: 32 }, (_, i) => sim.addBuilding('france', 'wall', 0, at(i - 15.5), 0));
  return { sim, wall, middle: wall[16]! };
}

test('both sides have ram, catapult and siege tower, and each its own engine', () => {
  for (const civ of ['england', 'france'] as const) {
    for (const kind of ['ram', 'catapult', 'siege_tower', civ === 'england' ? 'trebuchet' : 'ballista']) {
      expect(TRAINING[civ][kind]).toMatchObject({ building: 'siege_workshop' });
      expect(TRAINING[civ][kind]!.age).toBeUndefined();
      expect(FIGHTERS[civ][kind]).toBeDefined();
    }
  }
  expect(TRAINING.france.trebuchet).toBeUndefined();
  expect(TRAINING.england.ballista).toBeUndefined();
});

describe('the ram', () => {
  test('breaks a wall much sooner than swords and hardly feels arrows', () => {
    const damage = (kind: string) => {
      const { sim, middle } = walled();
      attack(sim, add(sim, 'england', kind, -2, 0.5), middle.id);
      run(sim, 30);
      return middle.damage;
    };
    expect(damage('ram')).toBeGreaterThan(4 * damage('infantry'));
    const sim = new Sim(empty);
    const ram = add(sim, 'england', 'ram', 0);
    const archer = add(sim, 'france', 'archer', 3);
    attack(sim, archer, ram.id);
    run(sim, 20);
    expect(ram.health).toBeLessThan(FIGHTERS.england.ram!.health);
    expect(ram.health).toBeGreaterThan(FIGHTERS.england.ram!.health * 0.95);
  });

  test('does nothing to people, not even when they attack it', () => {
    const sim = new Sim(empty);
    const ram = add(sim, 'england', 'ram', 0);
    const man = add(sim, 'france', 'infantry', 1);
    attack(sim, ram, man.id);
    attack(sim, man, ram.id);
    run(sim, 10);
    expect(ram.foe).toBeNull();
    expect(man.health).toBe(FIGHTERS.france.infantry!.health);
  });
});

describe('stones', () => {
  test('hurt everybody around the place, but no friends', () => {
    const sim = new Sim(empty);
    const catapult = add(sim, 'england', 'catapult', 0);
    const crowd = [4, 4.5, 4.9].map((x) => add(sim, 'france', 'citizen', x));
    const [friend, far] = [add(sim, 'england', 'citizen', 4.2, 0.3), add(sim, 'france', 'citizen', 9)];
    attack(sim, catapult, crowd[0]!.id);
    run(sim, 3);
    const lost = crowd.map((u) => FIGHTERS.france.citizen!.health - u.health);
    expect(lost.every((n) => n > 0)).toBe(true);
    expect(lost[0]).toBeGreaterThan(lost[2]!);
    expect(friend.health).toBe(FIGHTERS.england.citizen!.health);
    expect(far.health).toBe(FIGHTERS.france.citizen!.health);
  });

  test('fall where the enemy was, so that one can run away', () => {
    const sim = new Sim(empty);
    const engine = add(sim, 'england', 'trebuchet', 0);
    const rider = add(sim, 'france', 'cavalry', 6);
    attack(sim, engine, rider.id);
    while (!sim.shots.length && sim.time < 50) sim.tick();
    sim.issue({ type: 'move', owner: 'france', units: [rider.id], targets: [[at(6), at(8)]] });
    while (sim.shots.length && sim.time < 100) sim.tick();
    expect(rider.health).toBe(FIGHTERS.france.cavalry!.health);
  });

  test('from a trebuchet reach further than a tower and break it', () => {
    const sim = new Sim(empty);
    const tower = sim.addBuilding('france', 'tower', at(8.5), 0, 0);
    const engine = add(sim, 'england', 'trebuchet', 0);
    attack(sim, engine, tower.id);
    run(sim, 60);
    expect(engine.health).toBe(FIGHTERS.england.trebuchet!.health);
    expect(sim.buildings.has(tower.id)).toBe(false);
  });
});

describe('the siege tower', () => {
  const docked = () => {
    const { sim, wall, middle } = walled();
    const tower = add(sim, 'england', 'siege_tower', -3, 0.5);
    const man = add(sim, 'england', 'infantry', -5, 0.5);
    const cross = () => sim.issue({ type: 'move', owner: 'england', units: [man.id], targets: [[at(4), at(0.5)]] });
    attack(sim, tower, middle.id);
    return { sim, wall, middle, tower, man, cross };
  };

  test('lets the own soldiers over the wall, but not the enemy', () => {
    const { sim, middle, tower, man, cross } = docked();
    cross();
    sim.tick();
    expect(man.x).toBeLessThan(0);
    run(sim, 12);
    expect(tower.bridge).toBe(middle.id);
    cross();
    run(sim, 15);
    expect(man.x).toBe(at(4));
    expect(middle.damage).toBe(0);
    const enemy = add(sim, 'france', 'infantry', 6, 5);
    expect(sim.reaches(enemy, tower)).toBe(false);
  });

  test('closes the way again when it leaves, also after loading', () => {
    const { sim, tower, man } = docked();
    run(sim, 12);
    const inside = add(sim, 'france', 'citizen', 4);
    expect(sim.reaches(man, inside)).toBe(true);
    const later = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
    expect(later.reaches(later.units.get(man.id)!, later.units.get(inside.id)!)).toBe(true);
    sim.issue({ type: 'move', owner: 'england', units: [tower.id], targets: [[at(-6), 0]] });
    run(sim, 1);
    expect(tower.bridge).toBeNull();
    expect(sim.reaches(man, inside)).toBe(false);
  });

  test('is of no use against anything but walls', () => {
    const sim = new Sim(empty);
    const tower = add(sim, 'england', 'siege_tower', 0);
    const house = sim.addBuilding('france', 'house', at(4), 0, 0);
    attack(sim, tower, house.id);
    run(sim, 10);
    expect([tower.foe, house.damage]).toEqual([null, 0]);
  });
});
