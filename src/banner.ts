import { CHARGES } from './charges';
import type { Civ } from './sim/rules';
import { t } from './i18n';

/** Two colours in a pattern, and a sign on it. All numbers are places in the lists below. */
export interface Banner {
  pattern: number;
  first: number;
  second: number;
  /** -1: no sign. */
  charge: number;
  ink: number;
  /** Three smaller signs instead of a big one. */
  three: boolean;
}

/** Their places in the lists stand in saved banners: only ever add at the end. `light`: a metal in the words of the heralds, dark signs show on it. */
export const TINCTURES: { name: string; colour: string; light?: true }[] = [
  { name: t('Silber'), colour: '#f2efe6', light: true }, { name: t('Gold'), colour: '#f0bd2c', light: true }, { name: t('Rot'), colour: '#c3271d' }, { name: t('Blau'), colour: '#1f4fa8' }, { name: t('Grün'), colour: '#2f7d3a' },
  { name: t('Schwarz'), colour: '#242226' }, { name: t('Purpur'), colour: '#6f3488' }, { name: t('Türkis'), colour: '#128b86' }, { name: t('Orange'), colour: '#dd7a1c' }, { name: t('Himmelblau'), colour: '#8fc3ea', light: true },
];

type Pen = Pick<CanvasRenderingContext2D, 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'fill' | 'fillRect'>;
const shape = (pen: Pen, points: [number, number][]) => {
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
  pen.fill();
};
const stripes = (n: number, lying: boolean) => (pen: Pen, w: number, h: number) => {
  for (let i = 1; i < n; i += 2) if (lying) pen.fillRect(0, (h * i) / n, w, h / n); else pen.fillRect((w * i) / n, 0, w / n, h);
};
/** Draws the second colour on the first. */
export const PATTERNS: { name: string; draw(pen: Pen, w: number, h: number): void }[] = [
  { name: t('Einfarbig'), draw: () => undefined },
  { name: t('Gespalten'), draw: (pen, w, h) => pen.fillRect(w / 2, 0, w / 2, h) },
  { name: t('Geteilt'), draw: (pen, w, h) => pen.fillRect(0, h / 2, w, h / 2) },
  { name: t('Geviert'), draw: (pen, w, h) => { pen.fillRect(w / 2, 0, w / 2, h / 2); pen.fillRect(0, h / 2, w / 2, h / 2); } },
  { name: t('Schräg geteilt'), draw: (pen, w, h) => shape(pen, [[w, 0], [w, h], [0, h]]) },
  { name: t('Balken'), draw: stripes(3, true) },
  { name: t('Pfahl'), draw: stripes(3, false) },
  { name: t('Kreuz'), draw: (pen, w, h) => { const t = Math.min(w, h) * 0.2; pen.fillRect((w - t) / 2, 0, t, h); pen.fillRect(0, (h - t) / 2, w, t); } },
  { name: t('Schweizer Kreuz'), draw: (pen, w, h) => { const s = Math.min(w, h); const [long, t] = [s * 0.64, s * 0.2]; pen.fillRect((w - t) / 2, (h - long) / 2, t, long); pen.fillRect((w - long) / 2, (h - t) / 2, long, t); } },
  { name: t('Nordisches Kreuz'), draw: (pen, w, h) => { const t = Math.min(w, h) * 0.2; pen.fillRect(w * 0.36 - t / 2, 0, t, h); pen.fillRect(0, (h - t) / 2, w, t); } },
  { name: t('Andreaskreuz'), draw: (pen, w, h) => { const [a, b] = [w * 0.11, h * 0.13]; shape(pen, [[0, 0], [a, 0], [w, h - b], [w, h], [w - a, h], [0, b]]); shape(pen, [[w, 0], [w, b], [a, h], [0, h], [0, h - b], [w - a, 0]]); } },
  { name: t('Schrägbalken'), draw: (pen, w, h) => { const [a, b] = [w * 0.17, h * 0.2]; shape(pen, [[0, 0], [a, 0], [w, h - b], [w, h], [w - a, h], [0, b]]); } },
  { name: t('Sparren'), draw: (pen, w, h) => shape(pen, [[w / 2, h * 0.24], [w, h * 0.74], [w, h], [w / 2, h * 0.5], [0, h], [0, h * 0.74]]) },
  { name: t('Spitze'), draw: (pen, w, h) => shape(pen, [[w / 2, 0], [w, h], [0, h]]) },
  { name: t('Querstreifen'), draw: stripes(7, true) },
  { name: t('Längsstreifen'), draw: stripes(7, false) },
  { name: t('Schach'), draw: (pen, w, h) => { const [n, m] = [6, Math.max(1, Math.round((6 * h) / w))]; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) if ((i + k) % 2) pen.fillRect((w * i) / n, (h * k) / m, w / n, h / m); } },
  { name: t('Rauten'), draw: (pen, w, h) => { const [n, m] = [5, Math.max(1, Math.round((2.5 * h) / w))]; const [a, b] = [w / n, h / m]; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) shape(pen, [[(i + 0.5) * a, k * b], [(i + 1) * a, (k + 0.5) * b], [(i + 0.5) * a, (k + 1) * b], [i * a, (k + 0.5) * b]]); } },
  { name: t('Geständert'), draw: (pen, w, h) => { const c: [number, number] = [w / 2, h / 2]; for (const [a, b] of [[[0, 0], [w / 2, 0]], [[w, 0], [w, h / 2]], [[w, h], [w / 2, h]], [[0, h], [0, h / 2]]] as [[number, number], [number, number]][]) shape(pen, [c, a, b]); } },
  { name: t('Bord'), draw: (pen, w, h) => { const t = Math.min(w, h) * 0.12; pen.fillRect(0, 0, w, t); pen.fillRect(0, h - t, w, t); pen.fillRect(0, 0, t, h); pen.fillRect(w - t, 0, t, h); } },
];

