import { expect, test, vi } from 'vitest';
import { groundHeight, WATER_LEVEL } from './ground';
import { CIVS, CROSSINGS, ICE_FIELD, inWinter, startUnits, terrainFor, villagePlacements, VILLAGES, WATER } from './layout';
import { Opponent } from './sim/opponent';
import { BLAST, ICE, SCALE } from './sim/rules';
import { Sim } from './sim/sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=river&own=england&rival=france&season=winter' } }); });
vi.setConfig({ testTimeout: 100_000 });

const at = (n: number) => Math.round(n * SCALE);
const summer = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
const terrain = inWinter(summer);
/** A place in the river, far from the bridge and the fords. */
const [MX, MZ] = [-1.4, 8.4];
function cross(kind: string, land = terrain) {
  const sim = new Sim(land);
  const unit = sim.addUnit('england', kind, at(MX - 4), at(MZ));
  sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[at(MX + 4), at(MZ)]] });
  let far = 0;
  let ticks = 0;
  while (unit.x < at(MX + 3.8) && ticks++ < 3000) { sim.tick(); far = Math.max(far, Math.abs(unit.z / SCALE - MZ)); }
  return { far, ticks };
}

test('the river freezes, the lakes do not', () => {
  expect(terrain.ice).toBe(ICE_FIELD);
  expect(terrain.water!.length).toBe(6);
  expect(terrain.water!.length + ICE_FIELD.length).toBe(WATER.length + 9);
  expect(summer.ice).toBeUndefined();
  const sim = new Sim(terrain);
  expect(sim.onIce(at(MX), at(MZ))).toBe(true);
  expect(sim.onIce(0, 0)).toBe(false); // the bridge
  expect(sim.isWater(at(-11.5), at(23))).toBe(true);
  for (const c of CROSSINGS) if (c.kind === 'ford') expect(groundHeight(c.x, c.z)).toBe(WATER_LEVEL);
});

test('people and horses go straight over the ice, engines need the bridge or a ford', () => {
  for (const kind of ['infantry', 'cavalry', 'citizen']) expect(cross(kind).far, kind).toBeLessThan(1.5);
  expect(cross('infantry', summer).far).toBeGreaterThan(4);
  const ram = cross('ram');
  expect(ram.far).toBeGreaterThan(4);
  expect(ram.ticks).toBeLessThan(3000);
});

test('nobody builds on the ice, and engines cannot be put there', () => {
  const sim = new Sim(terrain);
  sim.gifts = true;
  for (const type of ['house', 'wall', 'farm'] as const) expect(sim.canPlace('england', type, at(-1.5), at(8.5), 0)).toBe(false);
  expect(sim.plant('oak', 'wood', at(MX), at(MZ), at(0.3))).toBeNull();
  expect([sim.carries('infantry', at(MX), at(MZ)), sim.carries('catapult', at(MX), at(MZ))]).toEqual([true, false]);
});

test('gunpowder breaks the ice: who stands there is lost, and it freezes again', () => {
  const sim = new Sim(terrain);
  const unlucky = sim.addUnit('france', 'infantry', at(MX), at(MZ));
  const keg = sim.addBuilding('england', 'powder', at(MX + 2), at(MZ), 0);
  expect(BLAST.powder.reach).toBeGreaterThan(0);
  // a keg on the bank does nothing to the ice
  sim.ignite(keg, 1);
  for (let i = 0; i < 5; i++) sim.tick();
  expect(sim.holes).toHaveLength(0);
  // a stone does
  const catapult = sim.addUnit('england', 'catapult', at(MX - 4.5), at(MZ));
  const target = sim.units.get(unlucky.id) ?? sim.addUnit('france', 'infantry', at(MX), at(MZ));
  sim.issue({ type: 'attack', owner: 'england', units: [catapult.id], target: target.id });
  let cracked = 0;
  for (let i = 0; i < 300 && !cracked; i++) { sim.tick(); cracked = sim.takeEvents().filter((e) => e.type === 'crack').length; }
  expect(cracked).toBe(1);
  expect(sim.units.has(target.id)).toBe(false);
  const [hole] = sim.holes;
  expect(sim.carries('infantry', hole!.x, hole!.z)).toBe(false);
  const again = Sim.restore(terrain, structuredClone(sim.save()) as ReturnType<Sim['save']>);
  sim.units.delete(catapult.id);
  again.units.delete(catapult.id);
  expect(again.holes).toEqual(sim.holes);
  for (let i = 0; i < ICE.seconds * 10 + 1; i++) { sim.tick(); again.tick(); }
  expect(sim.holes).toHaveLength(0);
  expect(again.checksum()).toBe(sim.checksum());
  expect(sim.carries('infantry', hole!.x, hole!.z)).toBe(true);
});

test('the computer comes over the ice', () => {
  const sim = new Sim(terrain);
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent('france', 'normal');
  let came = false;
  let onIce = false;
  for (let i = 0; i < 12 * 600 && !came; i++) {
    player.think(sim);
    sim.tick();
    for (const u of sim.units.values()) {
      if (u.owner !== 'france' || u.kind === 'citizen') continue;
      onIce ||= sim.onIce(u.x, u.z);
      came ||= Math.hypot(u.x / SCALE - VILLAGES.england.x, u.z / SCALE - VILLAGES.england.z) < 13;
    }
  }
  expect([came, onIce]).toEqual([true, true]);
});
