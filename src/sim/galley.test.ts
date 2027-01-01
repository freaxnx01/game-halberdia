import { expect, test } from 'vitest';
import { GALLEY, isBoat, SCALE, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const lake = () => new Sim({ halfSize: at(40), circles: [], boxes: [], deposits: [], from: 2, water: [{ x: 0, z: 0, r: at(24) }] });

test('only the Ottomans build galleys, with gunpowder', () => {
  expect(TRAINING.ottomans.galley).toMatchObject({ building: 'dock', age: 2 });
  expect(TRAINING.france.galley).toBeUndefined();
  expect(isBoat('galley')).toBe(true);
});

test('near the coast it is faster and hits harder than far out', () => {
  const row = (z: number) => {
    const sim = lake();
    const ship = sim.addUnit('ottomans', 'galley', at(-3), at(z));
    sim.issue({ type: 'move', owner: 'ottomans', units: [ship.id], targets: [[at(3), at(z)]] });
    for (let i = 0; i < 40; i++) sim.tick();
    return ship.x + at(3);
  };
  expect(row(21.5)).toBeGreaterThan(row(0) * 1.15);
  const strike = (z: number) => {
    const sim = lake();
    sim.addUnit('ottomans', 'galley', at(-2), at(z));
    const foe = sim.addUnit('habsburg', 'transport', at(2), at(z));
    const full = foe.health;
    for (let i = 0; i < 120 && foe.health === full; i++) sim.tick();
    return full - foe.health;
  };
  expect(strike(0)).toBeGreaterThan(0);
  expect(strike(22)).toBeGreaterThan(strike(0) * 1.15);
  expect(GALLEY.shore).toBeGreaterThan(2);
});
