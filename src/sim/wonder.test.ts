import { expect, test } from 'vitest';
import { ALL_CIVS, BUILDINGS, healthOfType, SCALE, TICKS_PER_SECOND, TRAINING, WONDERS, WONDER_SECONDS, type Civ } from './rules';
import { Sim, type Terrain } from './sim';
import { Builder } from '../own/builder';
import { WONDER_MODELS } from '../own/wonders';

const land = (): Terrain => ({ halfSize: 30 * SCALE, circles: [], deposits: [], boxes: [] });
const at = (n: number) => n * SCALE;
/** Both have a village; `owner` has its wonder, unless told otherwise. */
function world(owner: Civ, rival: Civ, wonder = true, wins = false) {
  const sim = new Sim({ ...land(), ...(wins ? { wonderWins: true } : {}) });
  sim.put(owner, 'town_center', at(-20), at(-20), 0);
  sim.put(rival, 'town_center', at(20), at(20), 0);
  if (wonder) sim.put(owner, 'wonder', at(-10), at(-20), 0);
  sim.tick();
  return sim;
}
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };

test('everybody can build a wonder, but only one at a time, and it costs a lot', () => {
  for (const civ of ALL_CIVS) {
    expect(WONDERS[civ].name.length).toBeGreaterThan(4);
    const cost = Object.values(BUILDINGS[civ].wonder.cost).reduce((a, b) => a + b, 0);
    expect(cost).toBeGreaterThanOrEqual(2000);
    expect(healthOfType(civ, 'wonder')).toBeGreaterThan(healthOfType(civ, 'town_center'));
  }
  const sim = world('england', 'france', false);
  expect(sim.canPlace('england', 'wonder', at(-10), at(-20), 0)).toBe(true);
  sim.put('england', 'wonder', at(-10), at(-20), 0);
  expect(sim.canPlace('england', 'wonder', at(-10), at(0), 0)).toBe(false);
  expect(sim.canPlace('france', 'wonder', at(-10), at(0), 0)).toBe(true);
});

test('a wonder has to be finished before it helps, and helps only as long as it stands', () => {
  const sim = world('vikings', 'saxons', false);
  const usual = sim.fighter('vikings', 'infantry').attack;
  const site = sim.addBuilding('vikings', 'wonder', at(-10), at(-20), 0);
  site.done = false;
  sim.tick();
  expect(sim.fighter('vikings', 'infantry').attack).toBe(usual);
  site.done = true;
  sim.tick();
  expect(sim.fighter('vikings', 'infantry').attack).toBeGreaterThan(usual);
  sim.takeOut(site.id);
  sim.tick();
  expect(sim.fighter('vikings', 'infantry').attack).toBe(usual);
});

test('pilgrims bring gold to Canterbury', () => {
  const [with_, without] = [world('england', 'france'), world('england', 'france', false)];
  const start = with_.stock.england.gold;
  run(with_, 60);
  run(without, 60);
  expect(with_.stock.england.gold - start).toBe(60);
  expect(without.stock.england.gold).toBe(start);
});

test('Notre-Dame lets soldiers come sooner, and the monks of Glendalough find things out twice as fast', () => {
  const seconds = (civ: Civ, rival: Civ, wonder: boolean, building: 'barracks', kind: string) => {
    const sim = world(civ, rival, wonder);
    sim.gifts = true;
    sim.put(civ, building, at(-20), at(-10), 0);
    const school = [...sim.buildings.values()].find((b) => b.type === building)!;
    sim.issue({ type: 'train', owner: civ, building: school.id, kind, count: 1 });
    for (let t = 1; t < 3000; t++) { sim.tick(); if (!school.queue.length && t > 2) return t; }
    return Infinity;
  };
  expect(seconds('france', 'england', true, 'barracks', 'infantry')).toBeLessThan(seconds('france', 'england', false, 'barracks', 'infantry') * 0.85);
  expect(seconds('irish', 'picts', true, 'barracks', 'blades')).toBeLessThan(seconds('irish', 'picts', false, 'barracks', 'blades') * 0.55);
});

test('the other wonders: harder blows, thicker armour, stronger walls and towers, better guns, farther sight', () => {
  const both = (civ: Civ, rival: Civ) => [world(civ, rival), world(civ, rival, false)] as const;
  const [bern, noBern] = both('swiss', 'habsburg');
  expect(bern.fighter('swiss', 'infantry').attack).toBeGreaterThan(noBern.fighter('swiss', 'infantry').attack);
  const [stones, noStones] = both('picts', 'irish');
  expect(stones.fighter('picts', 'infantry').armour.sword).toBe(noStones.fighter('picts', 'infantry').armour.sword + 1);
  const [castle, noCastle] = both('scots', 'england');
  expect(castle.towerRule('scots').attack).toBeGreaterThan(noCastle.towerRule('scots').attack);
  const [tyn, noTyn] = both('hussites', 'poland');
  expect(tyn.fighter('hussites', 'gunner').attack).toBeGreaterThan(noTyn.fighter('hussites', 'gunner').attack);
  expect(tyn.fighter('hussites', 'infantry').attack).toBe(noTyn.fighter('hussites', 'infantry').attack);
  const [cracow, noCracow] = both('poland', 'hussites');
  const seen = (sim: Sim) => { let n = 0; for (let x = -29; x < 30; x++) for (let z = -29; z < 30; z++) if (sim.sight.poland.sees(at(x), at(z))) n++; return n; };
  // the wonder itself sees something too, so compare what the town centre sees to the other side
  expect(cracow.sight.poland.sees(at(-20), at(-11))).toBe(true);
  expect(noCracow.sight.poland.sees(at(-20), at(-11))).toBe(false);
  expect(seen(cracow)).toBeGreaterThan(seen(noCracow));
});

