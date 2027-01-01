import { BEASTS, onMap, paintMap } from './mapPreview';
import { forFingers, hand, isTouch, listen } from './touch';
import { LONGEST_ZONE, MOST_ZONES, moveZone, nameZone, resizeZone, withoutZone, withZone, zoneAt, beastsOf, dab, emptyPlan, erase, fieldsOfPlan, isSingle, livesIn, moveVillage, planMap, placesOf, randomPlan, treesOf, warnings, wildOf, withLand, withVillages, writePlan, type Kind, type Land, type Plan } from './plan';
import { PlanDialog } from './planDialog';
import type { MapSize } from './water';
import { t } from './i18n';

type Tool = Kind | 'village' | 'zone' | 'erase';
const TOOLS: Record<Tool, [name: string, colour: string]> = {
  hill: [t('Hügel'), '#a9c48b'], wood: [t('Wald'), '#34561f'], water: [t('Wasser'), '#3f7ea6'], mire: [t('Sumpf'), '#6b6a34'], brook: [t('Bach'), '#7fb0c0'], rock: [t('Berge'), '#b9bcc0'],
  gold: [t('Gold'), '#ffd34d'], stone: [t('Stein'), '#8d9298'], fish: [t('Fische'), '#9fd8e8'], bridge: [t('Brücke'), '#a5793f'], ford: [t('Furt'), '#9db7a4'],
  deer: [t('Hirsche'), BEASTS.deer!], roe: [t('Rehe'), BEASTS.roe!], sheep: [t('Schafe'), BEASTS.sheep!], boar: [t('Wildsau'), BEASTS.boar!],
  wolf: [t('Wölfe'), BEASTS.wolf!], fox: [t('Fuchs'), BEASTS.fox!], giraffe: [t('Giraffen'), BEASTS.giraffe!], elephant: [t('Elefanten'), BEASTS.elephant!], zebra: [t('Zebras'), BEASTS.zebra!], camel: [t('Kamele'), BEASTS.camel!], meerkat: [t('Erdmännchen'), BEASTS.meerkat!], goat: [t('Ziegen'), BEASTS.goat!], lynx: [t('Luchs'), BEASTS.lynx!], frog: [t('Frösche'), BEASTS.frog!], fennec: [t('Wüstenfüchse'), BEASTS.fennec!],
  village: [t('Dörfer'), '#c8402f'], zone: [t('Gebiet'), '#ffd98a'], erase: [t('Radieren'), '#e9a9a0'],
};
/** What belongs together stands together; whatever is in none of these is an animal. */
const GROUPS: [name: string, tools: Tool[]][] = [
  [t('Gelände'), ['hill', 'wood', 'rock', 'water', 'brook', 'mire', 'bridge', 'ford']],
  [t('Rohstoffe'), ['gold', 'stone', 'fish']],
  [t('Versetzen, benennen, löschen'), ['village', 'zone', 'erase']],
];
/** Which parts are open, kept while the page is loaded again for another landscape. */
const OPEN_KEY = 'rts.editorOpen';
const openParts = (): Record<string, boolean> => { try { return JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? '{}') as Record<string, boolean>; } catch { return {}; } };
/** Radius of the brush in map units. */
const BRUSHES: Partial<Record<Tool, [number, number, number]>> = { hill: [4.5, 6, 8], wood: [1.75, 3, 5], water: [1.5, 3, 5], mire: [1.5, 2.5, 4], brook: [0.5, 0.75, 1], rock: [2, 3, 4.25], erase: [0.5, 2, 4], zone: [3, 5, 8] };
export const SIDE_DOTS = ['#3f6fd8', '#c8402f', '#e0b02e', '#4c9a4a'];
const MANY = 200;
const isAtHome = (tool: Tool, land: Land) => tool === 'erase' || tool === 'village' || tool === 'zone' || livesIn(tool, land);

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const made = Object.assign(document.createElement(tag), more);
  made.append(...inside);
  return made;
};

