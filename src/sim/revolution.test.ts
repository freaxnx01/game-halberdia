import { beforeEach, describe, expect, test } from 'vitest';
import { ALL_CIVS, FIGHTERS, LAST_AGE, RESEARCH, SCALE, SPEEDS, TICKS_PER_SECOND, TRAINING, type Civ } from './rules';
import { damageOf, Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], boxes: [], deposits: [] };
let sim: Sim;
const run = (seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) { sim.tick(); each(); } };
const add = (civ: Civ, kind: string, x: number, z = 0): SimUnit => sim.addUnit(civ, kind, at(x), at(z));
beforeEach(() => { sim = new Sim(empty); });

describe('the third age', () => {
  const town = () => {
    const centre = sim.addBuilding('england', 'town_center', 0, 0, 0);
    sim.addBuilding('england', 'barracks', at(6), 0, 0);
    Object.assign(sim.stock.england, { food: 9000, wood: 9000, gold: 9000, stone: 9000 });
    return centre;
  };
  const research = (building: number, kind: string) => { sim.issue({ type: 'train', owner: 'england', building, kind, count: 1 }); run(RESEARCH[kind]!.seconds + 1); };

  test('belongs to England, France, Austria, Sweden and the Swiss, and all others stay where they were', () => {
    for (const civ of ALL_CIVS) expect(LAST_AGE[civ] >= 3).toBe(['england', 'france', 'habsburg', 'sweden', 'swiss'].includes(civ));
    for (const civ of ALL_CIVS) expect(Object.values(TRAINING[civ]).some((rule) => rule.age === 3)).toBe(LAST_AGE[civ] >= 3);
  });

  test('comes after gunpowder and needs a workshop', () => {
    const centre = town();
    expect(sim.progress('england', 'revolution')).toBe('locked');
    research(centre.id, 'gunpowder');
    expect(sim.age.england).toBe(2);
    expect(sim.progress('england', 'revolution')).toBe('open');
    research(centre.id, 'revolution');
    expect(sim.age.england).toBe(2);
    expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'refused', reason: 'workshop' }));
    sim.addBuilding('england', 'siege_workshop', at(-6), 0, 0);
    research(centre.id, 'revolution');
    expect(sim.age.england).toBe(3);
    expect(sim.progress('england', 'gunpowder')).toBe('done');
  });

  test('does not exist in a battle of an earlier time', () => {
    sim = new Sim({ ...empty, until: 2 });
    sim.age.england = 2;
    expect(sim.progress('england', 'revolution')).toBe('never');
    expect(sim.progress('england', 'conscription')).toBe('never');
    expect(sim.lastAge('england')).toBe(2);
  });

  test('every new unit has a pace and rules to fight by', () => {
    for (const civ of ['england', 'france', 'habsburg'] as const) for (const [kind, rule] of Object.entries(TRAINING[civ])) {
      if (rule.age !== 3) continue;
      expect(SPEEDS[civ][kind]).toBeGreaterThan(0);
      expect(FIGHTERS[civ][kind]).toBeDefined();
    }
  });
});

describe('bayonets', () => {
  test('line infantry shoots from afar and stabs riders who come close', () => {
    const { line, hussar } = FIGHTERS.england;
    const near = damageOf({ ...line!, weapon: 'pike', attack: line!.bayonet! }, FIGHTERS.france.hussar!);
    expect(near).toBeGreaterThan(damageOf(line!, hussar!) * 1.5);
    const man = add('england', 'line', 0);
    const rider = add('france', 'hussar', 0.6);
    for (const u of [man, rider]) sim.issue({ type: 'stance', owner: u.owner, units: [u.id], hold: true });
    sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: rider.id });
    const missiles = new Set<string | null>();
    let lost = 0;
    run(2, () => { for (const shot of sim.shots) if (shot.from === man.id) missiles.add(shot.missile); lost ||= FIGHTERS.france.hussar!.health - rider.health; });
    expect([...missiles]).toEqual([null]);
    expect(lost).toBe(near);
  });

  test('five close together form a square and suffer less from sabres', () => {
    const lost = (friends: number) => {
      sim = new Sim(empty);
      const man = add('england', 'line', 0);
      for (let i = 0; i < friends; i++) add('england', 'line', -0.5, (i - friends / 2) * 0.4);
      const rider = add('france', 'hussar', 0.6);
      rider.health = 1e6;
      sim.issue({ type: 'attack', owner: 'france', units: [rider.id], target: man.id });
      const { health } = man;
      let first = 0;
      run(4, () => { first ||= health - man.health; });
      return first;
    };
    expect(lost(4)).toBeLessThan(lost(1));
    expect(lost(1)).toBeGreaterThan(0);
  });
});

test('percussion caps fire in the rain, and conscription fills the ranks faster', () => {
  const shots = (caps: boolean) => {
    sim = new Sim({ ...empty, showers: true });
    sim.techs.england.push('powder', ...(caps ? ['percussion'] : []));
    const man = add('england', 'line', 0);
    const foe = add('france', 'infantry', 3);
    foe.health = 1e7;
    foe.hold = true;
    sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: foe.id });
    const seen = new Set<number>();
    while (!sim.pours) sim.tick();
    run(30, () => { for (const shot of sim.shots) if (shot.from === man.id && sim.pours) seen.add(shot.id); });
    return seen.size;
  };
  expect(shots(false)).toBeGreaterThan(3);
  expect(shots(true)).toBeGreaterThan(shots(false));

  sim = new Sim(empty);
  sim.age.england = 3;
  sim.stock.england = { food: 9000, wood: 9000, gold: 9000, stone: 9000 };
  const school = sim.addBuilding('england', 'barracks', 0, 0, 0);
  const time = () => {
    const start = sim.time;
    const { size } = sim.units;
    sim.issue({ type: 'train', owner: 'england', building: school.id, kind: 'line', count: 1 });
    while (sim.units.size === size) sim.tick();
    return sim.time - start;
  };
  const usual = time();
  sim.techs.england.push('conscription');
  expect(time()).toBeLessThan(usual * 0.85);
});
