import { expect, test, vi } from 'vitest';
import { bedHeight, groundHeight, softness, WATER_LEVEL } from './ground';
import { CIVS, SOFT_GROUND, startUnits, terrainFor, villagePlacements } from './layout';
import { SCALE, SOFT } from './sim/rules';
import { Sim } from './sim/sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=moor&own=england&rival=france' } }); });

const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });

test('swamps and the brook are the same for both sides, and nothing of the start stands in them', () => {
  for (const c of SOFT_GROUND) expect(SOFT_GROUND.some((o) => Math.abs(o.x + c.x) <= 1 && Math.abs(o.z + c.z) <= 1 && o.r === c.r)).toBe(true);
  const dry = (x: number, z: number, more: number) => SOFT_GROUND.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + more * SCALE);
  for (const civ of CIVS) {
    for (const { type, x, z } of villagePlacements(civ)) if (type) expect(dry(x * SCALE, z * SCALE, 1), type).toBe(true);
    for (const { x, z } of startUnits(civ)) expect(dry(x * SCALE, z * SCALE, 0)).toBe(true);
  }
  for (const d of terrain.deposits) if (d.source !== 'fish') expect(dry(d.x, d.z, 0), d.key).toBe(true);
});

test('there are pools and hummocks, and one wades', () => {
  let [pools, tufts] = [0, 0];
  for (let x = 2; x < 9; x += 0.1) for (let z = 10; z < 18; z += 0.1) if (softness(x, z).mire === 1) (bedHeight(x, z) < WATER_LEVEL ? pools++ : tufts++);
  expect(pools).toBeGreaterThan(200);
  expect(tufts).toBeGreaterThan(pools);
  expect(groundHeight(0, 0)).toBeLessThan(WATER_LEVEL);
});

test('everybody gets through, riders and engines sink in deepest, and in winter it is frozen', () => {
  const ticks = (kind: string, soft: boolean, winter = false) => {
    const sim = new Sim({ halfSize: 24 * SCALE, circles: [], boxes: [], deposits: [], winter, ...(soft ? { soft: [{ x: 0, z: 0, r: 4 * SCALE, kind: 'mire' as const }] } : {}) });
    const unit = sim.addUnit('england', kind, -4 * SCALE, 0);
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[4 * SCALE, 0]] });
    let n = 0;
    while (unit.x < 3.9 * SCALE && n < 2000) { sim.tick(); n++; }
    return n;
  };
  const drag = (kind: string) => ticks(kind, true) / ticks(kind, false);
  expect(drag('infantry')).toBeCloseTo(100 / SOFT.mire.foot, 0);
  expect(drag('cavalry')).toBeGreaterThan(drag('infantry') + 0.3);
  expect(drag('catapult')).toBeGreaterThan(drag('cavalry'));
  expect(ticks('infantry', true, true)).toBe(ticks('infantry', false, true));
});

test('nobody builds in it, and archers hide in the reeds', () => {
  const sim = new Sim({ halfSize: 24 * SCALE, circles: [], boxes: [], deposits: [], soft: [{ x: 0, z: 0, r: 4 * SCALE, kind: 'mire' }] });
  expect(sim.canPlace('england', 'house', 0, 0, 0)).toBe(false);
  expect(sim.canPlace('england', 'house', 8 * SCALE, 0, 0)).toBe(true);
  const [archer, open] = [sim.addUnit('england', 'archer', 0, 0), sim.addUnit('england', 'archer', 8 * SCALE, 0)];
  for (let i = 0; i < 60; i++) sim.tick();
  expect([archer.unseen !== undefined, open.unseen !== undefined]).toEqual([true, false]);
});
