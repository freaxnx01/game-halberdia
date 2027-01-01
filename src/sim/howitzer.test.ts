import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, TRAINING, type Civ } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('the howitzer reaches further than any other gun on wheels, but not close by', () => {
  for (const civ of ['england', 'france', 'habsburg', 'sweden'] as Civ[]) {
    expect(TRAINING[civ].howitzer).toMatchObject({ building: 'siege_workshop', age: 4 });
    const { howitzer, mortar, quickgun } = FIGHTERS[civ];
    expect(howitzer!.range).toBeGreaterThan(Math.max(mortar!.range, quickgun!.range));
    expect(howitzer!.blind!).toBeGreaterThan(mortar!.blind!);
  }
});

test('it throws its shells over a wall, and who comes close has won', () => {
  const duel = (apart: number) => {
    const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 4 });
    for (let z = -4; z <= 4; z++) sim.addBuilding('france', 'wall', at(4), at(z), 0);
    const gun = sim.addUnit('england', 'howitzer', 0, 0);
    const man = sim.addUnit('france', 'fusilier', at(apart), 0);
    sim.issue({ type: 'stance', owner: 'france', units: [man.id], hold: true });
    sim.issue({ type: 'attack', owner: 'england', units: [gun.id], target: man.id });
    run(sim, apart > 5 ? 25 : 70);
    return [sim.units.has(gun.id), sim.units.has(man.id)];
  };
  expect(duel(11)).toEqual([true, false]);
  expect(duel(2)).toEqual([false, true]);
});
