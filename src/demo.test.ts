import { expect, test } from 'vitest';
import loading from '../app/loading.js?raw';
import { lengthOf, placesOf, SCENES, sceneAddress, sceneOf, viewAt } from './demo';
import { isBoat, PERIODS, TRAINING, type Civ } from './sim/rules';

test('every scene leads to the next one, and the last one to the first', () => {
  SCENES.forEach((_, i) => expect(sceneOf(sceneAddress(i))).toBe(i));
  expect(sceneOf(sceneAddress(SCENES.length))).toBe(0);
  expect(sceneOf(sceneAddress(-1))).toBe(SCENES.length - 1);
  for (const search of ['', '?demo=0', '?demo=99', '?demo=x', '?own=swiss']) expect(sceneOf(search)).toBe(null);
});

test('whoever takes part exists in the age of the scene', () => {
  for (const { title, game, cast = [] } of SCENES) {
    const params = new URLSearchParams(game);
    const age = Number(params.get('from') ?? 1);
    for (const { civ, kind } of cast) {
      const rule = TRAINING[civ][kind];
      expect(rule, `${title}: ${civ} ${kind}`).toBeDefined();
      expect(rule!.age ?? 1, `${title}: ${kind}`).toBeLessThanOrEqual(age);
      if (isBoat(kind)) expect(params.get('map')).toBe('strait');
    }
  }
});

test('it shows weather, night, winter, every age, ships and both times of peoples', () => {
  const all = SCENES.map(({ game }) => new URLSearchParams(game));
  const has = (key: string, value: string) => all.some((p) => p.get(key) === value);
  for (const [key, value] of [['weather', 'showers'], ['time', 'night'], ['time', 'evening'], ['season', 'winter'], ['from', '2'], ['from', '3'], ['from', '4'], ['map', 'savanna'], ['map', 'oasis'], ['map', 'strait']] as const) expect(has(key, value), `${key} ${value}`).toBe(true);
  const shown = new Set<Civ>(SCENES.flatMap(({ game, cast = [] }) => [new URLSearchParams(game).get('own') as Civ, ...cast.map((c) => c.civ)]));
  for (const civ of PERIODS.late.civs) expect(shown.has(civ), civ).toBe(true);
  expect(shown.has('vikings') && shown.has('saxons')).toBe(true);
});

test('the camera goes from the beginning to the end of each shot', () => {
  const scene = { ...SCENES[0]!, shots: [{ seconds: 4, from: [0, 0, 8] as [number, number, number], to: [4, 2, 6] as [number, number, number] }, { seconds: 2, pet: 'fox' as const, from: [1, 0, 5] as [number, number, number] }] };
  expect(lengthOf(scene)).toBe(6);
  expect(viewAt(scene, 0)).toEqual({ x: 0, z: 0, height: 8 });
  expect(viewAt(scene, 2)).toEqual({ x: 2, z: 1, height: 7 });
  expect(viewAt(scene, 5, () => ({ x: 10, z: 20 }))).toEqual({ x: 11, z: 20, height: 5 });
  expect(viewAt(scene, 60, () => ({ x: 10, z: 20 })).x).toBe(11);
});

test('a group stands in rows, the first row in front', () => {
  const places = placesOf({ civ: 'swiss', kind: 'pikeman', count: 6, at: [-5, 0], wide: 3, gap: 1 });
  expect(places.slice(0, 3)).toEqual([{ x: -5, z: -1 }, { x: -5, z: 0 }, { x: -5, z: 1 }]);
  expect(places[3]).toEqual({ x: -6, z: -1 });
  expect(placesOf({ civ: 'france', kind: 'infantry', count: 2, at: [5, 0], wide: 1, gap: 1 })[1]!.x).toBe(6);
});

test('each scene has a painting that is there', () => {
  for (const { picture } of SCENES) expect(loading).toContain(`['${picture}', `);
});
