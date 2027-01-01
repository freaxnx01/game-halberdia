import * as THREE from 'three';
import { expect, test } from 'vitest';
import { itemsOf } from './creative';
import { terrainFor, VILLAGES, villagePlacements } from './layout';
import { birdHomes, CLIMB, FRIGHT, KINDS, fennecHomes, meerkatHomes, Pet, petHomes, PETS, wildHomes, type PetKind } from './petLife';
import { burrow, howls, lookAround, petFigure, pounce, seat, shapeOfPet } from './pets';
import { seededRandom } from './random';
import { SCALE, BUILDINGS } from './sim/rules';
import { Sim } from './sim/sim';

const content = { trees: ['oak_1'], bush: true, ores: ['gold', 'stone'], decoration: ['well', 'haystack', 'woodpile', 'fence'] };
const live = (pet: Pet, seconds: number, open: (x: number, z: number) => boolean, people: { x: number; z: number }[] = [], each = () => {}, wet?: (x: number, z: number) => boolean) => {
  for (let i = 0; i < seconds * 20; i++) { pet.live(0.05, open, people, undefined, undefined, wet); each(); }
};

test('they walk about, but stay near home and out of the houses', () => {
  for (const kind of KINDS) {
    const pet = new Pet(kind, 0, 0, seededRandom(5));
    const open = (x: number) => x < 0.4;
    let far = 0;
    live(pet, 120, open, [], () => {
      expect(open(pet.x)).toBe(true);
      far = Math.max(far, Math.hypot(pet.x, pet.z));
    });
    expect(far).toBeGreaterThan(0.3);
    expect(far).toBeLessThanOrEqual(PETS[kind].roam + 0.01);
  }
});

test('hens run from people, a dog does not', () => {
  const nearest = (kind: PetKind) => {
    const pet = new Pet(kind, 0, 0, seededRandom(5));
    live(pet, 3, () => true, [{ x: 0.15, z: 0 }]);
    return Math.hypot(pet.x - 0.15, pet.z);
  };
  expect(nearest('hen')).toBeGreaterThan(0.45);
  expect(nearest('dog')).toBeLessThan(1.2);
});

test('a hare runs from afar, faster than anybody, and doubles back', () => {
  const hare = new Pet('hare', 0, 0, seededRandom(5));
  const turns: number[] = [];
  let goal = hare.goal;
  live(hare, 1.2, () => true, [{ x: 1, z: 0 }], () => {
    if (hare.goal && hare.goal !== goal && hare.running) turns.push(Math.sign(Math.atan2(hare.goal.z - hare.z, -(hare.goal.x - hare.x))));
    goal = hare.goal;
  });
  expect(turns.length).toBeGreaterThanOrEqual(1);
  expect(Math.hypot(hare.x - 1, hare.z)).toBeGreaterThan(1.2);
  for (const kind of KINDS) if (kind !== 'hare') expect(PETS.hare.run).toBeGreaterThan(PETS[kind].run);
  // chased on, it goes to the other side each time
  const chased = new Pet('hare', 0, 0, seededRandom(5));
  const headings: number[] = [];
  let last = chased.goal;
  for (let i = 0; i < 40; i++) {
    chased.live(0.05, () => true, [{ x: chased.x + 0.5, z: chased.z }]);
    if (chased.goal && chased.goal !== last) headings.push(Math.sign(chased.goal.z - chased.z));
    last = chased.goal;
  }
  expect(new Set(headings).size).toBe(2);
});

test('whoever is built over walks out again', () => {
  const pet = new Pet('cow', 0, 0, seededRandom(5));
  const open = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) > 1;
  live(pet, 30, open);
  expect(open(pet.x, pet.z)).toBe(true);
});

