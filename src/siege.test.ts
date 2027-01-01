import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?own=habsburg&rival=ottomans&map=lakes&mode=siege' } }); });

import { CIVS, startUnits, terrainFor, VILLAGES, villagePlacements } from './layout';
import { Besieger, lineUpOf, WAVES } from './sim/besieger';
import { FORTIFICATIONS, isPeaceful, SCALE, TICKS_PER_SECOND } from './sim/rules';
import { Sim } from './sim/sim';

vi.setConfig({ testTimeout: 60_000 });

const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
function newGame(): Sim {
  const sim = new Sim(terrain);
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    if (civ === 'habsburg') for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  Object.assign(sim.stock.ottomans, { food: 0, wood: 0, gold: 0, stone: 0 });
  return sim;
}
const run = (sim: Sim, besieger: Besieger, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) { besieger.think(sim); sim.tick(); sim.takeEvents(); } };
const army = (sim: Sim) => [...sim.units.values()].filter((u) => u.owner === 'ottomans');
const slay = (sim: Sim) => { for (const u of army(sim)) sim.units.delete(u.id); };

test('the wall goes all around: the enemy has to break in, but the own people get out', () => {
  const sim = newGame();
  const at = VILLAGES.habsburg;
  const centre = [...sim.buildings.values()].find((b) => b.type === 'town_center')!;
  for (const [dx, dz] of [[11, 0], [-11, 0], [0, 11], [0, -11], [11, 11], [-11, -11]] as const) {
    const [x, z] = [(at.x + dx) * SCALE, (at.z + dz) * SCALE];
    expect(sim.reaches(sim.addUnit('ottomans', 'infantry', x, z), centre), `${dx} ${dz}`).toBe(false);
    expect(sim.reaches(sim.addUnit('habsburg', 'citizen', x, z), centre), `${dx} ${dz}`).toBe(true);
  }
});

test('no piece of the wall stands on top of something else', () => {
  const all = [...newGame().buildings.values()];
  for (const a of all) {
    if (!FORTIFICATIONS.includes(a.type)) continue;
    for (const b of all) if (a !== b) expect(Math.abs(a.x - b.x) < a.halfX + b.halfX && Math.abs(a.z - b.z) < a.halfZ + b.halfZ, `${a.type} ${b.type} ${a.x / SCALE} ${a.z / SCALE}`).toBe(false);
    for (const d of terrain.deposits) if (d.source !== 'hunt') expect(Math.max(Math.abs(d.x - a.x) - a.halfX, Math.abs(d.z - a.z) - a.halfZ), `${a.type} ${d.key}`).toBeGreaterThan(-d.r / 2);
  }
});

test('the waves grow, get engines, a hero and the weapons of the next age', () => {
  const sim = newGame();
  const waves = Array.from({ length: WAVES }, (_, i) => { sim.age.ottomans = i + 1 >= 6 ? 2 : 1; return lineUpOf(sim, 'ottomans', 'normal', i + 1); });
  for (let i = 1; i < WAVES; i++) expect(waves[i]!.length).toBeGreaterThanOrEqual(waves[i - 1]!.length);
  expect(waves[0]).toHaveLength(4);
  expect(waves[2]!.some((k) => ['ram', 'catapult', 'trebuchet', 'ballista'].includes(k))).toBe(true);
  expect(waves[4]).toContain('hero');
  expect(new Set(waves[9]).size).toBeGreaterThan(new Set(waves[0]).size + 3);
  expect(lineUpOf(sim, 'ottomans', 'easy', 10).length).toBeLessThan(waves[9]!.length);
});

test('miners come with the third wave: they dig below the wall, and it falls unless somebody stops them', () => {
  for (const level of ['normal', 'easy'] as const) {
    const sim = newGame();
    const besieger = new Besieger('ottomans', level);
    const seen = { saps: 0, fell: 0 };
    for (let i = 0; i < 3; i++) { if (i) slay(sim); besieger.hurry(sim); run(sim, besieger, 1); }
    expect(besieger.wave).toBe(3);
    // the garrison does not go out to them
    for (const u of [...sim.units.values()]) if (u.owner === 'habsburg' && !isPeaceful(u.kind)) sim.units.delete(u.id);
    for (let i = 0; i < 200 * TICKS_PER_SECOND && !seen.fell; i++) {
      besieger.think(sim);
      sim.tick();
      seen.saps = Math.max(seen.saps, [...sim.buildings.values()].filter((b) => b.type === 'sap').length);
      seen.fell += sim.takeEvents().filter((e) => e.type === 'cavein').length;
    }
    expect(seen).toEqual(level === 'easy' ? { saps: 0, fell: 0 } : { saps: 1, fell: 1 });
    if (level === 'normal') expect(sim.chronicle.of('ottomans').deeds!.undermined).toBe(1);
  }
});

