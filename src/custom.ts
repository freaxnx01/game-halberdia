import {
  ALL_CIVS, BUILDINGS, FIGHTERS, GATHER_MS, SPEEDS, START_STOCK, strengthen, TRAINING, healthOfType, type BuildingType, type Civ, type Resource, type Source, type Stock,
} from './sim/rules';
import { t } from './i18n';

/** What can be chosen, in percent of the usual. */
export const PERCENT = [25, 50, 75, 100, 150, 200, 300, 500];
/** What a village can begin with, of each kind. */
export const SUPPLIES = [0, 100, 200, 300, 400, 600, 1000, 2000, 5000];
export type Pace = 'gather' | 'build' | 'train';
export type Trait = 'cost' | 'health' | 'attack' | 'pace';
/** Percent of the usual; `off`: nobody can have it. */
export type Change = Partial<Record<Trait, number>> & { off?: true };
/** Other rules for one game, the same for all sides; only names and colours belong to one side. */
export interface Custom {
  stock: Partial<Stock>;
  work: Partial<Record<Pace, number>>;
  units: Record<string, Change>;
  buildings: Record<string, Change>;
  names: Partial<Record<Civ, string>>;
  colours: Partial<Record<Civ, number>>;
}
export const usual = (): Custom => ({ stock: {}, work: {}, units: {}, buildings: {}, names: {}, colours: {} });

// Their places in these lists stand in links and saved games: only ever add at the end.
const UNITS = ['citizen', 'infantry', 'archer', 'cavalry', 'pikeman', 'gunner', 'cavalier', 'cannon', 'ram', 'catapult', 'trebuchet', 'siege_tower', 'ballista', 'wagon', 'horsearcher', 'footknight', 'berserker', 'shieldmaid', 'guard',
  'line', 'rifleman', 'hussar', 'fieldgun', 'hero', 'marshal', 'fishing_boat', 'transport', 'warship', 'carrack', 'fireship', 'liner', 'vasa', 'wallace', 'druid', 'scout', 'crossbow', 'grenadier', 'dragoon', 'monk', 'spy', 'slinger', 'mortar', 'fusilier', 'maxim', 'quickgun', 'cruiser', 'balloon', 'monoplane', 'airship', 'general', 'armoured_car', 'minelayer', 'skygun', 'howitzer', 'torpedo_boat', 'ambulance', 'submarine', 'searchlight', 'cyclist', 'organ_gun', 'horsegun', 'galley', 'musician', 'tell', 'bubenberg', 'royaume'];
const TYPES: BuildingType[] = ['house', 'settlement', 'barracks', 'stable', 'siege_workshop', 'temple', 'town_center', 'farm', 'wall', 'gate', 'tower', 'trench', 'fireball', 'dock', 'bridge', 'powder', 'petard', 'wonder', 'mill', 'market', 'lighthouse', 'school', 'fort', 'factory', 'towngate', 'postern', 'brewery', 'pit', 'keep', 'sap', 'palisade', 'rampart', 'stakes', 'moat', 'drawbridge', 'wicket', 'smithy', 'station', 'airfield', 'wire', 'caltrops'];
/** On the buildings, and brighter on the small map. */
export const COLOURS: [name: string, cloth: string, dot: string][] = [[t('Rot'), '#c42a1c', '#ff4a34'], [t('Blau'), '#2450c8', '#4f86ff'], [t('Gelb'), '#e8b010', '#ffea2e'], [t('Weiss'), '#ece6d8', '#ffffff'], [t('Violett'), '#7a3f9c', '#c98aff'],
  [t('Türkis'), '#12908c', '#2fe0d6'], [t('Orange'), '#e08c1a', '#ffa52e'], [t('Grün'), '#3c8a3a', '#63d860'], [t('Hellblau'), '#5fa3d8', '#9fd4ff'], [t('Schwarz'), '#2e2c30', '#a3a0ad']];
