import { expect, test } from 'vitest';
import { BANNERS, PATTERNS, placesOf, randomBanner, readBanner, readBanners, TINCTURES, writeBanner } from './banner';
import { CHARGES } from './charges';
import { seededRandom } from './random';
import { ALL_CIVS } from './sim/rules';

test('every people has a banner of its own, no two the same', () => {
  const codes = ALL_CIVS.map((civ) => writeBanner(BANNERS[civ].banner));
  expect(new Set(codes).size).toBe(ALL_CIVS.length);
  for (const code of codes) expect(readBanner(code), code).not.toBeNull();
  expect(BANNERS.france.banner.three).toBe(true);
  // nothing in the list above was misspelt
  for (const civ of ['france', 'vikings', 'saxons', 'picts', 'irish', 'ottomans', 'hussites', 'poland'] as const) expect(BANNERS[civ].banner.charge, civ).toBeGreaterThanOrEqual(0);
});

test('a banner is written in seven letters and read again', () => {
  const random = seededRandom(3);
  for (let i = 0; i < 300; i++) {
    const made = randomBanner(random);
    expect(writeBanner(made)).toMatch(/^[0-9a-z]{7}$/);
    expect(readBanner(writeBanner(made))).toEqual(made);
  }
});

test('nonsense from somebody else is no banner', () => {
  for (const bad of [null, 5, {}, '', 'zzzzzz0', '0000000 ', '000000', '0000002', '00zzz00', '<b>0000', '000zz00']) expect(readBanner(bad), String(bad)).toBeNull();
  expect(readBanners('{"swiss":"zzzzzz0","nobody":"0000000","england":"0120010"}')).toEqual({ england: '0120010' });
  for (const bad of [null, 'x', '3', 'null', '[]']) expect(readBanners(bad)).toEqual({});
});

test('what the dice give can always be seen', () => {
  const random = seededRandom(8);
  for (let i = 0; i < 400; i++) {
    const { pattern, first, second, charge, ink } = randomBanner(random);
    const light = (n: number) => !!TINCTURES[n]!.light;
    if (charge < 0) {
      expect(pattern).toBeGreaterThan(0);
      expect(light(first)).not.toBe(light(second));
    } else for (const ground of [first, second]) expect(light(ground)).not.toBe(light(ink));
  }
});

test('the signs stay on the cloth, on a flag as on a shield', () => {
  for (const [w, h] of [[192, 128], [100, 120]] as const) for (const three of [false, true]) {
    const places = placesOf({ charge: 0, three }, w, h);
    expect(places).toHaveLength(three ? 3 : 1);
    for (const { x, y, size } of places) {
      expect(Math.min(x, y) - size / 2).toBeGreaterThanOrEqual(0);
      expect(x + size / 2).toBeLessThanOrEqual(w);
      expect(y + size / 2).toBeLessThanOrEqual(h);
    }
  }
  expect(placesOf({ charge: -1, three: true }, 10, 10)).toEqual([]);
});

test('patterns stay inside, and each sign has a name and a drawing', () => {
  for (const { name, draw } of PATTERNS) {
    const inside = (x: number, y: number) => expect(x >= -0.01 && x <= 192.01 && y >= -0.01 && y <= 128.01, name).toBe(true);
    draw({ beginPath() {}, closePath() {}, fill() {}, moveTo: inside, lineTo: inside, fillRect: (x, y, w, h) => { inside(x, y); inside(x + w, y + h); } }, 192, 128);
  }
  expect(new Set(CHARGES.map(([key]) => key)).size).toBe(CHARGES.length);
  for (const [key, name, path] of CHARGES) {
    expect(name.length, key).toBeGreaterThan(2);
    expect(path, key).toMatch(/^M[\d\sMLHVCSQTAZ.,-]+$/i);
  }
});
