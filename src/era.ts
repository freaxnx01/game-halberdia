import { LAST_AGE, TRAINING, type Age, type Civ } from './sim/rules';

/** When a game takes place: the year of a battle, or the age that was chosen to begin in. */
export interface Era { year?: number; from?: Age; /** What stands at the beginning of a free battle. */ start?: Start }
export type Start = 'village' | 'centre' | 'nothing';
/** As in most games of this kind: one town centre, and the rest is up to the player. */
export const USUAL_START: Start = 'centre';
/** Without any of these nobody has chosen a game yet. An address that has some, but says nothing about the start, is older than the choice and means a village. */
const CHOSEN = ['own', 'rival', 'more', 'map', 'water', 'season', 'seed', 'plan', 'rules', 'script', 'net', 'from', 'mode', 'campaign', 'daily'];
/** Revolutions begin here; whatever happened before knows nothing of them. */
export const MODERN_TIMES = 1700;
/** And the age of industry, with its magazine rifles. */
export const INDUSTRY = 1859;

export const ERA_KEYS = ['year', 'from', 'start'] as const;
export function readEra(search: string): Era {
  const params = new URLSearchParams(search);
  const [year, from] = [Number(params.get('year')), Number(params.get('from'))];
  if (Number.isInteger(year) && year! > 0 && year! < 1915) return { year: year! };
  const start = (['village', 'centre', 'nothing'] as const).find((s) => s === params.get('start')) ?? (CHOSEN.some((key) => params.has(key)) ? undefined : USUAL_START);
  return { ...(from === 2 || from === 3 || from === 4 ? { from } : {}), ...(start ? { start } : {}) };
}

/** Only in a free battle; other games are made for a village. */
export function startOf(search: string): Start {
  const params = new URLSearchParams(search);
  return ['mode', 'campaign', 'daily'].some((key) => params.has(key)) ? 'village' : readEra(search).start ?? 'village';
}

/** The age everybody starts in, as far as they get, and the last one there is. */
export function agesOf({ year, from }: Era): { from?: Age; until?: Age } {
  if (year) return year < MODERN_TIMES ? { until: 2 } : year < INDUSTRY ? { from: 3, until: 3 } : { from: 4 };
  return from && from > 1 ? { from } : {};
}
/** Missions and the map of the day are made for what one has there; they keep it. */
export const isStocked = (search: string): boolean => !['mode', 'campaign', 'daily'].some((key) => new URLSearchParams(search).has(key));
export const firstAge = (civ: Civ, from: Age = 1): Age => Math.min(from, LAST_AGE[civ]) as Age;

/** What the first soldiers are at the beginning of a later age. */
const NEWER: Record<string, string[]> = { infantry: ['fusilier', 'line'], pikeman: ['fusilier', 'line'], archer: ['fusilier', 'rifleman', 'line', 'gunner'] };
export function upToDate(civ: Civ, kind: string, age: Age): string {
  return NEWER[kind]?.find((k) => { const rule = TRAINING[civ][k]; return rule?.age !== undefined && rule.age > 1 && rule.age <= age; }) ?? kind;
}
