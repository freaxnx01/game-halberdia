import { expect, test, vi } from 'vitest';
import { randomPlan, writePlan } from './plan';
import { SCALE } from './sim/rules';

vi.setConfig({ testTimeout: 120_000 });
const content = { trees: ['oak', 'fir'], bush: true, ores: ['gold', 'stone'] };

const load = async (search: string) => {
  Object.assign(globalThis, { location: { search } });
  vi.resetModules();
  return Promise.all([import('./layout'), import('./sim/sim'), import('./sim/opponent'), import('./water')]);
};

test.each([[1, 'small', ''], [2, 'medium', ''], [3, 'large', '&more=swiss,habsburg']] as const)('two computer players make a living on a drawn map, number %s, %s', async (seed, size, more) => {
  const plan = randomPlan(seed, more ? 4 : 2, size);
  const [{ CIVS, MAP_SIZE, startUnits, terrainFor, VILLAGES, villagePlacements }, { Sim }, { Opponent }] = await load(`?own=england&rival=france&map=drawn&plan=${writePlan(plan)}${more}`);
  expect(MAP_SIZE).toBe({ small: 64, medium: 96, large: 128 }[size]);
  expect(CIVS.map((civ) => VILLAGES[civ])).toEqual(plan.villages.slice(0, CIVS.length));
  const terrain = terrainFor(content);
  // the same every time, or a saved game would not fit
  expect(terrainFor(content)).toEqual(terrain);
  for (const kind of ['fish', 'gold', 'stone'] as const) {
    const wanted = plan.items.filter((i) => i.kind === kind).length;
    expect(terrain.deposits.filter((d) => d.key.startsWith(kind)).length).toBe(wanted + (kind === 'fish' ? 0 : CIVS.length));
  }
  const sim = new Sim(terrain);
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, Math.round(x * SCALE), Math.round(z * SCALE));
  }
  const players = CIVS.map((civ) => new Opponent(civ, 'normal'));
  const before = sim.units.size;
  const start = performance.now();
  const ticks = more ? 900 : 3000;
  for (let i = 0; i < ticks; i++) { for (const p of players) p.think(sim); sim.tick(); }
  console.log(size, plan.items.length, terrain.deposits.length, ((performance.now() - start) / ticks).toFixed(2), 'ms per tick');
  expect(sim.units.size).toBeGreaterThan(before);
  for (const civ of CIVS) expect(sim.isBeaten(civ)).toBe(false);
});

test('without a plan, or with too few villages, there are lakes', async () => {
  const code = writePlan(randomPlan(1, 2, 'small'));
  for (const search of ['?map=drawn', '?map=drawn&plan=1sx', `?own=england&rival=france&more=swiss&map=drawn&plan=${code}`, `?map=drawn&plan=${code}&mode=siege`]) {
    const [, , , water] = await load(search);
    expect(water.waterMap, search.slice(0, 30)).toBe('lakes');
    expect(water.plan).toBeNull();
  }
});

