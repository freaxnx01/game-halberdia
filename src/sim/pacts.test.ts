import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { PATIENCE, TRADE, TRUCE } from './pacts';
import { SCALE, type Civ } from './rules';
import { Sim, type SimEvent } from './sim';

const terrain = { halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, ticks: number) => { const events: SimEvent[] = []; for (let i = 0; i < ticks; i++) { sim.tick(); events.push(...sim.takeEvents()); } return events; };
/** A village centre each, so that nobody counts as beaten. */
function newSim(...civs: Civ[]): Sim {
  const sim = new Sim(terrain);
  civs.forEach((civ, i) => sim.addBuilding(civ, 'town_center', (-24 + i * 16) * SCALE, 24 * SCALE, 0));
  return sim;
}
const agree = (sim: Sim, a: Civ, b: Civ, kind: 'truce' | 'alliance') => {
  sim.issue({ type: 'treaty', owner: a, to: b, kind });
  sim.issue({ type: 'treaty', owner: b, to: a, kind });
};

test('a truce needs both sides; then nobody fights any more', () => {
  const sim = newSim('england', 'france');
  const [a, b] = [sim.addUnit('england', 'infantry', 0, 0), sim.addUnit('france', 'infantry', 2 * SCALE, 0)];
  sim.issue({ type: 'treaty', owner: 'england', to: 'france', kind: 'truce' });
  expect(run(sim, 1).filter((e) => e.type === 'offered')).toEqual([{ type: 'offered', owner: 'france', from: 'england', kind: 'truce' }]);
  expect(sim.hostile('england', 'france')).toBe(true);
  run(sim, 40);
  expect(a.health + b.health).toBeLessThan(2 * a.health + 1);
  sim.issue({ type: 'treaty', owner: 'france', to: 'england', kind: 'truce' });
  expect(run(sim, 1).some((e) => e.type === 'pact' && e.kind === 'truce')).toBe(true);
  run(sim, 5);
  const health = [a.health, b.health];
  run(sim, 100);
  expect([a.health, b.health]).toEqual(health);
  // and an order to attack is refused
  sim.issue({ type: 'attack', owner: 'england', units: [a.id], target: b.id });
  expect(run(sim, 2)).toContainEqual({ type: 'refused', owner: 'england', reason: 'pact' });
  expect(a.foe).toBeNull();
});

test('a truce ends by itself, then the war goes on', () => {
  const sim = newSim('england', 'france');
  agree(sim, 'england', 'france', 'truce');
  run(sim, TRUCE - 5);
  expect(sim.hostile('england', 'france')).toBe(false);
  expect(run(sim, 10).some((e) => e.type === 'pact' && e.kind === 'war' && e.over)).toBe(true);
  expect(sim.hostile('england', 'france')).toBe(true);
});

test('an offer that nobody answers is forgotten, and one can be turned down', () => {
  const sim = newSim('england', 'france');
  sim.issue({ type: 'treaty', owner: 'england', to: 'france', kind: 'truce' });
  run(sim, PATIENCE + 2);
  expect(sim.pacts.offers).toEqual([]);
  sim.issue({ type: 'treaty', owner: 'england', to: 'france', kind: 'truce' });
  run(sim, 1);
  sim.issue({ type: 'decline', owner: 'france', to: 'england', reason: 'stronger' });
  expect(run(sim, 1)).toContainEqual({ type: 'declined', owner: 'england', from: 'france', kind: 'truce', reason: 'stronger' });
  expect(sim.pacts.offers).toEqual([]);
});

