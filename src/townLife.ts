import { turnTowards, type Point } from './movement';
import { BREWERY_SEATS } from './own/breweries';
import type { Civ } from './sim/rules';

/** People who live in the houses and go about their day. Like the pets they change nothing in the game, so the simulation knows nothing about them. */
export interface Place { id: number; type: string; civ: Civ; x: number; z: number; halfX: number; halfZ: number; turns: number }

interface Step extends Point {
  /** Straight there, through the door or between the benches. */
  direct?: boolean;
  /** Seconds he stays, and where he looks then. */
  stay?: number;
  face?: Point;
  /** Behind the door, nobody sees him. */
  inside?: boolean;
  sits?: boolean;
  /** In the hand and on the back from here on. */
  tool?: Tool;
  load?: 'sack' | '';
  runs?: boolean;
}
type Tool = 'bucket' | 'mug' | '';
/** Way from one place to another around the houses; null if there is none. */
export type Way = (from: Point, to: Point) => Point[] | null;

/** So many at most, and how fast they are. */
export const TOWNSFOLK = 40;
const [WALK, RUN, CHILD] = [0.62, 1.15, 0.64];
/** Living in one house: grown-ups; every second one has a child or two. */
const LIVING: Record<string, number> = { house: 2, town_center: 2 };
/** From here on the lamps are lit and one goes to have a drink, see lampHour. */
export const EVENING = 0.35;
/** People run home from a blast this near. */
const FRIGHT = 8;
const [WATERY, SHOWN] = [['well', 'fountain'], ['statue', 'lantern', 'christmas_tree', 'snowman', 'flowers']];

/** From the building's own directions to the map; its front looks to +z before turning. */
export function outside({ x, z, turns }: Place, dx: number, dz: number): Point {
  const [s, c] = [Math.sin((turns * Math.PI) / 2), Math.cos((turns * Math.PI) / 2)];
  return { x: x + dx * c + dz * s, z: z - dx * s + dz * c };
}
/** Half its depth, before turning. */
const depth = (p: Place) => (p.turns % 2 ? p.halfX : p.halfZ);
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export class Townsman implements Point {
  x: number;
  z: number;
  heading = 0;
  inside = true;
  sits = false;
  walks = false;
  runs = false;
  tool: Tool = '';
  load: 'sack' | '' = '';
  readonly pace: number;
  /** What he has in mind; the first is what he does now. */
  steps: Step[] = [];
  /** Where he is going in the end. */
  aim: number | null = null;
  /** The bench that is kept for him. */
  seat: string | null = null;
  private path: Point[] | null = null;
  stood = 0;

  constructor(readonly id: number, readonly home: Place, readonly woman: boolean, readonly child: boolean, first: number) {
    ({ x: this.x, z: this.z } = home);
    this.pace = WALK * (child ? 1.1 : 0.9 + ((id * 7) % 5) * 0.05);
    this.steps = [{ x: this.x, z: this.z, direct: true, stay: first, inside: true }];
  }

  get size(): number { return this.child ? CHILD + (this.id % 3) * 0.05 : 0.97 + (this.id % 4) * 0.015; }
  get stands(): boolean { return !this.inside && !this.sits && !this.walks; }

  /** Leaves off whatever he does. */
  drop(): void {
    [this.steps, this.path, this.aim, this.seat, this.sits, this.stood] = [[], null, null, null, false, 0];
  }

  /** One step further; true when there is nothing left to do. */
  live(dt: number, way: Way): boolean {
    const step = this.steps[0];
    if (!step) return true;
    if (away(this, step) > 0.02) {
      this.path ??= step.direct ? [step] : way(this, step);
      if (!this.path) { this.drop(); return true; }
      [this.walks, this.sits, this.runs] = [true, false, step.runs ?? false];
      if (!step.inside) this.inside = false;
      let far = (step.runs ? RUN : this.pace) * dt;
      while (far > 0 && this.path.length) {
        const next = this.path[0]!;
        const left = away(this, next);
        if (left > 0.001) this.heading = turnTowards(this.heading, next.x - this.x, next.z - this.z, dt);
        if (left > far) {
          this.x += ((next.x - this.x) / left) * far;
          this.z += ((next.z - this.z) / left) * far;
          return false;
        }
        [this.x, this.z] = [next.x, next.z];
        far -= left;
        this.path.shift();
      }
      // it led as near as one gets, and that is not near enough
      if (away(this, step) > 0.02) { this.drop(); return true; }
    }
    this.walks = false;
    this.inside = step.inside ?? false;
    this.sits = step.sits ?? false;
    if (step.face) this.heading = turnTowards(this.heading, step.face.x - this.x, step.face.z - this.z, dt);
    if ((this.stood += dt) < (step.stay ?? 0)) return false;
    this.tool = step.tool ?? this.tool;
    this.load = step.load ?? this.load;
    [this.stood, this.path] = [0, null];
    this.steps.shift();
    return !this.steps.length;
  }
}

