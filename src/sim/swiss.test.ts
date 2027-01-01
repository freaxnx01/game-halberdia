import { describe, expect, test } from 'vitest';
import { ALL_CIVS, FIGHTERS, HERO_WAIT, LUNGE, MOUNTED, SCALE, SPEEDS, SQUARE, TRAINING, USELESS, type Civ } from './rules';
import { damageOf, Sim, type SavedSim, type SimEvent, type SimUnit } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const start = () => new Sim(terrain);
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const ticks = (sim: Sim, n: number, each: () => void = () => {}) => { for (let i = 0; i < n; i++) { sim.tick(); each(); } };
const lunge = (sim: Sim, hero: SimUnit, x: number, z = 0) => sim.issue({ type: 'special', owner: hero.owner, hero: hero.id, x: at(x), z: at(z) });
const refusals = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'refused' ? [e.reason] : []));

describe('the Swiss', () => {
  test('have no riders and no use for a stable, but everything they train can fight and walk', () => {
    expect(USELESS.swiss).toEqual(['stable']);
    for (const [kind, rule] of Object.entries(TRAINING.swiss)) {
      expect(rule.building).not.toBe('stable');
      expect(FIGHTERS.swiss[kind], kind).toBeDefined();
      expect(SPEEDS.swiss[kind], kind).toBeGreaterThan(0);
      expect(FIGHTERS.swiss[kind]!.mounted, kind).toBe(['marshal', 'general'].includes(kind) || undefined);
    }
    expect(TRAINING.swiss.pikeman!.cost.gold).toBeUndefined();
    expect(TRAINING.swiss.guard!.age).toBe(2);
  });

  test('pikes do far more to everybody on a horse', () => {
    const pike = FIGHTERS.swiss.pikeman!;
    for (const [owner, kind] of [['france', 'cavalry'], ['england', 'cavalier'], ['france', 'hero']] as const) {
      const rider = FIGHTERS[owner][kind]!;
      expect(damageOf(pike, rider)).toBe(Math.floor((pike.attack * MOUNTED) / 100) - rider.armour.pike);
    }
    expect(damageOf(pike, FIGHTERS.england.infantry!)).toBeLessThanOrEqual(pike.attack);
  });
});

describe('the square of pikemen', () => {
  /** What one of them loses to a swordsman within some seconds. */
  const loss = (friends: number, kind = 'pikeman', enemy = 'infantry') => {
    const sim = start();
    const victim = add(sim, 'swiss', 'pikeman', 0);
    for (let i = 0; i < friends; i++) add(sim, 'swiss', kind, -0.4 - i * 0.2, 0.3);
    for (const u of sim.units.values()) sim.issue({ type: 'stance', owner: 'swiss', units: [u.id], hold: true });
    const foe = add(sim, 'england', enemy, enemy === 'archer' ? 4 : 0.5);
    foe.health = 1e6;
    sim.issue({ type: 'attack', owner: 'england', units: [foe.id], target: victim.id });
    let first = 0;
    ticks(sim, 30, () => { first ||= FIGHTERS.swiss.pikeman!.health - victim.health; });
    return first;
  };
  test('takes less from blows when enough of them stand together', () => {
    const alone = loss(0);
    expect(alone).toBeGreaterThan(0);
    expect(loss(SQUARE.friends - 1)).toBe(alone);
    expect(loss(SQUARE.friends)).toBe(Math.floor((alone * SQUARE.damage) / 100));
    expect(loss(SQUARE.friends, 'archer')).toBe(alone);
  });
  test('does not help against arrows', () => {
    expect(loss(SQUARE.friends, 'pikeman', 'archer')).toBe(loss(0, 'pikeman', 'archer'));
  });
});