test('allies see what the other sees and go through his gates, until one breaks the alliance', () => {
  const sim = newSim('england', 'france', 'swiss');
  // a ring of walls with a gate around the French soldier
  for (let i = -4; i <= 4; i++) for (const [x, z] of [[i, -4], [i, 4], [-4, i], [4, i]] as const) {
    if (Math.abs(i) === 4 && Math.abs(x) === 4 && Math.abs(z) === 4 && x === i && z === i) continue;
    if (x === -4 && Math.abs(z) <= 1) continue;
    sim.addBuilding('france', 'wall', x * SCALE, z * SCALE, 0);
  }
  sim.addBuilding('france', 'gate', -4 * SCALE, 0, 0);
  sim.addUnit('france', 'citizen', 0, 0);
  const guest = sim.addUnit('england', 'infantry', -12 * SCALE, 0);
  const inside = { x: 2 * SCALE, z: 2 * SCALE, halfX: 0, halfZ: 0 };
  run(sim, 12);
  expect(sim.sight.england.sees(0, 0)).toBe(false);
  agree(sim, 'england', 'france', 'alliance');
  run(sim, 12);
  expect(sim.sight.england.sees(0, 0)).toBe(true);
  expect(sim.sight.swiss.sees(0, 0)).toBe(false);
  sim.issue({ type: 'move', owner: 'england', units: [guest.id], targets: [[inside.x, inside.z]] });
  run(sim, 300);
  expect(Math.hypot(guest.x - inside.x, guest.z - inside.z)).toBeLessThan(SCALE);
  sim.issue({ type: 'treaty', owner: 'england', to: 'france', kind: 'war' });
  run(sim, 12);
  expect(sim.hostile('england', 'france')).toBe(true);
  expect(sim.pacts.broken('england', 'france')).toBe(1);
});

test('towers leave friends alone', () => {
  const sim = newSim('england', 'france');
  agree(sim, 'england', 'france', 'truce');
  run(sim, 1);
  sim.addBuilding('france', 'tower', 0, 0, 0);
  const guest = sim.addUnit('england', 'infantry', 2 * SCALE, 0);
  const { health } = guest;
  run(sim, 100);
  expect(guest.health).toBe(health);
});

test('tribute goes from one store to the other, as long as there is enough', () => {
  const sim = newSim('england', 'france');
  const [mine, theirs] = [sim.stock.england.food, sim.stock.france.food];
  sim.issue({ type: 'tribute', owner: 'england', to: 'france', resource: 'food', amount: 100 });
  expect(run(sim, 1)).toContainEqual({ type: 'gift', owner: 'france', from: 'england', resource: 'food', amount: 100 });
  expect([sim.stock.england.food, sim.stock.france.food]).toEqual([mine - 100, theirs + 100]);
  for (const amount of [1e6, -50, 0, NaN]) sim.issue({ type: 'tribute', owner: 'england', to: 'france', resource: 'food', amount });
  run(sim, 1);
  expect([sim.stock.england.food, sim.stock.france.food]).toEqual([mine - 100, theirs + 100]);
  expect(sim.pacts.gifts('england', 'france')).toBe(100);
});

test('pacts are part of a saved game; games from before have none', () => {
  const sim = newSim('england', 'france');
  expect(sim.save()).not.toHaveProperty('pacts');
  agree(sim, 'england', 'france', 'alliance');
  sim.issue({ type: 'tribute', owner: 'england', to: 'france', resource: 'gold', amount: 50 });
  run(sim, 3);
  const again = Sim.restore(terrain, JSON.parse(JSON.stringify(sim.save())));
  expect(again.pacts.relation('france', 'england')).toBe('alliance');
  expect(again.pacts.gifts('england', 'france')).toBe(50);
  run(sim, 50); run(again, 50);
  expect(again.checksum()).toBe(sim.checksum());
});

const answer = (sim: Sim, player: Opponent, kind: 'truce' | 'alliance') => {
  sim.issue({ type: 'treaty', owner: 'england', to: player.owner, kind });
  const events: SimEvent[] = [];
  for (let i = 0; i < 60; i++) { player.think(sim); sim.tick(); events.push(...sim.takeEvents()); }
  return events.find((e) => e.type === 'declined' || e.type === 'pact');
};