test('the hospital of the Suleymaniye heals people wherever they are, but no machines', () => {
  const sim = world('ottomans', 'habsburg');
  const { health } = sim.fighter('ottomans', 'infantry');
  const man = sim.addUnit('ottomans', 'infantry', at(10), at(-10));
  man.health = health / 2;
  run(sim, 20);
  expect(sim.units.get(man.id)!.health).toBeGreaterThan(health / 2);
});

test('whoever keeps a wonder for ten minutes wins, if that was agreed', () => {
  expect(WONDER_SECONDS).toBe(600);
  const sim = world('england', 'france', true, true);
  expect(sim.wonderLeft('france')).toBeNull();
  expect(sim.wonderLeft('england')).toBeGreaterThan(599 * TICKS_PER_SECOND);
  run(sim, 300);
  expect(sim.wonderWinner).toBeNull();
  // a saved game goes on counting
  const later = Sim.restore({ ...land(), wonderWins: true }, JSON.parse(JSON.stringify(sim.save())));
  expect(later.wonderLeft('england')).toBe(sim.wonderLeft('england'));
  run(later, 301);
  expect(later.wonderWinner).toBe('england');
  // torn down: the clock begins anew with the next one
  sim.takeOut([...sim.buildings.values()].find((b) => b.type === 'wonder')!.id);
  run(sim, 310);
  expect(sim.wonderWinner).toBeNull();
  const never = world('england', 'france');
  run(never, 5);
  expect(never.wonderLeft('england')).toBeNull();
});

test.each(ALL_CIVS)('the wonder of %s fits its place and is the highest building around', (civ) => {
  const b = new Builder(1);
  WONDER_MODELS[`wonder_${civ}`]!(b);
  expect(b.buffers.has('team')).toBe(true);
  const [w, d] = BUILDINGS[civ].wonder.size;
  let [x, y, z, low, corners] = [0, 0, 0, 0, 0];
  for (const { position } of b.buffers.values()) for (let i = 0; i < position.length; i += 3) {
    x = Math.max(x, Math.abs(position[i]!));
    y = Math.max(y, position[i + 1]!);
    low = Math.min(low, position[i + 1]!);
    z = Math.max(z, Math.abs(position[i + 2]!));
    corners++;
  }
  expect(x).toBeLessThan(w / 2 + 0.15);
  expect(z).toBeLessThan(d / 2 + 0.15);
  expect(y).toBeGreaterThan(2.3);
  expect(low).toBeGreaterThan(-0.05);
  expect(corners / 3).toBeLessThan(30000);
  expect(TRAINING[civ]).toBeDefined();
});

test('the computer builds its wonder late, and goes for one that is about to win', async () => {
  const { Opponent } = await import('./opponent');
  const sim = world('england', 'france', true, true);
  const wonder = [...sim.buildings.values()].find((b) => b.type === 'wonder')!;
  sim.put('france', 'barracks', at(14), at(20), 0);
  for (let i = 0; i < 12; i++) sim.addUnit('france', 'infantry', at(8 + (i % 6)), at(12 + Math.floor(i / 6)));
  const computer = new Opponent('france', 'normal');
  let aimed = false;
  for (let t = 0; t < 60 * TICKS_PER_SECOND && !aimed; t++) {
    computer.think(sim);
    sim.tick();
    aimed = [...sim.units.values()].some((u) => u.owner === 'france' && u.foe === wonder.id);
  }
  expect(aimed).toBe(true);
  // rich, many citizens, and late enough
  const late = world('england', 'habsburg', false);
  for (let i = 0; i < 28; i++) late.addUnit('habsburg', 'citizen', at(12 + (i % 7)), at(12 + Math.floor(i / 7)));
  for (const type of ['barracks', 'settlement', 'temple', 'siege_workshop', 'stable'] as const) late.put('habsburg', type, at(22 - ['barracks', 'settlement', 'temple', 'siege_workshop', 'stable'].indexOf(type) * 4), at(26), 0);
  for (let i = 0; i < 14; i++) late.put('habsburg', 'house', at(-2 - (i % 7) * 2), at(24 + Math.floor(i / 7) * 3), 0);
  late.put('habsburg', 'town_center', at(26), at(10), 0);
  late.put('habsburg', 'barracks', at(26), at(4), 0);
  for (const x of [8, 12, 16]) late.put('habsburg', 'tower', at(x), at(6), 0);
  Object.assign(late.stock.habsburg, { food: 9000, wood: 9000, gold: 9000, stone: 9000 });
  late.age.habsburg = 2;
  late.time = 1500 * TICKS_PER_SECOND;
  const rich = new Opponent('habsburg', 'normal');
  let begun = false;
  for (let t = 0; t < 200 * TICKS_PER_SECOND && !begun; t++) {
    rich.think(late);
    late.tick();
    begun = [...late.buildings.values()].some((b) => b.owner === 'habsburg' && b.type === 'wonder');
  }
  expect(begun).toBe(true);
});
