import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import { ALL_CIVS, BUILDINGS, FIGHTERS, isBoat, SCALE, TICKS_PER_SECOND, RESEARCH, TRAINING, type Age, type BuildingType, type Civ, type Resource } from '../sim/rules';
import type { Sim, SimBuilding, SimEvent, SimUnit } from '../sim/sim';
import type { Zone } from '../plan';
import { SHAPES, type Shape } from '../sim/forms';
import { HARVEST, Orders } from './orders';
import { Engine, type Trouble } from './engine';
import { t } from '../i18n';

export interface Goal { name: string; text: string; have: number; need: number; state: 'open' | 'done' | 'failed' }
/** Something to press on the screen; `runs`: a routine that is on its way. */
export interface Knob { id: number; name: string; runs: boolean }
export interface Area { x: number; z: number; r: number }

/** What a script does to the world outside of the simulation, in the game or in a test. */
export interface Stage {
  own: Civ;
  sides: Civ[];
  home(side: Civ): { x: number; z: number };
  /** Is there a figure for it? */
  can(side: Civ, kind: string): boolean;
  say(text: string): void;
  /** The leader of this side speaks. */
  talk(side: Civ, text: string): void;
  /** All goals as they are now, and the one that was just reached or missed. */
  goals(all: Goal[], news: Goal | null): void;
  /** The places somebody has named on the map. */
  areas?: Zone[];
  /** What can be pressed at the moment. */
  knobs?(all: Knob[]): void;
  end(won: boolean, text: string): void;
  trouble(what: Trouble): void;
  /** Only in a test. */
  test?: { made(line: number, name: string): void; fired(line: number, name: string): void; checked(text: string, right: boolean): void; log(text: string): void };
}
/** What goes into a saved game. */
export interface SavedScript { name: string; text: string; memory: string; goals?: Goal[]; marks?: Area[] }

/** What a hook may ask for, by the name of the event. */
export const EVENTS: Record<string, string[]> = {
  start: [], finished: ['side', 'type'], destroyed: ['side', 'type'], aflame: ['side', 'type'], trained: ['side', 'kind'], fallen: ['side', 'kind'], attacked: ['side', 'kind', 'type'],
  enters: ['side', 'kind', 'area'], leaves: ['side', 'kind', 'area'], age: ['side', 'age'], night: [], day: [],
};
/** In ticks: so often the script gets to know what has happened. */
export const PULSE = 5;
/** Seconds until the same side is `attacked` again. */
const CALM = 20;
const LONGEST = 300;
/** Whatever a script brings along, so many of one side are enough. */
const CROWD = 400;
const [MOST_GOALS, MOST_MARKS, MOST_KNOBS] = [12, 8, 12];
/** What a script does while it is read has been done already when a saved game goes on. */
const DEEDS = ['say', 'talk', 'give', 'spawn', 'move', 'attack', 'win', 'lose', 'goal', 'progress', 'done', 'failGoal', 'mark', 'build', 'wall', 'train', 'gather', 'repair', 'rally', 'serve', 'form', 'explore', 'take'];
const GOODS: Resource[] = ['food', 'wood', 'gold', 'stone'];
type Spot = { x: number; z: number };
type Told = { name: string } & Record<string, unknown>;

const short = (text: unknown) => String(text).slice(0, LONGEST);
/** The word somebody probably meant. */
function closest(wrong: string, words: string[]): string {
  const letters = (a: string, b: string) => [...a].filter((l) => b.includes(l)).length - Math.abs(a.length - b.length);
  const best = words.filter((w) => w[0] === wrong[0]?.toLowerCase()).sort((a, b) => letters(b, wrong) - letters(a, wrong))[0];
  return best ? t` Meinst Du „${best}“?` : t` Möglich: ${words.slice(0, 8).join(', ')} …`;
}

