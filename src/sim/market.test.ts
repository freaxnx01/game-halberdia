import { expect, test } from 'vitest';
import { MARKET, SCALE, TICKS_PER_SECOND, type Civ, type Resource } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land: Terrain = { halfSize: at(20), circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
function start(owner: Civ = 'england') {
  const sim = new Sim(land);
  const market = sim.addBuilding(owner, 'market', 0, 0, 0);
  Object.assign(sim.stock.england, { food: 1000, wood: 1000, gold: 1000, stone: 1000 });
  const deal = (what: 'buy' | 'sell', resource: Resource) => { sim.issue({ type: 'market', owner: 'england', deal: what, resource }); sim.tick(); };
  return { sim, market, deal };
}

test('buying costs more gold than selling brings', () => {
  const { sim, deal } = start();
  const { buy, sell } = sim.pricesOf('england', 'wood');
  expect(buy).toBeGreaterThan(sell);
  deal('buy', 'wood');
  expect(sim.stock.england).toEqual({ food: 1000, wood: 1000 + MARKET.lot, gold: 1000 - buy, stone: 1000 });
  deal('sell', 'food');
  expect(sim.stock.england.gold).toBe(1000 - buy + sell);
});

test('what everybody buys gets dearer, what is sold cheaper, and nobody gets rich by going to and fro', () => {
  const { sim, deal } = start();
  const before = sim.pricesOf('england', 'stone').buy;
  for (let i = 0; i < 5; i++) deal('buy', 'stone');
  expect(sim.pricesOf('england', 'stone').buy).toBeGreaterThan(before);
  expect(sim.pricesOf('england', 'food').buy).toBe(before);
  expect(sim.pricesOf('france', 'stone').buy).toBe(before);
  for (let i = 0; i < 5; i++) deal('sell', 'stone');
  expect(sim.stock.england.stone).toBe(1000);
  expect(sim.stock.england.gold).toBeLessThan(1000);
  sim.stock.england.food = 100000;
  for (let i = 0; i < 200; i++) deal('sell', 'food');
  expect(sim.pricesOf('england', 'food').sell).toBeGreaterThan(0);
});

test('prices calm down again, also after loading', () => {
  const { sim, deal } = start();
  const before = sim.pricesOf('england', 'stone').buy;
  for (let i = 0; i < 3; i++) deal('buy', 'stone');
  const loaded = Sim.restore(land, structuredClone(sim.save()));
  expect(loaded.pricesOf('england', 'stone')).toEqual(sim.pricesOf('england', 'stone'));
  for (const s of [sim, loaded]) run(s, (3 * MARKET.step + 1) * MARKET.calm);
  expect([sim, loaded].map((s) => s.pricesOf('england', 'stone').buy)).toEqual([before, before]);
  expect(loaded.checksum()).toBe(sim.checksum());
});

test('it needs a finished market of the own side, the money, and no gold for gold', () => {
  const none = start('france');
  none.deal('buy', 'wood');
  expect(none.sim.stock.england.wood).toBe(1000);
  expect(none.sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'market' });
  const { sim, market, deal } = start();
  deal('buy', 'gold');
  expect(sim.stock.england.gold).toBe(1000);
  sim.stock.england.gold = 10;
  deal('buy', 'wood');
  sim.stock.england.wood = MARKET.lot - 1;
  deal('sell', 'wood');
  expect(sim.stock.england).toMatchObject({ gold: 10, wood: MARKET.lot - 1 });
  Object.assign(market, { done: false, work: 0 });
  deal('sell', 'food');
  expect(sim.stock.england.food).toBe(1000);
});