/** How near they stand to talk to each other. */
const TALK = 1.3;
/** Those who stand or sit together, and where the middle of them is; whoever is alone has nobody to talk to. Who walks by has a word with them. */
export function gatherings(people: readonly Pick<Townsman, 'x' | 'z' | 'inside' | 'walks' | 'child'>[]): { x: number; z: number; count: number }[] {
  const groups: { x: number; z: number; count: number }[] = [];
  const left = new Set(people.filter((p) => !p.inside && !p.child));
  for (const first of left) {
    if (first.walks) continue;
    left.delete(first);
    const group = [first];
    for (const one of group) if (!one.walks) for (const other of left) if (away(one, other) < TALK) { left.delete(other); group.push(other); }
    if (group.length > 1) groups.push({ x: group.reduce((n, p) => n + p.x, 0) / group.length, z: group.reduce((n, p) => n + p.z, 0) / group.length, count: group.length });
  }
  return groups;
}

export class Town {
  readonly people: Townsman[] = [];
  private places: Place[] = [];
  /** Has a wish and stays out of doors, so that one sees who it is. */
  wisher: number | null = null;
  private nextId = 1;
  private houses = 0;

  /** `guestsOnly`: in a battle nobody walks about who could be taken for a citizen; there are only guests of the breweries in the evening. */
  constructor(private readonly random: () => number, private readonly guestsOnly = false) {}

  /** What stands on the map now. */
  settle(places: Place[]): void {
    this.places = places;
    const known = new Map(places.map((p) => [p.id, p]));
    for (let i = this.people.length - 1; i >= 0; i--) {
      const one = this.people[i]!;
      if (!known.has(one.home.id)) this.people.splice(i, 1);
      else if (one.aim !== null && !known.has(one.aim)) { one.drop(); one.inside = false; }
    }
    for (const home of places) {
      const grown = this.guestsOnly ? (home.type === 'brewery' ? 5 : 0) : LIVING[home.type] ?? 0;
      if (!grown || this.people.some((p) => p.home.id === home.id)) continue;
      const all = grown + (!this.guestsOnly && home.type === 'house' && this.houses++ % 2 === 0 ? 1 + (this.houses % 4 === 1 ? 1 : 0) : 0);
      for (let i = 0; i < all && this.people.length < TOWNSFOLK; i++) {
        this.people.push(new Townsman(this.nextId, home, this.guestsOnly ? this.nextId % 3 === 0 : i >= grown ? (i + this.houses) % 2 === 0 : i % 2 === 1, i >= grown, 1 + this.random() * 14));
        this.nextId++;
      }
    }
  }

  /** `hour`: how late it is for the lamps, 0 to 1. `open`: can one stand there? */
  update(dt: number, hour: number, way: Way, open: (x: number, z: number) => boolean): void {
    for (const one of this.people) if (one.live(dt, way)) {
      this.decide(one, hour, open);
      // out by the door, and only when there is something to do out there
      const room = one.inside && one.steps[0] && !one.steps[0].direct && this.places.find((p) => away(p, one) < 0.05);
      if (room) one.steps.unshift({ ...this.door(room), direct: true });
    }
  }

