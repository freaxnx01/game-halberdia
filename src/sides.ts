import { ALL_CIVS, PERIODS, periodOf, type Civ } from './sim/rules';

/** Who plays: the player in the west, the opponent in the east, and perhaps one or two more. Everybody against everybody. */
export interface Sides { own: Civ; rival: Civ; more?: Civ[] }
export const allOf = ({ own, rival, more = [] }: Sides): [Civ, Civ, ...Civ[]] => [own, rival, ...more];
/** There are four corners on the map. */
export const MORE = 2;
const KEY = 'rts.sides';

/** Who stood against whom in history. */
const AGAINST: Record<Civ, Civ> = { england: 'france', france: 'england', swiss: 'habsburg', habsburg: 'swiss', vikings: 'saxons', saxons: 'vikings', picts: 'vikings', scots: 'england', irish: 'vikings', ottomans: 'habsburg', hussites: 'habsburg', poland: 'ottomans', sweden: 'poland' };

/** Somebody else from the same time. */
export function rivalFor(own: Civ, wanted?: Civ): Civ {
  return wanted && wanted !== own && PERIODS[periodOf(own)].civs.includes(wanted) ? wanted : AGAINST[own];
}

/** From the address, otherwise what was chosen last time. All sides are from the same time and never the same. */
export function readSides(search: string, stored: string | null): Sides {
  const params = new URLSearchParams(search);
  const [lastOwn, lastRival, ...lastMore] = (stored ?? '').split('|');
  const civ = (name: string | null | undefined) => ALL_CIVS.find((c) => c === name);
  const own = civ(params.get('own')) ?? civ(lastOwn) ?? 'england';
  const wanted = civ(params.get('rival')) ?? civ(lastRival);
  const rival = rivalFor(own, wanted);
  if (params.has('mode') && params.get('mode') !== 'draw') return { own, rival };
  const others = params.has('own') || params.has('more') ? (params.get('more') ?? '').split(',') : lastMore;
  const more = PERIODS[periodOf(own)].civs.filter((c) => c !== own && c !== rival && others.includes(c)).sort((a, b) => others.indexOf(a) - others.indexOf(b)).slice(0, MORE);
  return more.length ? { own, rival, more } : { own, rival };
}
function remembered(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function rememberSides(all: Sides): void {
  try { localStorage.setItem(KEY, allOf(all).join('|')); } catch { /* only for this visit */ }
}

export const sides: Sides = readSides(globalThis.location?.search ?? '', remembered());