/** Lets a script take part in a game: tells it what happens, and does what it says. */
export class ScriptHost {
  private readonly engine: Engine;
  private news: Told[] = [];
  private folk = new Map<number, { side: Civ; kind: string; x: number; z: number; health: number }>();
  private damage = new Map<number, number>();
  private readonly ages: Partial<Record<Civ, Age>> = {};
  private readonly calm: Partial<Record<Civ, number>> = {};
  private night: boolean;
  private stopped = false;
  private over = false;
  private quiet: boolean;
  private goals: Goal[] = [];
  private readonly knobs: Knob[] = [];
  private readonly orders: Orders;
  /** Places the player shall find. */
  marks: Area[] = [];
  /** So many timers that were made on the way were lost with the saved game. */
  readonly lost: number = 0;

  constructor(quick: QuickJSWASMModule, readonly name: string, readonly text: string, private readonly sim: Sim, private readonly stage: Stage, saved?: Pick<SavedScript, 'memory' | 'goals' | 'marks'>) {
    this.quiet = !!saved?.memory;
    if (saved?.memory) [this.goals, this.marks] = [saved.goals ?? [], saved.marks ?? []];
    this.orders = new Orders(sim, stage.home);
    this.night = sim.isNight;
    this.dice = 1 + ((sim.time * 7919 + 4711) % 2_147_483_646);
    this.look(false);
    this.engine = new Engine(quick, text, (what, more) => this.answer(what, more));
    this.quiet = false;
    if (saved?.memory) {
      this.lost = Number(this.engine.call('load', saved.memory) ?? 0);
      stage.goals(this.goals, null);
    }
    else this.news.push({ name: 'start' });
    this.watch();
  }

  /** After every tick, with what has happened in it. */
  step(events: SimEvent[]): void {
    if (this.stopped) return;
    for (const e of events) this.tell(e);
    if (this.sim.time % PULSE) return;
    this.look(true);
    this.engine.call('run', JSON.stringify({ time: this.sim.time / TICKS_PER_SECOND, events: this.news.splice(0) }));
    this.watch();
  }

  /** Somebody has pressed one of the `knobs`. */
  press(id: number): void { this.news.push({ name: 'press', id }); }

  save(): SavedScript {
    return { name: this.name, text: this.text, memory: String((!this.stopped && this.engine.call('save')) || ''), ...(this.goals.length ? { goals: this.goals } : {}), ...(this.marks.length ? { marks: this.marks } : {}) };
  }

  get isStopped(): boolean { return this.stopped; }

  dispose(): void { this.stopped = true; this.engine.dispose(); }

  private watch(): void {
    if (!this.engine.broken || this.stopped) return;
    this.stopped = true;
    this.stage.trouble(this.engine.broken);
  }

  private tell(e: SimEvent): void {
    const thing = 'building' in e && typeof e.building === 'number' ? this.sim.buildings.get(e.building) : undefined;
    if (e.type === 'finished' || e.type === 'aflame') { if (thing) this.news.push({ name: e.type, ...this.building(thing) }); }
    else if (e.type === 'trained') this.news.push({ name: 'trained', side: e.owner, kind: e.kind, building: e.building });
    else if (e.type === 'destroyed') this.news.push({ name: 'destroyed', side: e.owner, type: e.building, x: e.x / SCALE, z: e.z / SCALE });
  }

  /** What nobody tells: who is gone, who is hurt, a new age, the night. */
  private look(tell: boolean): void {
    const { sim } = this;
    const [folk, inside, damage] = [new Map<number, { side: Civ; kind: string; x: number; z: number; health: number }>(), new Set<number>(), new Map<number, number>()];
    const hurt = (side: Civ, what: object) => {
      if (!tell || sim.time < (this.calm[side] ?? 0)) return;
      this.calm[side] = sim.time + CALM * TICKS_PER_SECOND;
      this.news.push({ name: 'attacked', ...what });
    };
    for (const b of sim.buildings.values()) {
      for (const u of b.aboard ?? []) inside.add(u.id);
      damage.set(b.id, b.damage);
      if (b.done && b.damage > (this.damage.get(b.id) ?? b.damage)) hurt(b.owner, this.building(b));
    }
    for (const u of sim.units.values()) {
      for (const lost of u.aboard ?? []) inside.add(lost.id);
      folk.set(u.id, { side: u.owner, kind: u.kind, x: u.x / SCALE, z: u.z / SCALE, health: u.health });
      if (u.health < (this.folk.get(u.id)?.health ?? u.health)) hurt(u.owner, this.unit(u));
    }
    for (const [id, was] of this.folk) {
      if (folk.has(id)) continue;
      if (inside.has(id)) folk.set(id, was);
      else if (tell) this.news.push({ name: 'fallen', id, side: was.side, kind: was.kind, x: was.x, z: was.z });
    }
    [this.folk, this.damage] = [folk, damage];
    for (const side of this.stage.sides) {
      if (tell && this.ages[side] !== undefined && this.ages[side] !== sim.age[side]) this.news.push({ name: 'age', side, age: sim.age[side] });
      this.ages[side] = sim.age[side];
    }
    if (tell && this.night !== sim.isNight) this.news.push({ name: sim.isNight ? 'night' : 'day' });
    this.night = sim.isNight;
  }