type At = { x: number; z: number };
/** The place where one draws: the map itself, as it is in the game. */
export interface Paper {
  canvas: HTMLElement;
  /** What lies under this place of the picture. */
  at(x: number, y: number): At | null;
  /** The map is different now. */
  show(plan: Plan): void;
  /** Rings around the brush, red where it cannot be. */
  ring(spots: At[], r: number, bad: boolean, homes: boolean): void;
  jump(at: At): void;
  push(dx: number, dy: number): void;
  zoom(factor: number): void;
  turn(angle: number): void;
  /** One step is done. */
  changed(): void;
  colours: string[];
}
/** What can be taken back, kept while the page is loaded again for another landscape. */
export interface Steps { before: Plan[]; after: Plan[] }

/** The tools, a small map of the whole, and what the hand does on the paper. */
export class MapEditor {
  readonly element = make('div', { className: 'editor' });
  /** The whole map, small. */
  readonly overview = make('canvas', { width: 600, height: 346, ariaLabel: t('Übersicht') });
  readonly note = make('p', { className: 'note', role: 'status' });
  private readonly presses: { made: HTMLButtonElement; isOn(): boolean; isOff?(): boolean }[] = [];
  private readonly tools = new Map<Tool, HTMLButtonElement>();
  private tool: Tool = 'wood';
  private brush = 1;
  /** The area whose name can be written. */
  private zone = -1;
  private readonly called = make('input', { maxLength: LONGEST_ZONE, ariaLabel: t('Name des Gebiets') });
  private readonly zoneRow: HTMLElement;
  /** Is everything the same for all sides? */
  private even = true;
  private pointer: At | null = null;
  private stroke: { from: Plan; last: { x: number; z: number }; village: number } | null = null;
  private refused = '';
  /** Nothing has been drawn yet: say how it works. */
  private fresh: boolean;
  private waiting = false;

