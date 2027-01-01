import { expect, test } from 'vitest';
import { ENGINES } from './opponent';
import { FIGHTERS, SCALE } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(30), circles: [], boxes: [], deposits: [], from: 4 };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('an anti-aircraft gun brings down an airship before the quick-firing gun does', () => {
  const left = (kind: string) => {
    const sim = new Sim({ ...empty });
    sim.addUnit('england', kind, 0, 0);
    const ship = sim.addUnit('france', 'airship', at(6), 0);
    let ticks = 0;
    while (sim.units.has(ship.id) && ticks < 900) { sim.tick(); ticks++; }
    return ticks;
  };
  expect(left('skygun')).toBeLessThan(900);
  expect(left('skygun')).toBeLessThan(left('quickgun') * 0.7);
});

test('it reaches a balloon, but nobody on the ground', () => {
  const sim = new Sim({ ...empty });
  const gun = sim.addUnit('england', 'skygun', 0, 0);
  const man = sim.addUnit('france', 'citizen', at(4), 0);
  const balloon = sim.addUnit('france', 'balloon', 0, at(8));
  expect([sim.canAttack(gun, man), sim.canAttack(gun, balloon), sim.canAttack(gun, sim.addBuilding('france', 'house', at(-8), 0, 0))]).toEqual([false, true, false]);
  run(sim, 4);
  expect(man.health).toBe(FIGHTERS.france.citizen!.health);
  expect(balloon.health).toBeLessThan(FIGHTERS.france.balloon!.health);
});

test('the computer counts it among its engines', () => expect(ENGINES).toContain('skygun'));
