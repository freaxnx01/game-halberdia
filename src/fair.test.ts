import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=england&rival=france' } }); });
import { CIVS, terrainFor, VILLAGES } from './layout';
import { SCALE } from './sim/rules';

test('both villages have the same trees on their half of the map, or one side gets rich faster', () => {
  const { deposits } = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
  for (const reach of [12, 16, 20]) {
    const [a, b] = CIVS.map((civ) => deposits.filter((d) => d.source === 'wood' && d.x * VILLAGES[civ].x > 0 && Math.hypot(d.x / SCALE - VILLAGES[civ].x, d.z / SCALE - VILLAGES[civ].z) < reach).length) as [number, number];
    expect(a).toBeGreaterThan(0);
    expect(b, `within ${reach}`).toBe(a);
  }
});