test('every village has its animals, all on open ground', () => {
  const sim = new Sim(terrainFor(content));
  for (const { type, x, z, turns } of villagePlacements('england')) if (type && BUILDINGS.england[type]) sim.addBuilding('england', type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
  const homes = petHomes('england', (x, z) => sim.isMeadow(x, z));
  // the sheep belong to the map, one can eat them, the birds to the water, squirrels to trees and wolves to the winter
  expect(new Set(homes.map((h) => h.kind))).toEqual(new Set(KINDS.filter((k) => !['sheep', 'duck', 'stork', 'squirrel', 'wolf', 'zebra', 'elephant', 'meerkat', 'frog', 'fennec'].includes(k))));
  for (const { kind, x, z } of homes) {
    expect(sim.isMeadow(x, z)).toBe(true);
    expect(Math.hypot(x - VILLAGES.england.x, z - VILLAGES.england.z)).toBeLessThan(kind === 'fox' || kind === 'lynx' ? 14 : 10);
  }
});

test('in the creative mode they can be put down, saved and taken away', () => {
  const land = { halfSize: 16 * SCALE, circles: [], deposits: [], boxes: [] };
  const sim = new Sim(land);
  const cow = sim.keep('cow', SCALE, 0)!;
  expect(sim.canPlace('england', 'house', SCALE, 0, 0)).toBe(true); // it walks away
  sim.addBuilding('england', 'house', 0, 5 * SCALE, 0);
  expect(sim.keep('cow', 0, 5 * SCALE)).toBeNull();
  const later = Sim.restore(land, JSON.parse(JSON.stringify(sim.save())));
  expect([...later.pets.values()]).toEqual([cow]);
  expect(later.takeOut(cow.id)).toBe(true);
  expect(later.pets.size).toBe(0);
  const offer = { buildings: [], units: [], trees: ['oak_1'], water: false, winter: false };
  expect(itemsOf('animals', offer)).toEqual([...KINDS.filter((k) => k !== 'duck'), 'deer', 'roe', 'boar']);
});

test('ducks swim on the lakes and storks stand at the shore, in winter there are none', () => {
  const lake = { x: 0, z: 0, r: 3 * SCALE };
  const land = { halfSize: 16 * SCALE, circles: [], deposits: [], boxes: [], water: [lake] };
  const sim = new Sim(land);
  expect([sim.isLake(0, 0), sim.isLake(2.9, 0), sim.isLake(6, 0)]).toEqual([true, false, false]);
  const birds = birdHomes([lake], (x, z) => sim.isMeadow(x, z), (x, z) => sim.isLake(x, z), false);
  expect(new Set(birds.map((b) => b.kind))).toEqual(new Set(['duck', 'stork', 'frog']));
  for (const { kind, x, z } of birds) {
    expect(kind !== 'stork' ? sim.isLake(x, z) : sim.isMeadow(x, z)).toBe(true);
    expect(Math.hypot(x, z)).toBeLessThan(5);
  }
  expect(birdHomes([lake], () => true, () => true, true)).toEqual([]);
  expect(sim.keep('duck', 0, 0)).not.toBeNull();
  expect(sim.keep('duck', 6 * SCALE, 0)).toBeNull();
  expect(sim.keep('stork', 0, 0)).toBeNull();
  const dry = { buildings: [], units: [], trees: [], water: false, winter: false };
  expect(itemsOf('animals', dry)).not.toContain('duck');
  expect(itemsOf('animals', { ...dry, water: true })).toContain('duck');
  expect(itemsOf('animals', { ...dry, water: true, winter: true })).not.toContain('stork');
});

test('a blast frightens all of them: they run far, wait, and come back', () => {
  // those with a hole have a better place
  for (const kind of KINDS.filter((k) => !PETS[k].burrows)) {
    const pet = new Pet(kind, 0, 0, seededRandom(5));
    const open = (x: number) => x > -1; // a wall behind it
    live(pet, 2, open);
    const [x, z] = [pet.x, pet.z];
    const blast = { x: x + 1, z };
    pet.startle(blast);
    live(pet, 0.1, open);
    expect(pet.running, kind).toBe(true);
    let far = 0;
    live(pet, 12, open, [], () => {
      expect(open(pet.x)).toBe(true);
      far = Math.max(far, Math.hypot(pet.x - blast.x, pet.z - blast.z));
    });
    expect(far, kind).toBeGreaterThan(2);
    live(pet, 60, open);
    expect(Math.hypot(pet.x, pet.z), kind).toBeLessThanOrEqual(PETS[kind].roam + 0.01);
  }
});

test('a blast far away does not frighten them', () => {
  const pet = new Pet('cow', 0, 0, seededRandom(5));
  pet.startle({ x: FRIGHT + 0.5, z: 0 });
  live(pet, 0.1, () => true);
  expect(pet.running).toBe(false);
});

test('a cat in a corner finds the only way out, and nobody comes back at once', () => {
  const cat = new Pet('cat', 0, 0, seededRandom(5));
  // houses all around, a gap that leads a little towards the blast
  const open = (x: number, z: number) => Math.hypot(x, z) < 0.05 || Math.abs(Math.atan2(z, x) - 1.1) < 0.2;
  cat.startle({ x: 2, z: 0 });
  live(cat, 3, open);
  expect(Math.hypot(cat.x, cat.z)).toBeGreaterThan(1);
  const hen = new Pet('hen', 0, 0, seededRandom(5));
  hen.startle({ x: 1, z: 0 });
  live(hen, 7, () => true);
  expect(hen.x).toBeLessThan(-2);
});

test('a squirrel flees up a tree, sits there while somebody is near, and comes down again', () => {
  const tree = { x: 1, z: 0 };
  const open = (x: number, z: number) => Math.hypot(x - tree.x, z - tree.z) > 0.3;
  const pet = new Pet('squirrel', 0, 0, seededRandom(5));
  const danger = [{ x: -0.6, z: 0 }];
  const go = (seconds: number, people: { x: number; z: number }[]) => { for (let i = 0; i < seconds * 20; i++) pet.live(0.05, open, people, () => tree); };
  go(4, danger);
  expect(pet.height).toBeCloseTo(CLIMB.high);
  expect(Math.hypot(pet.x - tree.x, pet.z - tree.z)).toBeCloseTo(CLIMB.trunk, 1);
  go(20, [{ x: 1.3, z: 0.3 }]);
  expect(pet.height).toBeCloseTo(CLIMB.high);
  let ground = false;
  for (let i = 0; i < 400; i++) { pet.live(0.05, open, [], () => tree); ground ||= pet.height === 0 && open(pet.x, pet.z); }
  expect(ground).toBe(true);
  // it stays on the bark of a trunk that leans and gets thinner
  const leaning = { ...tree, trunk: (h: number) => ({ x: 1 + h * 0.2, z: h * 0.1, r: 0.09 - h * 0.1 }) };
  const third = new Pet('squirrel', 0, 0, seededRandom(5));
  let climbed = 0;
  for (let i = 0; i < 80; i++) {
    third.live(0.05, open, danger, () => leaning);
    if (!third.height) continue;
    climbed++;
    const { x, z, r } = leaning.trunk(CLIMB.low + third.height);
    expect(Math.hypot(third.x - x, third.z - z)).toBeCloseTo(r, 5);
  }
  expect(climbed).toBeGreaterThan(5);
  // the tree is felled below it
  const other = new Pet('squirrel', 0, 0, seededRandom(5));
  for (let i = 0; i < 80; i++) other.live(0.05, open, danger, () => tree);
  expect(other.height).toBeGreaterThan(0);
  other.live(0.05, () => true, [], () => null);
  expect([other.height, other.climbing]).toEqual([0, false]);
});

test('wolves come only in winter, squirrels live at trees, and neither they nor foxes nor lynxes in the desert', () => {
  const kinds = (options: Parameters<typeof petHomes>[2]) => new Set(petHomes('england', () => true, options).map((h) => h.kind));
  const trees = (x: number, z: number) => ({ x: x + 0.4, z });
  expect(kinds({ trees }).has('wolf')).toBe(false);
  expect(kinds({ trees }).has('squirrel')).toBe(true);
  expect(kinds({ trees }).has('fox')).toBe(true);
  expect(kinds({ trees, winter: true }).has('wolf')).toBe(true);
  expect(['fox', 'squirrel', 'wolf', 'lynx'].some((k) => kinds({ trees, hot: true }).has(k as PetKind))).toBe(false);
});

test('a fox leaps for mice and lands again, and the pack howls one after the other', () => {
  const highest = Math.max(...Array.from({ length: 300 }, (_, i) => pounce(i * 0.05, 2)[0]));
  expect(highest).toBeGreaterThan(0.25);
  expect(pounce(0.5, 5.8)[0]).toBe(0);
  expect([howls(33.2, 0), howls(33.2, 1), howls(38, 2), howls(10, 0)]).toEqual([true, false, true, false]);
});

test('a meerkat is in its hole before anybody is there, and looks out again when all is quiet', () => {
  for (const danger of ['somebody', 'blast'] as const) {
    const pet = new Pet('meerkat', 0, 0, seededRandom(5));
    const open = () => true;
    live(pet, 20, open);
    while (Math.hypot(pet.x, pet.z) < 0.4) live(pet, 0.05, open);
    const people = danger === 'blast' ? [] : [{ x: pet.x + 1, z: pet.z }];
    if (danger === 'blast') pet.startle({ x: pet.x + 2, z: pet.z });
    live(pet, 2, open, people);
    expect([pet.depth, Math.hypot(pet.x, pet.z) < 0.01], danger).toEqual([1, true]);
    if (people.length) {
      people[0] = { x: 0.8, z: 0 };
      live(pet, 30, open, people);
      expect(pet.depth).toBe(1);
    }
    live(pet, 14, open);
    expect(pet.depth, danger).toBe(0);
    let far = 0;
    live(pet, 60, open, [], () => { far = Math.max(far, Math.hypot(pet.x, pet.z)); });
    expect(far).toBeGreaterThan(0.3);
  }
});

test('under a house it stays in its hole; cut off from it, it runs away', () => {
  const under = new Pet('meerkat', 0, 0, seededRandom(5));
  live(under, 1, () => true, [{ x: 1, z: 0 }]);
  live(under, 60, (x) => x > 0.5);
  expect([under.depth, under.x]).toEqual([1, 0]);
  const outside = new Pet('meerkat', 0, 0, seededRandom(5));
  while (outside.x < 0.5) live(outside, 0.05, () => true);
  const wall = (x: number) => x > 0.3;
  live(outside, 1, wall, [{ x: outside.x + 0.5, z: outside.z }]);
  expect(outside.depth).toBe(0);
  expect(wall(outside.x)).toBe(true);
});

test('two families of meerkats, each one with a hole of its own', () => {
  const homes = meerkatHomes(() => true);
  expect(homes).toHaveLength(9);
  homes.forEach((a, i) => homes.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.2)));
  expect(meerkatHomes(() => false)).toEqual([]);
});

