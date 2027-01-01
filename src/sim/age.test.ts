import { describe, expect, test } from 'vitest';
import { FIGHTERS, RESEARCH, SCALE, TICKS_PER_SECOND, TRAINING, type Civ } from './rules';
import { damageOf, Sim, type SimBuilding } from './sim';

const at = (n: number) => n * SCALE;
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
const refusals = (sim: Sim) => sim.takeEvents().flatMap((e) => (e.type === 'refused' ? [e.reason] : []));

function village(withBarracks = true): { sim: Sim; centre: SimBuilding } {
  const sim = new Sim({ halfSize: at(30), circles: [], boxes: [], deposits: [] });
  const centre = sim.addBuilding('england', 'town_center', 0, 0, 0);
  if (withBarracks) sim.addBuilding('england', 'barracks', at(5), 0, 0);
  Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  return { sim, centre };
}
const advance = (sim: Sim, building: number, owner: Civ = 'england') => sim.issue({ type: 'train', owner, building, kind: 'gunpowder', count: 1 });

describe('the gunpowder age', () => {
  const { cost, seconds } = RESEARCH.gunpowder!;

  test('is researched in the town centre, for money and time', () => {
    const { sim, centre } = village();
    advance(sim, centre.id);
    run(sim, seconds - 1);
    expect(sim.age.england).toBe(1);
    expect(sim.stock.england.food).toBe(5000 - cost.food!);
    expect(sim.stock.england.gold).toBe(5000 - cost.gold!);
    run(sim, 2);
    expect(sim.age).toMatchObject({ england: 2, france: 1 });
    expect(sim.takeEvents()).toContainEqual({ type: 'advanced', kind: 'gunpowder', owner: 'england', building: centre.id });
    expect(sim.units.size).toBe(0);
  });

  test('needs a finished barracks', () => {
    const { sim, centre } = village(false);
    advance(sim, centre.id);
    sim.tick();
    expect(refusals(sim)).toEqual(['barracks']);
    expect(sim.stock.england.food).toBe(5000);
  });

  test('is refused without the money', () => {
    const { sim, centre } = village();
    sim.stock.england.gold = 10;
    advance(sim, centre.id);
    sim.tick();
    expect(refusals(sim)).toEqual(['resources']);
  });

  test('happens only once', () => {
    const { sim, centre } = village();
    const other = sim.addBuilding('england', 'town_center', 0, at(8), 0);
    for (const b of [centre, centre, other]) advance(sim, b.id);
    run(sim, seconds + 1);
    advance(sim, centre.id);
    sim.tick();
    expect(sim.stock.england.gold).toBe(5000 - cost.gold!);
    expect([...centre.queue, ...other.queue]).toEqual([]);
  });

  test('can be called off, the money comes back', () => {
    const { sim, centre } = village();
    advance(sim, centre.id);
    run(sim, 5);
    sim.issue({ type: 'untrain', owner: 'england', building: centre.id, kind: 'gunpowder' });
    sim.tick();
    expect(sim.stock.england.gold).toBe(5000);
    expect(centre.queue).toEqual([]);
  });

  test('takes no place in the population', () => {
    const { sim, centre } = village();
    advance(sim, centre.id);
    sim.tick();
    expect(sim.population('england').now).toBe(0);
  });

  test('changes the checksum', () => {
    const [a, b] = [village().sim, village().sim];
    b.age.england = 2;
    expect(a.checksum()).not.toBe(b.checksum());
  });
});

