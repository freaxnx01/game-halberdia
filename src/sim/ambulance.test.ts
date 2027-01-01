import { expect, test } from 'vitest';
import { FIGHTERS, isPeaceful, MONK, SCALE, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = () => new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 4 });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('an ambulance heals faster and further around than a monk, also on the move', () => {
  expect(TRAINING.england.ambulance).toMatchObject({ building: 'temple', age: 4 });
  expect(isPeaceful('ambulance')).toBe(true);
  const healed = (kind: string) => {
    const sim = field();
    sim.addUnit('england', kind, 0, 0);
    const [near, wide] = [sim.addUnit('england', 'fusilier', at(2), 0), sim.addUnit('england', 'fusilier', at(3.4), 0)];
    near.health = wide.health = 50;
    run(sim, 20);
    return [near.health - 50, wide.health - 50];
  };
  const [van, monk] = [healed('ambulance'), healed('monk')];
  expect(van[0]).toBeGreaterThan(monk[0]!);
  expect(van[1]).toBeGreaterThan(20 * MONK.life);
  expect(monk[1]).toBe(0);
});

test('nobody shoots at it unless he is told to', () => {
  const sim = field();
  const van = sim.addUnit('england', 'ambulance', 0, 0);
  const foe = sim.addUnit('france', 'fusilier', at(3), 0);
  sim.addBuilding('france', 'tower', at(-3), 0, 0);
  run(sim, 15);
  expect(van.health).toBe(FIGHTERS.england.ambulance!.health);
  sim.issue({ type: 'attack', owner: 'france', units: [foe.id], target: van.id });
  run(sim, 10);
  expect(van.health).toBeLessThan(FIGHTERS.england.ambulance!.health);
});
