import { expect, test } from 'vitest';
import { startUnits, terrainFor, villagePlacements, CIVS } from '../layout';
import { Opponent } from '../sim/opponent';
import { SCALE } from '../sim/rules';
import { Sim } from '../sim/sim';
import { isClean } from './clean';

test('a real game gets through', () => {
  const terrain = terrainFor({ trees: ['oak_1'], bush: true, ores: ['gold', 'stone'] });
  const sim = new Sim(terrain);
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  sim.keep('cow', 0, 0);
  const players = CIVS.map((civ) => new Opponent(civ, 'normal'));
  for (let i = 0; i < 1500; i++) { for (const p of players) p.think(sim); sim.tick(); }
  expect(isClean(JSON.parse(JSON.stringify({ terrain, game: { sim: sim.save(), season: 'summer', water: 'lakes', look: 'own', daily: '2026-12-26' } })))).toBe(true);
}, 600_000);

test('nothing that could become part of the page', () => {
  for (const odd of ['<img src=x onerror=alert(1)>', '"', "'", '`', '&lt;', 'a\\b', 'x'.repeat(600_000)]) {
    expect(isClean({ sim: { stock: { england: { food: odd } } } }), odd.slice(0, 40)).toBe(false);
    expect(isClean({ [odd]: 1 }), odd).toBe(false);
    expect(isClean([[odd]]), odd).toBe(false);
  }
  for (const key of ['__proto__', 'constructor', 'prototype']) expect(isClean(JSON.parse(`{"a":{"${key}":{}}}`)), key).toBe(false);
  expect(isClean({ a: Infinity })).toBe(false);
  expect(isClean(JSON.parse('['.repeat(200) + ']'.repeat(200)))).toBe(false);
});
