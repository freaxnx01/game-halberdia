import { describe, expect, test } from 'vitest';
import { FIGHTERS, healthOfType, SCALE, type Civ } from './rules';
import { damageOf, healthOf, Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const start = (terrain: Partial<Terrain> = {}) => new Sim({ ...empty, ...terrain });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number, each: () => void = () => {}) => {
  for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); }
};
const attack = (sim: Sim, units: SimUnit[], target: number) => sim.issue({ type: 'attack', owner: units[0]!.owner, units: units.map((u) => u.id), target });

describe('damage', () => {
  test('is attack minus armour against that weapon', () => {
    // French archer against English longbowman: arrows 10, armour against arrows 4
    expect(damageOf(FIGHTERS.france.archer!, FIGHTERS.england.archer!)).toBe(6);
  });

  test('swords beat riders, riders beat archers, archers beat swords', () => {
    const { infantry, archer, cavalry } = FIGHTERS.england;
    expect(damageOf(infantry!, cavalry!)).toBe(20 * 1.5 - 4);
    expect(damageOf(cavalry!, archer!)).toBe(26 * 1.5 - 3);
    expect(damageOf(archer!, infantry!)).toBe(18 * 1.5 - 3);
    expect(damageOf(cavalry!, infantry!)).toBe(26);
  });

  test('is never less than one', () => {
    const weak = { ...FIGHTERS.france.citizen!, attack: 1, weapon: 'arrow' as const };
    expect(damageOf(weak, FIGHTERS.england.archer!)).toBe(1);
  });
});

describe('fighting', () => {
  test('an ordered unit walks to the enemy, strikes every two seconds and wins', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', 0);
    const victim = add(sim, 'france', 'citizen', 5);
    attack(sim, [knight], victim.id);
    run(sim, 8);
    const { health } = victim;
    expect(health).toBeLessThan(325);
    run(sim, 2);
    expect(health - victim.health).toBe(damageOf(FIGHTERS.england.cavalry!, FIGHTERS.france.citizen!));
    run(sim, 30);
    expect(sim.units.has(victim.id)).toBe(false);
    expect(knight.state).toBe('idle');
  });

  test('archers stop at their range and the arrow needs time to arrive', () => {
    const sim = start();
    const archer = add(sim, 'england', 'archer', 0);
    const victim = add(sim, 'france', 'citizen', 10);
    attack(sim, [archer], victim.id);
    let shot = 0;
    let hit = 0;
    run(sim, 15, () => {
      if (!shot && sim.shots.length) shot = sim.time;
      if (!hit && victim.health < 325) hit = sim.time;
    });
    expect(archer.x).toBeGreaterThanOrEqual(at(4));
    expect(archer.x).toBeLessThan(at(4.2));
    expect(hit - shot).toBeGreaterThanOrEqual(5);
  });

  test('idle soldiers attack enemies in sight, citizens do not', () => {
    const sim = start();
    const soldier = add(sim, 'england', 'infantry', 0);
    const citizen = add(sim, 'england', 'citizen', 0, 1);
    const near = add(sim, 'france', 'citizen', 3);
    const far = add(sim, 'france', 'citizen', 20);
    run(sim, 6);
    expect(near.health).toBeLessThan(325);
    expect(soldier.foe).toBe(near.id);
    expect(citizen.foe).toBeNull();
    expect(far.health).toBe(325);
  });

  test('who is shot from afar strikes back', () => {
    const sim = start();
    const archer = add(sim, 'england', 'archer', 0);
    const victim = add(sim, 'france', 'infantry', 5.8);
    attack(sim, [archer], victim.id);
    run(sim, 3);
    expect(victim.foe).toBe(archer.id);
  });

  test('a move order leads out of the fight', () => {
    const sim = start();
    const a = add(sim, 'england', 'infantry', 0);
    add(sim, 'france', 'infantry', 1);
    run(sim, 2);
    expect(a.state).toBe('attack');
    sim.issue({ type: 'move', owner: 'england', units: [a.id], targets: [[at(-10), 0]] });
    run(sim, 5);
    expect(a.x).toBeLessThan(at(-3));
    expect(a.foe).toBeNull();
  });

  test('soldiers follow a fleeing enemy but give up on their own when it is far', () => {
    const sim = start();
    const soldier = add(sim, 'france', 'infantry', 0);
    const prey = add(sim, 'england', 'cavalry', 3);
    sim.issue({ type: 'move', owner: 'england', units: [prey.id], targets: [[at(30), 0]] });
    run(sim, 3);
    expect(soldier.x).toBeGreaterThan(at(1));
    run(sim, 25);
    expect(soldier.foe).toBeNull();
    expect(soldier.x).toBeLessThan(at(20));
  });

  test('a group surrounds its victim instead of standing on one spot', () => {
    const sim = start();
    const group = [0, 1, 2, 3].map((i) => add(sim, 'england', 'infantry', 0, i * 0.5));
    const victim = add(sim, 'france', 'cavalry', 4);
    attack(sim, group, victim.id);
    run(sim, 8);
    expect(new Set(group.map((u) => `${u.x}|${u.z}`)).size).toBe(4);
    expect(group.every((u) => u.state === 'attack')).toBe(true);
  });

  test('nobody attacks his own side or a ghost', () => {
    const sim = start();
    const a = add(sim, 'england', 'infantry', 0);
    const b = add(sim, 'england', 'infantry', 2);
    attack(sim, [a], b.id);
    attack(sim, [a], 999);
    run(sim, 3);
    expect(b.health).toBe(500);
    expect(a.state).toBe('idle');
  });

  test('walls stop swords but not arrows', () => {
    const sim = start({ boxes: [{ x: 0, z: 0, w: at(0.5), d: at(64) }] });
    const sword = add(sim, 'england', 'infantry', -2);
    const victim = add(sim, 'france', 'citizen', 2);
    run(sim, 5);
    expect(sword.foe).toBeNull(); // does not even try on its own
    attack(sim, [sword], victim.id);
    run(sim, 1);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'way' });
    expect(sword.state).toBe('idle');
    add(sim, 'england', 'archer', -2);
    run(sim, 4);
    expect(victim.health).toBeLessThan(325);
  });
});

