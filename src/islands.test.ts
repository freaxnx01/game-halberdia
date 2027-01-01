import { expect, test, vi } from 'vitest';
import { inland, islandsMap } from './islands';
import { SCALE } from './sim/rules';
vi.setConfig({ testTimeout: 60_000 });

const content = { trees: ['oak'], bush: true, ores: ['gold', 'stone'] };
const inSea = (map: ReturnType<typeof islandsMap>, x: number, z: number) => map.strait.some((c) => Math.hypot(c.x - x, c.z - z) < c.r);

test.each([[2, 96], [4, 96], [2, 128], [4, 128]])('%i sides on %i fields: land where it is meant to be, sea everywhere else', (players, size) => {
  for (let seed = 1; seed <= 12; seed++) {
    const map = islandsMap(seed, players, size);
    expect(map.villages).toHaveLength(players);
    expect(map.strait.length, `${seed}`).toBeLessThan(size * 5);
    for (let x = -size / 2; x <= size / 2; x += 1.3) for (let z = -size / 2; z <= size / 2; z += 1.3) {
      const depth = inland(map.land, { x, z });
      if (depth > 0) expect(inSea(map, x, z), `${seed}: ${x} ${z}`).toBe(false);
      if (depth < -1.6) expect(inSea(map, x, z), `${seed}: ${x} ${z}`).toBe(true);
    }
    expect(map.mines.filter((m) => m.ore === 'gold').length, `${seed}`).toBeGreaterThanOrEqual((players > 2 ? 4 : 2) * 2 + 2);
    expect(map.shoals.length, `${seed}`).toBeGreaterThanOrEqual((players > 2 ? 4 : 2) * 3);
    for (const v of map.villages) expect(inland(map.land, v)).toBeGreaterThan(13);
  }
});

test('everybody has the same', () => {
  for (const players of [2, 4]) {
    const map = islandsMap(5, players, 96);
    for (const list of [map.strait, map.mines, map.shoals, map.hills]) for (const c of list) {
      expect(list.some((o) => Math.hypot(o.x + c.x, o.z + c.z) < 1e-9)).toBe(true);
      if (players > 2) expect(list.some((o) => Math.hypot(o.x + c.x, o.z - c.z) < 1e-9)).toBe(true);
    }
  }
});

test.each(['&size=medium', '&size=large', '&size=medium&more=swiss,habsburg'])('in the game %s', { timeout: 120_000 }, async (more) => {
  for (const seed of [3, 4, 5]) {
    Object.assign(globalThis, { location: { search: `?own=england&rival=france&map=islands&seed=${seed}${more}` } });
    vi.resetModules();
    const [{ CIVS, MAP_SIZE, startUnits, terrainFor, VILLAGES, villagePlacements }, { Sim }] = await Promise.all([import('./layout'), import('./sim/sim')]);
    expect(MAP_SIZE).toBe(more.includes('large') ? 128 : 96);
    const sim = new Sim(terrainFor(content));
    const home = (civ: (typeof CIVS)[number]) => ({ x: Math.round(VILLAGES[civ].x * SCALE), z: Math.round((VILLAGES[civ].z + 7) * SCALE) });
    for (const civ of CIVS) {
      for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
      for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, Math.round(x * SCALE), Math.round(z * SCALE));
    }
    for (const b of sim.buildings.values()) expect(sim.depth(b.x, b.z), b.type).toBeLessThan(-SCALE);
    for (const u of sim.units.values()) expect(sim.carries(u.kind, u.x, u.z)).toBe(true);
    const own = CIVS.map((civ) => [...sim.deposits.values()].filter((d) => sim.sameShore(d, home(civ))));
    const wood = own.map((list) => list.filter((d) => d.source === 'wood').length);
    for (const [i, civ] of CIVS.entries()) {
      for (const other of CIVS.slice(i + 1)) expect(sim.sameShore(home(civ), home(other)), `${seed}`).toBe(false);
      expect(own[i]!.filter((d) => d.source === 'gold').length, `${seed}`).toBeGreaterThanOrEqual(3);
      expect(wood[i], `${seed} ${wood}`).toBeGreaterThan(90);
    }
    expect(Math.max(...wood) / Math.min(...wood), `${seed} ${wood}`).toBeLessThan(1.05);
    const fish = [...sim.deposits.values()].filter((d) => d.source === 'fish');
    for (const f of fish) expect(sim.isWater(f.x, f.z)).toBe(true);
    // one sea: a ship gets from any school of fish to any other
    const [start] = fish;
    for (const goal of fish) {
      const ship = sim.addUnit('england', 'transport', start!.x, start!.z);
      sim.issue({ type: 'move', owner: 'england', units: [ship.id], targets: [[goal.x, goal.z]] });
      sim.tick();
      const { path, target } = sim.units.get(ship.id)!;
      const [x, z] = path?.at(-1) ?? target ?? [ship.x, ship.z];
      expect(Math.hypot(x - goal.x, z - goal.z) / SCALE, `${seed}`).toBeLessThan(1.6);
      sim.units.delete(ship.id);
    }
  }
});

test('peoples without fireships go to sea as well', async () => {
  Object.assign(globalThis, { location: { search: '?own=vikings&rival=saxons&map=islands&seed=3&size=medium' } });
  vi.resetModules();
  const [{ terrainFor }, { Sim }, { Opponent }] = await Promise.all([import('./layout'), import('./sim/sim'), import('./sim/opponent')]);
  const sim = new Sim(terrainFor(content));
  const [fish] = [...sim.deposits.values()].filter((d) => d.source === 'fish');
  const add = (kind: string, many: number) => Array.from({ length: many }, () => sim.addUnit('vikings', kind, fish!.x, fish!.z));
  const ships = [...add('transport', 2), ...add('warship', 2)];
  const player = new Opponent('vikings', 'normal') as unknown as { waves: number; arm(...all: unknown[]): void };
  player.waves = 3;
  const dock = { type: 'dock', done: true, queue: [] };
  expect(() => player.arm(sim, ships, add('infantry', 9), [dock], () => true)).not.toThrow();
});