  private unit(u: SimUnit) { return { id: u.id, side: u.owner, kind: u.kind, x: u.x / SCALE, z: u.z / SCALE, health: u.health, idle: u.state === 'idle' && !u.fixes }; }
  /** Does the side of the player see it? */
  private inSight(u: SimUnit): boolean { return u.owner === this.stage.own || (this.sim.sight[this.stage.own].sees(u.x, u.z) && !this.sim.isUnseen(u)); }
  private building(b: SimBuilding) { return { id: b.id, side: b.owner, type: b.type, x: b.x / SCALE, z: b.z / SCALE, done: b.done, damage: b.damage }; }

  private side(value: unknown): Civ {
    if (typeof value === 'string' && this.stage.sides.includes(value as Civ)) return value as Civ;
    throw new Error(ALL_CIVS.includes(value as Civ) ? t`„${String(value)}“ spielt hier nicht mit. Dabei sind: ${this.stage.sides.join(', ')}` : t`Hier gehört eine Seite hin, zum Beispiel own oder rival`);
  }
  private kind(value: unknown): string {
    const all = [...new Set([...ALL_CIVS.flatMap((civ) => Object.keys(TRAINING[civ])), 'citizen'])];
    if (all.includes(value as string)) return value as string;
    throw new Error(t`Unbekannte Einheit „${short(value)}“.${closest(String(value), all)}`);
  }
  private type(value: unknown): BuildingType {
    const all = Object.keys(BUILDINGS.england);
    if (all.includes(value as string)) return value as BuildingType;
    throw new Error(t`Unbekanntes Gebäude „${short(value)}“.${closest(String(value), all)}`);
  }
  private area(value: unknown): [number, number, number] {
    if (typeof value === 'string') {
      const all = this.stage.areas ?? [];
      const one = all.find((a) => a.name === value);
      if (!one) throw new Error(t`Das Gebiet „${short(value)}“ gibt es auf dieser Karte nicht. ${all.length ? t`Es gibt: ${all.map((a) => a.name).join(', ')}` : t('Gebiete zeichnest Du im Karteneditor')}`);
      return [one.x, one.z, one.r];
    }
    if (!Array.isArray(value) || !(value[2] > 0)) throw new Error(t('Ein Gebiet sieht so aus: [x, z, Radius], oder sein Name'));
    const { x, z } = this.place(value);
    return [x, z, Number(value[2])];
  }
  private place(value: unknown): Spot {
    if (typeof value === 'string') [value] = [this.area(value)];
    const [x, z] = Array.isArray(value) ? value as unknown[] : [(value as Spot | null)?.x, (value as Spot | null)?.z];
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error(t('Hier gehört ein Ort hin: [x, z]'));
    const edge = this.sim.edge / SCALE;
    return { x: Math.max(-edge, Math.min(edge, x as number)), z: Math.max(-edge, Math.min(edge, z as number)) };
  }
  private count(value: unknown, most: number): number {
    if (!Number.isFinite(value)) throw new Error(t('Hier gehört eine Zahl hin'));
    return Math.max(-most, Math.min(most, Math.round(value as number)));
  }

