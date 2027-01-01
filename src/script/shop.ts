import { toGround, toMap } from '../minimap';
import { CIV_NAMES } from '../hud';
import { SCALE, type Civ } from '../sim/rules';
import type { Sim } from '../sim/sim';
import { DryRun, type Player } from './dryRun';
import { findMistake, loadEngine, type Trouble } from './engine';
import type { Stage } from './host';
import { EMPTY, SAMPLES } from './samples';
import { LONGEST_SCRIPT, type OwnScripts } from './store';
import { briefing, WORDS } from './words';
import { t } from '../i18n';

export interface ShopActions {
  paused(on: boolean): void;
  scripts: OwnScripts;
  /** The one this game is played with. */
  current: string | null;
  /** The game as it began, and who plays in it; the computer plays the own side as well if wanted. */
  fresh(): Sim;
  players(ownToo: boolean): Player[];
  stage: Pick<Stage, 'own' | 'sides' | 'home' | 'can' | 'areas'>;
  colour(side: Civ): string;
  land: { half: number; water: { x: number; z: number; r: number }[]; rocks: { x: number; z: number; r: number }[] };
  /** The map one plays on, if it is one of the own ones, and the script that belongs to it. */
  map: { name: string; script(): string | null; bind(script: string | null): void } | null;
  /** It has another name now, or is gone. */
  renamed(from: string, to: string | null): void;
  /** To this game with this script, for somebody else. */
  link(name: string, text: string): Promise<string>;
  /** Goes back to the game and writes down what the player orders. */
  record(): void;
  /** Takes the script into the game that is going on. */
  join(name: string): void;
  /** The same game from the beginning, with this script or without any. */
  play(name: string | null): void;
}
const FLAT = 1 / Math.sqrt(3);
const YAW = Math.PI / 4;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const made = Object.assign(document.createElement(tag), more);
  made.append(...inside);
  return made;
};

/** Where scripts are written and tried out, without playing. */
export class ScriptShop {
  private name = '';
  private run: DryRun | null = null;
  /** The text of the latest test. */
  private tested = '';
  /** Counts up: what an older test still has to say is not heard. */
  private turn = 0;
  private reader: ReturnType<typeof loadEngine> | null = null;
  private mistake: Trouble | null = null;
  private timer = 0;

  private readonly names = make('select', { ariaLabel: t('Skript') });
  private readonly text = make('textarea', { ariaLabel: t('Skript schreiben'), spellcheck: false, wrap: 'off', maxLength: LONGEST_SCRIPT, autocapitalize: 'off' });
  private readonly gutter = make('div', { className: 'gutter', ariaHidden: 'true' });
  private readonly status = make('p', { className: 'status', role: 'status' });
  private readonly map = make('canvas', { width: 600, height: 346, title: t('Klick: Ort oder Gebiet ins Skript schreiben') });
  private readonly notes = make('ol', { className: 'notes' });
  private readonly words = make('div', { className: 'words' });
  private readonly time = make('span', { className: 'time' });
  private readonly long = make('select', { ariaLabel: t('Dauer des Testlaufs') }, ...[2, 5, 10, 20].map((n) => make('option', { value: String(n), textContent: t`${n} Minuten` })));
  private readonly both = make('input', { type: 'checkbox', checked: true });
  private readonly bound = make('input', { type: 'checkbox' });
  private readonly testing = make('button', { type: 'button', className: 'main', textContent: t('Testen') });
  private readonly tabs: HTMLButtonElement[];
  private readonly erase: HTMLButtonElement;
  private readonly without: HTMLButtonElement;

