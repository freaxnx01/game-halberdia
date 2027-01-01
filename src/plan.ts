import { seededRandom } from './random';
import { NEWER, randomMap, type RandomMap } from './randomMap';
import type { MapSize } from './water';
import { t } from './i18n';

type At = { x: number; z: number };
/** Nobody hunts them: they are there to be looked at, and the rules of the game do not know them. */
export const WILD = ['giraffe', 'elephant', 'zebra', 'camel', 'meerkat', 'wolf', 'fox', 'goat', 'frog', 'fennec', 'lynx'] as const;
export type Wild = (typeof WILD)[number];
export const isWild = (kind: string): kind is Wild => (WILD as readonly string[]).includes(kind);
export type Kind = 'hill' | 'water' | 'mire' | 'brook' | 'rock' | 'wood' | 'gold' | 'stone' | 'fish' | 'bridge' | 'ford' | 'deer' | 'roe' | 'sheep' | 'boar' | Wild;
/** `r`: the radius. For bridges and fords it says how long they are and which way they lead, see `spanOf`. */
export interface Item extends At { kind: Kind; r: number }
export type Land = 'green' | 'sand' | 'savanna';
/** A map somebody has drawn, in map units. It is small enough for the address, so a link holds all of it. */
export interface Plan { size: MapSize; land: Land; villages: At[]; items: Item[]; zones: Zone[] }
/** A place with a name, for scripts; the game itself does not know it. */
export interface Zone extends At { name: string; r: number }
export const MOST_ZONES = 12;
export const LONGEST_ZONE = 20;

const FIELDS: Record<MapSize, number> = { small: 64, medium: 96, large: 128 };
export const fieldsOfPlan = (plan: Plan): number => FIELDS[plan.size];
const LETTERS: Record<Kind, string> = { hill: 'h', water: 'w', rock: 'm', wood: 't', gold: 'g', stone: 's', fish: 'f', bridge: 'b', ford: 'o', deer: 'd', roe: 'r', sheep: 'p', boar: 'e', giraffe: 'i', elephant: 'l', zebra: 'j', camel: 'c', meerkat: 'k', wolf: 'u', fox: 'n', goat: 'a', mire: 'q', brook: 'x', frog: 'y', lynx: '1', fennec: '2' };
/** Size and landscape in one letter. */
const SHEETS: Record<Land, string> = { green: 'sml', sand: 'abc', savanna: 'def' };
const SIZES = Object.keys(FIELDS) as MapSize[];
const KINDS = Object.fromEntries(Object.entries(LETTERS).map(([kind, letter]) => [letter, kind])) as Record<string, Kind>;
const isMine = (kind: Kind) => kind === 'gold' || kind === 'stone';
const isBeast = (kind: Kind) => kind === 'deer' || kind === 'roe' || kind === 'sheep' || kind === 'boar' || isWild(kind);
const isSoft = (kind: Kind): kind is 'mire' | 'brook' => kind === 'mire' || kind === 'brook';
const isWay = (kind: Kind) => kind === 'bridge' || kind === 'ford';
/** Set one by one, not painted. */
export const isSingle = (kind: Kind) => isMine(kind) || isBeast(kind) || isWay(kind) || kind === 'fish';
/** Whoever is not named here lives everywhere. */
const HOMELAND: Partial<Record<Kind, Land[]>> = { mire: ['green'], brook: ['green'], roe: ['green'], boar: ['green'], wolf: ['green'], fox: ['green'], giraffe: ['savanna'], elephant: ['savanna'], zebra: ['savanna'], camel: ['sand'], meerkat: ['sand', 'savanna'], frog: ['green'], lynx: ['green'], fennec: ['sand'] };
export const livesIn = (kind: Kind, land: Land) => HOMELAND[kind]?.includes(land) ?? true;
/** So many herds of one kind, or there would be too much to draw. */
export const MOST_HERDS = 8;

