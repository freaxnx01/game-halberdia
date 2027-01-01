import * as THREE from 'three';
import { Falling, PLACE } from './falling';
import { rainAt, skyAt, wetAt } from './sim/weather';
import { isDry, isSavanna, waterMap } from './water';

export type Season = 'summer' | 'winter';
export const SEASONS: Season[] = ['summer', 'winter'];
const KEY = 'rts.season';

/** From the address, otherwise what was chosen last time. */
export function readSeason(search: string, stored: string | null): Season {
  const wanted = new URLSearchParams(search).get('season') ?? stored;
  return SEASONS.find((s) => s === wanted) ?? 'summer';
}
function remembered(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function rememberSeason(season: Season): void {
  try { localStorage.setItem(KEY, season); } catch { /* only for this visit */ }
}

/** `turn`: day and night one after the other. */
export type Daytime = 'day' | 'evening' | 'night' | 'turn';
export const DAYTIMES: Daytime[] = ['day', 'evening', 'night', 'turn'];
const TIME_KEY = 'rts.daytime';
export function readDaytime(search: string, stored: string | null): Daytime {
  const wanted = new URLSearchParams(search).get('time') ?? stored;
  return DAYTIMES.find((t) => t === wanted) ?? 'day';
}
function rememberedTime(): string | null {
  try { return localStorage.getItem(TIME_KEY); } catch { return null; }
}
export function rememberDaytime(time: Daytime): void {
  try { localStorage.setItem(TIME_KEY, time); } catch { /* only for this visit */ }
}
/** On the practice ground one chooses the time of day and the weather while playing. */
const choosing = new URLSearchParams(globalThis.location?.search ?? '').get('mode') === 'practice';
export let daytime: Daytime = readDaytime(globalThis.location?.search ?? '', rememberedTime());
/** Lamps are lit, or can be. */
export const isDark = daytime !== 'day' || choosing;

/** Only changes how everything looks, not the rules. */
export const season: Season = readSeason(globalThis.location?.search ?? '', remembered());
export const isWinter = season === 'winter' && !isDry;

/** `showers`: it changes now and then, to rain, to a snowstorm in winter, or to a sandstorm where it is dry. This does change the rules. */
export type Weather = 'fair' | 'showers';
const WEATHER_KEY = 'rts.weather';
export const readWeather = (search: string, stored: string | null): Weather => ((new URLSearchParams(search).get('weather') ?? stored) === 'showers' ? 'showers' : 'fair');
function rememberedWeather(): string | null {
  try { return localStorage.getItem(WEATHER_KEY); } catch { return null; }
}
export function rememberWeather(weather: Weather): void {
  try { localStorage.setItem(WEATHER_KEY, weather); } catch { /* only for this visit */ }
}
export let weather: Weather = readWeather(globalThis.location?.search ?? '', rememberedWeather());
export const galesOf = (sky: Weather, winter: boolean, dry: boolean): 'snow' | 'sand' | null => (sky === 'fair' ? null : dry ? 'sand' : winter ? 'snow' : null);
export const gales = galesOf(choosing ? 'showers' : weather, isWinter, isDry);
/** Showers of rain come and go. */
export const isRainy = (weather === 'showers' || choosing) && !gales;

/** Light and plain colours of the season. */
const BY_DAY = isWinter
  ? { sky: 0xdbe7ff, earth: 0x8f9bb0, skyLight: 1.75, sun: 0xffe6cc, sunLight: 2.5, outside: 0x9aa6b1, ring: 0x1f9e35, map: '#b9c5cd', lake: '#5d7f92', rock: '#77797c', hill: 'rgb(255 255 255 / 0.3)' }
  : isSavanna ? { sky: 0xfff4e2, earth: 0x9c8748, skyLight: 1.95, sun: 0xfff0d0, sunLight: 3.3, outside: 0x6f6230, ring: 0x9dff6a, map: '#a8934e', lake: '#3d7a80', rock: '#8d7c5e', hill: 'rgb(255 238 196 / 0.25)' }
  : isDry ? { sky: 0xfff2e0, earth: 0xa8875a, skyLight: 1.9, sun: 0xfff0d0, sunLight: 3.3, outside: 0x8a6c42, ring: 0x9dff6a, map: '#c2a065', lake: '#2f7f8a', rock: '#9a8260', hill: 'rgb(255 238 196 / 0.3)' }
  : { sky: 0xe8efff, earth: 0x6a6440, skyLight: 2.1, sun: 0xfff0d2, sunLight: 3.2, outside: 0x2c3a22, ring: 0xd8ff9a, map: '#5d7a3a', lake: '#2f6f86', rock: '#77716a', hill: 'rgb(236 214 150 / 0.2)' };

/** The sun is low in the evening; at night the moon shines, bright enough to play by. `glow`: how strong lamps and fires look. */
const LATER = isWinter
  ? { evening: { sky: 0xb9b4dc, earth: 0x76718c, skyLight: 1.5, sun: 0xff9e5e, sunLight: 2.1, outside: 0x5f6379, ring: 0xd8ff9a }, night: { sky: 0x7f9ad6, earth: 0x3f4b70, skyLight: 1.05, sun: 0xa9c2ff, sunLight: 1.0, outside: 0x20283c, ring: 0xd8ff9a } }
  : { evening: { sky: 0xd2c2e6, earth: 0x7a6450, skyLight: 1.9, sun: 0xffa860, sunLight: 3.4, outside: 0x1d2119, ring: 0xd8ff9a }, night: { sky: 0x6a83f0, earth: 0x34406e, skyLight: 1.25, sun: 0xb4c4ff, sunLight: 1.5, outside: 0x0b1016, ring: 0xd8ff9a } };
export const MOOD = daytime === 'evening' || daytime === 'night' ? { ...BY_DAY, ...LATER[daytime] } : BY_DAY;
/** How dark it is, whether it is getting light again, and with day and night in turn also where the sun is, see `skyAt`. */
export interface Hour { dark: number; morning: boolean; course?: number }
/** How dark it is now; without a change it is always the same. */
export const darkness = (tick: number): Hour => (daytime === 'turn' ? skyAt(tick) : { dark: choosing ? chosen.dark : DARK[daytime], morning: false });
const DARK = { day: 0, evening: 50, night: 100 };
/** Practice ground: how dark it is and how hard it rains or storms (0 to 1) on the way to what was chosen, and how wet the ground is. */
const chosen = { dark: daytime === 'turn' ? 0 : DARK[daytime], hard: weather === 'showers' ? 1 : 0, wet: 0 };
export function chooseDaytime(time: Daytime): void {
  if (daytime === 'turn') chosen.dark = DARK[time === 'turn' ? 'day' : time];
  daytime = time;
}
export function chooseWeather(sky: Weather): void { weather = sky; }
/** Steps from one to the other within a few seconds. */
export function passTime(dt: number): void {
  const towards = (from: number, to: number, step: number) => from + Math.max(-step, Math.min(step, to - from));
  if (daytime !== 'turn') chosen.dark = towards(chosen.dark, DARK[daytime], dt * 45);
  chosen.hard = towards(chosen.hard, weather === 'showers' ? 1 : 0, dt / 3);
  chosen.wet = Math.max(0, Math.min(1, chosen.wet + (chosen.hard > 0 ? (chosen.hard * dt) / 15 : -dt / 40)));
}
/** How hard it rains or storms, from 0 to 100, and how wet the ground is, from 0 to 1. */
export const hardAt = (tick: number): number => (choosing ? chosen.hard * 100 : rainAt(tick));
export const wetnessAt = (tick: number): number => (choosing ? chosen.wet : wetAt(tick));

/** Between day (0), evening (50) and night (100): the two that are next, and how far it is to the second. */
export function between(dark: number): ['day' | 'evening' | 'night', 'day' | 'evening' | 'night', number] {
  return dark <= 50 ? ['day', 'evening', dark / 50] : ['evening', 'night', (dark - 50) / 50];
}

export const partOfDay = (dark: number): 'day' | 'evening' | 'night' => (dark < 25 ? 'day' : dark < 75 ? 'evening' : 'night');

const MOODS = { day: BY_DAY, evening: { ...BY_DAY, ...LATER.evening }, night: { ...BY_DAY, ...LATER.night } };
/** The sun sets at this darkness, and the moon rises on another side. */
const SUNSET = 72;
/** Where the light comes from, seen from the middle of the view. */
const FROM: Record<'day' | 'evening' | 'morning' | 'night', [number, number, number]> = { day: [-14, 30, 20], evening: [-30, 15, 14], morning: [28, 15, -12], night: [18, 30, 14] };
/** All light, for one moment. */
export const LIGHT = { sky: new THREE.Color(), earth: new THREE.Color(), skyLight: 0, sun: new THREE.Color(), sunLight: 0, from: new THREE.Vector3(), outside: new THREE.Color(), ring: new THREE.Color(), glow: 0 };
const other = new THREE.Color();
const DUSKY = new THREE.Color(0x9a90ee);
export function lightAt({ dark, morning, course }: Hour): typeof LIGHT {
  const [one, two, t] = between(dark);
  const [a, b] = [MOODS[one], MOODS[two]];
  for (const part of ['sky', 'earth', 'sun', 'outside', 'ring'] as const) LIGHT[part].set(a[part]).lerp(other.set(b[part]), t);
  // the sea goes on beyond the edge of the map
  if (waterMap === 'islands') LIGHT.outside.set(0x4f7178).lerp(other.set(0x101c2c), Math.min(1, dark / 100));
  const mix = (from: number, to: number) => from + (to - from) * t;
  LIGHT.skyLight = mix(a.skyLight, b.skyLight);
  // no shadows for a moment, while they change sides; the sky still glows then
  const shining = course === undefined ? 1 : Math.min(1, Math.abs(dark - SUNSET) / 18);
  LIGHT.sunLight = mix(a.sunLight, b.sunLight) * shining;
  LIGHT.skyLight += 0.5 * (1 - shining);
  LIGHT.sky.lerp(DUSKY, 0.35 * (1 - shining));
  const low = FROM[morning ? 'morning' : 'evening'];
  if (dark > SUNSET) LIGHT.from.set(...FROM.night);
  else if (course !== undefined) {
    const high = Math.sin(course * Math.PI);
    LIGHT.from.set(28 - 58 * course, 15 + 16 * high, -12 + 26 * course + 14 * high);
  } else if (dark < 50) LIGHT.from.set(...FROM.day).lerp(new THREE.Vector3(...low), t);
  else LIGHT.from.set(...low);
  const glow = { day: 0, evening: 0.8, night: 1.1 };
  LIGHT.glow = mix(glow[one], glow[two]);
  return LIGHT;
}
lightAt(darkness(0));

/** Lets snow lie on everything that faces up. `most`: how thick at best; `from`: how flat it must be there, from 0 to 1. Without winter nothing changes. */
export function snowOn<T extends THREE.Material>(material: T, most = 1, from = 0.3): T {
  if (!isWinter || material.userData.noSnow) return material;
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSnowAt;\nvarying float vSnowUp;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 snowAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          snowAt = instanceMatrix * snowAt;
        #endif
        vSnowAt = (modelMatrix * snowAt).xyz;
        vSnowUp = inverseTransformDirection(transformedNormal, viewMatrix).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSnowAt; varying float vSnowUp;
        float snowHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float snowNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(snowHash(i), snowHash(i + vec3(1, 0, 0)), f.x), mix(snowHash(i + vec3(0, 1, 0)), snowHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(snowHash(i + vec3(0, 0, 1)), snowHash(i + vec3(1, 0, 1)), f.x), mix(snowHash(i + vec3(0, 1, 1)), snowHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float flakes = snowNoise(vSnowAt * 3.1) * 0.6 + snowNoise(vSnowAt * 9.0) * 0.4;
        float snowCover = smoothstep(${from.toFixed(2)}, ${(from + 0.32).toFixed(2)}, vSnowUp + (flakes - 0.5) * 0.75) * ${most.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.83, 0.9), snowCover);`);
  };
  material.customProgramCacheKey = () => `snow${most}|${from}|${key}`;
  return material;
}

const FLAKES = 1400;
/** Falling snow around the place one looks at. */
export class Snowfall {
  private readonly falling = new Falling(new THREE.Vector3(0.35, -1.1, 0.15), new THREE.Vector3(0.3, -0.7, 0));
  private readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(scene: THREE.Scene) {
    const seeds = new Float32Array(FLAKES * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    this.points = new THREE.Points(geometry, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...this.falling.uniforms, uTime: { value: 0 }, uPixels: { value: 3 } },
      vertexShader: `
        uniform float uTime, uPixels; varying float vSoft;
        ${PLACE}
        void main() {
          vec3 at = placed(position.yxx, vec3(sin(uTime * 1.3 + position.z * 40.0) * 0.25, 0.0, 0.0));
          vSoft = 0.45 + 0.5 * position.z;
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
          gl_PointSize = uPixels * (0.6 + 0.8 * position.x);
        }`,
      fragmentShader: `
        varying float vSoft;
        void main() {
          float alpha = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)) * vSoft;
          gl_FragColor = vec4(vec3(1.0), alpha);
        }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
    scene.add(this.points);
  }

  update(target: THREE.Vector3, viewHeight: number, dt: number, pixelRatio: number): void {
    const { uTime, uPixels } = this.points.material.uniforms;
    uTime!.value += dt;
    this.falling.update(target, viewHeight, dt);
    uPixels!.value = pixelRatio * Math.max(2, Math.min(6, 55 / viewHeight));
  }
}
