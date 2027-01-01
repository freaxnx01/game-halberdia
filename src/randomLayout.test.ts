import { expect, test, vi } from 'vitest';
import { SCALE } from './sim/rules';

const content = { trees: ['oak'], bush: true, ores: ['gold', 'stone'] };
/** The map of this address, as the game would make it. */
async function layoutOf(search: string) {
  Object.assign(globalThis, { location: { search } });
  vi.resetModules();
  const [layout, { Sim }] = await Promise.all([import('./layout'), import('./sim/sim')]);
  return { ...layout, Sim };
}

test('on random maps everybody gets to the enemy and to the mines', { timeout: 90_000 }, async () => {
  for (const seed of Array.from({ length: 60 }, (_, i) => (i < 20 ? i + 1 : (i < 48 ? 1_000_000 : 3_000_000) + i))) {
    const four = seed % 3 === 0;
    const { CIVS, VILLAGES, SEA, terrainFor, Sim } = await layoutOf(`?own=england&rival=france${four ? '&more=swiss,habsburg' : ''}&map=random&seed=${seed}`);
    if (SEA.length) continue; // there one needs a ship
    const terrain = terrainFor(content);
    const sim = new Sim(terrain);
    const { x, z } = VILLAGES[CIVS[0]!];
    const start = [Math.round(x * SCALE), Math.round((z + 7) * SCALE)] as const;
    const goals = [...CIVS.slice(1).map((civ) => ({ x: Math.round(VILLAGES[civ].x * SCALE), z: Math.round((VILLAGES[civ].z + 7) * SCALE) })), ...terrain.deposits.filter((d) => d.resource === 'gold' || d.resource === 'stone')];
    expect(terrain.deposits.filter((d) => d.resource === 'gold').length, `${seed}`).toBeGreaterThanOrEqual(CIVS.length * 3);
    for (const goal of goals) {
      const unit = sim.addUnit('england', 'cavalry', ...start);
      sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[goal.x, goal.z]] });
      sim.tick();
      const { path, target } = sim.units.get(unit.id)!;
      const [ex, ez] = path?.at(-1) ?? target!;
      expect(Math.hypot(ex - goal.x, ez - goal.z) / SCALE, `seed ${seed}: ${goal.x / SCALE}, ${goal.z / SCALE}`).toBeLessThan(1.6);
      sim.units.delete(unit.id);
    }
  }
});

test('the same address gives the same map again', async () => {
  const once = (await layoutOf('?map=random&seed=77')).terrainFor(content);
  expect((await layoutOf('?map=random&seed=77')).terrainFor(content)).toEqual(once);
  expect((await layoutOf('?map=random&seed=78')).terrainFor(content)).not.toEqual(once);
  expect((await layoutOf('?map=lakes')).terrainFor(content).deposits.length).toBeGreaterThan(100);
});

test('mountains and water can be on the same map', async () => {
  const { RIVERBED, ROCKS } = await layoutOf('?own=england&rival=france&map=random&seed=1000021');
  const { bedHeight } = await import('./ground');
  expect(ROCKS.length).toBeGreaterThan(0);
  const river = RIVERBED.filter((c) => c.r >= 1.5 * SCALE && Math.abs(c.z) < 30 * SCALE);
  expect(river.length).toBeGreaterThan(10);
  for (const { x, z } of river) expect(bedHeight(x / SCALE, z / SCALE)).toBeLessThan(-0.13);
  expect(Math.max(...ROCKS.map(({ x, z }) => bedHeight(x / SCALE, z / SCALE)))).toBeGreaterThan(1);
});

test('where a strait lies between them, only ships get to the enemy, and both have mines, wood and fish', { timeout: 60_000 }, async () => {
  for (const seed of [2_000_001, 2_000_005, 2_000_013, 2_000_019, 2_000_021, 2_000_022, 2_000_030, 2_000_038]) {
    const { CIVS, VILLAGES, startUnits, villagePlacements, terrainFor, Sim } = await layoutOf(`?own=england&rival=france&map=random&seed=${seed}`);
    const sim = new Sim(terrainFor(content));
    const homes = CIVS.map((civ) => ({ x: Math.round(VILLAGES[civ].x * SCALE), z: Math.round((VILLAGES[civ].z + 7) * SCALE) }));
    expect(sim.sameShore(homes[0]!, homes[1]!), `${seed}`).toBe(false);
    for (const civ of CIVS) {
      for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
      for (const { kind, x, z } of startUnits(civ)) expect(sim.carries(kind, sim.addUnit(civ, kind, Math.round(x * SCALE), Math.round(z * SCALE)).x, Math.round(z * SCALE)), `${seed}`).toBe(true);
    }
    for (const home of homes) {
      const near = [...sim.deposits.values()].filter((d) => sim.sameShore(d, home));
      for (const [source, least] of [['gold', 3], ['stone', 3], ['wood', 60]] as const) expect(near.filter((d) => d.source === source).length, `${seed} ${source}`).toBeGreaterThanOrEqual(least);
    }
    const fish = [...sim.deposits.values()].filter((d) => d.source === 'fish');
    expect(fish.length).toBeGreaterThanOrEqual(6);
    for (const f of fish) expect(sim.isWater(f.x, f.z)).toBe(true);
    for (let i = 0; i < 200; i++) sim.tick();
    expect(sim.shots, `${seed}`).toHaveLength(0);
  }
});