test('the computer wants gifts, or respects who is stronger', () => {
  const sim = newSim('england', 'france');
  const player = new Opponent('france', 'normal');
  expect(answer(sim, player, 'truce')).toMatchObject({ type: 'declined', reason: 'cold' });
  for (let i = 0; i < 4; i++) sim.issue({ type: 'tribute', owner: 'england', to: 'france', resource: 'food', amount: 50 });
  expect(answer(sim, player, 'truce')).toMatchObject({ type: 'pact', kind: 'truce' });

  const other = newSim('england', 'france');
  for (let i = 0; i < 8; i++) other.addUnit('england', 'infantry', (-24 + i) * SCALE, 20 * SCALE);
  expect(answer(other, new Opponent('france', 'normal'), 'truce')).toMatchObject({ type: 'pact', kind: 'truce' });

  const weak = newSim('england', 'france');
  for (let i = 0; i < 8; i++) weak.addUnit('france', 'infantry', (-8 + i) * SCALE, 20 * SCALE);
  expect(answer(weak, new Opponent('france', 'normal'), 'truce')).toMatchObject({ type: 'declined', reason: 'stronger' });
});

test('it only makes an alliance against a common enemy, and does not forget a broken word', () => {
  const two = newSim('england', 'france');
  for (let i = 0; i < 4; i++) two.issue({ type: 'tribute', owner: 'england', to: 'france', resource: 'food', amount: 100 });
  expect(answer(two, new Opponent('france', 'normal'), 'alliance')).toMatchObject({ type: 'declined', reason: 'alone' });

  const sim = newSim('england', 'france', 'swiss');
  const player = new Opponent('france', 'normal');
  for (let i = 0; i < 4; i++) sim.issue({ type: 'tribute', owner: 'england', to: 'france', resource: 'food', amount: 100 });
  expect(answer(sim, player, 'alliance')).toMatchObject({ type: 'pact', kind: 'alliance' });
  sim.issue({ type: 'treaty', owner: 'england', to: 'france', kind: 'war' });
  run(sim, 1);
  expect(answer(sim, player, 'truce')).toMatchObject({ type: 'declined', reason: 'grudge' });
});

test('who does not fight each other can trade, allies on better terms', () => {
  const sim = newSim('england', 'france');
  Object.assign(sim.stock.england, { food: 500, gold: 0 });
  Object.assign(sim.stock.france, { food: 0, gold: 500 });
  const swap = () => { sim.issue({ type: 'trade', owner: 'england', to: 'france', give: 'food', take: 'gold' }); return run(sim, 1); };
  expect(swap()).toContainEqual({ type: 'refused', owner: 'england', reason: 'trade' });
  expect(sim.stock.england.food).toBe(500);
  agree(sim, 'england', 'france', 'truce');
  run(sim, 1);
  expect(swap()).toContainEqual({ type: 'traded', owner: 'france', from: 'england', give: 'food', take: 'gold', got: TRADE.truce });
  expect([sim.stock.england.food, sim.stock.england.gold, sim.stock.france.food, sim.stock.france.gold]).toEqual([400, TRADE.truce, 100, 500 - TRADE.truce]);
  agree(sim, 'england', 'france', 'alliance');
  run(sim, 1);
  swap();
  expect(sim.stock.england.gold).toBe(TRADE.truce + TRADE.alliance);
  expect(sim.pacts.gifts('england', 'france')).toBeGreaterThan(0); // good business makes friends
});

test('nobody trades away his last supplies, and nothing for the same', () => {
  const sim = newSim('england', 'france');
  Object.assign(sim.stock.england, { food: 150 });
  Object.assign(sim.stock.france, { gold: TRADE.keep + 10 });
  agree(sim, 'england', 'france', 'alliance');
  run(sim, 1);
  const swap = (give: 'food' | 'gold', take: 'food' | 'gold') => { sim.issue({ type: 'trade', owner: 'england', to: 'france', give, take }); return run(sim, 1).filter((e) => e.type === 'refused').map((e) => e.type === 'refused' && e.reason); };
  expect(swap('food', 'gold')).toEqual(['short']);
  sim.stock.france.gold = 1000;
  sim.stock.england.food = 50;
  expect(swap('food', 'gold')).toEqual(['resources']);
  sim.stock.england.food = 500;
  expect(swap('food', 'food')).toEqual([]);
  expect(sim.stock.england.food).toBe(500);
});

