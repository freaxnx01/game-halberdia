import { language } from './i18n';

/** What fingers on the map do. Lengths in pixels, times in milliseconds. */
export interface Fingers {
  tap(x: number, y: number, time: number): void;
  /** One or two fingers push the map. */
  push(dx: number, dy: number): void;
  /** Two fingers: this many times as far apart as before. */
  pinch(factor: number): void;
  /** Two fingers turn around each other, in radians, clockwise. */
  twist(angle: number): void;
  /** Something is about to be built: one finger leads it instead of the map, and lets go of it where it shall stand. */
  leads(): boolean;
  lead(x: number, y: number, phase: 'start' | 'move' | 'end' | 'stop'): void;
  /** Held still first, then drawn: a frame around the troops. `done` when he lets go. */
  frame(x0: number, y0: number, x1: number, y1: number, phase: 'draw' | 'end' | 'stop'): void;
}

const SLOP = 10;
export const HOLD = 380;

interface Finger { x: number; y: number }

/** Tells tapping, pushing, pinching and drawing a frame from each other. */
export class Gestures {
  private readonly fingers = new Map<number, Finger>();
  private from: Finger = { x: 0, y: 0 };
  private mode: 'none' | 'wait' | 'push' | 'lead' | 'frame' | 'two' = 'none';

  constructor(private readonly on: Fingers) {}

  down(id: number, x: number, y: number): void {
    this.fingers.set(id, { x, y });
    if (this.fingers.size === 1) {
      this.from = { x, y };
      this.mode = this.on.leads() ? 'lead' : 'wait';
      if (this.mode === 'lead') this.on.lead(x, y, 'start');
    } else {
      this.stop();
      this.mode = 'two';
    }
  }

  move(id: number, x: number, y: number): void {
    const finger = this.fingers.get(id);
    if (!finger) return;
    const before = { ...finger };
    if (this.mode === 'two') {
      const apart = this.apart();
      const angle = this.angle();
      Object.assign(finger, { x, y });
      const now = this.apart();
      if (apart > 0 && now > 0) this.on.pinch(now / apart);
      const turned = this.angle() - angle;
      if (this.fingers.size === 2 && turned) this.on.twist(Math.atan2(Math.sin(turned), Math.cos(turned)));
      this.on.push((x - before.x) / this.fingers.size, (y - before.y) / this.fingers.size);
      return;
    }
    if (this.mode === 'wait') {
      if (Math.hypot(x - this.from.x, y - this.from.y) < SLOP) return;
      this.mode = 'push';
    }
    Object.assign(finger, { x, y });
    if (this.mode === 'push') this.on.push(x - before.x, y - before.y);
    else if (this.mode === 'lead') this.on.lead(x, y, 'move');
    else if (this.mode === 'frame') this.on.frame(this.from.x, this.from.y, x, y, 'draw');
  }

  up(id: number, x: number, y: number, time: number): void {
    if (!this.fingers.delete(id)) return;
    const { mode, from } = this;
    // after two fingers the one that is left does nothing any more
    if (this.fingers.size) return;
    this.mode = 'none';
    if (mode === 'lead') this.on.lead(x, y, 'end');
    else if (mode === 'frame') this.on.frame(from.x, from.y, x, y, 'end');
    else if (mode === 'wait') this.on.tap(x, y, time);
  }

  /** The finger has been still for as long as HOLD: from now on it draws a frame. */
  hold(): boolean {
    if (this.mode !== 'wait') return false;
    this.mode = 'frame';
    this.on.frame(this.from.x, this.from.y, this.from.x, this.from.y, 'draw');
    return true;
  }

  cancel(id: number): void {
    this.stop();
    this.fingers.delete(id);
    this.mode = this.fingers.size ? 'two' : 'none';
  }

  private stop(): void {
    if (this.mode === 'lead') this.on.lead(this.from.x, this.from.y, 'stop');
    else if (this.mode === 'frame') this.on.frame(0, 0, 0, 0, 'stop');
  }

  private angle(): number {
    const [a, b] = [...this.fingers.values()];
    return a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
  }