describe('what the new age brings', () => {
  test('gunners only train after it', () => {
    const { sim } = village();
    const barracks = [...sim.buildings.values()].find((b) => b.type === 'barracks')!;
    const train = () => { sim.issue({ type: 'train', owner: 'england', building: barracks.id, kind: 'gunner', count: 1 }); sim.tick(); };
    train();
    expect(barracks.queue).toEqual([]);
    sim.age.england = 2;
    train();
    expect(barracks.queue).toEqual(['gunner']);
    run(sim, TRAINING.england.gunner!.seconds);
    expect([...sim.units.values()].map((u) => u.kind)).toEqual(['gunner']);
  });

  test('swordsmen can still be trained', () => {
    const { sim } = village();
    sim.age.england = 2;
    const barracks = [...sim.buildings.values()].find((b) => b.type === 'barracks')!;
    sim.issue({ type: 'train', owner: 'england', building: barracks.id, kind: 'infantry', count: 1 });
    sim.tick();
    expect(barracks.queue).toEqual(['infantry']);
  });

  test('so are the cannons, the workshop itself is there from the start', () => {
    const { sim } = village();
    const workshop = sim.addBuilding('england', 'siege_workshop', at(-8), at(-8), 0);
    Object.assign(sim.stock.england, { food: 1000, wood: 1000, gold: 1000 });
    const train = (kind: string) => { sim.issue({ type: 'train', owner: 'england', building: workshop.id, kind, count: 1 }); sim.tick(); };
    train('cannon');
    expect(workshop.queue).toEqual([]);
    train('ram');
    sim.age.england = 2;
    train('cannon');
    expect(workshop.queue).toEqual(['ram', 'cannon']);
  });
});

describe('gunpowder in a fight', () => {
  const field = () => new Sim({ halfSize: at(30), circles: [], boxes: [], deposits: [] });

  test('a shot flies much faster than an arrow and hits', () => {
    const sim = field();
    const gunner = sim.addUnit('england', 'gunner', 0, 0);
    const enemy = sim.addUnit('france', 'citizen', at(4), 0);
    sim.issue({ type: 'attack', owner: 'england', units: [gunner.id], target: enemy.id });
    sim.tick();
    expect(sim.shots[0]).toMatchObject({ missile: 'gun' });
    expect(sim.shots[0]!.end - sim.shots[0]!.start).toBeLessThanOrEqual(1);
    run(sim, 1);
    expect(enemy.health).toBe(FIGHTERS.france.citizen!.health - damageOf(FIGHTERS.england.gunner!, FIGHTERS.france.citizen!));
  });

  test('a cannon tears down walls quicker than swords and guns', () => {
    const damage = (kind: string) => damageOf(FIGHTERS.england[kind]!, 'building');
    expect(damage('cannon')).toBeGreaterThan(5 * damage('infantry'));
    expect(damage('gunner')).toBeLessThan(damage('infantry'));
  });

  test('a cannon cannot hit who stands right in front of it', () => {
    const sim = field();
    const cannon = sim.addUnit('england', 'cannon', 0, 0);
    const enemy = sim.addUnit('france', 'citizen', at(1), 0);
    sim.issue({ type: 'attack', owner: 'england', units: [cannon.id], target: enemy.id });
    run(sim, 8);
    expect(enemy.health).toBe(FIGHTERS.france.citizen!.health);
  });

  test('left alone, a cannon shoots at those it can hit', () => {
    const sim = field();
    sim.addUnit('england', 'cannon', 0, 0);
    const close = sim.addUnit('france', 'citizen', at(1), 0);
    const far = sim.addUnit('france', 'citizen', at(5), 0);
    run(sim, 3);
    expect(close.health).toBe(FIGHTERS.france.citizen!.health);
    expect(far.health).toBeLessThan(FIGHTERS.france.citizen!.health);
  });

  test('swords beat the cannon, cavaliers beat gunners', () => {
    const duel = (a: string, b: string, metres: number) => {
      const sim = field();
      const one = sim.addUnit('england', a, 0, 0);
      const two = sim.addUnit('france', b, at(metres), 0);
      sim.issue({ type: 'attack', owner: 'england', units: [one.id], target: two.id });
      run(sim, 120);
      return [...sim.units.values()].map((u) => u.kind);
    };
    expect(duel('infantry', 'cannon', 3)).toEqual(['infantry']);
    expect(duel('cavalier', 'gunner', 5)).toEqual(['cavalier']);
  });
});
