import * as THREE from 'three';
import { expect, test } from 'vitest';
import { animalFigure } from './animalFigure';
import { ANIMALS, animalsOf, REGIONS, type Region } from './bestiary';
import { articles, listFor, search } from './guide';
import { KINDS } from './petLife';

test('every animal of the game is in the book, and no region is empty', () => {
  for (const kind of KINDS) expect(ANIMALS, kind).toHaveProperty(kind);
  for (const region of Object.keys(REGIONS) as Region[]) expect(animalsOf(region).length, region).toBeGreaterThan(1);
});

test('every one but the horse has a figure of its own', () => {
  const seen = new Set<string>();
  for (const kind of Object.keys(ANIMALS)) {
    if (kind === 'horse') continue;
    const size = new THREE.Box3().setFromObject(animalFigure(kind)).getSize(new THREE.Vector3());
    expect(Math.min(size.x, size.y, size.z), kind).toBeGreaterThan(0.01);
    seen.add(size.toArray().map((n) => n.toFixed(4)).join());
  }
  expect(seen.size).toBe(Object.keys(ANIMALS).length - 1);
});

test('the overview shows them all by region, and the list stays short', () => {
  const { gallery } = articles().get('animals:all')!;
  expect(gallery!.map(([heading]) => heading)).toEqual(Object.values(REGIONS));
  expect(new Set(gallery!.flatMap(([, ids]) => ids)).size).toBe(Object.keys(ANIMALS).length);
  expect(listFor('swiss').Tiere).toHaveLength(1 + Object.keys(REGIONS).length);
  expect(search('erdmannchen', 'swiss')[0]!.id).toBe('animal:meerkat');
});
