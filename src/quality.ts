import { t } from './i18n';
/** How finely things are drawn, best first. `pixels`: at most so many per point of the page; `shadows`: size of the shadow map, 0 for none. */
export const LEVELS = [
  { pixels: 2, shadows: 2048 },
  { pixels: 1.5, shadows: 1024 },
  { pixels: 1, shadows: 1024 },
  { pixels: 0.8, shadows: 0 },
] as const;

/** Pictures slower than this on average (ms) are not smooth. */
const SLOW = 28;
/** Seconds that are looked at together, and that are not counted at the beginning, when everything is being loaded. */
const SPAN = 1.5;
export const WARM_UP = 4;
/** Less has to be this much faster, or else it was not the drawing that was slow. */
const WORTH = 0.9;

/** Draws less when the pictures come too slowly, and goes back if that does not help. */
export class Quality {
  private time = -WARM_UP;
  private pictures = 0;
  private slowSpans = 0;
  /** How slow it was before anything was made simpler. */
  private before = 0;
  /** Nothing has helped, so it stays as fine as it was. */
  settled = false;
  private readonly start: number;

  constructor(public level = 0) { this.start = level; }

  /** One picture took `seconds`. True when the level has changed. */
  picture(seconds: number): boolean {
    if (this.settled || seconds > 0.5) return false; // the page was in the background
    this.time += seconds;
    if (this.time < seconds) return false;
    this.pictures++;
    if (this.time < SPAN) return false;
    const average = (this.time / this.pictures) * 1000;
    this.time = this.pictures = 0;
    this.slowSpans = average > SLOW ? this.slowSpans + 1 : 0;
    if (this.slowSpans < 2) return false;
    this.slowSpans = 0;
    if (this.level === LEVELS.length - 1) {
      if (!this.before || average < this.before * WORTH) return false;
      this.settled = true;
      this.level = this.start;
      return true;
    }
    this.before ||= average;
    this.level++;
    this.time = -0.5; // the first pictures after a change take longer
    return true;
  }
}

export type Wanted = 'auto' | 'fine' | 'fast';
export const WANTED: Record<Wanted, string> = { auto: t('automatisch'), fine: t('schön'), fast: t('schnell') };
const KEY = 'rts.quality';
/** What was chosen, or how far the automatic had to go the last time. */
export function readQuality(stored: string | null): { wanted: Wanted; level: number; /** Making it simpler did not help the last time. */ settled?: true } {
  if (stored === 'settled') return { wanted: 'auto', level: 0, settled: true };
  if (stored === 'fine') return { wanted: 'fine', level: 0 };
  if (stored === 'fast') return { wanted: 'fast', level: LEVELS.length - 1 };
  const level = Number(stored);
  return { wanted: 'auto', level: stored && Number.isInteger(level) && level > 0 && level < LEVELS.length ? level : 0 };
}
export function rememberedQuality(): ReturnType<typeof readQuality> {
  try { return readQuality(localStorage.getItem(KEY)); } catch { return readQuality(null); }
}
export function rememberQuality(what: Wanted | 'settled' | number): void {
  try { localStorage.setItem(KEY, what === 'auto' ? '0' : String(what)); } catch { /* only for this visit */ }
}