test('on guard it stands upright on the ground and looks to both sides', () => {
  const { max, min } = new THREE.Box3().setFromObject(petFigure('meerkat'));
  expect(max.y).toBeGreaterThan(0.17);
  expect(max.z - min.z).toBeLessThan(0.14);
  const looks = Array.from({ length: 200 }, (_, i) => lookAround(i / 5));
  expect(Math.min(...looks)).toBeLessThan(-0.7);
  expect(Math.max(...looks)).toBeGreaterThan(0.7);
});

test('the heap around the hole is seen from above', () => {
  const normals = burrow().getAttribute('normal');
  for (let i = 0; i < normals.count; i++) expect(normals.getY(i)).toBeGreaterThanOrEqual(0);
  expect(normals.getY(3)).toBeGreaterThan(0.3);
});

test('a cow goes to the trough now and then, stands at its long side and looks at the water', () => {
  const cow = new Pet('cow', 0, 1.2, seededRandom(5));
  const trough = { x: 0, z: 0, turns: 0 };
  const open = (x: number, z: number) => Math.abs(x) > 0.36 || Math.abs(z) > 0.16;
  let drank = 0;
  for (let i = 0; i < 6000; i++) {
    cow.live(0.1, open, [], undefined, [trough]);
    if (!cow.drinking || cow.stood < 4) continue;
    drank++;
    expect(Math.abs(cow.z)).toBeCloseTo(0.56, 1);
    expect(Math.abs(cow.x)).toBeLessThan(0.3);
    expect(Math.cos(cow.heading) * Math.sign(-cow.z)).toBeGreaterThan(0.9);
  }
  expect(drank).toBeGreaterThan(100);
  expect(drank).toBeLessThan(3000);
});