/** Without these no village lives. */
export const NEEDED = ['citizen', 'town_center', 'house', 'settlement', 'farm'];
export const LONGEST_NAME = 16;
/** Only what is a name: it is shown to others as well. */
export const cleanName = (text: string): string => text.replace(/[^\p{L}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, LONGEST_NAME);

const START_STOCK_USUAL: Stock = { ...START_STOCK };
const RESOURCES: Record<Resource, string> = { food: 'f', wood: 'w', gold: 'g', stone: 's' };
const PACES: Record<Pace, string> = { gather: 'g', build: 'b', train: 't' };
const TRAITS: Record<Trait, string> = { cost: 'c', health: 'h', attack: 'a', pace: 'p' };
const keyOf = <T extends string>(all: Record<T, string>, letter: string) => (Object.keys(all) as T[]).find((k) => all[k] === letter);
const two = (n: number) => n.toString(36).padStart(2, '0');

/** Small letters and digits only, for the address; empty when everything is as usual. */
export function writeCustom({ stock, work, units, buildings, names, colours }: Custom): string {
  const parts: string[] = [];
  for (const [r, n] of Object.entries(stock)) if (n !== START_STOCK_USUAL[r as Resource]) parts.push(`s${RESOURCES[r as Resource]}${SUPPLIES.indexOf(n)}`);
  for (const [p, n] of Object.entries(work)) if (n !== 100) parts.push(`t${PACES[p as Pace]}${PERCENT.indexOf(n)}`);
  for (const [letter, list, all] of [['u', units, UNITS], ['b', buildings, TYPES as string[]]] as const) for (const [key, change] of Object.entries(list)) {
    const at = `${letter}${two(all.indexOf(key))}`;
    if (change.off) parts.push(`${at}x0`);
    for (const [trait, n] of Object.entries(change)) if (trait !== 'off' && n !== 100) parts.push(`${at}${TRAITS[trait as Trait]}${PERCENT.indexOf(n as number)}`);
  }
  for (const [civ, name] of Object.entries(names)) {
    const clean = cleanName(name);
    if (clean) parts.push(`n${ALL_CIVS.indexOf(civ as Civ).toString(36)}${clean.length.toString(36)}${[...Array(clean.length).keys()].map((i) => clean.charCodeAt(i).toString(16).padStart(4, '0')).join('')}`);
  }
  for (const [civ, n] of Object.entries(colours)) parts.push(`k${ALL_CIVS.indexOf(civ as Civ).toString(36)}${n}`);
  return parts.join('');
}

/** Null for anything that `writeCustom` would never have written. */
export function readCustom(code: string): Custom | null {
  const made = usual();
  let at = 0;
  const take = (n: number) => code.slice(at, (at += n));
  const digit = () => { const d = take(1); return /^\d$/.test(d) ? Number(d) : Number.NaN; };
  while (at < code.length) {
    const kind = take(1);
    if (kind === 's' || kind === 't') {
      const [letter, n] = [take(1), digit()];
      if (kind === 's') {
        const r = keyOf(RESOURCES, letter);
        if (!r || SUPPLIES[n] === undefined) return null;
        made.stock[r] = SUPPLIES[n];
      } else {
        const p = keyOf(PACES, letter);
        if (!p || PERCENT[n] === undefined) return null;
        made.work[p] = PERCENT[n];
      }
    } else if (kind === 'u' || kind === 'b') {
      const [key, letter, n] = [(kind === 'u' ? UNITS : TYPES)[parseInt(take(2), 36)], take(1), digit()];
      const trait = keyOf(TRAITS, letter);
      if (!key || (letter !== 'x' && (!trait || PERCENT[n] === undefined))) return null;
      if (kind === 'b' && (trait === 'attack' || trait === 'pace')) return null;
      const change = ((kind === 'u' ? made.units : made.buildings)[key] ??= {});
      if (trait) change[trait] = PERCENT[n]!;
      else if (NEEDED.includes(key)) return null;
      else change.off = true;
    } else if (kind === 'n') {
      const [civ, long] = [ALL_CIVS[parseInt(take(1), 36)], parseInt(take(1), 36)];
      if (!civ || !(long > 0 && long <= LONGEST_NAME)) return null;
      const hex = take(long * 4);
      if (!/^[0-9a-f]+$/.test(hex) || hex.length !== long * 4) return null;
      const name = hex.match(/.{4}/g)!.map((h) => String.fromCharCode(parseInt(h, 16))).join('');
      if (cleanName(name) !== name) return null;
      made.names[civ] = name;
    } else if (kind === 'k') {
      const [civ, n] = [ALL_CIVS[parseInt(take(1), 36)], digit()];
      if (!civ || !COLOURS[n]) return null;
      made.colours[civ] = n;
    } else return null;
  }
  return made;
}

/** How many things are not as usual. */
export function countChanges(code: string | null): number {
  const c = code && readCustom(code);
  if (!c) return 0;
  const changes = (list: Record<string, Change>) => Object.values(list).reduce((sum, one) => sum + Object.keys(one).length, 0);
  return Object.keys(c.stock).length + Object.keys(c.work).length + changes(c.units) + changes(c.buildings) + Object.keys(c.names).length + Object.keys(c.colours).length;
}

const part = (n: number, percent = 100) => (percent === 100 ? n : Math.max(1, Math.round((n * percent) / 100)));
const dearer = (cost: Partial<Stock>, percent?: number): Partial<Stock> => Object.fromEntries(Object.entries(cost).map(([r, n]) => [r, part(n, percent)]));
/** An age that nobody reaches. */
const NEVER = 9 as 3;
/** From now on the game plays by these rules. Once, before anything else looks at them. */
export function applyCustom({ stock, work, units, buildings }: Custom): void {
  Object.assign(START_STOCK, stock);
  const seconds = (n: number, pace?: Pace) => (pace && work[pace] ? Math.max(0.5, Math.round((n * 1000) / work[pace]!) / 10) : n);
  for (const civ of ALL_CIVS) {
    if (work.gather) for (const source of Object.keys(GATHER_MS[civ]) as Source[]) GATHER_MS[civ][source] = Math.max(10, Math.round((GATHER_MS[civ][source] * 100) / work.gather));
    for (const type of Object.keys(BUILDINGS[civ]) as BuildingType[]) {
      const { cost, health, off } = buildings[type] ?? {};
      const rule = BUILDINGS[civ][type];
      BUILDINGS[civ][type] = { ...rule, cost: dearer(rule.cost, cost), seconds: seconds(rule.seconds, 'build'), ...(off ? { age: NEVER } : {}) };
      if (health) strengthen(civ, type, part(healthOfType(civ, type), health));
    }
    for (const kind of Object.keys(TRAINING[civ])) {
      const { cost, health, attack, pace, off } = units[kind] ?? {};
      const [rule, fighter, speed] = [TRAINING[civ][kind]!, FIGHTERS[civ][kind], SPEEDS[civ][kind]];
      TRAINING[civ][kind] = { ...rule, cost: dearer(rule.cost, cost), seconds: seconds(rule.seconds, 'train'), ...(off ? { age: NEVER } : {}) };
      if (fighter && (health || attack)) FIGHTERS[civ][kind] = { ...fighter, health: part(fighter.health, health), attack: fighter.attack && part(fighter.attack, attack) };
      if (speed && pace) SPEEDS[civ][kind] = Math.min(4, (speed * pace) / 100);
    }
  }
}

/** The rules of this page, from the address; null when they are the usual ones. */
export const custom: Custom | null = (() => {
  const code = new URLSearchParams(globalThis.location?.search ?? '').get('rules');
  const read = code ? readCustom(code) : null;
  if (read) applyCustom(read);
  return read && writeCustom(read) ? read : null;
})();