  constructor(public plan: Plan, private readonly paper: Paper, readonly steps: Steps = { before: [], after: [] }) {
    this.fresh = !steps.before.length;
    const button = (text: string, press: () => void, isOn: () => boolean = () => false, isOff?: () => boolean) => {
      const made = make('button', { type: 'button', textContent: text });
      made.addEventListener('click', () => { press(); this.show(); });
      this.presses.push({ made, isOn, ...(isOff ? { isOff } : {}) });
      return made;
    };
    const group = (label: string, ...buttons: HTMLElement[]) => {
      const row = make('div', { className: 'set', role: 'group', ariaLabel: label }, ...buttons);
      return make('div', {}, make('span', { textContent: label }), row);
    };
    const press = (tool: Tool) => {
      const made = button(TOOLS[tool][0], () => { this.tool = tool; this.refused = ''; }, () => this.tool === tool);
      this.tools.set(tool, made);
      const dot = make('i');
      dot.style.background = TOOLS[tool][1];
      made.prepend(dot);
      return made;
    };
    const kinds = (of: Tool[]) => make('div', { className: 'kinds' }, ...of.map(press));
    /** A part that can be folded away. */
    const part = (key: string, label: string, high: number, ...inside: HTMLElement[]) => {
      const made = make('details', { open: openParts()[key] ?? innerHeight >= high }, make('summary', { textContent: label }), ...inside);
      // what was opened by hand comes into sight
      made.querySelector('summary')!.addEventListener('click', () => requestAnimationFrame(() => { if (made.open) made.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
      made.addEventListener('toggle', () => { try { sessionStorage.setItem(OPEN_KEY, JSON.stringify({ ...openParts(), [key]: made.open })); } catch { /* then it opens as usual */ } });
      return made;
    };
    const sorted = GROUPS.flatMap(([, of]) => of);
    const sizes = Object.entries({ small: t('klein'), medium: t('mittel'), large: t('gross') }) as [MapSize, string][];
    this.called.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') this.called.blur(); });
    this.called.addEventListener('change', () => { this.become(nameZone(this.plan, this.zone, this.called.value)); this.show(); });
    this.zoneRow = make('div', { className: 'set' }, this.called, button(t('Entfernen'), () => { this.become(withoutZone(this.plan, this.zone)); this.zone = -1; }));
    const even = make('input', { type: 'checkbox', role: 'switch', checked: this.even });
    even.addEventListener('change', () => { this.even = even.checked; this.show(); });
    const words = new PlanDialog(() => this.plan, (plan) => { this.zone = -1; this.become(plan); this.show(); });
    this.element.append(
      make('div', { className: 'set steps' }, button(t('↶ Zurück'), () => this.undo(), undefined, () => !this.steps.before.length), button(t('↷ Wieder'), () => this.redo(), undefined, () => !this.steps.after.length)),
      make('div', { className: 'tools' },
        ...GROUPS.map(([label, of]) => make('div', {}, make('span', { textContent: label }), kinds(of))), this.zoneRow,
        group(t('Pinsel'), ...[t('klein'), t('mittel'), t('gross')].map((name, i) => button(name, () => { this.brush = i; if (this.tool === 'zone' && this.zone >= 0) this.become(resizeZone(this.plan, this.zone, this.radius)); }, () => this.brush === i, () => !BRUSHES[this.tool]))),
        make('label', { className: 'switch' }, even, t('Für alle Seiten gleich')),
        part('beasts', t('Tiere'), 760, kinds((Object.keys(TOOLS) as Tool[]).filter((tool) => !sorted.includes(tool)))),
        part('whole', t('Ganze Karte'), 980,
          group(t('Landschaft'), ...(Object.entries({ green: t('grün'), sand: t('Wüste'), savanna: t('Savanne') }) as [Land, string][]).map(([land, name]) => button(name, () => { this.become(withLand(this.plan, land)); if (!isAtHome(this.tool, land)) this.tool = 'deer'; }, () => this.plan.land === land))),
          group(t('Dörfer'), ...[2, 3, 4].map((n) => button(String(n), () => this.become(withVillages(this.plan, n)), () => this.plan.villages.length === n))),
          group(t('Leere Karte, Grösse'), ...sizes.map(([size, name]) => button(name, () => this.become({ ...emptyPlan(size, this.plan.villages.length), land: this.plan.land }), () => this.plan.size === size))),
          make('div', { className: 'set' }, button(t('Zufällig'), () => this.become(randomPlan(1 + Math.floor(Math.random() * 999_999), this.plan.villages.length, this.plan.size, this.plan.land)))), button(t('Aus Worten, mit KI …'), () => words.open()))),
    );
    this.element.append(words.element);
    // once it is on the page
    setTimeout(() => words.resume());
    const { canvas } = paper;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (isTouch(e)) return;
      e.preventDefault();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      canvas.setPointerCapture(e.pointerId);
      if (e.button === 0) this.begin(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (isTouch(e)) return;
      if (e.buttons & 2) return paper.push(e.movementX, e.movementY);
      if (e.buttons & 4) return paper.turn(-e.movementX * 0.006);
      this.move(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerup', (e) => { if (!isTouch(e) && e.button === 0) this.finish(); });
    canvas.addEventListener('pointercancel', () => this.finish());
    canvas.addEventListener('pointerleave', () => { if (!this.stroke) { this.pointer = null; this.show(); } });
    listen(canvas, {
      leads: () => true, tap: () => {}, frame: () => {}, push: (dx, dy) => paper.push(dx, dy), pinch: (factor) => paper.zoom(1 / factor), twist: (angle) => paper.turn(angle),
      lead: (x, y, phase) => {
        if (phase === 'start') return this.begin(x, y);
        if (phase === 'move') return this.move(x, y);
        // a second finger has come: that was not meant to draw
        if (phase === 'stop' && this.stroke) { this.plan = this.stroke.from; this.stroke = null; }
        this.finish();
        this.pointer = null;
        this.show();
      },
    });
    const look = (e: PointerEvent) => {
      const box = this.overview.getBoundingClientRect();
      paper.jump(onMap(this.overview, fieldsOfPlan(this.plan), ((e.clientX - box.left) / box.width) * this.overview.width, ((e.clientY - box.top) / box.height) * this.overview.height));
    };
    this.overview.addEventListener('pointerdown', (e) => { this.overview.setPointerCapture(e.pointerId); look(e); });
    this.overview.addEventListener('pointermove', (e) => { if (e.buttons) look(e); });
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || !(e.ctrlKey || e.metaKey) || !['z', 'y'].includes(e.key.toLowerCase())) return;
      e.preventDefault();
      if (e.key.toLowerCase() === 'y' || e.shiftKey) this.redo(); else this.undo();
      this.show();
    });
    this.show();
  }

  get code(): string { return writePlan(this.plan); }

  private begin(x: number, y: number): void {
    const at = this.paper.at(x, y);
    if (!at) return;
    this.stroke = { from: this.plan, last: at, village: this.plan.villages.reduce((best, v, i, all) => (Math.hypot(v.x - at.x, v.z - at.z) < Math.hypot(all[best]!.x - at.x, all[best]!.z - at.z) ? i : best), 0) };
    this.pointer = at;
    this.fresh = false;
    this.refused = '';
    if (this.tool === 'zone') {
      this.zone = zoneAt(this.plan, at);
      if (this.zone < 0) {
        this.plan = withZone(this.plan, at, this.radius);
        if (this.plan === this.stroke.from) this.refused = t`Mehr als ${MOST_ZONES} Gebiete gehen nicht`;
        else this.zone = this.plan.zones.length - 1;
      }
      return this.show();
    }
    this.paint(at);
    this.show();
  }
  private move(x: number, y: number): void {
    const at = this.paper.at(x, y);
    this.pointer = at;
    if (this.stroke && at) this.follow(at);
    this.show();
  }

  private get radius(): number { return BRUSHES[this.tool]?.[this.brush] ?? (this.tool === 'village' ? 8.5 : 1); }

  /** A fast hand leaves no gaps. */
  private follow(to: { x: number; z: number }): void {
    const { last } = this.stroke!;
    if (this.tool === 'zone') {
      const own = this.plan.zones[this.zone];
      if (own) this.plan = moveZone(this.plan, this.zone, { x: own.x + to.x - last.x, z: own.z + to.z - last.z });
      this.stroke!.last = to;
      return;
    }
    // these are set one by one
    if (this.tool !== 'erase' && this.tool !== 'village' && isSingle(this.tool)) return;
    if (this.tool === 'village') return this.paint(to);
    const step = this.radius * (this.tool === 'hill' ? 0.9 : this.tool === 'brook' ? 0.75 : 0.5);
    const long = Math.hypot(to.x - last.x, to.z - last.z);
    const steps = Math.min(200, Math.floor(long / step));
    for (let i = 1; i <= steps; i++) this.paint({ x: last.x + ((to.x - last.x) * i * step) / long, z: last.z + ((to.z - last.z) * i * step) / long });
    if (steps) this.stroke!.last = { x: last.x + ((to.x - last.x) * steps * step) / long, z: last.z + ((to.z - last.z) * steps * step) / long };
  }

  private paint(at: { x: number; z: number }): void {
    if (this.tool === 'erase') this.plan = erase(this.plan, at, this.radius, this.even);
    else if (this.tool === 'zone') return;
    else if (this.tool === 'village') this.plan = moveVillage(this.plan, this.stroke!.village, at, this.even);
    else {
      const next = dab(this.plan, { kind: this.tool, ...at, r: this.radius }, this.even);
      if (typeof next === 'string') this.refused = next;
      else [this.plan, this.refused] = [next, ''];
    }
  }

  private finish(): void {
    const { stroke } = this;
    this.stroke = null;
    if (!stroke) return;
    const now = this.plan;
    this.plan = stroke.from;
    this.become(now);
    this.show();
  }

  /** One step that can be taken back. */
  private become(plan: Plan): void {
    if (plan === this.plan) return;
    this.steps.before = [...this.steps.before, this.plan].slice(-MANY);
    [this.steps.after, this.refused] = [[], ''];
    this.plan = plan;
    this.paper.changed();
  }
  private undo(): void {
    const old = this.steps.before.pop();
    if (!old) return;
    this.steps.after.push(this.plan);
    this.plan = old;
    this.paper.changed();
  }
  private redo(): void {
    const next = this.steps.after.pop();
    if (!next) return;
    this.steps.before.push(this.plan);
    this.plan = next;
    this.paper.changed();
  }

  private show(): void {
    for (const { made, isOn, isOff } of this.presses) {
      made.setAttribute('aria-pressed', String(isOn()));
      made.disabled = !!isOff?.();
    }
    const zone = this.plan.zones[this.zone];
    this.zoneRow.hidden = this.tool !== 'zone' || !zone;
    if (zone && document.activeElement !== this.called) this.called.value = zone.name;
    for (const [tool, made] of this.tools) made.hidden = !isAtHome(tool, this.plan.land);
    this.tools.get('deer')!.lastChild!.textContent = this.plan.land === 'green' ? t('Hirsche') : t('Gazellen');
    if (this.waiting) return;
    this.waiting = true;
    requestAnimationFrame(() => { this.waiting = false; this.draw(); });
  }

  private drawn: { plan: Plan; said: string } | null = null;
  private draw(): void {
    const { plan, pointer, tool, paper } = this;
    const spots = !pointer || (tool === 'zone' && zoneAt(plan, pointer) >= 0) ? [] : tool === 'zone' ? [pointer] : tool === 'water' || tool === 'mire' || tool === 'rock' ? placesOf(plan, pointer, this.even)
      : this.even && tool !== 'village' ? (plan.villages.length > 2 ? [[1, 1], [-1, -1], [-1, 1], [1, -1]] : [[1, 1], [-1, -1]]).map(([a, b]) => ({ x: pointer.x * a!, z: pointer.z * b! })) : [pointer];
    paper.show(plan);
    paper.ring(spots, this.radius, !!this.refused, tool === 'water' || tool === 'mire' || tool === 'brook' || tool === 'rock' || tool === 'hill' || tool === 'village');
    // looking for ways takes a moment, so only when the hand rests
    if (!this.stroke && this.drawn?.plan !== plan) {
      this.drawn = { plan, said: warnings(plan).join(' ') };
      paintMap(this.overview, planMap(plan), treesOf(plan), paper.colours, false, fieldsOfPlan(plan), plan.land, { beasts: [...beastsOf(plan), ...wildOf(plan).map((w) => ({ ...w, name: w.kind }))], zones: plan.zones, spots: [], r: 1, colour: '#fff' });
    }
    this.note.textContent = forFingers(this.refused || (tool === 'village' ? t('Ziehe ein Dorf an seinen Platz.') : tool === 'zone' ? t('Klicke, wo ein Gebiet sein soll, und gib ihm einen Namen. Ziehen verschiebt es. Skripte kennen es unter diesem Namen, im Spiel sieht man es nicht.') : this.drawn?.said || (this.fresh ? hand.on ? t('Ein Finger zeichnet, zwei Finger schieben, zoomen und drehen die Karte.') : t('Linke Maustaste zeichnet, rechte schiebt die Karte, Mausrad zoomt.') : t('Alles gut: Jedes Dorf hat Wald und ist erreichbar.'))));
    this.note.classList.toggle('bad', !!this.refused);
  }
}
