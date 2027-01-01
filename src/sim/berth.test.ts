import { describe, expect, test, vi } from 'vitest';
import { terrainFor, WATER } from '../layout';
import { GRID, SCALE } from './rules';
import { Sim } from './sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=strait&own=england&rival=france' } }); });

describe('docks on the shores of the strait', () => {
  test('wherever one may stand, a full boat gets rid of its fish', { timeout: 600_000 }, () => {
    const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
    const places: [number, number, number][] = [];
    const look = new Sim(terrain);
    for (const c of WATER) {
      for (let x = -c.r - SCALE; x <= c.r + SCALE; x += GRID) {
        for (let z = -c.r - SCALE; z <= c.r + SCALE; z += GRID) {
          const [px, pz] = [Math.round((c.x + x) / GRID) * GRID, Math.round((c.z + z) / GRID) * GRID];
          for (let turns = 0; turns < 4; turns++) if (look.canPlace('england', 'dock', px, pz, turns)) places.push([px, pz, turns]);
        }
      }
    }
    expect(places.length).toBeGreaterThan(100);
    const stuck = places.filter((_, i) => i % 5 === 0).filter(([x, z, turns]) => {
      const sim = new Sim(terrain);
      const dock = sim.addBuilding('england', 'dock', x, z, turns);
      // from both sides and from the front
      return [[2.2, 2.2], [2.2, -2.2], [-2.2, 2.2], [-2.2, -2.2], [0, 3], [0, -3], [3, 0], [-3, 0]].some(([dx, dz]) => {
        const from = { x: x + dx! * SCALE, z: z + dz! * SCALE };
        if (!sim.isWater(from.x, from.z)) return false;
        const boat = sim.addUnit('england', 'fishing_boat', from.x, from.z);
        boat.load = { resource: 'food', amount: 30 };
        sim.issue({ type: 'deliver', owner: 'england', units: [boat.id], building: dock.id });
        for (let i = 0; i < 150 && boat.load; i++) sim.tick();
        sim.units.delete(boat.id);
        return !!boat.load;
      });
    });
    expect(stuck.map(([x, z, turns]) => `${x / SCALE},${z / SCALE} turned ${turns}`)).toEqual([]);
  });
});