test('an allied computer comes to help when the village is attacked, and goes home afterwards', () => {
  const play = (kind: 'truce' | 'alliance') => {
    const sim = newSim('england', 'france', 'swiss');
    const men = Array.from({ length: 9 }, (_, i) => sim.addUnit('france', 'infantry', (-8 + (i % 3)) * SCALE, (18 + Math.floor(i / 3)) * SCALE)!);
    const foes = Array.from({ length: 4 }, (_, i) => sim.addUnit('swiss', 'infantry', (-24 + i) * SCALE, 20 * SCALE)!);
    for (const f of foes) f.health = 60;
    agree(sim, 'england', 'france', kind);
    const player = new Opponent('france', 'normal', () => true);
    let near = 0;
    const events: SimEvent[] = [];
    for (let i = 0; i < 900; i++) {
      player.think(sim);
      events.push(...run(sim, 1));
      near = Math.max(near, men.filter((m) => m.x < -16 * SCALE).length);
      if (i === 100) expect(Opponent.restore('france', JSON.parse(JSON.stringify(player.save()))).save()).toEqual(player.save());
    }
    return { near, home: men.filter((m) => sim.units.has(m.id) && m.x > -14 * SCALE).length, told: events.filter((e) => e.type === 'aid') };
  };
  const { near, home, told } = play('alliance');
  expect(near).toBeGreaterThanOrEqual(4);
  expect(home).toBeGreaterThanOrEqual(6);
  expect(told).toEqual([{ type: 'aid', owner: 'england', from: 'france' }]);
  expect(play('truce')).toMatchObject({ near: 0, told: [] });
});

/** The player calls to a place in the middle of nowhere; `foes` stand there. */
function called(kind: 'truce' | 'alliance', men: number, foes: number) {
  const sim = newSim('england', 'france', 'swiss');
  const troops = Array.from({ length: men }, (_, i) => sim.addUnit('france', 'infantry', (-2 + (i % 3)) * SCALE, (18 + Math.floor(i / 3)) * SCALE)!);
  const enemies = Array.from({ length: foes }, (_, i) => sim.addUnit('swiss', 'infantry', (i - 1) * SCALE, 0)!);
  for (const f of enemies) f.health = 60;
  agree(sim, 'england', 'france', kind);
  const player = new Opponent('france', 'normal', () => true);
  let near = 0;
  const events: SimEvent[] = [];
  sim.issue({ type: 'signal', owner: 'england', x: 0, z: 0 });
  for (let i = 0; i < 1500; i++) {
    player.think(sim);
    events.push(...run(sim, 1));
    near = Math.max(near, troops.filter((m) => Math.abs(m.x) < 5 * SCALE && Math.abs(m.z) < 5 * SCALE).length);
    if (i === 60) expect(Opponent.restore('france', JSON.parse(JSON.stringify(player.save()))).save()).toEqual(player.save());
  }
  return { near, left: enemies.filter((f) => sim.units.has(f.id)).length, home: troops.filter((m) => m.z > 10 * SCALE).length, told: events.filter((e) => e.type === 'aid') };
}

test('an allied computer comes to the place of a signal, fights there and goes home again', () => {
  const { near, left, home, told } = called('alliance', 9, 3);
  expect(near).toBeGreaterThanOrEqual(4);
  expect(left).toBe(0);
  expect(home).toBeGreaterThanOrEqual(5);
  expect(told).toEqual([{ type: 'aid', owner: 'england', from: 'france' }]);
  expect(called('alliance', 9, 0).near).toBeGreaterThanOrEqual(4);
});

test('without an alliance nobody comes, and without soldiers it says so', () => {
  expect(called('truce', 9, 0)).toMatchObject({ near: 0, told: [] });
  expect(called('alliance', 2, 0)).toMatchObject({ near: 0, told: [{ type: 'aid', owner: 'england', from: 'france', sorry: true }] });
});

test('signals cannot follow each other at once, and a saved game keeps them', () => {
  const sim = newSim('england', 'france');
  const send = () => { sim.issue({ type: 'signal', owner: 'england', x: SCALE, z: 0 }); return run(sim, 1).filter((e) => e.type === 'signal').length; };
  expect([send(), send()]).toEqual([1, 0]);
  expect(Sim.restore(terrain, structuredClone(sim.save())).signals).toEqual(sim.signals);
  run(sim, 60);
  expect(send()).toBe(1);
  run(sim, 400);
  expect(sim.signals).toEqual([]);
});
