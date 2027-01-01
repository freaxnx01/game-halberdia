import { expect, test } from 'vitest';
import { CAMPAIGNS, drawStars, goalsOf, missionOf, nameOf, nextOf, placeOf, readProgress, readStars, starsFor } from './campaign';
import { allOf } from './sides';
import { PERIODS, periodOf, TRAINING } from './sim/rules';
import { mapFor } from './water';

test('every campaign keeps to one side and period, goes on in time and ends harder than it begins', () => {
  for (const { missions, name } of CAMPAIGNS) {
    const { own } = missions[0]!.sides;
    for (const m of missions) {
      const all = allOf(m.sides);
      expect(m.sides.own, m.name).toBe(own);
      expect(new Set(all).size, m.name).toBe(all.length);
      for (const civ of all) expect(PERIODS[periodOf(own)].civs, m.name).toContain(civ);
      expect(mapFor(m.map, all.length, (m.play ?? 'battle') !== 'battle'), m.name).toBe(m.map);
      if (m.play) expect(all, m.name).toHaveLength(2);
      for (const kind of Object.keys(m.help ?? {})) expect(TRAINING[own][kind], `${m.name} ${kind}`).toBeDefined();
      expect(m.before && m.after).toBeTruthy();
    }
    expect(missions.map((m) => m.year), name).toEqual(missions.map((m) => m.year).sort((a, b) => a - b));
    expect([missions[0]!.level, missions.at(-1)!.level], name).toEqual(['easy', 'normal']);
  }
});

test('a place is found again by its name, and unknown ones are ignored', () => {
  const last = CAMPAIGNS[0]!.missions.length - 1;
  expect(nameOf(placeOf('swiss.1')!)).toBe('swiss.1');
  for (const wrong of [null, undefined, '', 'swiss', 'swiss.', 'swiss.99', 'swiss.-1', 'swiss.x', 'nobody.0']) expect(placeOf(wrong), String(wrong)).toBeNull();
  expect(nextOf(placeOf('swiss.0')!)!.at).toBe(1);
  expect(nextOf(placeOf(`swiss.${last}`)!)).toBeNull();
});

test('progress survives nonsense in the store', () => {
  const none = Object.fromEntries(CAMPAIGNS.map((c) => [c.id, 0]));
  for (const bad of [null, '', '{', 'null', '[]', '{"swiss":"x"}', '{"swiss":-3}']) expect(readProgress(bad), String(bad)).toEqual(none);
  expect(readProgress('{"swiss":2,"other":5}')).toEqual({ ...none, swiss: 2 });
  expect(readProgress('{"swiss":99}').swiss).toBe(CAMPAIGNS[0]!.missions.length);
});

test('stars are for winning, for being quick and for few losses', () => {
  const place = placeOf('swiss.1')!;
  const { minutes, losses } = goalsOf(missionOf(place));
  const deeds = { sacrifice: 1 };
  expect(drawStars(starsFor(place, minutes * 60, { lost: losses, deeds }))).toBe('★★★★');
  expect(drawStars(starsFor(place, minutes * 60 + 1, { lost: losses, deeds }))).toBe('★☆★★');
  expect(drawStars(starsFor(place, 60, { lost: losses + 1 }))).toBe('★★☆☆');
  expect(readStars('{"swiss.0":{"won":true,"fast":true},"x.1":{"won":true},"swiss.1":null,"swiss.2":7}')).toEqual({ 'swiss.0': { won: true, fast: true, spared: false, task: false } });
  for (const bad of [null, '{', 'null', '3']) expect(readStars(bad)).toEqual({});
});
