import { expect, test, vi } from 'vitest';
import { SCALE } from './sim/rules';

vi.setConfig({ testTimeout: 90_000 });
const content = { trees: ['oak', 'fir'], bush: true, ores: ['gold', 'stone'] };

test.each(['&size=small', '&size=medium', '&size=small&more=swiss,habsburg'])('woods between the villages, the same for all, and a way through them %s', async (more) => {
  for (const seed of [2, 3, 4]) {
    Object.assign(globalThis, { location: { search: `?own=england&rival=france&map=forest&seed=${seed}${more}` } });
    vi.resetModules();
    const [{ CIVS, startUnits, terrainFor, VILLAGES, villagePlacements }, { Sim }] = await Promise.all([import('./layout'), import('./sim/sim')]);
    const terrain = terrainFor(content);
    const wood = terrain.deposits.filter((d) => d.resource === 'wood');
    expect(wood.length, `${seed}`).toBeGreaterThan(900);
    expect(wood.length, `${seed}`).toBeLessThan(4200);
    const near = CIVS.map((civ) => wood.filter((d) => Math.hypot(d.x / SCALE - VILLAGES[civ].x, d.z / SCALE - VILLAGES[civ].z) < 17).length);
    expect(Math.min(...near), `${seed} ${near}`).toBeGreaterThan(60);
    expect(Math.max(...near) / Math.min(...near), `${seed} ${near}`).toBeLessThan(1.05);
    // room for houses and fields
    for (const civ of CIVS) expect(wood.every((d) => Math.hypot(d.x / SCALE - VILLAGES[civ].x, d.z / SCALE - VILLAGES[civ].z) > 9)).toBe(true);
    // the straight line from one village to the other leads through the woods
    const [a, b] = [VILLAGES[CIVS[0]!], VILLAGES[CIVS[1]!]];
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const beside = wood.filter((d) => { const t = ((d.x / SCALE - a.x) * (b.x - a.x) + (d.z / SCALE - a.z) * (b.z - a.z)) / long; return t > 12 && t < long - 12 && Math.abs((d.x / SCALE - a.x) * (b.z - a.z) - (d.z / SCALE - a.z) * (b.x - a.x)) / long < 5; });
    expect(beside.length, `${seed}`).toBeGreaterThan(25);
    const sim = new Sim(terrain);
    for (const civ of CIVS) {
      for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
      for (const { kind, x, z } of startUnits(civ)) expect(sim.carries(kind, sim.addUnit(civ, kind, Math.round(x * SCALE), Math.round(z * SCALE)).x, Math.round(z * SCALE))).toBe(true);
    }
    for (const goal of [...CIVS.slice(1).map((civ) => ({ x: Math.round(VILLAGES[civ].x * SCALE), z: Math.round((VILLAGES[civ].z + 7) * SCALE) })), ...terrain.deposits.filter((d) => d.resource === 'gold')]) {
      const unit = sim.addUnit('england', 'cavalry', Math.round(a.x * SCALE), Math.round((a.z + 7) * SCALE));
      sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[goal.x, goal.z]] });
      sim.tick();
      const { path, target } = sim.units.get(unit.id)!;
      const [x, z] = path?.at(-1) ?? target!;
      expect(Math.hypot(x - goal.x, z - goal.z) / SCALE, `${seed}`).toBeLessThan(1.6);
      sim.units.delete(unit.id);
    }
  }
});
