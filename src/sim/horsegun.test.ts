import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, SPEEDS, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);

test('horse artillery belongs to the age of revolutions and is the fastest of its guns', () => {
  for (const civ of ['england', 'france', 'habsburg', 'sweden', 'swiss'] as const) {
    expect(TRAINING[civ].horsegun).toMatchObject({ building: 'siege_workshop', age: 3, until: 3 });
    expect(SPEEDS[civ].horsegun!).toBeGreaterThan(SPEEDS[civ].fieldgun! * 1.35);
    expect(FIGHTERS[civ].horsegun!.attack).toBeLessThan(FIGHTERS[civ].fieldgun!.attack);
  }
  expect(TRAINING.scots.horsegun).toBeUndefined();
});

test('it drives up, unlimbers and fires', () => {
  const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 3 });
  const gun = sim.addUnit('france', 'horsegun', at(-12), 0);
  const foe = sim.addUnit('england', 'citizen', at(4), 0);
  sim.issue({ type: 'attack', owner: 'france', units: [gun.id], target: foe.id });
  for (let i = 0; i < 200 && sim.units.has(foe.id) && foe.health === FIGHTERS.england.citizen!.health; i++) sim.tick();
  expect(foe.health).toBeLessThan(FIGHTERS.england.citizen!.health);
  expect(gun.x).toBeLessThan(at(-1.5));
});
