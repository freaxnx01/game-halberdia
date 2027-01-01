import { describe, expect, test } from 'vitest';
import { birdsong, Sound, loudness, marchOf, moodOf, motorLoop, motorsOf, murmurOf, Tension, readLevel, USUAL_LEVELS } from './sound';
import { boltFor, brightness, Showers } from './storm';

describe('how loud', () => {
  test('full in the middle of the view, quieter to the side, silent far away', () => {
    expect(loudness(0, 0, 12).gain).toBe(1);
    const side = loudness(8, 0, 12);
    expect(side.gain).toBeGreaterThan(0);
    expect(side.gain).toBeLessThan(1);
    expect(loudness(40, 0, 12).gain).toBe(0);
  });

  test('comes from the side where it happens', () => {
    expect(loudness(6, 0, 12).pan).toBeGreaterThan(0);
    expect(loudness(-6, 0, 12).pan).toBeLessThan(0);
    expect(Math.abs(loudness(200, 0, 12).pan)).toBeLessThanOrEqual(1);
  });

  test('one hears more of the map from far above, but each thing is quieter', () => {
    expect(loudness(20, 0, 36).gain).toBeGreaterThan(0);
    expect(loudness(0, 0, 36).gain).toBeLessThan(loudness(0, 0, 9).gain);
  });
});

describe('music', () => {
  test('a single blow does not start the battle music, a fight does, and it lasts a while', () => {
    const tension = new Tension();
    expect(tension.update(2, 0.5)).toBe(false);
    expect(tension.update(0, 5)).toBe(false);
    for (let i = 0; i < 20; i++) tension.update(6, 0.1);
    expect(tension.update(6, 0.1)).toBe(true);
    expect(tension.update(0, 5)).toBe(true);
    expect(tension.update(0, 5)).toBe(false);
  });

});

test('birds sing by day, crickets at night, and neither in winter, in heavy rain or when the game rests', () => {
  expect(moodOf('day', false, 0, 12)).toEqual({ birds: 1, crickets: 0 });
  expect(moodOf('night', false, 0, 12)).toEqual({ birds: 0, crickets: 1 });
  const evening = moodOf('evening', false, 0, 12);
  expect(evening.crickets).toBeGreaterThan(evening.birds);
  expect(evening.birds).toBeGreaterThan(0);
  for (const quiet of [moodOf('day', true, 0, 12), moodOf('day', false, 1, 12), moodOf('day', false, 0, Infinity)]) expect(quiet).toEqual({ birds: 0, crickets: 0 });
  expect(moodOf('day', false, 0, 30).birds).toBeLessThan(1);
});

test('a flash is brightest at once, flickers once and is over soon', () => {
  expect(brightness(0)).toBe(1);
  expect(brightness(0.1)).toBeLessThan(brightness(0.14));
  expect([brightness(-1), brightness(0.4)]).toEqual([0, 0]);
});

test('the talk of many is louder than that of two, comes from their side, and is not heard from high above', () => {
  const at = (right: number, count: number) => [{ right, up: 0, count }];
  expect(murmurOf([], 8)).toEqual({ gain: 0, pan: 0 });
  expect(murmurOf(at(0, 6), 8).gain).toBeGreaterThan(murmurOf(at(0, 2), 8).gain);
  expect(murmurOf(at(0, 60), 8).gain).toBeLessThanOrEqual(1);
  expect(murmurOf(at(-4, 4), 8).pan).toBeLessThan(0);
  expect(murmurOf(at(0, 6), 30).gain).toBeLessThan(murmurOf(at(0, 6), 8).gain * 0.2);
});

describe('motors in the air', () => {
  const even = () => 0.5;
  test('the loop has no crack where it begins again, and is as loud as it may be', () => {
    for (const kind of ['monoplane', 'airship'] as const) {
      const wave = motorLoop(kind, 22_050, even);
      const steps = [...wave].map((v, i) => Math.abs(v - wave[(i + wave.length - 1) % wave.length]!));
      expect(steps[0]).toBeLessThanOrEqual(steps.reduce((a, b) => Math.max(a, b), 0));
      expect(Math.abs(wave[0]! - wave.at(-1)!)).toBeLessThan(0.3);
      expect(wave.reduce((a, b) => Math.max(a, Math.abs(b)), 0)).toBeCloseTo(1, 5);
    }
  });

  test('silent without aircraft and far away, two louder than one but not twice, and from their side', () => {
    expect(motorsOf([], 12)).toEqual({ gain: 0, pan: 0 });
    expect(motorsOf([{ right: 60, up: 0 }], 12).gain).toBe(0);
    const [one, two] = [1, 2].map((n) => motorsOf(Array.from({ length: n }, () => ({ right: 4, up: 0 })), 12));
    expect(two!.gain).toBeGreaterThan(one!.gain);
    expect(two!.gain).toBeLessThan(2 * one!.gain);
    expect(one!.pan).toBeGreaterThan(0);
    expect(motorsOf(Array.from({ length: 30 }, () => ({ right: 0, up: 0 })), 12).gain).toBeLessThanOrEqual(1.4);
  });
});

