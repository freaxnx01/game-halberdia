import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, TRAINING, type Civ } from './rules';
import { healthOf, Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = () => new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [] });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const CIVS: Civ[] = ['ottomans', 'france', 'england', 'habsburg', 'sweden', 'poland', 'scots'];

test('mortars come with gunpowder, shoot further than the old cannons and not at all close by', () => {
  for (const civ of CIVS) {
    expect(TRAINING[civ].mortar, civ).toMatchObject({ building: 'siege_workshop', age: 2 });
    const [mortar, cannon] = [FIGHTERS[civ].mortar!, FIGHTERS[civ].cannon!];
    expect(mortar.range, civ).toBeGreaterThan(cannon.range);
    expect(mortar.blind!, civ).toBeGreaterThan(cannon.blind!);
  }
});

test('its bomb hurts who stands beside the house and sets the house on fire', () => {
  const sim = field();
  const gun = sim.addUnit('ottomans', 'mortar', 0, 0);
  const house = sim.addBuilding('habsburg', 'house', at(7), 0, 0);
  const [near, far] = [sim.addUnit('habsburg', 'citizen', house.x + house.halfX + at(0.4), 0), sim.addUnit('habsburg', 'citizen', at(7), at(6))];
  sim.issue({ type: 'attack', owner: 'ottomans', units: [gun.id], target: house.id } as never);
  run(sim, 5);
  expect(healthOf(house)).toBeGreaterThan(0);
  expect(near.health).toBeLessThan(FIGHTERS.habsburg.citizen!.health);
  expect(far.health).toBe(FIGHTERS.habsburg.citizen!.health);
  for (let i = 0; i < 300 && !house.blaze; i++) sim.tick();
  expect(house.blaze).toBeTruthy();
});

test('a wall gives no cover from above', () => {
  const harm = (kind: string) => {
    const sim = field();
    const gun = sim.addUnit('france', kind, 0, 0);
    const man = sim.addUnit('england', 'archer', at(6), 0);
    man.post = { wall: 1 } as never;
    sim.shots.push({ id: 9999, from: gun.id, target: man.id, missile: kind === 'mortar' ? 'bomb' : 'cannon', x: 0, z: 0, start: 0, end: 1, damage: 100, ...(kind === 'mortar' && { place: { x: man.x, z: man.z, r: at(1), owner: 'france' as const } }) });
    const full = man.health;
    run(sim, 0.3);
    return full - man.health;
  };
  expect(harm('mortar')).toBeGreaterThan(harm('cannon'));
});
