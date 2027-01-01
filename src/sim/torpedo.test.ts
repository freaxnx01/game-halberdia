import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, SPEEDS, TRAINING, type Civ } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const lake = () => new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [], from: 4, water: Array.from({ length: 33 }, (_, i) => ({ x: 0, z: at(-32 + i * 2), r: at(9) })) });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('torpedo boats are cheap, quick and frail', () => {
  for (const civ of ['england', 'france', 'habsburg', 'sweden'] as Civ[]) {
    expect(TRAINING[civ].torpedo_boat).toMatchObject({ building: 'dock', age: 4 });
    expect(SPEEDS[civ].torpedo_boat!).toBeGreaterThan(SPEEDS[civ].cruiser!);
    expect(FIGHTERS[civ].torpedo_boat!.health * 4).toBeLessThan(FIGHTERS[civ].cruiser!.health);
  }
});

test('a handful sinks an armoured cruiser, a single one does not', () => {
  const battle = (boats: number) => {
    const sim = lake();
    const cruiser = sim.addUnit('france', 'cruiser', 0, 0);
    const ids = Array.from({ length: boats }, (_, i) => sim.addUnit('england', 'torpedo_boat', at(i * 2 - 3), at(-12)).id);
    sim.issue({ type: 'attack', owner: 'england', units: ids, target: cruiser.id });
    run(sim, 60);
    return [sim.units.has(cruiser.id), ids.some((id) => sim.units.has(id))];
  };
  expect(battle(4)).toEqual([false, true]);
  expect(battle(1)).toEqual([true, false]);
});

test('a torpedo runs straight on: who sails away in time is not hit', () => {
  const harm = (sails: boolean) => {
    const sim = lake();
    const ship = sim.addUnit('france', 'transport', 0, 0);
    const boat = sim.addUnit('england', 'torpedo_boat', 0, at(-4.5));
    sim.issue({ type: 'attack', owner: 'england', units: [boat.id], target: ship.id });
    for (let i = 0; i < 100 && !sim.shots.length; i++) sim.tick();
    expect(sim.shots[0]!.missile).toBe('torpedo');
    sim.issue({ type: 'stance', owner: 'england', units: [boat.id], hold: true });
    if (sails) Object.assign(ship, { x: at(3) });
    while (sim.shots.length) sim.tick();
    return FIGHTERS.france.transport!.health - (sim.units.get(ship.id)?.health ?? 0);
  };
  expect(harm(false)).toBeGreaterThan(0);
  expect(harm(true)).toBe(0);
});

test('it is of no use against houses and soldiers on the shore', () => {
  const sim = lake();
  const boat = sim.addUnit('england', 'torpedo_boat', at(-7), 0);
  expect(sim.canAttack(boat, sim.addBuilding('france', 'house', at(-11), 0, 0))).toBe(false);
  expect(sim.canAttack(boat, sim.addUnit('france', 'fusilier', at(-10), at(2)))).toBe(false);
  expect(sim.canAttack(boat, sim.addUnit('france', 'fishing_boat', 0, 0))).toBe(true);
});
