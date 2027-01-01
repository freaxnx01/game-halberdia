import { expect, test } from 'vitest';
import { adornVillage, creativeName, itemsOf, PAGES, plantAt, unitsOf, type Offer, type Page } from './creative';
import { DECORATION, terrainFor, villagePlacements } from './layout';
import { BUILDINGS, type BuildingType } from './sim/rules';
import { Sim } from './sim/sim';

const content = { trees: ['oak_1'], bush: true, ores: ['gold', 'stone'], decoration: ['well', 'haystack', 'woodpile', 'fence', 'christmas_tree'] };
const offer: Offer = { buildings: Object.keys(BUILDINGS.england) as BuildingType[], units: unitsOf('england'), trees: ['oak_1'], water: true, winter: true };
const all = (o: Offer) => (Object.keys(PAGES) as Page[]).flatMap((page) => itemsOf(page, o));

test('every building and unit is on exactly one page', () => {
  const items = all(offer);
  expect(new Set(items).size).toBe(items.length);
  for (const key of [...offer.buildings, ...offer.units]) expect(items).toContain(key);
});

test('no boats without water, a snowman only in winter and flowers only in summer', () => {
  for (const key of ['dock', 'fishing_boat', 'fish']) expect(all({ ...offer, water: false })).not.toContain(key);
  expect(all(offer)).toContain('snowman');
  expect(all(offer)).not.toContain('flowers');
  expect(all({ ...offer, winter: false })).toContain('flowers');
});

test('plants and ornaments have names', () => {
  for (const key of [...itemsOf('nature', offer), ...Object.keys(DECORATION), 'birch_3', 'tree_round', 'tree_2']) expect(creativeName(key)).toBeTruthy();
  expect(creativeName('house')).toBeNull();
});

test('only one village stands there, and all its small things can be taken away', () => {
  const sim = new Sim(terrainFor(content, []));
  adornVillage(sim, 'england', content.decoration);
  const wanted = villagePlacements('england').filter((p) => content.decoration.includes(p.name));
  expect(wanted.length).toBeGreaterThan(5);
  expect(sim.ornaments.size).toBe(wanted.length);
});

test('one can plant a wood', () => {
  const sim = new Sim(terrainFor(content, []));
  const before = sim.deposits.size;
  for (let i = 0; i < 6; i++) expect(plantAt(sim, 'oak_1', { x: i * 0.6 - 2, z: 0 })).not.toBeNull();
  expect(sim.deposits.size).toBe(before + 6);
});
