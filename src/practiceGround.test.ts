import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=swiss&mode=practice' } }); });

import { terrainFor, WATER } from './layout';
import { castleSpot } from './practice';
import { SCALE } from './sim/rules';
import { Sim } from './sim/sim';

const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));

test('armoured cruisers have room to turn and to sail away from each other', () => {
  const swims = (x: number, z: number) => sim.carries('cruiser', Math.round(x * SCALE), Math.round(z * SCALE));
  let places = 0;
  for (let x = -31; x <= 31; x++) for (let z = -31; z <= 31; z++) if (swims(x, z)) places++;
  expect(places).toBeGreaterThan(200);
  const ship = sim.addUnit('england', 'cruiser', -14 * SCALE, 20 * SCALE);
  sim.issue({ type: 'move', owner: 'england', units: [ship.id], targets: [[6 * SCALE, 21 * SCALE]] });
  for (let i = 0; i < 600; i++) sim.tick();
  expect(Math.hypot(ship.x - 6 * SCALE, ship.z - 21 * SCALE)).toBeLessThan(SCALE);
});

test('the castle still has its place beside the lake', () => {
  const spot = castleSpot(sim, 'swiss', { x: 5 * SCALE, z: 0 })!;
  expect(Math.hypot(spot.x - 5 * SCALE, spot.z)).toBeLessThan(8 * SCALE);
  for (const { x, z, r } of WATER) expect(Math.hypot(x - spot.x, z - spot.z)).toBeGreaterThan(r + 6 * SCALE);
});
