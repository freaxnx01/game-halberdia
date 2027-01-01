import * as THREE from 'three';
import { expect, test } from 'vitest';
import { galesOf, LIGHT, lightAt, partOfDay, readDaytime, readSeason, snowOn } from './season';

test('the address decides, then what was chosen last time, otherwise it is summer', () => {
  expect(readSeason('?season=winter', 'summer')).toBe('winter');
  expect(readSeason('?look=own', 'winter')).toBe('winter');
  expect(readSeason('', null)).toBe('summer');
  expect(readSeason('?season=monsoon', null)).toBe('summer');
});

test('in summer no material is touched', () => {
  const material = new THREE.MeshLambertMaterial();
  const before = material.onBeforeCompile;
  expect(snowOn(material).onBeforeCompile).toBe(before);
});

test('the time of day is read in the same way', () => {
  expect(readDaytime('?time=night', 'evening')).toBe('night');
  expect(readDaytime('', 'evening')).toBe('evening');
  expect(readDaytime('?time=noon', null)).toBe('day');
});

test('the light changes little by little, also when the moon takes over', () => {
  const before = { sun: LIGHT.sunLight, sky: LIGHT.skyLight };
  let last = lightAt({ dark: 0, morning: false }).skyLight;
  for (let dark = 1; dark <= 100; dark++) {
    const now = lightAt({ dark, morning: false }).skyLight;
    expect(Math.abs(now - last)).toBeLessThan(0.05);
    last = now;
  }
  expect(LIGHT.glow).toBeCloseTo(1.1);
  lightAt({ dark: 0, morning: false });
  expect(LIGHT.sunLight).toBeCloseTo(before.sun);
  expect(LIGHT.skyLight).toBeCloseTo(before.sky);
  expect([0, 50, 100].map(partOfDay)).toEqual(['day', 'evening', 'night']);
});

test('changing weather brings rain in summer, snowstorms in winter and sandstorms in the desert', () => {
  expect(galesOf('showers', false, false)).toBe(null);
  expect(galesOf('showers', true, false)).toBe('snow');
  expect(galesOf('showers', false, true)).toBe('sand');
  expect(galesOf('fair', true, false)).toBe(null);
});
