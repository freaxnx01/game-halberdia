import { MOORS, NEWER } from './randomMap';
import { readPlan, type Plan } from './plan';
import { play } from './siege';
import { allOf, sides } from './sides';

/** Two lakes, a river with a bridge and two fords, a strait between the villages that only ships can cross, or mountains with three passes; `oasis`: a pond in the desert; `savanna`: a waterhole in dry grass. `forest`: woods almost everywhere, with clearings and ways; `islands`: one for everybody in the open sea; `random`: another one every time; `drawn`: made by a player, see plan.ts. `ground`: the practice ground with a big lake. `off`: games from before there was any water. */
export type WaterMap = 'lakes' | 'ground' | 'river' | 'strait' | 'pass' | 'oasis' | 'savanna' | 'forest' | 'islands' | 'moor' | 'random' | 'drawn' | 'off';
const MAPS: WaterMap[] = ['lakes', 'river', 'strait', 'pass', 'oasis', 'savanna', 'forest', 'islands', 'moor', 'random', 'drawn'];
const KEY = 'rts.map';

/** From the address (`map`, first it was called `water`), otherwise what was chosen last time. */
export function readWater(search: string, stored: string | null): WaterMap {
  const params = new URLSearchParams(search);
  const wanted = params.get('map') ?? params.get('water');
  if (wanted === 'off') return 'off';
  if (params.get('mode') === 'practice' && (!wanted || wanted === 'ground')) return 'ground';
  const map = MAPS.find((m) => m === (wanted ?? stored)) ?? 'lakes';
  // it stands in the address, and nowhere else
  return map === 'drawn' && !planIn(search) ? 'lakes' : map;
}
/** The map somebody has drawn, from the address. */
export const planIn = (search: string): Plan | null => readPlan(new URLSearchParams(search).get('plan') ?? '');
function remembered(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function rememberWater(map: WaterMap): void {
  try { localStorage.setItem(KEY, map); } catch { /* only for this visit */ }
}

/** It never snows or rains there, and gazelles live where the deer are elsewhere. */
export const isHot = (map: WaterMap): boolean => map === 'oasis' || map === 'savanna';

/** Made from a number, so there are as many as one likes, in several sizes. */
export const isNumbered = (map: WaterMap): boolean => map === 'random' || map === 'islands' || map === 'forest';

export type MapSize = 'small' | 'medium' | 'large';
const SIZES: MapSize[] = ['small', 'medium', 'large'];
/** The other maps are drawn by hand, for one size. Islands need the sea around them, and a forest for the largest one has more trees than a small computer can draw. */
export const sizeFor = (wanted: MapSize, map: WaterMap): MapSize => (!isNumbered(map) ? 'small' : map === 'islands' && wanted === 'small' ? 'medium' : map === 'forest' && wanted === 'large' ? 'medium' : wanted);
export const readSize = (search: string): MapSize => SIZES.find((s) => s === new URLSearchParams(search).get('size')) ?? 'small';
/** Edge of the map in fields. Three or four have a corner each, so theirs was never that small. */
export const fieldsOf = (size: MapSize, players: number): number => ({ small: players > 2 ? 80 : 64, medium: 96, large: 128 })[size];

/** A river, a strait or a chain of mountains parts two sides; for more there is only the open map, or a random one. An army that lays siege comes on foot, and it needs more room than a random map promises. */
export const mapFor = (wanted: WaterMap, players: number, siege = false, villages = 4): WaterMap => ((wanted === 'drawn' ? players > villages : players > 2 && wanted !== 'off' && !isNumbered(wanted)) || (siege && (wanted === 'strait' || wanted === 'moor' || isHot(wanted) || isNumbered(wanted) || wanted === 'drawn')) ? 'lakes' : wanted);
const drawn = planIn(globalThis.location?.search ?? '');
export const waterMap: WaterMap = mapFor(readWater(globalThis.location?.search ?? '', remembered()), allOf(sides).length, play !== 'battle', drawn?.villages.length);
/** Only while it is played on. */
export const plan: Plan | null = waterMap === 'drawn' ? drawn : null;
/** The player is drawing this map right now, see drawing.ts. */
export const drawing = !!plan && new URLSearchParams(globalThis.location?.search ?? '').get('mode') === 'draw';
export const mapSize: MapSize = sizeFor(readSize(globalThis.location?.search ?? ''), waterMap);
/** Sand and palms. */
export const isDesert = waterMap === 'oasis' || plan?.land === 'sand';
/** Dry grass and acacias. */
export const isSavanna = waterMap === 'savanna' || plan?.land === 'savanna';
export const isDry = isDesert || isSavanna;
/** From a saved game: first there was nothing, then only yes. */
export const waterOf = (saved: WaterMap | boolean | undefined): WaterMap => (saved === true ? 'lakes' : saved || 'off');

/** The number a random map is made from, 1 to 3999999; when none is given a new one from the upper quarter, where there are also rivers, passes, straits, swamps and brooks. */
export function readSeed(search: string, fresh: () => number = Math.random): number {
  const wanted = Number(new URLSearchParams(search).get('seed') ?? Number.NaN);
  return Number.isInteger(wanted) && wanted > 0 && wanted < MOORS + NEWER ? wanted : MOORS + Math.floor(fresh() * NEWER);
}
export const mapSeed = readSeed(globalThis.location?.search ?? '');
