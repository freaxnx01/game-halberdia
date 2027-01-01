import { expect, test } from 'vitest';
import { ALL_CIVS, buildingSight, LIGHTHOUSE, SCALE, type Civ } from './rules';
import { startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const lake: Terrain = { halfSize: at(30), circles: [], deposits: [], boxes: [], water: [{ x: 0, z: 0, r: at(16) }] };
const start = (night = false) => new Sim({ ...lake, ...(night && { dark: true }) } as Terrain);
const sees = (sim: Sim, owner: Civ, x: number, z = 0) => { for (let i = 0; i < 12; i++) sim.tick(); return sim.sight[owner].sees(at(x), at(z)); };

test('it stands at the shore and nowhere else', () => {
  const sim = start();
  expect(sim.canPlace('england', 'lighthouse', at(18.5), 0, 0)).toBe(true);
  expect(sim.canPlace('england', 'lighthouse', at(24), 0, 0)).toBe(false);
  expect(sim.canPlace('england', 'lighthouse', at(5), 0, 0)).toBe(false);
  expect(new Sim({ ...lake, water: [] }).canPlace('england', 'lighthouse', at(18.5), 0, 0)).toBe(false);
});

test('it looks farther over the water than any other building, once it is finished and as long as it does not burn', () => {
  for (const civ of ALL_CIVS) expect(LIGHTHOUSE.sight, civ).toBeGreaterThan(buildingSight(civ, 'tower') + 4);
  const sim = start();
  const light = sim.addBuilding('england', 'lighthouse', at(18.5), 0, 0);
  expect(sees(sim, 'england', 6)).toBe(true);
  expect(sees(sim, 'france', 6)).toBe(false);
  Object.assign(light, { done: false, work: 0 });
  expect(sees(sim, 'england', 6)).toBe(false);
});

test('at night own ships in its light see as far as by day, others do not', () => {
  const far = (night: boolean, lit: Civ | null) => {
    const sim = start(night);
    if (lit) sim.addBuilding(lit, 'lighthouse', at(18.5), 0, 0);
    const ship = sim.addUnit('england', 'warship', at(9.5), 0)!;
    for (let i = 0; i < 12; i++) sim.tick();
    let reach = 0;
    while (sim.sight.england.sees(ship.x - at(reach + 0.5), 0)) reach += 0.5;
    return reach;
  };
  const [day, dark] = [far(false, null), far(true, null)];
  expect(dark).toBeLessThan(day);
  expect(far(true, 'france')).toBe(dark);
  expect(far(true, 'england')).toBeGreaterThanOrEqual(day);
});

test('the computer builds one beside its dock when it has stone to spare', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const { type, x, z, turns } of villagePlacements('france')) if (type) sim.addBuilding('france', type, x * SCALE, z * SCALE, turns);
  for (const { kind, x, z } of startUnits('france')) for (let i = 0; i < 4; i++) sim.addUnit('france', kind, x * SCALE, z * SCALE);
  const player = new Opponent('france', 'normal');
  const count = () => [...sim.buildings.values()].filter((b) => b.type === 'lighthouse').length;
  for (let i = 0; i < 18 * 600 && !count(); i++) {
    if (i % 100 === 0) Object.assign(sim.stock.france, { food: 2000, wood: 2000, gold: 2000, stone: 2000 });
    player.think(sim);
    sim.tick();
  }
  const [dock, light] = ['dock', 'lighthouse'].map((type) => [...sim.buildings.values()].find((b) => b.type === type)!);
  expect(light, `${sim.time}`).toBeDefined();
  expect(Math.hypot(light!.x - dock!.x, light!.z - dock!.z)).toBeLessThan(at(12));
}, 600_000);
