import { expect, test } from 'vitest';
import { FIGHTERS, HERO_REACH, LAST_AGE, MEHTER, RELOAD_SECONDS, SCALE, TICKS_PER_SECOND, TRAINING, periodOf, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
const play = (sim: Sim, hero: { id: number; x: number; z: number }) => { sim.issue({ type: 'special', owner: 'ottomans', hero: hero.id, x: hero.x, z: hero.z }); run(sim, 1); };

test('the Ottomans live in the time of Habsburg, with archers on horses and janissaries with guns', () => {
  expect(periodOf('ottomans')).toBe(periodOf('habsburg'));
  expect(LAST_AGE.ottomans).toBe(2);
  expect(FIGHTERS.ottomans.horsearcher).toMatchObject({ weapon: 'arrow', mounted: true });
  expect(TRAINING.ottomans.horsearcher!.building).toBe('stable');
  expect(FIGHTERS.ottomans.guard!.weapon).toBe('gun');
  expect(TRAINING.ottomans.guard!.age).toBe(2);
  // the great bombards: nobody hits harder, nobody pushes slower
  for (const civ of ['england', 'france', 'swiss', 'habsburg', 'scots'] as const) expect(FIGHTERS.ottomans.cannon!.attack).toBeGreaterThan(FIGHTERS[civ].cannon!.attack);
});

/** Damage two janissaries do to a building in so many ticks. */
function damage(drums: boolean, x = 1): number {
  const sim = new Sim(empty);
  const hero = add(sim, 'ottomans', 'hero', -2);
  const men = [add(sim, 'ottomans', 'guard', x, 0), add(sim, 'ottomans', 'guard', x, 1)];
  const house = sim.addBuilding('habsburg', 'house', at(x + 3), 0, 0)!;
  if (drums) play(sim, hero); else run(sim, 1);
  sim.issue({ type: 'attack', owner: 'ottomans', units: men.map((m) => m.id), target: house.id });
  run(sim, MEHTER.ticks - 5);
  return sim.buildings.get(house.id)!.damage;
}

test('with the drums and horns of the band everybody near shoots faster', () => {
  const usual = damage(false);
  expect(usual).toBeGreaterThan(0);
  expect(damage(true)).toBeGreaterThan(usual * 1.3);
  expect(damage(true, HERO_REACH)).toBe(damage(false, HERO_REACH)); // too far away to hear it
});

test('they march faster to it as well, until it ends', () => {
  const way = (drums: boolean, ticks: number) => {
    const sim = new Sim(empty);
    const hero = add(sim, 'ottomans', 'hero', 0);
    const man = add(sim, 'ottomans', 'infantry', 1, 1);
    if (drums) play(sim, hero); else run(sim, 1);
    expect(sim.hearsBand(man)).toBe(drums);
    sim.issue({ type: 'move', owner: 'ottomans', units: [man.id], targets: [[at(20), at(1)]] });
    run(sim, ticks);
    return { x: man.x, hears: sim.hearsBand(man) };
  };
  expect(way(true, 40).x - at(1)).toBeGreaterThan((way(false, 40).x - at(1)) * 1.1);
  expect(way(true, MEHTER.ticks + 2).hears).toBe(false);
});

test('a saved game keeps playing', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'ottomans', 'hero', 0);
  const man = add(sim, 'ottomans', 'infantry', 1, 1);
  play(sim, hero);
  const again = Sim.restore(empty, structuredClone(sim.save()));
  expect(again.hearsBand(again.units.get(man.id)!)).toBe(true);
  run(sim, 90);
  run(again, 90);
  expect(again.checksum()).toBe(sim.checksum());
});

test('riders with bows shoot from afar and hurt pikemen without being touched for a while', () => {
  const sim = new Sim(empty);
  const rider = add(sim, 'ottomans', 'horsearcher', 0);
  const pike = add(sim, 'swiss', 'pikeman', 4.5);
  sim.issue({ type: 'stance', owner: 'swiss', units: [pike.id], hold: true });
  sim.issue({ type: 'attack', owner: 'ottomans', units: [rider.id], target: pike.id });
  run(sim, RELOAD_SECONDS * TICKS_PER_SECOND * 4);
  expect(pike.health).toBeLessThan(FIGHTERS.swiss.pikeman!.health);
  expect(rider.health).toBe(FIGHTERS.ottomans.horsearcher!.health);
});