  constructor(private readonly dialog: HTMLDialogElement, private readonly on: ShopActions) {
    const press = (label: string, act: () => void, more: Partial<HTMLButtonElement> = {}) => {
      const made = make('button', { type: 'button', textContent: label, ...more });
      made.addEventListener('click', act);
      return made;
    };
    const samples = make('select', { ariaLabel: t('Neues Skript') }, make('option', { value: '', textContent: t('Neu …') }), make('option', { value: 'empty', textContent: t('Leeres Skript') }),
      ...SAMPLES.map((s, i) => make('option', { value: String(i), textContent: t`Beispiel: ${s.name}` })));
    samples.addEventListener('change', () => {
      const sample = SAMPLES[Number(samples.value || NaN)];
      this.add(sample?.name, sample?.text ?? EMPTY);
      samples.value = '';
    });
    this.names.addEventListener('change', () => this.show(this.names.value));
    this.long.value = '5';
    this.erase = this.twice(t('Löschen'), () => { on.scripts.remove(this.name); on.renamed(this.name, null); this.open(on.scripts.list()[0]?.name ?? null); });
    const copy = press(t('Anleitung für KI kopieren'), () => void this.copy(copy), { title: t('Alles, was eine KI wissen muss, um ein Skript für diese Karte zu schreiben') });
    const link = press(t('Link kopieren'), () => void this.tell(link, on.link(this.name, this.text.value)), { title: t('Ein Link zu dieser Karte mit diesem Skript') });
    this.bound.addEventListener('change', () => on.map?.bind(this.bound.checked ? this.name : null));
    this.tabs = [press(t('Testlauf'), () => this.tab(0)), press(t('Befehle~heading'), () => this.tab(1))];
    this.without = this.twice(t('Ohne spielen'), () => on.play(null), t('Partie beenden?'));
    dialog.replaceChildren(
      make('header', {}, make('h1', { textContent: t('Skripte') }), this.names, samples, press(t('● Aufnehmen'), () => { dialog.close(); on.record(); }, { title: t('Spielen und dabei ein Skript entstehen lassen, das dasselbe nochmals tut') }), press(t('Umbenennen'), () => this.rename()), this.erase, make('span', { className: 'gap' }), link, copy, press('✕', () => dialog.close(), { ariaLabel: t('Schliessen') })),
      make('section', { className: 'write' }, make('div', { className: 'paper' }, this.gutter, this.text), this.status),
      make('section', { className: 'try' },
        make('div', { className: 'bar' }, this.testing, this.long, this.time, make('span', { className: 'gap' }), press(t('Ins laufende Spiel'), () => { this.keep(); const { name } = this; dialog.close(); on.join(name); }, { title: t('Die Partie geht weiter, ab jetzt mit diesem Skript') }),
          this.twice(t('Damit neu beginnen'), () => { this.keep(); on.play(this.name); }, t('Partie beenden?')),
          this.without),
        make('label', { className: 'both' }, this.both, t('Der Computer spielt dabei auch Deine Seite')),
        ...(on.map ? [make('label', { className: 'both' }, this.bound, t`Gehört zu Deiner Karte „${on.map.name}“`)] : []),
        this.map, make('div', { className: 'tabs' }, ...this.tabs), this.notes, this.words),
    );
    this.words.append(...WORDS.flatMap(({ title, words }) => [make('h2', { textContent: title }), ...words.map((w) => {
      const made = press('', () => this.insert(w.insert));
      made.append(make('code', { textContent: w.sign }), make('span', { textContent: w.about }));
      return made;
    })]));
    this.testing.addEventListener('click', () => void this.test());
    this.text.addEventListener('input', () => this.changed());
    this.text.addEventListener('scroll', () => { this.gutter.scrollTop = this.text.scrollTop; });
    this.text.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); this.insert('  '); }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void this.test(); }
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        // goes on below the beginning of the line
        const line = this.text.value.slice(0, this.text.selectionStart).split('\n').at(-1)!;
        const deep = /^\s*/.exec(line)![0] + (/[{([]\s*$/.test(line) ? '  ' : '');
        if (deep) { e.preventDefault(); this.insert(`\n${deep}`); }
      }
    });
    this.map.addEventListener('click', (e) => {
      const box = this.map.getBoundingClientRect();
      const at = toGround(((e.clientX - box.left) / box.width - 0.5) * this.map.width / this.scale, ((e.clientY - box.top) / box.height - 0.5) * this.map.height / this.scale, YAW);
      const area = on.stage.areas?.find((a) => Math.hypot(a.x - at.x, a.z - at.z) <= a.r);
      if (area) this.insert(JSON.stringify(area.name).replace(/^"(.*)"$/, "'$1'"));
      else if (Math.max(Math.abs(at.x), Math.abs(at.z)) <= on.land.half) this.insert(`[${Math.round(at.x)}, ${Math.round(at.z)}]`);
    });
    dialog.addEventListener('close', () => { this.halt(); this.keep(); on.paused(false); });
    dialog.addEventListener('contextmenu', (e) => { if (e.target !== this.text) e.preventDefault(); });
  }

  get isOpen(): boolean { return this.dialog.open; }

  open(name: string | null = this.on.current): void {
    const { scripts } = this.on;
    const wanted = scripts.get(name) ?? scripts.list()[0];
    this.without.hidden = this.on.current === null;
    if (!this.dialog.open) { this.dialog.showModal(); this.on.paused(true); }
    if (wanted) this.show(wanted.name, false);
    else this.add(SAMPLES[0]!.name, SAMPLES[0]!.text, false);
    this.text.focus();
  }

  private get scale(): number { return Math.min(this.map.width, this.map.height / FLAT) / (this.on.land.half * 2 * Math.SQRT2); }

  /** What cannot be undone needs a second click. */
  private twice(label: string, act: () => void, ask = t('Wirklich?')): HTMLButtonElement {
    const made = make('button', { type: 'button', textContent: label });
    let sure = false;
    const calm = () => { sure = false; made.textContent = label; made.classList.remove('sure'); };
    made.addEventListener('click', () => {
      if (sure) { calm(); return act(); }
      sure = true;
      made.textContent = ask;
      made.classList.add('sure');
    });
    made.addEventListener('blur', calm);
    return made;
  }

  private tab(which: number): void {
    this.tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(i === which)));
    this.notes.hidden = which !== 0;
    this.words.hidden = which !== 1;
  }

  private add(wanted: string | undefined, text: string, keep = true): void {
    if (keep) this.keep();
    const name = this.on.scripts.freeName(wanted);
    this.on.scripts.put(name, text);
    this.show(name, false);
  }

  private show(name: string, keep = true): void {
    if (keep) this.keep();
    this.halt();
    this.name = name;
    this.names.replaceChildren(...this.on.scripts.list().map((s) => make('option', { value: s.name, textContent: s.name })));
    this.names.value = name;
    this.bound.checked = this.on.map?.script() === name;
    this.text.value = this.on.scripts.get(name)?.text ?? '';
    this.text.scrollTop = 0;
    this.text.setSelectionRange(0, 0);
    this.run = null;
    this.time.textContent = '';
    this.notes.replaceChildren(make('li', { className: 'quiet', textContent: t('„Testen“ spielt diese Karte im Zeitraffer und zeigt hier, was das Skript tut.') }));
    this.tab(this.words.hidden === false && this.words.childElementCount ? 1 : 0);
    this.changed();
    this.draw(null);
  }

  private keep(): void {
    if (this.name && this.on.scripts.get(this.name) && !this.on.scripts.put(this.name, this.text.value)) this.status.textContent = t('Kein Platz mehr im Browser: Das Skript ist nicht gespeichert.');
  }

  private rename(): void {
    const input = make('input', { value: this.name, maxLength: 40, ariaLabel: t('Neuer Name') });
    let over = false;
    const done = () => {
      if (over) return;
      over = true; // to be taken away is a blur as well
      const wanted = input.value.trim();
      input.replaceWith(this.names);
      if (!wanted || wanted === this.name) return;
      const name = this.on.scripts.freeName(wanted);
      this.on.scripts.put(name, this.text.value);
      this.on.scripts.remove(this.name);
      this.on.renamed(this.name, name);
      this.show(name, false);
    };
    input.addEventListener('blur', done);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
    this.names.replaceWith(input);
    input.select();
  }

  private insert(text: string): void {
    this.text.focus();
    const { selectionStart: from, selectionEnd: to, value } = this.text;
    // this way the browser can undo it
    if (!document.execCommand('insertText', false, text)) this.text.setRangeText(text, from, to, 'end');
    const empty = text.indexOf('\n  \n');
    if (empty > 0) this.text.setSelectionRange(from + empty + 3, from + empty + 3);
    if (this.text.value !== value) this.changed();
  }

  private changed(): void {
    this.lines();
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.keep(); void this.proofread(); }, 350);
  }

  private async proofread(): Promise<void> {
    const { value } = this.text;
    const quick = await (this.reader ??= loadEngine()).catch(() => null);
    if (value !== this.text.value || !this.dialog.open) return;
    this.mistake = quick && findMistake(quick, value);
    this.status.classList.toggle('bad', !!this.mistake);
    this.status.textContent = !quick ? t('Die Skript-Maschine konnte nicht geladen werden.') : this.mistake ? t`Zeile ${this.mistake.line}: ${this.mistake.message}` : t('Keine Schreibfehler');
    this.lines();
  }

  /** The numbers beside the text: red where a mistake is, with a mark where the test has called something. */
  private lines(): void {
    const fired = new Map<number, number>();
    // once something is changed, the numbers of the lines no longer fit
    const run = this.run && this.tested === this.text.value ? this.run : null;
    for (const { line, times } of run?.fired.values() ?? []) fired.set(line, (fired.get(line) ?? 0) + times);
    const bad = new Set([this.mistake?.line, ...(run?.notes ?? []).map((n) => (n.kind === 'trouble' ? n.line : undefined))]);
    this.gutter.replaceChildren(...this.text.value.split('\n').map((_, i) => {
      const times = fired.get(i + 1);
      return make('div', { textContent: String(i + 1), className: bad.has(i + 1) ? 'bad' : times ? 'fired' : '', title: times ? t`${times}-mal aufgerufen` : '' });
    }), make('div', { textContent: '\u00a0' }), make('div', { textContent: '\u00a0' }));
    this.gutter.scrollTop = this.text.scrollTop;
  }

  private goTo(line: number): void {
    const before = this.text.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
    const end = this.text.value.indexOf('\n', before);
    this.text.focus();
    this.text.setSelectionRange(before, end < 0 ? this.text.value.length : end);
    this.text.scrollTop = Math.max(0, (line - 6) * 20);
  }

  private halt(): void {
    this.turn++;
    this.run?.dispose();
    this.testing.textContent = t('Testen');
  }

  private async test(): Promise<void> {
    if (this.testing.textContent === t('Anhalten')) return this.halt();
    this.halt();
    this.keep();
    const turn = this.turn;
    this.tab(0);
    this.testing.textContent = t('Anhalten');
    this.notes.replaceChildren();
    const quick = await loadEngine().catch(() => null);
    if (turn !== this.turn) return;
    if (!quick) { this.halt(); this.notes.replaceChildren(make('li', { textContent: t('Die Skript-Maschine konnte nicht geladen werden.') })); return; }
    this.tested = this.text.value;
    const run = this.run = new DryRun(quick, this.tested, this.on.fresh(), this.on.players(this.both.checked), this.on.stage);
    const end = run.sim.time + Number(this.long.value) * 600;
    let told = 0;
    let drawn = 0;
    const tell = () => {
      const near = this.notes.scrollHeight - this.notes.scrollTop - this.notes.clientHeight < 30;
      for (; told < run.notes.length; told++) this.notes.append(this.note(run.notes[told]!));
      this.time.textContent = `${clock(run.seconds)} / ${this.long.value}:00`;
      if (near) this.notes.scrollTop = this.notes.scrollHeight;
      this.draw(run.sim);
    };
    const go = () => {
      if (turn !== this.turn) return;
      const until = performance.now() + 24;
      while (performance.now() < until && run.sim.time < end && !run.over) run.go(1);
      const over = run.over || run.sim.time >= end;
      if (over || performance.now() - drawn > 100) { drawn = performance.now(); tell(); }
      if (!over) return void window.setTimeout(go, 0);
      this.sum(run);
      this.halt();
    };
    go();
  }

  private note(n: DryRun['notes'][number]): HTMLElement {
    const row = make('li', { className: n.kind === 'check' ? (n.right ? 'right' : 'wrong') : n.kind === 'end' ? 'end' : n.kind }, make('time', { textContent: clock(n.time) }));
    if (n.kind === 'trouble') {
      const go = make('button', { type: 'button', textContent: n.line ? t`Zeile ${n.line}` : t('Fehler') });
      go.addEventListener('click', () => n.line && this.goTo(n.line));
      row.append(go, n.text);
    } else if (n.kind === 'goal') row.append(`${n.state === 'done' ? t('✓ Ziel erreicht') : n.state === 'failed' ? t('✗ Ziel verfehlt') : t('◎ Neues Ziel')}: ${n.text}`);
    else if (n.kind === 'talk') row.append(make('b', { textContent: CIV_NAMES[n.side] }), n.text);
    else row.append(n.kind === 'check' ? `${n.right ? '✓' : '✗'} ${n.text}` : n.kind === 'end' ? `${n.won ? t('Sieg') : t('Niederlage')}${n.text ? `: ${n.text}` : ''}` : n.text);
    return row;
  }

  /** What was called how often, and what never. */
  private sum(run: DryRun): void {
    const rows = [...run.made.values()].map(({ line, name }) => ({ line, name, ...(run.fired.get(`${line}|${name}`) ?? { times: 0, first: 0 }) })).filter((r) => r.name !== 'check').sort((a, b) => a.line - b.line);
    const lines = rows.map(({ line, name, times, first }) => {
      const go = make('button', { type: 'button', textContent: t`Zeile ${line}` });
      go.addEventListener('click', () => this.goTo(line));
      return make('li', { className: times ? 'called' : 'never' }, make('time', { textContent: times ? clock(first) : '' }), go, `${name}: ${times ? t`${times}-mal aufgerufen` : t('nie aufgerufen')}`);
    });
    if (lines.length) this.notes.append(make('li', { className: 'head', textContent: t('Aufrufe') }), ...lines);
    if (!run.notes.length && !lines.length) this.notes.append(make('li', { className: 'quiet', textContent: t('Das Skript hat nichts getan.') }));
    this.lines();
  }

  private draw(sim: Sim | null): void {
    const c = this.map.getContext('2d')!;
    const { half, water, rocks } = this.on.land;
    const { scale } = this;
    const on = (x: number, z: number) => { const at = toMap(x, z, YAW); return [this.map.width / 2 + at.x * scale, this.map.height / 2 + at.y * scale] as const; };
    c.clearRect(0, 0, this.map.width, this.map.height);
    c.save();
    c.beginPath();
    for (const [x, z] of [[-half, -half], [half, -half], [half, half], [-half, half]] as const) c.lineTo(...on(x, z));
    c.closePath();
    c.fillStyle = '#4c6a2c';
    c.fill();
    c.clip();
    for (const [all, colour] of [[water, '#3d6f94'], [rocks, '#8d8d88']] as const) {
      c.fillStyle = colour;
      for (const { x, z, r } of all) { c.beginPath(); c.ellipse(...on(x, z), r * scale, r * scale * FLAT, 0, 0, 7); c.fill(); }
    }
    for (const { name, x, z, r } of this.on.stage.areas ?? []) {
      const [px, py] = on(x, z);
      Object.assign(c, { strokeStyle: '#ffd98a', fillStyle: '#ffd98a', lineWidth: 2, font: '600 17px sans-serif', textAlign: 'center' });
      c.beginPath(); c.ellipse(px, py, r * scale, r * scale * FLAT, 0, 0, 7); c.stroke();
      c.fillText(name, px, py - r * scale * FLAT - 5);
    }
    const dot = (x: number, z: number, size: number, colour: string) => { const [px, py] = on(x / SCALE, z / SCALE); c.fillStyle = colour; c.fillRect(px - size / 2, py - size / 2, size, size); };
    const now = sim ?? this.on.fresh();
    for (const d of now.deposits.values()) if (d.source === 'wood') dot(d.x, d.z, 3, '#2f4a1c');
    for (const b of now.buildings.values()) dot(b.x, b.z, b.type === 'town_center' ? 12 : 7, this.on.colour(b.owner));
    for (const u of now.units.values()) dot(u.x, u.z, 4, this.on.colour(u.owner));
    c.restore();
  }

  private async copy(button: HTMLButtonElement): Promise<void> {
    const { stage, land } = this.on;
    const mistakes = [...(this.mistake ? [t`Zeile ${this.mistake.line}: ${this.mistake.message}`] : []), ...((this.tested === this.text.value && this.run?.notes) || []).flatMap((n) => (n.kind === 'trouble' ? [t`Zeile ${n.line}: ${n.text}`] : n.kind === 'check' && !n.right ? [t`Prüfung nicht erfüllt: ${n.text}`] : []))];
    return this.tell(button, Promise.resolve(briefing({ ...stage, ...land, text: this.text.value, mistakes })));
  }

  /** Into the clipboard, and says so on the button. */
  private async tell(button: HTMLButtonElement, what: Promise<string>): Promise<void> {
    const usual = (button.dataset.usual ??= button.textContent!);
    try { await navigator.clipboard.writeText(await what); button.textContent = t('Kopiert'); } catch { button.textContent = t('Kopieren geht hier nicht'); }
    window.setTimeout(() => { button.textContent = usual; }, 2500);
  }
}
