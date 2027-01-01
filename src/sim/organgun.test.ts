import { expect, test } from 'vitest';
import { ALL_CIVS, FIGHTERS, SCALE, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);

test('everybody who casts cannon can build organ guns with gunpowder', () => {
  for (const civ of ALL_CIVS) {
    expect(!!TRAINING[civ].organ_gun, civ).toBe(!!TRAINING[civ].cannon);
    expect(!!FIGHTERS[civ].organ_gun, civ).toBe(!!FIGHTERS[civ].cannon);
  }
  expect(TRAINING.swiss.organ_gun).toMatchObject({ building: 'siege_workshop', age: 2, until: 2 });
});

test('one salvo hits a whole crowd, then loading takes long', () => {
  const hit = (gap: number) => {
    const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 2 });
    sim.addUnit('swiss', 'organ_gun', 0, 0);
    const crowd = [-2, -1, 0, 1, 2].map((i) => sim.addUnit('habsburg', 'citizen', at(4.5), at(i * gap)));
    for (let i = 0; i < 50; i++) sim.tick();
    return crowd.filter((u) => u.health < FIGHTERS.habsburg.citizen!.health || !sim.units.has(u.id)).length;
  };
  expect(hit(0.5)).toBeGreaterThanOrEqual(4);
  expect(hit(2.2)).toBeLessThanOrEqual(2);
  expect(FIGHTERS.swiss.organ_gun!.reload).toBeGreaterThan(FIGHTERS.swiss.cannon!.reload! * 1.5);
});