const at = (list: { name: string }[], name: string) => list.findIndex((one) => one.name === name);
const make = (pattern: string, first: string, second = first, charge = '', ink = t('Silber'), three = false): Banner =>
  ({ pattern: at(PATTERNS, pattern), first: at(TINCTURES, first), second: at(TINCTURES, second), charge: CHARGES.findIndex(([key]) => key === charge), ink: at(TINCTURES, ink), three });

/** What everybody has when nobody has chosen something else, and where it comes from. */
export const BANNERS: Record<Civ, { banner: Banner; about: string }> = {
  england: { banner: make(t('Kreuz'), t('Silber'), t('Rot')), about: t('Das Georgskreuz, seit den Kreuzzügen das Zeichen der englischen Soldaten.') },
  france: { banner: make(t('Einfarbig'), t('Blau'), t('Blau'), 'lily', t('Gold'), true), about: t('Drei goldene Lilien auf Blau, das Wappen der Könige von Frankreich.') },
  swiss: { banner: make(t('Schweizer Kreuz'), t('Rot'), t('Silber')), about: t('Das weisse Kreuz, das die Eidgenossen bei Laupen und Sempach auf die Kleider hefteten.') },
  habsburg: { banner: make(t('Balken'), t('Rot'), t('Silber')), about: t('Der Bindenschild: Rot, Weiss, Rot, das Wappen von Österreich.') },
  vikings: { banner: make(t('Bord'), t('Silber'), t('Rot'), 'raven', t('Schwarz')), about: t('Das Rabenbanner. Flattert der Rabe, so hiess es, dann gewinnt man die Schlacht.') },
  saxons: { banner: make(t('Einfarbig'), t('Rot'), t('Rot'), 'wyvern', t('Gold')), about: t('Der goldene Drache von Wessex.') },
  picts: { banner: make(t('Bord'), t('Purpur'), t('Silber'), 'boar', t('Silber')), about: t('Der Eber von den Bildsteinen der Pikten. Ihre Fahnen kennt niemand mehr.') },
  scots: { banner: make(t('Andreaskreuz'), t('Blau'), t('Silber')), about: t('Das Andreaskreuz, eine der ältesten Fahnen der Welt.') },
  irish: { banner: make(t('Einfarbig'), t('Grün'), t('Grün'), 'harp', t('Gold')), about: t('Die goldene Harfe, seit dem Mittelalter das Zeichen Irlands.') },
  ottomans: { banner: make(t('Einfarbig'), t('Rot'), t('Rot'), 'moon', t('Silber')), about: t('Der Halbmond auf Rot.') },
  hussites: { banner: make(t('Einfarbig'), t('Silber'), t('Silber'), 'chalice', t('Rot')), about: t('Der Kelch, aus dem bei den Hussiten alle trinken durften, nicht nur die Priester.') },
  poland: { banner: make(t('Einfarbig'), t('Rot'), t('Rot'), 'eagle', t('Silber')), about: t('Der weisse Adler, unter dem Jagiello bei Tannenberg kämpfte.') },
  sweden: { banner: make(t('Nordisches Kreuz'), t('Blau'), t('Gold')), about: t('Das gelbe Kreuz auf Blau.') },
};

