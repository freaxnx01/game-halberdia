import { describe, expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements, WATER } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?water=strait&own=england&rival=france' } }); });
vi.setConfig({ testTimeout: 600_000 });

const content = { trees: ['oak'], bush: true, ores: ['gold', 'stone'] };
function start() {
  const sim = new Sim(terrainFor(content));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  return sim;
}

describe('the strait', () => {
  test('parts the two villages, is the same for both, and leaves both their mines', () => {
    const sim = start();
    expect(sim.sameShore({ x: -12 * SCALE, z: 4 * SCALE }, { x: 12 * SCALE, z: -4 * SCALE })).toBe(false);
    for (const c of WATER) expect(WATER.some((o) => o.x === -c.x && o.z === -c.z && o.r === c.r)).toBe(true);
    for (const b of sim.buildings.values()) expect(WATER.every((c) => Math.hypot(b.x - c.x, b.z - c.z) > c.r + SCALE)).toBe(true);
    for (const u of sim.units.values()) expect(sim.carries(u.kind, u.x, u.z)).toBe(true);
    for (const x of [-12, 12]) {
      const mine = [...sim.deposits.values()].filter((d) => sim.sameShore(d, { x: x * SCALE, z: -x * SCALE / 3 }));
      expect(mine.filter((d) => d.source === 'gold')).toHaveLength(4);
      expect(mine.filter((d) => d.source === 'wood').length).toBeGreaterThan(80);
    }
    for (const d of sim.deposits.values()) if (d.source === 'fish') expect(sim.isWater(d.x, d.z)).toBe(true);
  });

  test('nobody shoots across it at the start', () => {
    const sim = start();
    for (let i = 0; i < 300; i++) sim.tick();
    expect(sim.units.size).toBe(20);
    expect(sim.shots).toHaveLength(0);
    for (const u of sim.units.values()) expect(u.foe).toBeNull();
  });

  test('the computer crosses it with a transport and attacks', () => {
    const sim = start();
    Object.assign(sim.stock.france, { food: 1500, wood: 1500, gold: 1500 });
    const player = new Opponent('france', 'normal');
    const landed = new Set<number>();
    let dropped = false;
    for (let i = 0; i < 12 * 600; i++) {
      player.think(sim);
      sim.tick();
      if (i % 10 === 0) for (const u of sim.units.values()) if (u.owner === 'france' && !u.kind.includes('boat') && sim.sameShore(u, { x: -12 * SCALE, z: 4 * SCALE }) && sim.carries('citizen', u.x, u.z)) landed.add(u.id);
      dropped ||= [...sim.buildings.values()].some((b) => b.owner === 'england' && b.damage > 0);
    }
    expect(landed.size).toBeGreaterThan(5);
    expect(dropped).toBe(true);
  });
});