/** A bridge is as long as it has to be, up to this many steps more than the shortest. */
const [SHORTEST, STEP, STEPS] = [4.8, 0.6, 6];
const WIDE = { bridge: 2.4, ford: 3.2 };
/** Which way it leads, and how long and wide it is. */
export function spanOf({ kind, r }: Item): { turned: boolean; long: number; wide: number } {
  const code = Math.round(r * 4) - 1;
  return { turned: code > STEPS, long: SHORTEST + (code % (STEPS + 1)) * STEP, wide: WIDE[kind as 'bridge' | 'ford'] };
}
/** From bank to bank: water in the middle, and firm and level ground at both ends. */
function leadsOver(items: Item[], item: Item): boolean {
  const { turned, long, wide } = spanOf(item);
  const solid = items.filter((i) => ['water', 'rock', 'hill'].includes(i.kind) && away(i, item) < i.r + long);
  const at = (along: number, across: number) => (turned ? { x: item.x + across, z: item.z + along } : { x: item.x + along, z: item.z + across });
  const isDry = (p: At) => solid.every((s) => away(s, p) > s.r + (s.kind === 'rock' ? 0.8 : 0));
  return solid.some((s) => s.kind === 'water' && away(s, item) < s.r - 0.5) && [-1, 1].every((end) => [-0.5, 0, 0.5].every((side) => isDry(at((end * long) / 2, side * wide))));
}
/** An address must not get longer than servers take. */
export const MOST_ITEMS = 900;
/** More would be too many to draw for a small computer. */
export const MOST_TREES = 4200;
/** Free around the middle of a village, and from there to the edge of the map and to the next village. */
const HOME = 10;
const [MARGIN, APART] = [12, 24];

const away = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z);
const tenth = (n: number) => Math.round(n * 10) / 10 + 0; // + 0 turns -0 into 0
const quarter = (r: number) => Math.min(35, Math.max(1, Math.round(r * 4))) / 4;
/** Half a turn for two sides; three and four have a corner each. */
const copies = ({ x, z }: At, sides: number): At[] => (sides > 2 ? [[x, z], [-x, -z], [-x, z], [x, -z]] : [[x, z], [-x, -z]]).map(([x, z]) => ({ x: x! + 0, z: z! + 0 }));

export function emptyPlan(size: MapSize, sides: number): Plan {
  const half = FIELDS[size] / 2;
  const first = sides > 2 ? { x: Math.round(-half * 0.55), z: Math.round(half * 0.55) } : { x: Math.round(-half * 0.45), z: Math.round(half * 0.12) };
  return { size, land: 'green', villages: copies(first, sides).slice(0, sides), items: [], zones: [] };
}

