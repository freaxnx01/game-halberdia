import { describe, expect, test } from 'vitest';
import { BANNER, FIGHTERS, HAIL, HERO_HEAL, HERO_REST, HERO_WAIT, SCALE, TRAINING, type Civ } from './rules';
import { damageOf, Sim, type SimEvent, type SimUnit } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const start = () => new Sim(terrain);
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); } };
const attack = (sim: Sim, unit: SimUnit, target: number) => sim.issue({ type: 'attack', owner: unit.owner, units: [unit.id], target });
const special = (sim: Sim, hero: SimUnit, x = 0, z = 0) => sim.issue({ type: 'special', owner: hero.owner, hero: hero.id, x: at(x), z: at(z) });
const refusals = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'refused' ? [e.reason] : []));

/** Shots of one archer at a wall-like target within 20 seconds. */
function strikes(sim: Sim, unit: SimUnit, seconds = 20): number {
  const seen = new Set<number>();
  run(sim, seconds, () => { if (Number.isFinite(unit.struck)) seen.add(unit.struck); });
  return seen.size;
}

describe('training', () => {
  const rich = () => {
    const sim = start();
    Object.assign(sim.stock.england, { food: 5000, gold: 5000 });
    const centre = sim.addBuilding('england', 'town_center', 0, 0, 0);
    const train = (count = 1) => sim.issue({ type: 'train', owner: 'england', building: centre.id, kind: 'hero', count });
    const hero = () => [...sim.units.values()].find((u) => u.kind === 'hero');
    return { sim, train, hero };
  };

  test('there is only one hero per side, and nobody pays for a second one', () => {
    const { sim, train, hero } = rich();
    train(5);
    run(sim, 1);
    expect(sim.stock.england.gold).toBe(5000 - TRAINING.england.hero!.cost.gold!);
    run(sim, TRAINING.england.hero!.seconds);
    expect(hero()).toBeDefined();
    sim.takeEvents();
    train();
    run(sim, 1);
    expect(refusals(sim.takeEvents())).toEqual(['hero']);
    expect(sim.stock.england.gold).toBe(5000 - TRAINING.england.hero!.cost.gold!);
  });

  test('a fallen hero can be trained again after a while', () => {
    const { sim, train, hero } = rich();
    const first = add(sim, 'england', 'hero', 5);
    sim.issue({ type: 'kill', owner: 'england', units: [first.id] });
    run(sim, 1);
    expect(sim.takeEvents()).toContainEqual({ type: 'fallen', owner: 'england' });
    train();
    run(sim, 1);
    expect(refusals(sim.takeEvents())).toEqual(['mourning']);
    run(sim, HERO_WAIT);
    train();
    run(sim, TRAINING.england.hero!.seconds + 1);
    expect(hero()).toBeDefined();
  });
});

describe('Henry V', () => {
  test('bowmen near him shoot faster, others and swordsmen do not', () => {
    const shots = (kind: string, hero: number | null) => {
      const sim = start();
      const target = sim.addBuilding('france', 'town_center', at(4), 0, 0);
      const unit = add(sim, 'england', kind, kind === 'archer' ? 0 : 2);
      if (hero !== null) add(sim, 'england', 'hero', hero);
      attack(sim, unit, target.id);
      return strikes(sim, unit);
    };
    expect(shots('archer', -2)).toBeGreaterThan(shots('archer', null) * 1.3);
    expect(shots('archer', -9)).toBe(shots('archer', null));
    expect(shots('infantry', -1)).toBe(shots('infantry', null));
  });

  test('his hail of arrows hurts all enemies in a circle, not the own ones, and then he has to rest', () => {
    const sim = start();
    const hero = add(sim, 'england', 'hero', 0);
    const victims = [add(sim, 'france', 'citizen', 8), add(sim, 'france', 'citizen', 9)];
    const own = add(sim, 'england', 'citizen', 8, 1);
    const far = add(sim, 'france', 'citizen', 8, 4);
    special(sim, hero, 8);
    run(sim, (HAIL.delay + HAIL.ticks) / 10 + 0.5);
    const waves = HAIL.ticks / HAIL.every;
    for (const v of victims) expect(v.health).toBe(FIGHTERS.france.citizen!.health - waves * HAIL.attack);
    expect(own.health).toBe(FIGHTERS.england.citizen!.health);
    expect(far.health).toBe(FIGHTERS.france.citizen!.health);
    sim.takeEvents();
    special(sim, hero, 8);
    run(sim, 1);
    expect(refusals(sim.takeEvents())).toEqual(['rest']);
    run(sim, HERO_REST);
    special(sim, hero, 8);
    run(sim, 1);
    expect(refusals(sim.takeEvents())).toEqual([]);
    expect(sim.hails.length).toBe(1);
  });

  test('he cannot call it too far away, and that costs him nothing', () => {
    const sim = start();
    const hero = add(sim, 'england', 'hero', 0);
    special(sim, hero, HAIL.range + 1);
    run(sim, 1);
    expect(refusals(sim.takeEvents())).toEqual(['far']);
    special(sim, hero, HAIL.range - 1);
    run(sim, 1);
    expect(sim.hails.length).toBe(1);
  });
});