describe('Winkelried', () => {
  test('soldiers near him walk faster', () => {
    const way = (hero: boolean) => {
      const sim = start();
      const unit = add(sim, 'swiss', 'infantry', 0);
      if (hero) add(sim, 'swiss', 'hero', 1, 1);
      sim.issue({ type: 'move', owner: 'swiss', units: [unit.id], targets: [[at(10), 0]] });
      ticks(sim, 20);
      return unit.x;
    };
    expect(way(true)).toBeGreaterThan(way(false) * 1.1);
  });

  test('runs into the enemies, falls, and leaves them defenceless for a while', () => {
    const sim = start();
    const hero = add(sim, 'swiss', 'hero', 0);
    const foes = [add(sim, 'england', 'infantry', 4), add(sim, 'england', 'infantry', 4.5, 0.5)];
    const engine = add(sim, 'england', 'ram', 4.2, -0.6);
    const far = add(sim, 'england', 'infantry', 4, 6);
    sim.issue({ type: 'stance', owner: 'england', units: [...foes, far].map((u) => u.id), hold: true });
    lunge(sim, hero, 4);
    ticks(sim, 30);
    expect(sim.units.has(hero.id)).toBe(false);
    for (const foe of foes) expect(foe.open).toBeGreaterThan(sim.time);
    expect(engine.open).toBeUndefined();
    expect(far.open).toBeUndefined();
    const events = sim.takeEvents();
    expect(events.filter((e) => e.type === 'sacrifice')).toHaveLength(1);
    expect(events).toContainEqual({ type: 'fallen', owner: 'swiss' });
    // who has opened the gap comes back sooner than somebody who was simply killed
    expect(sim.heroAt.swiss - sim.time).toBeLessThanOrEqual(LUNGE.wait * 10);
    expect(LUNGE.wait).toBeLessThan(HERO_WAIT);
  });

  test('who is defenceless does not strike and takes more damage, then fights on', () => {
    const sim = start();
    const foe = add(sim, 'england', 'infantry', 0);
    const own = add(sim, 'swiss', 'infantry', 0.5);
    foe.open = 40;
    sim.issue({ type: 'attack', owner: 'england', units: [foe.id], target: own.id });
    sim.issue({ type: 'attack', owner: 'swiss', units: [own.id], target: foe.id });
    let first = 0;
    ticks(sim, 39, () => { first ||= FIGHTERS.england.infantry!.health - foe.health; });
    expect(own.health).toBe(FIGHTERS.swiss.infantry!.health);
    expect(first).toBe(Math.floor((damageOf(FIGHTERS.swiss.infantry!, FIGHTERS.england.infantry!) * LUNGE.damage) / 100));
    ticks(sim, 30);
    expect(own.health).toBeLessThan(FIGHTERS.swiss.infantry!.health);
  });

  test('stays alive when nobody is there, but has to rest', () => {
    const sim = start();
    const hero = add(sim, 'swiss', 'hero', 0);
    lunge(sim, hero, 4);
    ticks(sim, 30);
    expect(sim.units.has(hero.id)).toBe(true);
    expect(hero.x).toBe(at(4));
    expect(hero.state).toBe('idle');
    lunge(sim, hero, 0);
    ticks(sim, 1);
    expect(refusals(sim.takeEvents())).toEqual(['rest']);
  });

  test('cannot go too far or through a wall', () => {
    const sim = start();
    const hero = add(sim, 'swiss', 'hero', 0);
    for (let z = -4; z <= 4; z++) sim.addBuilding('england', 'wall', at(2), at(z), 0);
    lunge(sim, hero, LUNGE.range + 1);
    lunge(sim, hero, 4);
    ticks(sim, 5);
    expect(refusals(sim.takeEvents())).toEqual(['far', 'way']);
    expect(hero.x).toBe(0);
  });
});

test('three sides are kept in a saved game, and one from before the Swiss still opens', () => {
  const sim = start();
  sim.stock.swiss.gold = 77;
  add(sim, 'swiss', 'pikeman', 3);
  ticks(sim, 5);
  const saved = JSON.parse(JSON.stringify(sim.save())) as SavedSim;
  expect(Sim.restore(terrain, saved).checksum()).toBe(sim.checksum());
  const old = JSON.parse(JSON.stringify(start().save()));
  for (const part of ['stock', 'age', 'heroAt', 'sight']) delete old[part].swiss;
  const again = Sim.restore(terrain, old);
  ticks(again, 5);
  expect(ALL_CIVS.every((civ) => again.stock[civ].food > 0 && again.age[civ] === 1)).toBe(true);
});