  /** Something blew up here: home, as fast as they can. */
  startle(at: Point): void {
    for (const one of this.people) if (!one.inside && away(one, at) < FRIGHT) {
      one.drop();
      [one.tool, one.load] = ['', ''];
      this.goHome(one, 12 + this.random() * 12, true);
    }
  }

  private between(least: number, most: number): number { return least + this.random() * (most - least); }
  private pick<T>(all: T[]): T | undefined { return all[Math.floor(this.random() * all.length)]; }

  private decide(one: Townsman, hour: number, open: (x: number, z: number) => boolean): void {
    one.aim = one.seat = null;
    const evening = hour > EVENING;
    if (this.guestsOnly) {
      if (!evening || !this.haveADrink(one)) this.goHome(one, this.between(3, 9));
      return;
    }
    if (one.id === this.wisher) { one.tool = one.load = ''; return this.stroll(one, open); }
    if (one.load || one.tool === 'bucket') return this.goHome(one, this.between(4, 10));
    one.tool = '';
    if (evening) {
      if (one.child || this.random() < 0.25 || !this.haveADrink(one)) {
        if (one.child || this.random() < 0.7) this.goHome(one, this.between(20, 50));
        else this.stroll(one, open);
      }
      return;
    }
    const dice = this.random();
    if (one.child) { if (dice < 0.85) this.play(one, open); else this.goHome(one, this.between(6, 14)); }
    else if (dice < 0.3 && this.visit(one, WATERY, open, 'bucket')) return;
    else if (dice < 0.58 && this.visit(one, ['market'], open, 'sack')) return;
    else if (dice < 0.76 && this.talk(one, open)) return;
    else if (dice < 0.86 && this.enter(one, ['temple', 'school', 'wonder'])) return;
    else if (dice < 0.95) this.stroll(one, open);
    else this.goHome(one, this.between(5, 14));
  }

  private door(place: Place, out = 0.22): Point { return outside(place, 0, depth(place) + out); }

  private through(one: Townsman, place: Place, stay: number, runs = false): void {
    const [door, hall] = [this.door(place), { x: place.x, z: place.z }];
    one.aim = place.id;
    one.steps = [{ ...door, runs }, { ...hall, direct: true, inside: true, stay, tool: '', load: '' }];
  }
  private goHome(one: Townsman, stay: number, runs = false): void {
    if (one.inside && away(one, one.home) < 0.03) { one.steps = [{ x: one.x, z: one.z, direct: true, inside: true, stay }]; return; }
    this.through(one, one.home, stay, runs);
  }
  private near(one: Townsman, types: string[], reach = 16): Place | undefined {
    return this.pick(this.places.filter((p) => types.includes(p.type) && away(p, one) < reach && (p.civ === one.home.civ)));
  }
  private enter(one: Townsman, types: string[]): boolean {
    const place = this.near(one, types);
    if (place) this.through(one, place, this.between(8, 20));
    return place !== undefined;
  }

  /** A free spot around something, not on the toes of another one. */
  private spotAt(place: Place, open: (x: number, z: number) => boolean, out = 0.24): Point | null {
    for (let i = 0; i < 12; i++) {
      const [angle, wide] = [this.random() * 2 * Math.PI, Math.max(place.halfX, place.halfZ) + out];
      // on the edge of a box a little bigger than the thing
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const k = wide / Math.max(Math.abs(c), Math.abs(s));
      const spot = { x: place.x + c * k * ((place.halfX + out) / wide), z: place.z + s * k * ((place.halfZ + out) / wide) };
      if (open(spot.x, spot.z) && !this.people.some((p) => !p.inside && away(p.steps[0] ?? p, spot) < 0.3)) return spot;
    }
    return null;
  }