const letter = (n: number) => n.toString(36);
/** Seven small letters and digits. */
export const writeBanner = ({ pattern, first, second, charge, ink, three }: Banner): string =>
  [pattern, first, second].map(letter).join('') + (charge + 1).toString(36).padStart(2, '0') + letter(ink) + (three ? '1' : '0');
/** Null for anything that `writeBanner` would never have written; it may come from somebody else. */
export function readBanner(code: unknown): Banner | null {
  if (typeof code !== 'string' || !/^[0-9a-z]{6}[01]$/.test(code)) return null;
  const n = (from: number, to = from + 1) => parseInt(code.slice(from, to), 36);
  const made = { pattern: n(0), first: n(1), second: n(2), charge: n(3, 5) - 1, ink: n(5), three: code[6] === '1' };
  return PATTERNS[made.pattern] && TINCTURES[made.first] && TINCTURES[made.second] && TINCTURES[made.ink] && made.charge < CHARGES.length ? made : null;
}

/** Anything, but so that one can see it: light on dark, or dark on light. */
export function randomBanner(random: () => number = Math.random): Banner {
  const one = (list: number[]) => list[Math.floor(random() * list.length)]!;
  const all = TINCTURES.map((_, i) => i);
  const [light, dark] = [all.filter((i) => TINCTURES[i]!.light), all.filter((i) => !TINCTURES[i]!.light)];
  const pattern = one(PATTERNS.map((_, i) => i));
  // without a sign the two colours themselves have to stand out
  if (pattern && random() < 0.2) {
    const pair = [one(light), one(dark)];
    if (random() < 0.5) pair.reverse();
    return { pattern, first: pair[0]!, second: pair[1]!, charge: -1, ink: one(light), three: false };
  }
  const [ground, inks] = random() < 0.65 ? [dark, light] : [light, dark];
  const first = one(ground);
  return { pattern, first, second: one(ground.filter((i) => i !== first)), charge: one(CHARGES.map((_, i) => i)), ink: one(inks), three: random() < 0.25 };
}

/** Middle and size of every sign, for a cloth of this size. */
export function placesOf({ charge, three }: Pick<Banner, 'charge' | 'three'>, w: number, h: number): { x: number; y: number; size: number }[] {
  if (charge < 0) return [];
  const s = Math.min(w, h);
  if (!three) return [{ x: w / 2, y: h / 2, size: s * 0.8 }];
  const size = s * 0.42;
  return [{ x: w / 2 - size * 0.62, y: h * 0.29, size }, { x: w / 2 + size * 0.62, y: h * 0.29, size }, { x: w / 2, y: h * 0.69, size }];
}

const KEY = 'rts.banners';
export { KEY as BANNERS_KEY };
export type OwnBanners = Partial<Record<Civ, string>>;
/** Only what can be read; everything else is left out. */
export function readBanners(text: string | null): OwnBanners {
  try {
    const all: unknown = JSON.parse(text ?? '{}');
    if (typeof all !== 'object' || all === null) return {};
    return Object.fromEntries(Object.entries(all).filter(([civ, code]) => Object.hasOwn(BANNERS, civ) && readBanner(code)));
  } catch { return {}; }
}
/** The banners the player has made, one for each people. */
export function ownBanners(): OwnBanners {
  try { return readBanners(localStorage.getItem(KEY)); } catch { return {}; }
}
/** Null: back to the usual one. */
export function keepBanner(civ: Civ, code: string | null): void {
  const all = ownBanners();
  if (code && code !== writeBanner(BANNERS[civ].banner)) all[civ] = code; else delete all[civ];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* only for this visit */ }
}