test('a listening post behind the wall hears those miners in time, and brings their tunnel down', () => {
  const sim = newGame();
  const besieger = new Besieger('ottomans', 'normal');
  for (let i = 0; i < 3; i++) { if (i) slay(sim); besieger.hurry(sim); run(sim, besieger, 1); }
  const [home, camp] = [VILLAGES.habsburg, VILLAGES.ottomans];
  // as a player would: just inside, on the side of the camp
  const spots = Array.from({ length: 17 * 17 }, (_, i) => ({ x: Math.floor(home.x) + (i % 17) - 7.5, z: Math.floor(home.z) + Math.floor(i / 17) - 7.5 }))
    .filter(({ x, z }) => sim.canPlace('habsburg', 'sap', x * SCALE, z * SCALE, 0))
    .sort((a, b) => Math.hypot(a.x - camp.x, a.z - camp.z) - Math.hypot(b.x - camp.x, b.z - camp.z));
  const ear = sim.addBuilding('habsburg', 'sap', spots[0]!.x * SCALE, spots[0]!.z * SCALE, 0);
  const seen: string[] = [];
  for (let i = 0; i < 200 * TICKS_PER_SECOND && !seen.includes('countered') && !seen.includes('cavein'); i++) {
    besieger.think(sim);
    sim.tick();
    for (const e of sim.takeEvents()) {
      if (e.type === 'listened') sim.issue({ type: 'counter', owner: 'habsburg', building: ear.id });
      if (['listened', 'countered', 'cavein'].includes(e.type)) seen.push(e.type);
    }
  }
  expect(seen).toEqual(['listened', 'countered']);
  expect(sim.chronicle.of('habsburg').deeds!.countered).toBe(1);
});

test('a wave comes after some time, the next one when it is beaten, and after the last one it is over', () => {
  const sim = newGame();
  const besieger = new Besieger('ottomans', 'normal');
  run(sim, besieger, 159);
  expect(army(sim)).toHaveLength(8); // they guard the camp
  run(sim, besieger, 2);
  expect(army(sim)).toHaveLength(8 + 4 + 1);
  expect(besieger.takeNews()).toEqual([{ type: 'wave', wave: 1 }]);
  const before = sim.stock.habsburg.gold;
  slay(sim);
  run(sim, besieger, 1);
  expect(besieger.takeNews()).toEqual([{ type: 'held', wave: 1 }]);
  expect(sim.stock.habsburg.gold).toBeGreaterThan(before);
  run(sim, besieger, 96);
  expect(besieger.wave).toBe(2);
  for (let i = 2; i < WAVES; i++) { slay(sim); besieger.hurry(sim); run(sim, besieger, 1); }
  expect(besieger.wave).toBe(WAVES);
  expect(besieger.isOver).toBe(false);
  slay(sim);
  run(sim, besieger, 1);
  expect(besieger.isOver).toBe(true);
  run(sim, besieger, 300);
  expect(army(sim)).toHaveLength(0);
});

test('without help the village falls, and the camp earns nothing', () => {
  const sim = newGame();
  const besieger = new Besieger('ottomans', 'normal');
  let when = 0;
  for (; when < 30 && !sim.isBeaten('habsburg'); when++) run(sim, besieger, 60);
  expect(sim.isBeaten('habsburg')).toBe(true);
  expect(when).toBeGreaterThan(5);
  expect(army(sim).some((u) => isPeaceful(u.kind))).toBe(false);
  expect(sim.stock.ottomans).toEqual({ food: 0, wood: 0, gold: 0, stone: 0 });
});

test('a saved siege goes on in the same way', () => {
  const [sim, besieger] = [newGame(), new Besieger('ottomans', 'normal')];
  run(sim, besieger, 200);
  const again = Sim.restore(terrain, JSON.parse(JSON.stringify(sim.save())));
  const twin = Besieger.bring('ottomans', JSON.parse(JSON.stringify(besieger.save())));
  run(sim, besieger, 200);
  run(again, twin, 200);
  expect(again.checksum()).toBe(sim.checksum());
  expect(twin.wave).toBe(besieger.wave);
});