  private visit(one: Townsman, types: string[], open: (x: number, z: number) => boolean, fetch: 'bucket' | 'sack'): boolean {
    const place = this.near(one, types);
    const spot = place && this.spotAt(place, open);
    if (!place || !spot) return false;
    one.aim = place.id;
    one.steps = [{ ...spot, stay: this.between(4, 9), face: place, ...(fetch === 'bucket' ? { tool: 'bucket' } : {}) }];
    if (fetch === 'bucket') one.tool = 'bucket';
    else {
      const second = this.spotAt(place, open);
      if (second) one.steps.push({ ...second, stay: this.between(3, 7), face: place });
      if (this.random() < 0.6) one.steps.at(-1)!.load = 'sack';
    }
    return true;
  }

  private stroll(one: Townsman, open: (x: number, z: number) => boolean): void {
    const place = this.near(one, [...SHOWN, ...WATERY, 'temple', 'market', 'mill', 'town_center', 'dock', 'farm', 'wonder', 'house']);
    const spot = place && this.spotAt(place, open, 0.35);
    if (!spot) return this.goHome(one, this.between(4, 10));
    one.aim = place.id;
    one.steps = [{ ...spot, stay: this.between(3, 8), face: place }];
  }

  /** To somebody who stands about, and the two look at each other. */
  private talk(one: Townsman, open: (x: number, z: number) => boolean): boolean {
    const other = this.pick(this.people.filter((p) => p !== one && !p.child && p.stands && p.steps.length > 0 && away(p, one) < 9));
    if (!other) return false;
    for (let i = 0; i < 8; i++) {
      const angle = this.random() * 2 * Math.PI;
      const spot = { x: other.x + Math.cos(angle) * 0.36, z: other.z + Math.sin(angle) * 0.36 };
      if (!open(spot.x, spot.z)) continue;
      const chat = this.between(6, 13);
      one.steps = [{ ...spot, stay: chat, face: { x: other.x, z: other.z } }];
      const now = other.steps[0]!;
      now.stay = other.stood + away(one, spot) / one.pace + chat;
      now.face = spot;
      return true;
    }
    return false;
  }

  /** Children run about, best of all after another one. */
  private play(one: Townsman, open: (x: number, z: number) => boolean): void {
    const friend = this.pick(this.people.filter((p) => p !== one && p.child && !p.inside && away(p, one) < 8));
    const middle = friend ?? this.near(one, WATERY, 9) ?? this.door(one.home, 0.8);
    for (let i = 0; i < 3; i++) {
      const [angle, far] = [this.random() * 2 * Math.PI, 0.6 + this.random() * 1.6];
      const spot = { x: middle.x + Math.cos(angle) * far, z: middle.z + Math.sin(angle) * far };
      if (open(spot.x, spot.z)) one.steps.push({ ...spot, runs: this.random() < 0.8, stay: this.random() * 1.6 });
    }
    if (!one.steps.length) this.goHome(one, this.between(3, 8));
  }

  /** On a free seat at one of the tables before a brewery. */
  private haveADrink(one: Townsman): boolean {
    const taken = new Set(this.people.map((p) => p.seat));
    const free = this.places.filter((p) => p.type === 'brewery' && p.civ === one.home.civ && away(p, one) < 24 && (!this.guestsOnly || p.id === one.home.id))
      .flatMap((place) => BREWERY_SEATS[place.civ]!.map((seat, i) => ({ place, seat, key: `${place.id}|${i}` }))).filter(({ key }) => !taken.has(key));
    const chosen = this.pick(free);
    if (!chosen) return false;
    const { place, seat: [x, z, toX, toZ], key } = chosen;
    const [seat, face, front] = [outside(place, x, z), outside(place, toX, toZ), outside(place, x, depth(place) + 0.2)];
    [one.aim, one.seat] = [place.id, key];
    if (this.guestsOnly) one.steps = [{ ...outside(place, -0.2, 0.1), direct: true }];
    else one.steps = [{ ...front }];
    one.steps.push({ ...seat, direct: true, face, sits: true, stay: this.between(30, 75) });
    one.tool = 'mug';
    one.steps.push({ ...(this.guestsOnly ? outside(place, -0.2, 0.1) : front), direct: true, tool: '' });
    return true;
  }
}