describe('Joan of Arc', () => {
  test('soldiers near her do more damage', () => {
    const blow = (withHero: boolean) => {
      const sim = start();
      const target = add(sim, 'england', 'infantry', 0.5);
      const unit = add(sim, 'france', 'infantry', 0);
      if (withHero) add(sim, 'france', 'hero', -4.5);
      attack(sim, unit, target.id);
      run(sim, 1);
      return FIGHTERS.england.infantry!.health - target.health;
    };
    expect(blow(false)).toBe(damageOf(FIGHTERS.france.infantry!, FIGHTERS.england.infantry!));
    expect(blow(true)).toBe(Math.floor(blow(false) * 1.25));
  });

  test('soldiers near her heal slowly, but never beyond their full health; engines do not', () => {
    const sim = start();
    add(sim, 'france', 'hero', 0);
    const [near, far, ram, almost] = [add(sim, 'france', 'infantry', 2), add(sim, 'france', 'infantry', 12), add(sim, 'france', 'ram', -2), add(sim, 'france', 'infantry', 0, 2)];
    for (const unit of [near, far, ram]) unit!.health = 100;
    almost.health = FIGHTERS.france.infantry!.health - 1;
    run(sim, 10);
    expect(near.health).toBe(100 + 10 * HERO_HEAL);
    expect(far.health).toBe(100);
    expect(ram.health).toBe(100);
    expect(almost.health).toBe(FIGHTERS.france.infantry!.health);
  });

  test('her banner protects her and the soldiers around her for a while', () => {
    const lost = (banner: boolean) => {
      const sim = start();
      const hero = add(sim, 'france', 'hero', 0);
      const soldier = add(sim, 'france', 'infantry', 2);
      const enemy = add(sim, 'england', 'cannon', 8);
      soldier.hold = true;
      if (banner) special(sim, hero);
      attack(sim, enemy, soldier.id);
      let least = soldier.health;
      run(sim, 3, () => { least = Math.min(least, soldier.health); });
      return FIGHTERS.france.infantry!.health - least;
    };
    const usual = damageOf(FIGHTERS.england.cannon!, FIGHTERS.france.infantry!);
    expect(lost(false)).toBe(usual);
    expect(lost(true)).toBe(Math.floor((usual * BANNER.damage) / 100));
  });
});

test('heroes, their rest and a hail on its way survive saving, and games from before there were heroes go on', () => {
  const sim = start();
  const hero = add(sim, 'england', 'hero', 0);
  add(sim, 'france', 'citizen', 5);
  special(sim, hero, 5);
  run(sim, 1);
  const saved = JSON.parse(JSON.stringify(sim.save()));
  const again = Sim.restore(terrain, saved);
  for (const s of [sim, again]) { run(s, 3); special(s, s.units.get(hero.id)!, 5); run(s, 2); }
  expect(again.checksum()).toBe(sim.checksum());
  expect(refusals(again.takeEvents())).toEqual(['rest']);
  delete saved.hails;
  delete saved.heroAt;
  const old = Sim.restore(terrain, saved);
  run(old, 5);
  expect(old.hails).toEqual([]);
  expect(old.heroAt).toMatchObject({ england: 0, france: 0 });
});