  private apart(): number {
    const [a, b] = [...this.fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
}

export const isTouch = (e: PointerEvent): boolean => e.pointerType === 'touch';
/** The main thing one points with is a finger. */
export const FINGERS = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
/** The last thing that pointed was a finger. */
export const hand = { on: FINGERS };

/** A telephone: fingers, and a screen too small for a village with its army. Tablets have at least 600 on the short side. */
export const isPhone = (width: number, height: number, fingers = FINGERS): boolean => fingers && Math.min(width, height) < 600;

/** What texts say about mouse and keys, put for fingers, most special first. */
const SAID: [RegExp, string][] = [
  [/, oder Strg \+ Rechtsklick/g, ''], [/, mit Umschalt mehrere Punkte/g, ''], [/Umschalt: fünf auf einmal, Rechtsklick:/g, 'Länger drücken:'], [/ ?Umschalt: [^.<"]*\.?/g, ''],
  [/ ?Taste R: drehen\./g, ''], [/ title="Taste [^"]*"/g, ''], [/Taste [A-Z]\b/g, ''], [/ data-key-name="Strg[^"]*"/g, ''], [/ \(G\)/g, ''], [/G läutet die Glocke/g, 'Die Glocke ist im Stadtzentrum'],
  [/Rechtsklick beendet/g, '«Abbrechen» beendet'], [/dort mit der rechten Maustaste anklicken/g, 'dort länger drücken'], [/mit Rechtsklick die Richtung zeigen/g, 'dann den Boden länger drücken'],
  [/Rechtsklick nimmt/g, 'Länger drücken nimmt'], [/Rechtsklick: (abbrechen|aus der|eine weniger|hinunterrollen)/g, 'Länger drücken: $1'],
  [/und Rechtsklick anzünden/g, 'antippen und anzünden'], [/und Rechtsklick auf/g, 'und tippen auf'], [/ und Rechtsklick\./g, ' antippen.'], [/und Rechtsklick/g, 'und antippen'], [/Rechtsklick hierauf/g, 'hierauf tippen'], [/, Rechtsklick auf/g, ', tippen auf'], [/: Rechtsklick auf/g, ': tippen auf'], [/([,:] )Rechtsklick/g, '$1antippen'], [/Rechtsklick/g, 'Tippen'],
  [/Anklicken/g, 'Antippen'], [/anklicken/g, 'antippen'], [/\bklicken/g, 'tippen'], [/\bKlicke\b/g, 'Tippe'], [/\bKlick\b/g, 'Tippen'],
];
const SAID_EN: [RegExp, string][] = [
  [/, or Ctrl \+ right-click/g, ''], [/, with Shift through several points/g, ''], [/Shift: five at once, right-click:/g, 'Hold:'], [/ ?Shift: [^.<"]*\.?/g, ''],
  [/ \(key [A-Z]\)/g, ''], [/With a right-click/g, 'With a tap'], [/a right-click/g, 'a tap'], [/ ?Key R: turn\./g, ''], [/ title="Key [^"]*"/g, ''], [/Key [A-Z]\b/g, ''], [/ \(G\)/g, ''], [/G rings the bell/g, 'The bell is in the town centre'],
  [/right-click ends it/gi, '“Cancel” ends it'], [/or right-click it there/g, 'or hold it there'], [/and right-click to show the direction/g, 'then hold the ground'],
  [/Right-click takes/g, 'Holding takes'], [/right-click: (cancel|take it|one less|roll it|break up)/gi, 'Hold: $1'],
  [/and right-click/g, 'and tap'], [/right-click (him|her|this|the|an?|one)\b/g, 'tap $1'], [/Right-click (him|her|this|the|an?|one)\b/g, 'Tap $1'], [/right-click/g, 'tap'], [/Right-click/g, 'Tap'],
  [/\bClick\b/g, 'Tap'], [/\bclick\b/g, 'tap'],
];
export const forFingers = (text: string, spoken: string = language): string => (hand.on ? (spoken === 'en' ? SAID_EN : SAID).reduce((said, [from, to]) => said.replace(from, to), text) : text);

/** Held for a while, a button does what the right mouse button does. Some browsers do that by themselves, others never. */
export function listenToButtons(box: HTMLElement): void {
  let waiting = 0;
  let held = false;
  const stop = () => clearTimeout(waiting);
  box.addEventListener('pointerdown', (e) => {
    held = false;
    stop();
    const button = (e.target as HTMLElement).closest('button');
    if (!isTouch(e) || !button) return;
    waiting = window.setTimeout(() => button.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })), 550);
  });
  for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const) box.addEventListener(end, stop);
  box.addEventListener('contextmenu', () => { stop(); held = hand.on; }, true);
  // letting go is not a click any more
  box.addEventListener('click', (e) => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
}

export function listen(canvas: HTMLElement, on: Fingers): void {
  const gestures = new Gestures(on);
  let waiting = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (!isTouch(e)) return;
    canvas.setPointerCapture(e.pointerId);
    clearTimeout(waiting);
    gestures.down(e.pointerId, e.clientX, e.clientY);
    // when a picture took long, the finger may have moved already: let that come first
    waiting = window.setTimeout(() => { waiting = window.setTimeout(() => { if (gestures.hold()) navigator.vibrate?.(15); }, 20); }, HOLD);
  });
  canvas.addEventListener('pointermove', (e) => { if (isTouch(e)) gestures.move(e.pointerId, e.clientX, e.clientY); });
  canvas.addEventListener('pointerup', (e) => { if (isTouch(e)) gestures.up(e.pointerId, e.clientX, e.clientY, e.timeStamp); });
  canvas.addEventListener('pointercancel', (e) => { if (isTouch(e)) gestures.cancel(e.pointerId); });
}