test('soldiers get over drawn bridges and through fords, until a bridge is blown up, and it can be built again', async () => {
  const { put } = await import('./plan');
  let plan = randomPlan(1, 2, 'small');
  plan = { ...plan, items: [] };
  const add = (kind: 'water' | 'bridge' | 'ford' | 'deer', x: number, z: number, r = 1.5) => { const next = put(plan, { kind, x, z, r }, false); if (typeof next === 'string') throw new Error(next); plan = next; };
  plan = { ...plan, villages: [{ x: 0, z: -18 }, { x: 0, z: 18 }] };
  for (let x = -32; x <= 32; x++) add('water', x, 0);
  add('bridge', 0, 0);
  add('ford', -20, 0);
  add('deer', 12, 10);
  const [{ terrainFor }, { Sim }] = await load(`?own=england&rival=france&map=drawn&plan=${writePlan(plan)}`);
  const terrain = terrainFor(content);
  expect(terrain.deposits.filter((d) => Math.hypot(d.x / SCALE - 12, d.z / SCALE - 10) < 2.6 && d.key.startsWith('deer')).length).toBe(4);
  let sim = new Sim(terrain);
  expect(sim.bridges).toEqual([{ x: 0, z: 0, turns: 1, down: false }]);
  const cross = (x = 0) => {
    const unit = sim.addUnit('england', 'infantry', x * SCALE, -6 * SCALE);
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[x * SCALE, 6 * SCALE]] });
    let aside = 0, ticks = 0;
    for (; ticks < 1500 && unit.z < 5.8 * SCALE; ticks++) { sim.tick(); aside = Math.max(aside, Math.abs(unit.x / SCALE - x)); }
    expect(unit.z).toBeGreaterThan(5.5 * SCALE);
    return { aside, ticks };
  };
  const quick = cross();
  expect(quick.aside).toBeLessThan(1.3);
  const wading = cross(-20);
  expect(wading.aside).toBeLessThan(1.7);
  expect(wading.ticks).toBeGreaterThan(quick.ticks);
  // no ship below it
  expect(sim.carries('fishing_boat', 0, 0)).toBe(false);
  sim.ignite(sim.addBuilding('england', 'powder', 0, SCALE / 2, 0), 1);
  for (let i = 0; i < 3; i++) sim.tick();
  expect(sim.bridges[0]!.down).toBe(true);
  sim = Sim.restore(terrain, JSON.parse(JSON.stringify(sim.save())));
  expect(sim.bridges[0]!.down).toBe(true);
  expect(cross().aside).toBeGreaterThan(12);
  expect(sim.canPlace('england', 'bridge', 0, 0, 1)).toBe(true);
  const mason = sim.addUnit('england', 'citizen', 0, -5 * SCALE);
  sim.stock.england.wood = 1000;
  sim.issue({ type: 'place', owner: 'england', building: 'bridge', x: 0, z: 0, turns: 1, units: [mason.id], queue: false });
  for (let i = 0; i < 2500 && sim.bridgeDown; i++) sim.tick();
  expect(sim.bridgeDown).toBe(false);
  expect(cross().aside).toBeLessThan(1.3);
});

test('a map that is changed while one draws is the same as one that is loaded', async () => {
  const [first, second] = [randomPlan(4, 2, 'small'), randomPlan(9, 2, 'small')];
  const look = async (plan: typeof first, then?: typeof first) => {
    const [layout] = await load(`?own=england&rival=france&map=drawn&mode=draw&plan=${writePlan(plan)}`);
    const ground = await import('./ground');
    ground.bedHeight(3, 3);
    if (then) { layout.redraw(then); ground.groundChanged(); }
    const heights = Array.from({ length: 900 }, (_, i) => ground.groundHeight(((i % 30) - 15) * 2.1, (Math.floor(i / 30) - 15) * 2.1));
    return { heights, terrain: layout.terrainFor(content), villages: layout.CIVS.map(layout.villagePlacements) };
  };
  const [fresh, changed] = [await look(second), await look(first, second)];
  expect(changed).toEqual(fresh);
  expect(changed.heights).not.toEqual((await look(first)).heights);
});

test('a new pond leaves the bushes and the size of the trees elsewhere as they are', async () => {
  const plan = { ...randomPlan(4, 2, 'small'), items: [{ kind: 'wood' as const, x: -20, z: -20, r: 4 }] };
  const [layout] = await load(`?own=england&rival=france&map=drawn&mode=draw&plan=${writePlan(plan)}`);
  const before = layout.scenerySpots(content);
  layout.redraw({ ...plan, items: [{ kind: 'wood', x: 22, z: -20, r: 3 }, ...plan.items, { kind: 'water', x: 0, z: 25, r: 2 }] });
  const after = layout.scenerySpots(content);
  const far = (spots: typeof before, name: string) => (spots.get(name) ?? []).filter((s) => s.x < -14 && s.z < -14).map((s) => `${s.x}|${s.z}|${s.size}|${s.turn}`).sort();
  expect(far(before, 'bush').length).toBeGreaterThan(0);
  for (const name of ['oak', 'fir', 'bush']) expect(far(after, name)).toEqual(far(before, name));
});