/** Names may have any letters, an address may not. */
const toName = (names: string[]) => btoa(String.fromCharCode(...new TextEncoder().encode(names.join('\n')))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
function fromName(code: string): string[] {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))).split('\n'); } catch { return []; }
}
export const isZoneName = (name: string | undefined): name is string => !!name && name.length <= LONGEST_ZONE && name.trim() === name && !/[\p{C}'"\\]/u.test(name);

/** One letter for the kind, two digits each for the place, one for the size. */
export function writePlan({ size, land, villages, items, zones }: Plan): string {
  const at = ({ x, z }: At) => [x, z].map((n) => Math.round((n + 64) * 10).toString(36).padStart(2, '0')).join('');
  return `1${SHEETS[land][SIZES.indexOf(size)]}${villages.map((v) => `v${at(v)}0`).join('')}${items.map((i) => `${LETTERS[i.kind]}${at(i)}${Math.round(i.r * 4).toString(36)}`).join('')}${zones.map((z) => `z${at(z)}${Math.round(z.r * 4).toString(36)}`).join('')}${zones.length ? `.${toName(zones.map((z) => z.name))}` : ''}`;
}

/** Null for what is no map. It may come from anybody, so whatever could not have been drawn is left out. */
export function readPlan(whole: string): Plan | null {
  const [code, named = ''] = whole.split('.') as [string, string?];
  const names = fromName(named);
  const land = (Object.keys(SHEETS) as Land[]).find((l) => code[1] && SHEETS[l].includes(code[1]));
  const size = land && SIZES[SHEETS[land].indexOf(code[1]!)];
  if (code[0] !== '1' || !size || !/^[a-z0-9]*$/.test(code) || (code.length - 2) % 6 || code.length > 2 + (MOST_ITEMS + 4 + MOST_ZONES) * 6) return null;
  const plan: Plan = { size, land, villages: [], items: [], zones: [] };
  for (let i = 2; i < code.length; i += 6) {
    const number = (from: number, to: number) => parseInt(code.slice(i + from, i + to), 36);
    const [x, z, r] = [tenth(number(1, 3) / 10 - 64), tenth(number(3, 5) / 10 - 64), number(5, 6) / 4];
    if (![x, z, r].every(Number.isFinite)) return null;
    if (code[i] === 'v') plan.villages.push({ x, z });
    else if (code[i] === 'z') {
      const [n, half] = [plan.zones.length, FIELDS[size] / 2];
      if (n < MOST_ZONES && r > 0 && Math.max(Math.abs(x), Math.abs(z)) <= half) plan.zones.push({ name: isZoneName(names[n]) && !plan.zones.some((o) => o.name === names[n]) ? names[n] : freeZone(plan), x, z, r });
    } else if (KINDS[code[i]!]) plan.items.push({ kind: KINDS[code[i]!]!, x, z, r });
    else return null;
  }
  if (!isSettled(plan.villages, FIELDS[size])) return null;
  const all = plan.items;
  const herds = new Map<Kind, number>();
  const isTooMany = ({ kind }: Item) => { herds.set(kind, (herds.get(kind) ?? 0) + 1); return isWild(kind) && herds.get(kind)! > MOST_HERDS; };
  plan.items = all.filter((item) => item.r > 0 && !refusal({ ...plan, items: all }, item, true) && !isTooMany(item));
  while (treesOf(plan).length > MOST_TREES) plan.items.splice(plan.items.map((i) => i.kind).lastIndexOf('wood'), 1);
  return plan;
}
function freeZone({ zones }: Plan): string {
  let n = 1;
  while (zones.some((z) => z.name === t`Gebiet ${n}`)) n++;
  return t`Gebiet ${n}`;
}
/** A new area, or the same plan if there are too many. */
export function withZone(plan: Plan, at: At, r: number): Plan {
  if (plan.zones.length >= MOST_ZONES) return plan;
  return moveZone({ ...plan, zones: [...plan.zones, { name: freeZone(plan), ...at, r: quarter(r) }] }, plan.zones.length, at);
}
const changeZone = (plan: Plan, which: number, more: Partial<Zone>): Plan => ({ ...plan, zones: plan.zones.map((z, i) => (i === which ? { ...z, ...more } : z)) });
export function moveZone(plan: Plan, which: number, { x, z }: At): Plan {
  const half = FIELDS[plan.size] / 2;
  const inside = (n: number) => tenth(Math.max(-half, Math.min(half, n)));
  return changeZone(plan, which, { x: inside(x), z: inside(z) });
}
export const resizeZone = (plan: Plan, which: number, r: number): Plan => (plan.zones[which] && plan.zones[which].r !== quarter(r) ? changeZone(plan, which, { r: quarter(r) }) : plan);
/** Two areas never have the same name; then it stays as it was. */
export function nameZone(plan: Plan, which: number, name: string): Plan {
  const wanted = name.replace(/['"\\]/g, '').trim();
  return isZoneName(wanted) && plan.zones[which] && !plan.zones.some((z) => z.name === wanted) ? changeZone(plan, which, { name: wanted }) : plan;
}
export const withoutZone = (plan: Plan, which: number): Plan => ({ ...plan, zones: plan.zones.filter((_, i) => i !== which) });
/** The one on top here, -1 for none. */
export const zoneAt = ({ zones }: Plan, at: At): number => zones.reduce((best, z, i) => (away(z, at) <= z.r ? i : best), -1);

export const villagesOf = (code: string): number => readPlan(code)?.villages.length ?? 0;

export const isSettled = (villages: At[], fields: number) => villages.length >= 2 && villages.length <= 4
  && villages.every((v, i) => Math.max(Math.abs(v.x), Math.abs(v.z)) <= fields / 2 - MARGIN && villages.every((o, k) => k === i || away(o, v) >= APART));

/** Why this cannot be there, empty when it can. */
function refusal({ size, land, villages, items }: Plan, item: Item, exists = false): string {
  const edge = FIELDS[size] / 2 - (isMine(item.kind) ? 3 : item.kind === 'fish' || isBeast(item.kind) ? 1 : isWay(item.kind) ? 4 : 0);
  if (Math.max(Math.abs(item.x), Math.abs(item.z)) > edge) return t('Zu nahe am Rand');
  const home = Math.min(...villages.map((v) => away(v, item)));
  if (isSoft(item.kind) && !livesIn(item.kind, land)) return t('Dafür ist es hier zu trocken');
  if ((item.kind === 'water' || item.kind === 'rock' || isSoft(item.kind)) && home < HOME + item.r) return t('Ein Dorf braucht hier Platz');
  if (item.kind === 'hill' && home < HOME - 1.5 + item.r) return t('Ein Dorf braucht hier Platz');
  if ((isMine(item.kind) || isWay(item.kind) || isBeast(item.kind)) && home < HOME) return t('Ein Dorf braucht hier Platz');
  if (!livesIn(item.kind, land)) return t('Dieses Tier lebt hier nicht');
  if (item.kind === 'fish' && !items.some((i) => i.kind === 'water' && away(i, item) < i.r - 0.9)) return t('Fische brauchen Wasser');
  if (isWay(item.kind)) {
    if (item.r * 4 > 2 * (STEPS + 1) || !leadsOver(items, item)) return t`Eine ${item.kind === 'bridge' ? t('Brücke') : t('Furt')} braucht schmales Wasser mit flachem Ufer`;
    if (items.some((i) => isWay(i.kind) && !(i.x === item.x && i.z === item.z) && away(i, item) < 6)) return t('Zu nahe an der nächsten');
    return '';
  }
  if (items.some((i) => isWay(i.kind) && away(i, item) < 3 && (isSingle(item.kind)))) return t('Da ist schon etwas');
  if ((isMine(item.kind) || isBeast(item.kind)) && items.some((i) => ((i.kind === 'water' || i.kind === 'rock') && away(i, item) < i.r + 1.4) || (isSoft(i.kind) && away(i, item) < i.r + 0.6))) return t('Hier ist kein fester Boden');
  if (!exists && isWild(item.kind) && items.filter((i) => i.kind === item.kind).length >= MOST_HERDS) return t('Davon gibt es schon genug');
  if (!exists && isSingle(item.kind) && items.some((i) => isSingle(i.kind) && away(i, item) < (isBeast(i.kind) && isBeast(item.kind) ? 2.4 : 1.3))) return t('Da ist schon etwas');
  return '';
}

/** The same for something that is already in the plan. */
export const whyNot = (plan: Plan, item: Item): string => refusal(plan, item, true);

/** What has to go when this comes: what is new wins. */
function yields(old: Item, item: Item): boolean {
  if (old.kind === item.kind) return !isSingle(item.kind) && away(old, item) + old.r <= item.r + 0.01;
  const solid = (kind: Kind) => kind === 'water' || kind === 'rock' || kind === 'hill';
  if (solid(old.kind) && solid(item.kind)) return away(old, item) < old.r + item.r;
  if ((isSoft(old.kind) && ['rock', 'hill'].includes(item.kind)) || (isSoft(item.kind) && ['rock', 'hill'].includes(old.kind))) return away(old, item) < old.r + item.r;
  if (isSoft(item.kind)) return (isMine(old.kind) || isBeast(old.kind)) && away(old, item) < item.r + 0.6;
  if (isWay(item.kind)) return isSingle(old.kind) && away(old, item) < 3;
  return (item.kind === 'water' || item.kind === 'rock') && (isMine(old.kind) || isBeast(old.kind)) && away(old, item) < item.r + 1.4;
}
/** Fish without water and bridges without a river go as well. */
const withoutStranded = (plan: Plan): Plan => ({ ...plan, items: plan.items.filter((i) => (i.kind !== 'fish' && !isWay(i.kind)) || !refusal(plan, i, true)) });
/** After a village has moved or the landscape has changed. */
const cleared = (plan: Plan): Plan => withoutStranded({ ...plan, items: plan.items.filter((i) => i.kind === 'fish' || isWay(i.kind) || !refusal(plan, i, true)) });
export const withLand = (plan: Plan, land: Land): Plan => (land === plan.land ? plan : cleared({ ...plan, land }));

/** The plan with this in it, for all sides alike if `even`; or why that does not work. The same plan when it changes nothing. */
export function put(plan: Plan, item: Item, even: boolean): Plan | string {
  const r = isSingle(item.kind) ? 1 : quarter(item.r);
  const places = even ? copies(item, plan.villages.length) : [item];
  let now = plan;
  for (const [i, { x, z }] of places.entries()) {
    const one: Item = { kind: item.kind, x: tenth(x), z: tenth(z), r };
    if (isWay(one.kind)) {
      // on the grid of the buildings, or nobody could build it again
      [one.x, one.z] = [Math.round(x * 2) / 2 + 0, Math.round(z * 2) / 2 + 0];
      const lengths = Array.from({ length: STEPS + 1 }, (_, n) => [n + 1, n + STEPS + 2]).flat();
      one.r = (lengths.find((code) => leadsOver(now.items, { ...one, r: code / 4 })) ?? 1) / 4;
    }
    if (now.items.some((o) => o.kind === one.kind && (o.r >= r || isWay(o.kind)) && away(o, one) < (i || isWay(o.kind) ? 0.01 : r * 0.3))) { if (i) continue; return plan; }
    const why = refusal(now, one);
    if (why && !i) return why;
    if (why) continue;
    now = withoutStranded({ ...now, items: [...now.items.filter((o) => !yields(o, one)), one] });
  }
  if (now.items.length > MOST_ITEMS) return t('Mehr passt nicht auf die Karte');
  if (item.kind === 'wood' && treesOf(now).length > MOST_TREES) return t('Mehr Wald schafft das Spiel nicht');
  return now;
}

/** So much further away it may be from one village than from another, and is still fair to all. */
const FAIR = 5;
/** Where this comes to stand: for all sides alike, or once if it lies in the middle anyway. The first is the place itself. */
export function placesOf({ villages }: Plan, at: At, even: boolean): At[] {
  const homes = villages.map((v) => away(v, at));
  return even && Math.max(...homes) - Math.min(...homes) > FAIR ? copies(at, villages.length) : [at];
}
/** From 0 to 1, different for each copy of a place. */
const whim = ({ x, z }: At, salt: number) => chance(x + 200, z + 200, salt);
/** As `put`, but as nature makes it: no lake and no mountain is a circle, and none is the exact copy of another. */
export function dab(plan: Plan, item: Item, even: boolean): Plan | string {
  if (item.kind !== 'water' && item.kind !== 'rock' && item.kind !== 'mire') return put(plan, item, even);
  let now = plan;
  for (const [i, at] of placesOf(plan, item, even).entries()) {
    // close to the middle it would only become twice as wide
    if (i && away(item, at) < item.r * 1.6) continue;
    // a brook stays a brook, so that a bridge fits
    const wild = item.r < 2 ? 0.14 : 0.3;
    const [turn, off] = [whim(at, 5) * Math.PI * 2, whim(at, 6) * wild * item.r];
    const one: Item = { kind: item.kind, x: at.x + Math.cos(turn) * off, z: at.z + Math.sin(turn) * off, r: item.r * (1 - wild * 0.75 + whim(at, 7) * wild * 1.2) };
    const next = put(now, one, false);
    if (typeof next === 'string') { if (i) continue; return next; }
    now = next;
    if (item.r < 2 || whim(at, 8) > 0.6) continue;
    // a bay, or a spur
    const [side, small] = [whim(at, 9) * Math.PI * 2, item.r * (0.35 + whim(at, 10) * 0.25)];
    const bay = put(now, { kind: item.kind, x: at.x + Math.cos(side) * item.r * 0.95, z: at.z + Math.sin(side) * item.r * 0.95, r: small }, false);
    if (typeof bay !== 'string') now = bay;
  }
  return now;
}

export function erase(plan: Plan, at: At, r: number, even: boolean): Plan {
  const places = even ? copies(at, plan.villages.length) : [at];
  const items = plan.items.filter((i) => places.every((p) => away(p, i) > (isSingle(i.kind) ? r + (isWay(i.kind) ? 1.2 : 0.6) : Math.max(r, i.r))));
  return items.length === plan.items.length ? plan : withoutStranded({ ...plan, items });
}

/** The same plan if there is no room for a village. What stands in its way goes. */
export function moveVillage(plan: Plan, which: number, to: At, even: boolean): Plan {
  const most = FIELDS[plan.size] / 2 - MARGIN;
  const at = { x: Math.round(Math.max(-most, Math.min(most, to.x))) + 0, z: Math.round(Math.max(-most, Math.min(most, to.z))) + 0 };
  const count = plan.villages.length;
  // every copy turned the same way again is the first one
  const villages = even ? copies(copies(at, count)[which]!, count).slice(0, count) : plan.villages.map((v, i) => (i === which ? at : v));
  if (!isSettled(villages, FIELDS[plan.size]) || villages.every((v, i) => away(v, plan.villages[i]!) === 0)) return plan;
  return cleared({ ...plan, villages });
}

export function withVillages(plan: Plan, count: number): Plan {
  if (count === plan.villages.length) return plan;
  return cleared({ ...plan, villages: emptyPlan(plan.size, count).villages });
}

/** From 0 to 1, always the same for this place and all its copies. */
function chance(x: number, z: number, salt: number): number {
  const [a, b] = [Math.round(Math.abs(x) * 20), Math.round(Math.abs(z) * 20)];
  let t = Math.imul(a * 73_856 + b * 19_349_663 + salt * 83_492_791, 0x5bd1e995);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
}

/** How a herd stands around its place. */
const HERDS: Partial<Record<Kind, [number, number][]>> = { deer: [[0, 0], [0.9, 0.3], [-0.6, 0.8], [0.3, -0.9]], roe: [[0, 0], [0.7, 0.3], [-0.2, 0.7]], sheep: [[0, 0], [0.7, 0.2], [-0.5, 0.6], [0.2, -0.7], [-0.7, -0.2]], boar: [[0, 0]],
  elephant: [[0, 0], [1.6, 0.9]], zebra: [[0, 0], [0.9, 0.5], [-0.6, 0.9], [0.4, -0.9], [-0.9, -0.4]], meerkat: [[0, 0], [0.4, 0.15], [-0.25, 0.4], [0.1, -0.45], [-0.45, -0.2]], wolf: [[0, 0], [0.8, 0.4], [-0.5, 0.8]], fox: [[0, 0]], lynx: [[0, 0]], frog: [[0, 0], [0.5, 0.3], [-0.3, 0.5]], fennec: [[0, 0], [0.7, 0.3], [-0.2, 0.7]], goat: [[0, 0], [0.6, 0.3], [-0.4, 0.5]] };
/** What can be hunted. */
export const beastsOf = ({ items }: Plan): { name: string; x: number; z: number }[] => items.filter((i) => !isWild(i.kind)).flatMap((i) => (HERDS[i.kind] ?? []).map(([dx, dz]) => ({ name: i.kind, x: i.x + dx, z: i.z + dz })));

/** Those that are only there to be looked at, one by one. Giraffes and camels are a herd in one place, see oasis.ts. */
export const wildOf = ({ items }: Plan): { kind: Wild; x: number; z: number }[] => items.flatMap(({ kind, x, z }) => (isWild(kind) ? (HERDS[kind] ?? [[0, 0]]).map(([dx, dz]) => ({ kind, x: x + dx!, z: z + dz! })) : []));

/** Where trees stand: in the woods, with an uneven edge, and not on anything else. `kind`: from 0 to 1. */
export function treesOf({ size, villages, items }: Plan): (At & { kind: number })[] {
  const woods = items.filter((i) => i.kind === 'wood');
  if (!woods.length) return [];
  const others = items.flatMap((i) => (i.kind === 'water' || i.kind === 'rock' ? [{ ...i, r: i.r + 0.6 }] : isSoft(i.kind) ? [{ ...i, r: i.r + 0.45 }] : isMine(i.kind) ? [{ ...i, r: 1.6 }] : isWay(i.kind) ? [{ ...i, r: spanOf(i).long / 2 + 0.6 }] : []));
  const [half, gap] = [FIELDS[size] / 2, size === 'small' ? 1.3 : 1.5];
  const trees: (At & { kind: number })[] = [];
  const rows = Math.floor((half - 0.8) / gap);
  // only what lies in a wood is looked at, and only once
  const seen = new Uint8Array(4 * rows * rows);
  const from = (n: number) => Math.max(-rows, Math.floor(n / gap - 0.5));
  const to = (n: number) => Math.min(rows - 1, Math.ceil(n / gap - 0.5));
  for (const w of woods) for (let i = from(w.x - w.r - 1); i <= to(w.x + w.r + 1); i++) for (let k = from(w.z - w.r - 1); k <= to(w.z + w.r + 1); k++) {
    const cell = (i + rows) * 2 * rows + k + rows;
    if (seen[cell]) continue;
    const [gx, gz] = [(i + 0.5) * gap, (k + 0.5) * gap];
    const p = { x: gx + Math.sign(gx) * (chance(gx, gz, 1) - 0.5) * 0.8, z: gz + Math.sign(gz) * (chance(gx, gz, 2) - 0.5) * 0.8 };
    const rim = (chance(gx, gz, 3) - 0.6) * 0.9;
    if (away(w, p) >= w.r + rim) continue;
    seen[cell] = 1;
    if (villages.some((v) => away(v, p) < HOME - 1.4) || others.some((o) => away(o, p) < o.r)) continue;
    // the same kind stands together
    const wave = Math.sin(Math.abs(p.x) / 4 + 1) + Math.sin(Math.abs(p.z) / 4 + 2);
    trees.push({ ...p, kind: Math.min(0.999, Math.max(0, 0.5 + wave * 0.22 + (chance(gx, gz, 4) - 0.5) * 0.5)) });
  }
  return trees;
}

/** As the maps are that come from a number. */
export function planMap({ villages, items }: Plan): RandomMap {
  const of = (kind: Kind) => items.filter((i) => i.kind === kind).map(({ x, z, r }) => ({ x, z, r }));
  const soft = items.flatMap(({ kind, x, z, r }) => (isSoft(kind) ? [{ kind, x, z, r }] : []));
  return {
    ...(soft.length ? { soft } : {}),
    villages, lakes: of('water'), rocks: of('rock'), shoals: of('fish').map(({ x, z }) => ({ x, z })),
    hills: of('hill').map(({ x, z, r }) => ({ x, z, foot: r, top: r * 0.34, height: 0.5 + r * 0.24 })),
    mines: items.flatMap(({ kind, x, z }) => (kind === 'gold' || kind === 'stone' ? [{ ore: kind, x, z }] : [])),
    river: [], strait: [], passes: [],
    crossings: items.flatMap((i) => {
      if (!isWay(i.kind)) return [];
      const { turned, long, wide } = spanOf(i);
      return [{ kind: i.kind as 'bridge' | 'ford', x: i.x, z: i.z, long: turned ? wide : long, wide: turned ? long : wide }];
    }),
  };
}

/** Something to begin with: hills, a lake or mountains, mines, and groves; the same for all sides. */
export function randomPlan(seed: number, sides: number, size: MapSize, land: Land = 'green'): Plan {
  const fields = FIELDS[size];
  const map = randomMap(seed % NEWER || 1, sides, fields);
  let plan: Plan = { size, land, villages: isSettled(map.villages, fields) ? map.villages : emptyPlan(size, sides).villages, items: [], zones: [] };
  const add = (kind: Kind, list: (At & { r?: number })[], even = false) => {
    for (const { x, z, r } of list) {
      const next = dab(plan, { kind, x, z, r: r ?? 1 }, even);
      if (typeof next !== 'string') plan = next;
    }
  };
  add('hill', map.hills.map((h) => ({ ...h, r: h.foot })));
  add('water', map.lakes);
  add('rock', map.rocks);
  for (const { ore, x, z } of map.mines) add(ore, [{ x, z }]);
  add('fish', map.shoals);
  const random = seededRandom(seed * 31 + 7);
  const groves = Math.round((sides > 2 ? 9 : 14) * (fields / 64) ** 2);
  for (let i = 0; i < groves; i++) add('wood', [{ x: (random() - 0.5) * fields * 0.92, z: (random() - 0.5) * fields * 0.92, r: 1.8 + random() * 2.4 }], true);
  // wood enough for everybody near the village
  for (const v of plan.villages.slice(0, 1)) for (const [dx, dz] of [[-9.5, 9], [-9.5, -9]] as const) add('wood', [{ x: v.x - Math.sign(v.x) * dx, z: v.z + dz, r: 3 }], true);
  return plan;
}

/** What makes a map hard to play; it can be played all the same. */
export function warnings(plan: Plan): string[] {
  const { villages, items } = plan;
  const trees = treesOf(plan);
  const said: string[] = [];
  const name = (i: number) => t`Dorf ${i + 1}`;
  villages.forEach((v, i) => { if (trees.filter((t) => away(t, v) < 22).length < 40) said.push(t`${name(i)} hat kaum Wald in der Nähe.`); });
  const reached = (kinds: Kind[]) => {
    const half = FIELDS[plan.size] / 2;
    const key = (x: number, z: number) => (x + half) * 1000 + z + half;
    const seen = new Set<number>(), solid = new Set<number>();
    for (const c of items) if (kinds.includes(c.kind)) for (let x = Math.floor(c.x - c.r); x <= c.x + c.r + 1; x++) for (let z = Math.floor(c.z - c.r); z <= c.z + c.r + 1; z++) if (away(c, { x, z }) < c.r + 0.5) solid.add(key(x, z));
    const start = { x: Math.round(villages[0]!.x), z: Math.round(villages[0]!.z) };
    for (const i of items) if (isWay(i.kind)) {
      const { turned, long, wide } = spanOf(i);
      const [w, d] = turned ? [wide / 2, long / 2] : [long / 2, wide / 2];
      for (let x = Math.ceil(i.x - w); x <= i.x + w; x++) for (let z = Math.ceil(i.z - d); z <= i.z + d; z++) solid.delete(key(x, z));
    }
    const queue = [start];
    seen.add(key(start.x, start.z));
    for (const { x, z } of queue) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next = { x: x + dx, z: z + dz };
      if (Math.max(Math.abs(next.x), Math.abs(next.z)) >= half || seen.has(key(next.x, next.z)) || solid.has(key(next.x, next.z))) continue;
      seen.add(key(next.x, next.z));
      queue.push(next);
    }
    return villages.map((v) => seen.has(key(Math.round(v.x), Math.round(v.z))));
  };
  const [byLand, byAny] = [reached(['water', 'rock']), reached(['rock'])];
  villages.forEach((_, i) => {
    if (!byAny[i]) said.push(t`${name(i)} ist nicht erreichbar.`);
    else if (!byLand[i]) said.push(t`${name(i)} ist nur mit Schiffen erreichbar.`);
  });
  return said;
}

/** The biggest lake one can walk around, for the animals that come to drink; none when there are only rivers. */
export function pondIn({ size, items }: Plan): Item[] {
  const left = new Set(items.filter((i) => i.kind === 'water'));
  let best: { lake: Item[]; r: number } | null = null;
  for (const first of left) {
    left.delete(first);
    const lake = [first];
    for (const c of lake) for (const o of left) if (away(c, o) < c.r + o.r) { left.delete(o); lake.push(o); }
    const [xs, zs] = [lake.flatMap((c) => [c.x - c.r, c.x + c.r]), lake.flatMap((c) => [c.z - c.r, c.z + c.r])];
    const [x, z] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
    const [r, half] = [Math.max(...lake.map((c) => away(c, { x, z }) + c.r)), FIELDS[size] / 2];
    if (r < 9 && r > 1.5 && lake.some((c) => away(c, { x, z }) < c.r) && Math.max(Math.abs(x), Math.abs(z)) + r < half - 2.5 && (!best || r > best.r)) best = { lake, r };
  }
  return best?.lake ?? [];
}
