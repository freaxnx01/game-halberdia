import { expect, test } from 'vitest';
import { ALL_CIVS, CAPACITY, FIGHTERS, GATHER_MS, GIVES, RESEARCH, SCALE, TICKS_PER_SECOND, TOWERS, USELESS, LAST_AGE, type BuildingType, type Civ } from './rules';
import { damageOf, healthOf, Sim, type SavedSim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
const rich = (owner: Civ = 'england') => {
  const sim = new Sim(empty);
  const put = (type: BuildingType, x: number) => sim.addBuilding(owner, type, at(x), at(-10), 0);
  const village = { town_center: put('town_center', -12), barracks: put('barracks', -8), settlement: put('settlement', -4) } as Record<BuildingType, ReturnType<Sim['addBuilding']>>;
  Object.assign(sim.stock[owner], { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  return { sim, village };
};
const learn = (sim: Sim, village: Record<string, { id: number }>, kind: string, owner: Civ = 'england') => {
  const { building, seconds } = RESEARCH[kind]!;
  sim.issue({ type: 'train', owner, building: village[building]!.id, kind, count: 1 });
  run(sim, seconds * TICKS_PER_SECOND + 2);
};

test('a progress costs money and time, is made once, and opens the next one', () => {
  const { sim, village } = rich();
  expect(sim.progress('england', 'blades')).toBe('open');
  expect(sim.progress('england', 'steel')).toBe('locked');
  sim.issue({ type: 'train', owner: 'england', building: village.barracks.id, kind: 'steel', count: 1 });
  sim.issue({ type: 'train', owner: 'england', building: village.barracks.id, kind: 'blades', count: 1 });
  sim.issue({ type: 'train', owner: 'england', building: village.barracks.id, kind: 'blades', count: 1 });
  run(sim, 2);
  expect(village.barracks.queue).toEqual(['blades']);
  expect(sim.stock.england.food).toBe(5000 - RESEARCH.blades!.cost.food!);
  expect(sim.progress('england', 'blades')).toBe('running');
  run(sim, RESEARCH.blades!.seconds * TICKS_PER_SECOND);
  expect([sim.progress('england', 'blades'), sim.progress('england', 'steel'), sim.progress('france', 'blades')]).toEqual(['done', 'open', 'open']);
  expect(sim.takeEvents().some((e) => e.type === 'advanced' && e.kind === 'blades')).toBe(true);
  expect(sim.age.england).toBe(1);
});

test('blades, mail and arrows make soldiers better, but not citizens', () => {
  const { sim, village } = rich();
  const { infantry, archer, citizen } = FIGHTERS.england;
  for (const kind of ['blades', 'padding', 'fletching', 'broadheads']) learn(sim, village, kind);
  expect(sim.fighter('england', 'infantry').attack).toBe(Math.round((infantry!.attack * (100 + GIVES.melee)) / 100));
  expect(sim.fighter('england', 'infantry').armour.arrow).toBe(infantry!.armour.arrow + GIVES.armour);
  expect(sim.fighter('england', 'archer').range).toBe(archer!.range + GIVES.range);
  expect(sim.fighter('england', 'archer').attack).toBe(Math.round((archer!.attack * (100 + GIVES.arrows)) / 100));
  expect(sim.fighter('england', 'citizen')).toEqual(citizen);
  expect(sim.fighter('france', 'infantry')).toEqual(FIGHTERS.france.infantry);
  learn(sim, village, 'steel');
  expect(sim.fighter('england', 'infantry').attack).toBe(Math.round((infantry!.attack * (100 + 2 * GIVES.melee)) / 100));
  // and it is felt in a fight
  const foe = sim.addUnit('france', 'infantry', at(5), 0)!;
  const man = sim.addUnit('england', 'infantry', at(4.5), 0)!;
  sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: foe.id });
  run(sim, 7);
  expect(FIGHTERS.france.infantry!.health - foe.health).toBe(damageOf(sim.fighter('england', 'infantry'), FIGHTERS.france.infantry!));
});

test('axes make the wood come faster, and carts carry more', () => {
  const gathered = (...kinds: string[]) => {
    const sim = new Sim({ ...empty, deposits: [{ key: 'tree:0', x: at(3), z: 0, r: at(0.3), source: 'wood' }] } as unknown as Terrain);
    sim.techs.england.push(...kinds);
    const man = sim.addUnit('england', 'citizen', at(2), 0)!;
    sim.issue({ type: 'gather', owner: 'england', units: [man.id], deposit: [...sim.deposits.keys()][0]! });
    let most = 0;
    let when = 0;
    for (let i = 0; i < 1200; i++) { sim.tick(); if ((man.load?.amount ?? 0) > most) [most, when] = [man.load!.amount, sim.time]; }
    return { most, when };
  };
  const [plain, axes, carts] = [gathered(), gathered('axes'), gathered('axes', 'carts')];
  expect(plain.most).toBe(CAPACITY.england);
  expect(carts.most).toBe(CAPACITY.england + GIVES.load);
  expect(axes.when).toBeLessThan(plain.when);
  expect(GATHER_MS.england.wood).toBeGreaterThan(0);
});

test('masonry protects buildings, and loopholes make towers shoot harder', () => {
  const loss = (...kinds: string[]) => {
    const { sim, village } = rich();
    sim.techs.england.push(...kinds);
    const ram = sim.addUnit('france', 'ram', at(-8), at(-8))!;
    sim.issue({ type: 'attack', owner: 'france', units: [ram.id], target: village.barracks.id });
    const full = healthOf(village.barracks);
    for (let i = 0; i < 300 && healthOf(village.barracks) === full; i++) sim.tick();
    return full - healthOf(village.barracks);
  };
  expect(loss()).toBeGreaterThan(0);
  expect(loss('masonry')).toBe(Math.floor((loss() * (100 - GIVES.masonry)) / 100));
  const hit = (...kinds: string[]) => {
    const sim = new Sim(empty);
    sim.techs.england.push(...kinds);
    sim.addBuilding('england', 'tower', 0, 0, 0);
    const foe = sim.addUnit('france', 'infantry', at(3), 0)!;
    foe.hold = true;
    for (let i = 0; i < 100 && foe.health === FIGHTERS.france.infantry!.health; i++) sim.tick();
    return FIGHTERS.france.infantry!.health - foe.health;
  };
  const armour = FIGHTERS.france.infantry!.armour.tool;
  expect(hit()).toBe(TOWERS.england.attack - armour);
  expect(hit('masonry', 'loopholes')).toBe(Math.round((TOWERS.england.attack * (100 + GIVES.loopholes)) / 100) - armour);
});

test('every side can make everything it is offered; powder only where there is any', () => {
  for (const civ of ALL_CIVS) for (const [kind, rule] of Object.entries(RESEARCH)) {
    const sim = new Sim(empty);
    if (sim.progress(civ, kind) === 'never') expect((rule.from ?? rule.age ?? 1) > LAST_AGE[civ]).toBe(true);
    else expect(USELESS[civ]).not.toContain(rule.building);
    if (rule.after) expect(RESEARCH[rule.after]).toBeDefined();
  }
  const { sim, village } = rich();
  expect(sim.progress('vikings', 'powder')).toBe('never');
  expect(sim.progress('england', 'powder')).toBe('locked');
  learn(sim, village, 'gunpowder');
  expect(sim.progress('england', 'gunpowder')).toBe('done');
  learn(sim, village, 'powder');
  expect(sim.fighter('england', 'gunner').attack).toBeGreaterThan(FIGHTERS.england.gunner!.attack);
});

test('called off, the money comes back; saved games keep what is known, old ones start without', () => {
  const { sim, village } = rich();
  learn(sim, village, 'axes');
  sim.issue({ type: 'train', owner: 'england', building: village.settlement.id, kind: 'carts', count: 1 });
  run(sim, 2);
  sim.issue({ type: 'untrain', owner: 'england', building: village.settlement.id, kind: 'carts' });
  run(sim, 1);
  expect([sim.progress('england', 'carts'), sim.stock.england.wood]).toEqual(['open', 5000 - (RESEARCH.axes!.cost.wood ?? 0)]);
  const again = Sim.restore(empty, structuredClone(sim.save()));
  expect(again.progress('england', 'axes')).toBe('done');
  expect(again.checksum()).toBe(sim.checksum());
  const { techs: _, ...old } = structuredClone(sim.save());
  expect(Sim.restore(empty, old as SavedSim).progress('england', 'axes')).toBe('open');
});