  /** `side`, `kind`, `type` and `area`, each of them can be left out; a side alone will do. */
  private filter(value: unknown): (one: { owner: Civ; what: string; x: number; z: number; idle?: boolean }) => boolean {
    const { side, kind, type, area, idle } = (typeof value === 'string' ? { side: value } : value ?? {}) as Record<string, unknown>;
    const many = (v: unknown, read: (one: unknown) => string) => (v === undefined || v === null ? null : [v].flat().map(read));
    const [sides, whats] = [many(side, (v) => this.side(v)), many(kind, (v) => this.kind(v)) ?? many(type, (v) => this.type(v))];
    const [x, z, r] = area === undefined ? [0, 0, 0] : this.area(area).map((n) => n * SCALE) as [number, number, number];
    return (one) => (idle === undefined || idle === one.idle) && (!sides || sides.includes(one.owner)) && (!whats || whats.includes(one.what)) && (!r || Math.hypot(one.x - x, one.z - z) <= r);
  }

  /** Of units, or of their numbers. Everybody once, and only who is there: a script may hand over a list of any length. */
  private ids(units: unknown): number[] {
    const ids = new Set([units ?? []].flat().map((u) => (typeof u === 'object' && u ? (u as { id: number }).id : u) as number));
    return [...ids].filter((id) => this.sim.units.has(id));
  }
  /** True when at least one side could do it, or when nobody is left who should. */
  private bySide(units: unknown, act: (side: Civ, ids: number[]) => boolean): boolean {
    const ids = this.ids(units);
    const done = this.stage.sides.flatMap((side) => {
      const mine = ids.filter((id) => this.sim.units.get(id)!.owner === side);
      return mine.length ? [act(side, mine)] : [];
    });
    return !done.length || done.includes(true);
  }

  private send(units: unknown, to: unknown, fight: boolean, how: unknown): void {
    const { x, z } = this.place(to);
    const { queue, round } = (how ?? {}) as { queue?: unknown; round?: unknown };
    this.bySide(units, (side, mine) => {
      const wide = Math.ceil(Math.sqrt(mine.length));
      const [edge, gap] = [this.sim.edge, 0.7];
      const targets = mine.map((_, i): [number, number] => [x + (i % wide - (wide - 1) / 2) * gap, z + (Math.floor(i / wide) - (wide - 1) / 2) * gap].map((v) => Math.round(Math.max(-edge, Math.min(edge, v * SCALE)))) as [number, number]);
      this.sim.issue({ type: 'move', owner: side, units: mine, targets, fight, ...(queue ? { queue: true } : {}), ...(round ? { round: true } : {}) });
      return true;
    });
  }

  private goal(name: unknown): Goal {
    const goal = this.goals.find((g) => g.name === name);
    if (!goal) throw new Error(t`Das Ziel „${short(name)}“ gibt es nicht. Es beginnt mit goal('${short(name)}', 'Was zu tun ist')`);
    return goal;
  }
  private settle(goal: Goal, state: Goal['state']): void {
    if (goal.state === state) return;
    goal.state = state;
    if (state === 'done') goal.have = goal.need;
    this.stage.goals(this.goals, goal);
  }

