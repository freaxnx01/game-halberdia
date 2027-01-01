import { isWoman } from './women';

/** What people say. The lines and how they are made: scripts/voices.json and scripts/voices.py. */
export type Speaker = 'man' | 'woman' | 'soldier' | 'maid' | 'winkelried' | 'bubenberg' | 'tell';
export type Occasion = 'select' | 'go' | 'work' | 'attack' | /** Wallace storms ahead, Mère Royaume pours. */ 'cry';
/** Where a line begins in the file of its people and how long it is, in seconds. */
export type Marks = Partial<Record<Speaker, Partial<Record<Occasion, [number, number][]>>>>;

/** Machines, wagons and ships have no voice. */
const SILENT = ['ram', 'catapult', 'trebuchet', 'cannon', 'organ_gun', 'mortar', 'siege_tower', 'wagon', 'cart', 'ambulance', 'searchlight'];

export function speakerOf(civ: string, kind: string, id: number, dumb: boolean): Speaker | null {
  if (dumb || SILENT.includes(kind)) return null;
  if (kind === 'citizen') return isWoman(kind, id) ? 'woman' : 'man';
  return kind === 'shieldmaid' || kind === 'royaume' || (kind === 'hero' && civ === 'france') ? 'maid' : 'soldier';
}

/** The file with the voice of somebody. Swiss people are at home somewhere for good: of ten, six speak Zurich German, two French, one Italian, and one comes from the Italian valleys of Graubünden and greets in Romansh. */
export function voiceOf(civ: string, kind: string, id: number): string {
  if (civ !== 'swiss') return civ;
  // Dufour and Mère Royaume from Geneva, Guisan from Vaud
  if (['marshal', 'general', 'royaume'].includes(kind)) return 'swiss-fr';
  if (['hero', 'tell', 'bubenberg'].includes(kind)) return 'swiss';
  // every other citizen is a woman, so two in a row share a home
  const home = (Math.abs(id) >> 1) % 10;
  return home === 3 ? 'swiss-it' : home === 8 ? 'swiss-rm' : home === 1 || home === 6 ? 'swiss-fr' : 'swiss';
}
/** All files with voices of a people. */
export const voicesOf = (civ: string): string[] => (civ === 'swiss' ? ['swiss', 'swiss-fr', 'swiss-it', 'swiss-rm'] : [civ]);

/** Heroes with a word of their own, for the attack and for what only they can do. */
export function heroVoice(civ: string, kind: string): Speaker | null {
  return civ !== 'swiss' ? null : kind === 'hero' ? 'winkelried' : kind === 'tell' || kind === 'bubenberg' ? kind : null;
}

/** One at a time, not at every click, and not the same line twice in a row. */
export class Manners {
  private until = -Infinity;
  private asked = -Infinity;
  private last = '';

  /** The number of the line to say, or -1 to keep quiet. `chance` from 0 to 1. */
  choose(who: string, occasion: Occasion, lines: number[], now: number, chance: number): number {
    if (!lines.length) return -1;
    const order = occasion !== 'select';
    // an order may follow the greeting at once; clicking around stays quiet for a while
    if (order ? now < this.until : now < Math.max(this.until, this.asked + QUIET)) return -1;
    const free = lines.map((_, i) => i).filter((i) => lines.length === 1 || `${who} ${occasion} ${i}` !== this.last);
    const line = free[Math.min(free.length - 1, Math.floor(chance * free.length))]!;
    this.last = `${who} ${occasion} ${line}`;
    this.until = now + lines[line]!;
    if (!order) this.asked = now;
    return line;
  }
}
/** Seconds between two greetings. */
export const QUIET = 2.5;