test('most showers are only rain; whether there is thunder is settled once for each', () => {
  const showers = new Showers(1 / 3);
  let [thundery, asked] = [0, 0];
  for (let n = 0; n < 30; n++) {
    const chance = () => { asked++; return (n % 10) / 10; };
    expect(showers.thunders(0, chance)).toBe(false);
    const all = [0.2, 0.6, 1, 1, 0.7, 0.1].map((hard) => showers.thunders(hard, chance));
    // only once it rains hard
    expect([all[0], all[5]]).toEqual([false, false]);
    expect(new Set(all.slice(1, 5)).size).toBe(1);
    if (all[2]) thundery++;
  }
  expect([thundery, asked]).toEqual([12, 30]);
  const always = new Showers(1);
  expect(always.thunders(1, () => 0.99)).toBe(true);
});

test('only now and then a tree is struck, others hit the ground or stay in the clouds', () => {
  const all = Array.from({ length: 100 }, (_, i) => boltFor(i / 100));
  const count = (what: string) => all.filter((b) => b === what).length;
  expect([count('tree'), count('ground'), count('clouds')]).toEqual([20, 40, 40]);
});

test('field music is only heard from near, and two pipers are not louder than one can bear', () => {
  const here = [{ right: 0, up: 0 }];
  expect(marchOf(here, 6).gain).toBeGreaterThan(0.8);
  expect(marchOf(here, 13).gain).toBeLessThan(marchOf(here, 9).gain);
  expect(marchOf(here, 17).gain).toBe(0);
  expect(marchOf([...here, ...here, ...here], 6).gain).toBeLessThanOrEqual(1);
  expect(marchOf([], 6)).toEqual({ gain: 0, pan: 0 });
  expect(marchOf([{ right: -3, up: 0 }], 6).pan).toBeLessThan(0);
});

test('music and sounds begin a little quieter than voices, and old switches still count', () => {
  expect(USUAL_LEVELS.music).toBeLessThan(USUAL_LEVELS.voices);
  expect(USUAL_LEVELS.effects).toBeLessThan(USUAL_LEVELS.voices);
  expect(readLevel('music', null)).toBe(USUAL_LEVELS.music);
  expect(readLevel('music', null, false)).toBe(0);
  expect(['35', '0', '400', '-3', 'x', ''].map((stored) => readLevel('voices', stored))).toEqual([35, 0, 100, 0, USUAL_LEVELS.voices, USUAL_LEVELS.voices]);
});

test('music can be switched off and on again, and the slider stays where it was', () => {
  const sound = new Sound();
  sound.set('music', 35);
  sound.turn('music', false);
  expect([sound.levels.music, sound.on.music, sound.on.effects]).toEqual([35, false, true]);
  sound.turn('music', true);
  expect([sound.levels.music, sound.on.music]).toEqual([35, true]);
  // whoever pulls at the slider wants to hear something
  sound.turn('music', false);
  sound.set('music', 50);
  expect(sound.on.music).toBe(true);
  // pulled down to nothing, the switch brings back the usual
  sound.set('music', 0);
  expect(sound.on.music).toBe(false);
  sound.turn('music', true);
  expect([sound.levels.music, sound.on.music]).toEqual([USUAL_LEVELS.music, true]);
});

test('birds sing now and then, for a while, and are silent most of the time', () => {
  const song = Array.from({ length: 6000 }, (_, i) => birdsong(i / 10));
  const share = song.filter((v) => v > 0).length / song.length;
  expect(share).toBeGreaterThan(0.12);
  expect(share).toBeLessThan(0.35);
  const starts = song.flatMap((v, i) => (v && !song[i - 1] ? [i / 10] : []));
  expect(starts.length).toBeGreaterThan(8);
  // not like a clock
  expect(new Set(starts.slice(1).map((s, i) => Math.round(s - starts[i]!))).size).toBeGreaterThan(4);
});

test('no songbirds in the desert, but crickets at night', () => {
  expect(moodOf('day', false, 0, 12, { desert: true }).birds).toBe(0);
  expect(moodOf('night', false, 0, 12, { desert: true }).crickets).toBe(1);
  expect(moodOf('day', false, 0, 12, { song: 0 })).toEqual({ birds: 0, crickets: 0 });
});