  private answer(what: string, more: unknown[]): unknown {
    const { sim, stage } = this;
    const [a, b, c, d] = more;
    if (this.quiet && DEEDS.includes(what)) return what === 'spawn' || what === 'take' ? [] : null;
    switch (what) {
      case 'who': return { own: stage.own, rival: stage.sides.find((s) => s !== stage.own), sides: stage.sides };
      case 'testing': return !!stage.test;
      case 'made': return stage.test?.made(Number(a), String(b));
      case 'fired': return stage.test?.fired(Number(a), String(b));
      case 'checked': return stage.test?.checked(short(a), b === true);
      case 'log': return stage.test?.log(more.map((one) => short(typeof one === 'string' ? one : JSON.stringify(one))).join(' '));
      case 'failed': {
        const trouble = this.engine.failed(short(a), Number(b));
        return this.engine.broken ? null : stage.trouble(trouble);
      }
      case 'checkHook': {
        const [name, filter] = [String(a), b as Record<string, unknown>];
        const allowed = EVENTS[name];
        if (!allowed) throw new Error(t`Unbekanntes Ereignis „${short(name)}“.${closest(name, Object.keys(EVENTS))}`);
        const wrong = Object.keys(filter).find((key) => !allowed.includes(key));
        if (wrong) throw new Error(t`„${name}“ kennt kein „${short(wrong)}“.${allowed.length ? t` Möglich: ${allowed.join(', ')}` : ''}`);
        if (allowed.includes('area') && !filter.area) throw new Error(t`„${name}“ braucht ein Gebiet: { area: [x, z, Radius] }, oder seinen Namen`);
        return void this.filter(filter);
      }
      case 'say': return stage.say(short(a));
      case 'talk': {
        const side = this.side(a);
        if (typeof b !== 'string') throw new Error(t("So spricht jemand: talk(rival, 'Text')"));
        return stage.talk(side, short(b));
      }
      case 'goal': {
        if (typeof a !== 'string' || typeof b !== 'string') throw new Error(t("Ein Ziel sieht so aus: goal('turm', 'Baue einen Turm')"));
        const need = c === undefined || c === null ? 1 : Math.max(1, this.count(c, 9999));
        const known = this.goals.find((g) => g.name === a);
        if (known) Object.assign(known, { text: short(b), need, have: 0, state: 'open' });
        else if (this.goals.length >= MOST_GOALS) throw new Error(t`Mehr als ${MOST_GOALS} Ziele`);
        else this.goals.push({ name: a, text: short(b), have: 0, need, state: 'open' });
        return stage.goals(this.goals, null);
      }
      case 'progress': {
        const goal = this.goal(a);
        const have = Math.max(0, Math.min(goal.need, this.count(b, 9999)));
        if (goal.state !== 'open' || have === goal.have) return null;
        goal.have = have;
        return have >= goal.need ? this.settle(goal, 'done') : stage.goals(this.goals, null);
      }
      case 'done': return this.settle(this.goal(a), 'done');
      case 'failGoal': return this.settle(this.goal(a), 'failed');
      case 'isDone': return more.every((name) => this.goal(name).state === 'done');
      case 'area': return this.area(a);
      case 'mark': {
        const [x, z, r] = this.area(a);
        this.marks = this.marks.filter((m) => m.x !== x || m.z !== z);
        if (b === false) return null;
        if (this.marks.length >= MOST_MARKS) throw new Error(t`Mehr als ${MOST_MARKS} Markierungen`);
        this.marks.push({ x, z, r });
        return null;
      }
      case 'units': { const [fits, seen] = [this.filter(a), (a as { seen?: unknown } | null)?.seen === true]; return [...sim.units.values()].filter((u) => (!seen || this.inSight(u)) && fits({ owner: u.owner, what: u.kind, x: u.x, z: u.z, idle: u.state === 'idle' })).map((u) => this.unit(u)); }
      case 'buildings': { const fits = this.filter(a); return [...sim.buildings.values()].filter((one) => fits({ owner: one.owner, what: one.type, x: one.x, z: one.z })).map((one) => this.building(one)); }
      case 'stock': return sim.stock[this.side(a)];
      case 'population': return sim.population(this.side(a)).now;
      case 'home': { const { x, z } = stage.home(this.side(a)); return [x, z]; }
      case 'random': { this.dice = (this.dice * 48_271) % 2_147_483_647; return this.dice / 2_147_483_647; }
      case 'give': {
        const [side, goods] = [this.side(a), (b ?? {}) as Record<string, unknown>];
        for (const [r, n] of Object.entries(goods)) {
          if (!GOODS.includes(r as Resource)) throw new Error(t`Unbekannter Vorrat „${short(r)}“. Möglich: ${GOODS.join(', ')}`);
          sim.stock[side][r as Resource] = Math.max(0, sim.stock[side][r as Resource] + this.count(n, 100_000));
        }
        return null;
      }
      case 'spawn': {
        const [side, kind, at] = [this.side(a), this.kind(b), this.place(c)];
        if (!FIGHTERS[side][kind] && !TRAINING[side][kind] || !stage.can(side, kind)) throw new Error(t`„${kind}“ gibt es bei ${side} nicht`);
        const room = CROWD - [...sim.units.values()].filter((u) => u.owner === side).length;
        const ids: number[] = [];
        for (let i = Math.min(room, this.count(d ?? 1, 100)); i > 0; i--) {
          const unit = sim.bring(side, kind, Math.round(at.x * SCALE), Math.round(at.z * SCALE));
          if (!unit) break;
          ids.push(unit.id);
        }
        if (!ids.length && room > 0) throw new Error(isBoat(kind) ? t('Dort ist kein Wasser für Schiffe') : t('Dort ist kein Platz, zum Beispiel wegen Wasser oder Bergen'));
        return ids;
      }
      case 'move': return this.send(a, b, false, c);
      case 'attack': return this.send(a, b, true, c);
      case 'near': {
        const { x, z } = stage.home(this.side(a));
        const at = this.place([x + Number(b), z + Number(c)]);
        return [Math.round(at.x * 100) / 100, Math.round(at.z * 100) / 100];
      }
      case 'take': {
        const side = this.side(a);
        const wanted = Object.entries((b ?? {}) as Record<string, unknown>).map(([kind, n]) => [this.kind(kind), this.count(n, CROWD)]);
        return this.orders.take(side, Object.fromEntries(wanted) as Record<string, number>);
      }
      case 'build': return this.orders.build(this.side(a), this.type(b), this.place(c), this.ids(d), Math.abs(this.count(more[4] ?? 0, 3)));
      case 'wall': return this.orders.wall(this.side(a), this.place(b), this.place(c), this.ids(d), more[4] === 'trench' ? 'trench' : 'wall');
      case 'train': {
        const [side, kind] = [this.side(a), RESEARCH[b as string] ? (b as string) : this.kind(b)];
        if (!RESEARCH[kind] && !TRAINING[side][kind]) throw new Error(t`„${kind}“ gibt es bei ${side} nicht`);
        return this.orders.train(side, kind, Math.max(1, this.count(c ?? 1, 100)));
      }
      case 'gather': {
        if (!HARVEST[b as string]) throw new Error(t`„${short(b)}“ kann man nicht sammeln. Möglich: ${Object.keys(HARVEST).join(', ')}`);
        const at = c === undefined || c === null ? null : this.place(c);
        return this.bySide(a, (side, ids) => this.orders.gather(side, ids, b as string, at));
      }
      case 'repair': { const at = this.place(b); return this.bySide(a, (side, ids) => this.orders.repair(side, ids, at)); }
      case 'roll': return this.orders.roll([a ?? []].flat().map((one) => Number(typeof one === 'object' && one ? (one as { id: number }).id : one)), this.place(b));
      case 'serve': return this.orders.serve(this.side(a));
      case 'rally': return this.orders.rally(this.side(a), this.type(b), this.place(c));
      case 'form': {
        if (b !== null && !SHAPES.includes(b as Shape)) throw new Error(t`Unbekannte Formation „${short(b)}“. Möglich: ${SHAPES.join(', ')} oder null`);
        const at = c === undefined || c === null ? null : this.place(c);
        return this.bySide(a, (side, ids) => { this.orders.form(side, ids, b as Shape | null, at); return true; });
      }
      case 'explore': return this.bySide(a, (side, ids) => { sim.issue({ type: 'explore', owner: side, units: ids }); return true; });
      case 'knob':
        if (this.knobs.length >= MOST_KNOBS) throw new Error(t`Mehr als ${MOST_KNOBS} Knöpfe`);
        this.knobs.push({ id: Number(a), name: String(b).slice(0, 40), runs: false });
        return stage.knobs?.(this.knobs);
      case 'runs': {
        const knob = this.knobs.find((k) => k.id === a);
        if (!knob) return null;
        knob.runs = b === true;
        if (b === true) this.orders.fresh();
        return stage.knobs?.(this.knobs);
      }
      case 'win': case 'lose':
        if (this.over) return null;
        this.over = true;
        return stage.end(what === 'win', a ? short(a) : '');
      default: throw new Error(t`Unbekannter Befehl „${short(what)}“`);
    }
  }
  private dice: number;
}