test('hens and hares leave the trough alone, and nobody goes to one far away', () => {
  for (const [kind, x] of [['hen', 1], ['hare', 1], ['cow', 9]] as const) {
    const pet = new Pet(kind, x, 0, seededRandom(5));
    for (let i = 0; i < 3000; i++) {
      pet.live(0.1, () => true, [], undefined, [{ x: 0, z: 0, turns: 0 }]);
      expect(pet.drinking).toBe(false);
    }
  }
});

test('a frog dives when somebody comes and looks out again later; far from the water it only hops away', () => {
  const wet = (x: number) => x < 0.2;
  const pond = new Pet('frog', 0, 0, seededRandom(5));
  live(pond, 1, () => true, [{ x: 0.8, z: 0 }], undefined, wet);
  expect(pond.depth).toBe(1);
  live(pond, 20, () => true, [], undefined, wet);
  expect(pond.depth).toBe(0);
  const meadow = new Pet('frog', 5, 0, seededRandom(5));
  live(meadow, 1, () => true, [{ x: 5.5, z: 0 }], undefined, wet);
  expect(meadow.depth).toBe(0);
  expect(meadow.x).toBeLessThan(4.8);
});

test('frogs on a drawn map go into the water next to them, desert foxes live in the desert with a hole each', () => {
  const lake = (x: number, z: number) => Math.hypot(x, z) < 3;
  const [near, far] = wildHomes([{ kind: 'frog', x: 3.8, z: 0 }, { kind: 'frog', x: 9, z: 0 }], (x, z) => !lake(x, z), lake);
  expect([lake(near!.x, near!.z), far]).toEqual([true, { kind: 'frog', x: 9, z: 0 }]);
  const family = fennecHomes(() => true);
  expect(family).toHaveLength(3);
  family.forEach((a, i) => family.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.5)));
});

test('a lynx is smaller than a wolf and larger than a fox, a desert fox is the smallest of them', () => {
  const longOf = (kind: PetKind) => { const { max, min } = new THREE.Box3().setFromObject(petFigure(kind)); return max.z - min.z; };
  expect([longOf('fennec') < longOf('fox'), longOf('lynx') < longOf('wolf')]).toEqual([true, true]);
  expect(new THREE.Box3().setFromObject(petFigure('lynx')).max.y).toBeGreaterThan(new THREE.Box3().setFromObject(petFigure('fox')).max.y);
});

test('a sitting lynx has all four paws on the ground and the chest up', () => {
  const { legs, hip, neck } = shapeOfPet('lynx');
  const paw = (one: THREE.Matrix4) => new THREE.Vector3(0, -hip, 0).applyMatrix4(one);
  for (const sits of [0, 1]) for (const one of seat({ legs, hip }, sits).legs) expect(Math.abs(paw(one).y)).toBeLessThan(0.03);
  const chest = (sits: number) => new THREE.Vector3(...neck).applyMatrix4(seat({ legs, hip }, sits).body);
  expect(chest(1).y).toBeGreaterThan(chest(0).y);
});