describe('buildings', () => {
  test('are torn down, their place becomes free and the owner loses them', () => {
    const sim = start();
    const house = sim.addBuilding('england', 'house', at(5), 0, 0);
    const knights = [0, 1, 2, 3, 4, 5].map((i) => add(sim, 'france', 'cavalry', 0, i * 0.6));
    attack(sim, knights, house.id);
    run(sim, 10);
    expect(healthOf(house)).toBeLessThan(healthOfType('france', 'house'));
    expect(sim.population('england').limit).toBe(25);
    run(sim, 30);
    expect(sim.buildings.has(house.id)).toBe(false);
    expect(sim.population('england').limit).toBe(20);
    expect(sim.takeEvents()).toContainEqual({ type: 'destroyed', owner: 'england', building: 'house', x: at(5), z: 0 });
    expect(sim.canPlace('england', 'house', at(5), 0, 0)).toBe(true);
    expect(knights.every((k) => k.state === 'idle')).toBe(true);
  });

  test('arrows hardly hurt them', () => {
    const archer = FIGHTERS.england.archer!;
    expect(damageOf(archer, 'building')).toBe(6);
    expect(damageOf(FIGHTERS.england.infantry!, 'building')).toBe(20);
  });

  test('a site is weak and gets stronger while it grows', () => {
    const sim = start();
    const house = sim.addBuilding('england', 'house', 0, 0, 0);
    expect(healthOf(house)).toBe(healthOfType('france', 'house'));
    house.work = 0;
    expect(healthOf(house)).toBe(healthOfType('france', 'house') / 10);
  });

  test('soldiers do not attack them on their own', () => {
    const sim = start();
    const house = sim.addBuilding('england', 'house', at(2), 0, 0);
    add(sim, 'france', 'infantry', 0);
    run(sim, 5);
    expect(healthOf(house)).toBe(healthOfType('france', 'house'));
  });
});

test('a battle runs the same way every time', () => {
  const battle = () => {
    const sim = start();
    const kinds = ['infantry', 'archer', 'cavalry'];
    for (let i = 0; i < 60; i++) {
      add(sim, 'england', kinds[i % 3]!, -5 - (i % 6) * 0.5, Math.floor(i / 6) * 0.5);
      add(sim, 'france', kinds[i % 3]!, 1 + (i % 6) * 0.5, Math.floor(i / 6) * 0.5);
    }
    run(sim, 60);
    return [sim.checksum(), sim.units.size];
  };
  const [sum, left] = battle();
  expect(left).toBeLessThan(100);
  expect(battle()).toEqual([sum, left]);
});
