import { facing, VILLAGES } from './layout';
import { turnTowards, type Point } from './movement';
import { MINE, SCALE, type Civ } from './sim/rules';

/** Life in the village. The animals change nothing in the game, so the simulation does not move them. */
export const KINDS = ['cow', 'sheep', 'hen', 'dog', 'cat', 'hare', 'goat', 'duck', 'stork', 'fox', 'squirrel', 'wolf', 'zebra', 'elephant', 'donkey', 'meerkat', 'frog', 'fennec', 'lynx'] as const;
export type PetKind = (typeof KINDS)[number];

/** They need no village. */
export const FREE: readonly PetKind[] = ['hare', 'duck', 'stork', 'fox', 'squirrel', 'wolf', 'zebra', 'elephant', 'meerkat', 'frog', 'fennec', 'lynx'];

/** Small animals run from these as from people. */
export const HUNTERS: readonly PetKind[] = ['fox', 'wolf', 'lynx'];

/** Nobody sees them in winter: they are in the south, or asleep in the mud. */
export const SUMMERY: readonly PetKind[] = ['duck', 'stork', 'frog'];

interface Nature {
  /** Map units per second, walking and running. */
  walk: number;
  run: number;
  /** How far it goes from home. */
  roam: number;
  /** Seconds it stays in one place, at least and at most. */
  rest: [number, number];
  /** Runs from people who come this near. */
  shy: number;
  /** Doubles back when it runs, this far to the side, in radians. */
  dodges?: number;
  /** Flees up the nearest tree and also goes there of its own will. */
  climbs?: true;
  /** Has a hole at home and vanishes in it when somebody comes. */
  burrows?: true;
  /** The same, but the water at home is its hole. */
  dives?: true;
  /** Goes to see people now and then. */
  friendly: boolean;
}
export const PETS: Record<PetKind, Nature> = {
  cow: { walk: 0.22, run: 0.5, roam: 1.6, rest: [5, 14], shy: 0, friendly: false },
  sheep: { walk: 0.26, run: 0.9, roam: 1.5, rest: [3, 10], shy: 0.4, friendly: false },
  hen: { walk: 0.3, run: 1.1, roam: 1.2, rest: [0.8, 4], shy: 0.45, friendly: false },
  dog: { walk: 0.7, run: 1.5, roam: 4, rest: [2, 9], shy: 0, friendly: true },
  cat: { walk: 0.42, run: 1.4, roam: 2.6, rest: [6, 20], shy: 0.3, friendly: false },
  hare: { walk: 0.4, run: 2.3, roam: 3, rest: [2, 9], shy: 1.2, dodges: 0.8, friendly: false },
  goat: { walk: 0.32, run: 0.9, roam: 2, rest: [2, 7], shy: 0, friendly: false },
  duck: { walk: 0.2, run: 0.7, roam: 1.7, rest: [1, 6], shy: 0.8, friendly: false },
  stork: { walk: 0.24, run: 0.8, roam: 2.2, rest: [3, 11], shy: 0.7, friendly: false },
  fox: { walk: 0.5, run: 1.8, roam: 4.5, rest: [3, 9], shy: 1.7, friendly: false },
  squirrel: { walk: 0.55, run: 1.5, roam: 1.8, rest: [2, 7], shy: 1, climbs: true, friendly: false },
  zebra: { walk: 0.4, run: 1.9, roam: 3.2, rest: [4, 12], shy: 0.9, friendly: false },
  elephant: { walk: 0.36, run: 1.1, roam: 5, rest: [6, 16], shy: 0, friendly: false },
  donkey: { walk: 0.28, run: 0.9, roam: 1.8, rest: [6, 16], shy: 0, friendly: false },
  meerkat: { walk: 0.34, run: 1.7, roam: 1.2, rest: [4, 11], shy: 1.5, burrows: true, friendly: false },
  frog: { walk: 0.3, run: 0.9, roam: 0.8, rest: [3, 11], shy: 1, dives: true, friendly: false },
  fennec: { walk: 0.45, run: 1.9, roam: 2.8, rest: [3, 10], shy: 1.6, burrows: true, friendly: false },
  lynx: { walk: 0.42, run: 1.9, roam: 4, rest: [6, 18], shy: 2.2, friendly: false },
  wolf: { walk: 0.55, run: 1.5, roam: 7, rest: [6, 16], shy: 2.6, friendly: false },
};

/** A blast this near frightens them, map units. */
export const FRIGHT = 7;

/** Seconds until they dare to come back. */
const CALMS = 5;

/** The trunk of a tree at some height: its middle, which may lean, and how thick it is. */
export interface Trunk extends Point { r: number }
/** Without `trunk` it stands upright and is as thick as most. */
export interface Tree extends Point { trunk?: (height: number) => Trunk | null }
/** How high a squirrel climbs and how thick a trunk usually is, in map units, half of it; how fast it does, a second. `low`: its middle is so far above the ground when it begins. */
export const CLIMB = { high: 0.34, trunk: 0.06, low: 0.05, speed: 0.55, reach: 3 };

type Open = (x: number, z: number) => boolean;
/** So far from a sea mine no animal goes, in map units: a bit farther than it blows up. */
const MINED = MINE.reach + 0.4;
/** Is a mine near? `mines` in simulation steps. Water birds must never be seen beside one. */
export const isMined = (mines: readonly Point[], x: number, z: number): boolean => mines.some((m) => Math.hypot(m.x / SCALE - x, m.z / SCALE - z) < MINED);
/** The tree nearest to a place, if one is near. */
export type Trees = (x: number, z: number) => Tree | null;

/** A trough with water; turned by quarters. */
export interface Trough extends Point { turns: number }
/** Who goes there, and how far from its middle it stops. */
const DRINKERS: Partial<Record<PetKind, number>> = { cow: 0.56, sheep: 0.36, goat: 0.36, donkey: 0.52 };
/** So far from home, in map units, and so many seconds. */
const [THIRST_REACH, DRINKS] = [4.5, 7];

export class Pet {
  x: number;
  z: number;
  heading: number;
  goal: Point | null = null;
  running = false;
  /** Seconds since it stands, and how long it will. */
  stood = 0;
  /** Above the ground, on this tree. */
  height = 0;
  /** How far it is in its hole, from 0 to 1, and whether it goes in or comes out. */
  depth = 0;
  sinks = false;
  private hides = false;
  /** The trough it is on its way to, or drinks from. */
  private water: Trough | null = null;
  private tree: Tree | null = null;
  private clings = false;
  private rises = false;
  private comesDown = false;
  private stays: number;
  private checked = 0;
  private side = 1;
  /** Where the blast was that it has just heard, and where it stood then. */
  private blast: Point | null = null;
  private back: Point | null = null;

  constructor(readonly kind: PetKind, private readonly homeX: number, private readonly homeZ: number, private readonly random: () => number) {
    [this.x, this.z] = [homeX, homeZ];
    this.heading = random() * 2 * Math.PI;
    this.stays = random() * PETS[kind].rest[1];
  }

  /** `people`: who walks about near it; `wet`: where there is water. */
  live(dt: number, open: Open, people: Point[], trees?: Trees, troughs: Trough[] = [], wet?: Open): void {
    const { walk, run, rest, shy, friendly, climbs, burrows, dives } = PETS[this.kind];
    this.stood += dt;
    if (this.tree && !this.goal) return this.climb(dt, open, people);
    if ((burrows || (dives && wet?.(this.homeX, this.homeZ))) && this.hide(dt, open, people)) return;
    if (this.blast) this.bolt(this.blast, open);
    this.blast = null;
    if ((this.checked += dt) > 0.4) {
      this.checked = 0;
      // something was built here: straight out of it
      if (!open(this.x, this.z)) {
        const out = nearestOpen(this, open);
        if (out) [this.goal, this.running, this.tree, this.hides] = [out, true, null, false];
      }
    }
    const near = shy ? people.find((p) => Math.hypot(p.x - this.x, p.z - this.z) < shy) : undefined;
    if (near && !this.running && !(climbs && trees && this.toTree(trees, open))) this.flee(near, open);
    if (!this.goal) {
      if (this.water) this.heading = turnTowards(this.heading, this.water.turns % 2 ? this.water.x - this.x : 0, this.water.turns % 2 ? 0 : this.water.z - this.z, dt);
      if (this.stood < this.stays) return;
      if (climbs && trees && this.random() < 0.45 && this.toTree(trees, open)) { this.running = false; return; }
      if (this.back) {
        // calm again: the way it came
        if (isClear(this, this.back, open)) this.goal = this.back;
        this.back = null;
        if (this.goal) return;
      }
      if (this.water) this.water = null;
      else if (this.random() < 0.3 && this.toWater(troughs, open)) return;
      const friend = friendly && this.random() < 0.5 ? people[Math.floor(this.random() * people.length)] : undefined;
      this.wander(open, friend);
      return;
    }
    const [dx, dz] = [this.goal.x - this.x, this.goal.z - this.z];
    const away = Math.hypot(dx, dz);
    const step = (this.running ? run : walk) * dt;
    this.heading = turnTowards(this.heading, dx, dz, dt * (this.running ? 1 : 0.5));
    if (away > step) {
      this.x += (dx / away) * step;
      this.z += (dz / away) * step;
      return;
    }
    [this.x, this.z] = [this.goal.x, this.goal.z];
    this.goal = null;
    this.running = false;
    this.stood = 0;
    this.stays = rest[0] + this.random() * (rest[1] - rest[0]) + (this.back ? CALMS : 0);
    if (this.water) this.stays = DRINKS + this.random() * 4;
  }

  /** Does it stand at a trough, the head over the water? */
  get drinking(): boolean { return this.water !== null && !this.goal; }

  /** To the nearer long side of a trough, if there is one around and a way to it. */
  private toWater(troughs: Trough[], open: Open): boolean {
    const far = DRINKERS[this.kind];
    if (!far) return false;
    const trough = troughs.find((t) => Math.hypot(t.x - this.homeX, t.z - this.homeZ) < THIRST_REACH);
    if (!trough) return false;
    const across = trough.turns % 2 === 0;
    const side = (across ? this.z - trough.z : this.x - trough.x) < 0 ? -far : far;
    const along = (this.random() - 0.5) * 0.36;
    const goal = across ? { x: trough.x + along, z: trough.z + side } : { x: trough.x + side, z: trough.z + along };
    if (!isClear(this, goal, open)) return false;
    [this.goal, this.water, this.running] = [goal, trough, false];
    return true;
  }

  /** A water lily beside its hiding place. */
  get leaf(): Point { return { x: this.homeX + 0.12, z: this.homeZ + 0.05 }; }
  get onLeaf(): boolean { return PETS[this.kind].dives === true && !this.goal && Math.hypot(this.x - this.leaf.x, this.z - this.leaf.z) < 0.01; }
  get home(): Point { return { x: this.homeX, z: this.homeZ }; }

  /** Down the hole at once when somebody comes or something blows up, and out again when it has been quiet for a while. True while it is there. */
  private hide(dt: number, open: Open, people: Point[]): boolean {
    const alarm = this.blast !== null || people.some((p) => Math.hypot(p.x - this.x, p.z - this.z) < PETS[this.kind].shy);
    if (this.hides && !this.goal) {
      if (alarm) this.stood = 0;
      this.blast = null;
      this.sinks = alarm || this.stood < this.stays || !open(this.homeX, this.homeZ);
      this.depth = Math.min(1, Math.max(0, this.depth + (this.sinks ? 4 : -1.6) * dt));
      if (this.sinks || this.depth) return true;
      // out again; first it looks around
      [this.hides, this.stood] = [false, 0];
      return true;
    }
    if (this.hides) this.blast = null;
    else if (alarm && isClear(this, this.home, open)) [this.goal, this.running, this.hides, this.blast] = [this.home, true, true, null];
    return false;
  }

  private wander(open: Open, friend?: Point): void {
    const { roam, dives } = PETS[this.kind];
    if (dives && this.random() < 0.5 && isClear(this, this.leaf, open)) { this.goal = this.leaf; return; }
    for (let i = 0; i < 6; i++) {
      const angle = this.random() * 2 * Math.PI;
      const far = Math.sqrt(this.random()) * roam;
      const goal = friend && !i ? { x: friend.x + Math.cos(angle) * 0.4, z: friend.z + Math.sin(angle) * 0.4 } : { x: this.homeX + Math.cos(angle) * far, z: this.homeZ + Math.sin(angle) * far };
      if (!this.mayGo(goal, open)) continue;
      this.goal = goal;
      this.running = i === 0 && friend !== undefined;
      return;
    }
    this.stood = 0; // tries again later
  }

  /** Is it on its way to a tree, or on it? */
  get climbing(): boolean { return this.tree !== null; }
  /** On the ground, on the last steps to the trunk. */
  get nearsTrunk(): boolean { return this.tree !== null && this.rises && !this.goal && !this.clings; }
  get rising(): boolean { return this.rises; }
  get descends(): boolean { return this.tree !== null && !this.rises && this.comesDown; }

  /** To the foot of the nearest tree, if there is a way. */
  private toTree(trees: Trees, open: Open): boolean {
    const tree = trees(this.x, this.z);
    if (!tree) return false;
    const [dx, dz] = [this.x - tree.x, this.z - tree.z];
    const away = Math.hypot(dx, dz) || 1;
    for (let r = 0; r < Math.min(away, 1.2); r += 0.06) {
      const foot = { x: tree.x + (dx / away) * r, z: tree.z + (dz / away) * r };
      if (!open(foot.x, foot.z)) continue;
      if (!isClear(this, foot, open)) return false;
      [this.goal, this.tree, this.rises, this.running, this.clings] = [foot, tree, true, true, false];
      return true;
    }
    return false;
  }

  /** From the foot of the tree to its trunk and up; it sits there, and comes down when all is quiet. */
  private climb(dt: number, open: Open, people: Point[]): void {
    const tree = this.tree!;
    this.blast = null;
    if (open(tree.x, tree.z)) { // felled
      [this.tree, this.height, this.stood] = [null, 0, 0];
      return;
    }
    const bark = () => tree.trunk?.(CLIMB.low + this.height) ?? { x: tree.x, z: tree.z, r: CLIMB.trunk };
    const middle = bark();
    const [dx, dz] = [middle.x - this.x, middle.z - this.z];
    const away = Math.hypot(dx, dz) || 1;
    /** Close to the bark, also where the trunk leans or gets thinner. */
    const cling = () => {
      const { x, z, r } = bark();
      const far = Math.hypot(x - this.x, z - this.z) || 1;
      [this.x, this.z] = [x - ((x - this.x) / far) * r, z - ((z - this.z) / far) * r];
    };
    if (this.rises) {
      this.heading = Math.atan2(dx, dz);
      const step = Math.min(away - middle.r, PETS.squirrel.run * dt);
      if (!this.clings && step > 0.001) {
        this.x += (dx / away) * step;
        this.z += (dz / away) * step;
        return;
      }
      this.clings = true;
      if (this.height < CLIMB.high) {
        this.height = Math.min(CLIMB.high, this.height + CLIMB.speed * dt);
        cling();
      }
      else {
        this.rises = false;
        this.stood = 0;
        this.stays = 3 + this.random() * 6;
      }
      return;
    }
    if (this.stood < this.stays || people.some((p) => Math.hypot(p.x - this.x, p.z - this.z) < PETS.squirrel.shy + 0.4)) {
      this.comesDown = false;
      return;
    }
    if (this.height > 0) {
      this.comesDown = true;
      this.height = Math.max(0, this.height - CLIMB.speed * dt);
      cling();
      return;
    }
    // straight away from the trunk
    const way = Array.from({ length: 24 }, (_, i) => ({ x: this.x - (dx / away) * i * 0.06, z: this.z - (dz / away) * i * 0.06 })).find((p) => open(p.x, p.z));
    this.tree = null;
    if (way) this.goal = way;
  }

  /** Something blew up there. */
  startle(blast: Point): void {
    if (Math.hypot(blast.x - this.x, blast.z - this.z) >= FRIGHT) return;
    this.blast = blast;
    if (this.goal) this.tree = null;
  }

  /** Away from a blast, as far as it can, also farther from home than usual. */
  private bolt(from: Point, open: Open): void {
    const away = Math.atan2(this.z - from.z, this.x - from.x) + (this.random() - 0.5) * 0.6;
    const ways = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].flatMap((aside) => [3.2, 2.2, 1.2].map((far) => [aside, far] as const)).sort((a, b) => b[1] - a[1]);
    // out of a corner also past the blast
    const past = [2, -2, 2.4, -2.4, 2.8, -2.8].map((aside) => [aside, 2.2] as const);
    for (const [aside, far] of [...ways, ...past, [0, 0.6] as const]) {
      const goal = { x: this.x + Math.cos(away + aside) * far, z: this.z + Math.sin(away + aside) * far };
      if (!isClear(this, goal, open)) continue;
      this.back ??= { x: this.x, z: this.z };
      this.goal = goal;
      this.running = true;
      return;
    }
  }

  private flee(from: Point, open: Open): void {
    const away = Math.atan2(this.z - from.z, this.x - from.x);
    const dodge = (PETS[this.kind].dodges ?? 0) * (this.side = -this.side);
    for (const aside of [dodge, 0, 0.6, -0.6, 1.2, -1.2]) {
      const goal = { x: this.x + Math.cos(away + aside) * 0.8, z: this.z + Math.sin(away + aside) * 0.8 };
      if (!this.mayGo(goal, open)) continue;
      this.goal = goal;
      this.running = true;
      this.tree = null;
      return;
    }
  }

  /** Near enough to home, and nothing in between. */
  private mayGo(goal: Point, open: Open): boolean {
    if (Math.hypot(goal.x - this.homeX, goal.z - this.homeZ) > PETS[this.kind].roam) return false;
    return isClear(this, goal, open);
  }
}

/** Nothing stands in the straight way there. */
function isClear(from: Point, to: Point, open: Open): boolean {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.12);
  for (let i = 1; i <= steps; i++) if (!open(from.x + ((to.x - from.x) * i) / steps, from.z + ((to.z - from.z) * i) / steps)) return false;
  return true;
}

function nearestOpen({ x, z }: Point, open: Open): Point | null {
  for (let r = 0; r < 5; r += 0.15) {
    for (let i = 0; i < 16; i++) {
      const place = { x: x + Math.cos((i * Math.PI) / 8) * r, z: z + Math.sin((i * Math.PI) / 8) * r };
      if (open(place.x, place.z)) return place;
    }
  }
  return null;
}

/** Around the town centre, the sheep belong to the map; for the other side turned by half a circle like the village. */
const HOMES: [PetKind, number, number][] = [
  ['hen', -1.2, 3], ['hen', -1, 3.3], ['hen', -1.5, 3.3], ['hen', -0.8, 2.8], ['hen', 1.2, -3.4], ['hen', 1.5, -3.2],
  ['cow', -3.9, 6.9], ['cow', -4.7, 7.2], ['dog', 1.4, 1.7], ['cat', -1.3, -0.7],
  ['goat', 3.4, 4.6], ['goat', 3.9, 5], ['donkey', -2.4, 5.4],
  // out on the meadow
  ['hare', -7, -3.5], ['hare', -6.4, -4.1], ['hare', 1.5, 8.6], ['hare', 4.6, -7],
  ['fox', -8.5, 8.5], ['fox', 4, -12.5], ['lynx', -9.5, -8.5],
];
/** Where one likes to look for squirrels. */
const NUTS = [[-6, 8], [-7, -8], [3, 10], [4, -9.5], [-9, 3], [-9.5, -4]] as const;
/** Far enough from the houses for wolves. */
const DENS = [[-10, -12], [-13, 0], [2, 13.5], [2, -13.5], [-6, 14], [-12, 8]] as const;
export function petHomes(civ: Civ, open: Open, { winter = false, hot = false, trees }: { winter?: boolean; hot?: boolean; trees?: Trees } = {}): { kind: PetKind; x: number; z: number }[] {
  const { x, z } = VILLAGES[civ];
  const wild: typeof HOMES = hot ? [] : NUTS.flatMap(([dx, dz]): typeof HOMES => {
    const tree = trees?.(x + facing(civ) * dx, z + dz);
    return tree ? [['squirrel', (tree.x - x) * facing(civ), tree.z - z + 0.5]] : [];
  });
  // a pack, and only in the snow does it come so near
  if (winter) {
    // where there is the most room between the trees
    const room = ([dx, dz]: readonly [number, number]) => Array.from({ length: 48 }, (_, i) => open(x + facing(civ) * dx + Math.cos(i * 2.4) * Math.sqrt(i) * 0.5, z + dz + Math.sin(i * 2.4) * Math.sqrt(i) * 0.5)).filter(Boolean).length;
    const [dx, dz] = [...DENS].sort((a, b) => room(b) - room(a))[0]!;
    wild.push(['wolf', dx, dz]);
  }
  return [...HOMES.filter(([kind]) => !hot || (kind !== 'fox' && kind !== 'lynx')), ...wild].flatMap(([kind, dx, dz]) => {
    const place = nearestOpen({ x: x + facing(civ) * dx, z: z + dz }, open);
    return place ? [{ kind, ...place }] : [];
  });
}

/** Zebras in a herd and elephants with a calf, on both sides of the waterhole. */
export function savannaHomes(open: Open): { kind: PetKind; x: number; z: number }[] {
  return ([['zebra', 6.4, 6.2], ['zebra', 7.2, 6.9], ['zebra', 5.8, 7.1], ['zebra', 7.6, 5.9], ['zebra', 6.7, 7.7], ['elephant', -6, -6.4], ['elephant', -7.8, -7.6]] as const).flatMap(([kind, x, z]) => {
    const place = nearestOpen({ x, z }, open);
    return place ? [{ kind, ...place }] : [];
  });
}

/** Two families with their holes, wherever it is dry and hot. */
export function meerkatHomes(open: Open): { kind: PetKind; x: number; z: number }[] {
  return ([[-4.6, 6.6, 5], [5, -6.4, 4]] as const).flatMap(([x, z, many]) => Array.from({ length: many }, (_, i) => {
    const turn = i * 2.4 + x;
    return nearestOpen({ x: x + Math.cos(turn) * (0.25 + i * 0.13), z: z + Math.sin(turn) * (0.25 + i * 0.13) }, open);
  })).flatMap((place) => (place ? [{ kind: 'meerkat' as const, ...place }] : []));
}

/** A family of desert foxes with their holes, away from the villages and the meerkats. */
export function fennecHomes(open: Open): { kind: PetKind; x: number; z: number }[] {
  return ([[-6.2, -6.6], [-6.9, -6.1], [-6, -5.8]] as const).flatMap(([x, z]) => {
    const place = nearestOpen({ x, z }, open);
    return place ? [{ kind: 'fennec' as const, ...place }] : [];
  });
}

/** Where somebody has put them on a map of their own; giraffes and camels are not among these animals. A frog goes into the water, if there is some near. */
export const wildHomes = (wild: { kind: string; x: number; z: number }[], open: Open, swims: Open = () => false): { kind: PetKind; x: number; z: number }[] => wild.flatMap(({ kind, x, z }) => {
  const pond = kind === 'frog' ? nearestOpen({ x, z }, swims) : null;
  const place = pond && Math.hypot(pond.x - x, pond.z - z) < 1.5 ? pond : (KINDS as readonly string[]).includes(kind) ? nearestOpen({ x, z }, open) : null;
  return place ? [{ kind: kind as PetKind, ...place }] : [];
});

/** On the largest lakes: a few ducks on the water, a stork at the shore and frogs right at the edge. `lakes` in simulation steps. */
export function birdHomes(lakes: { x: number; z: number; r: number }[], open: Open, swims: Open, winter: boolean): { kind: PetKind; x: number; z: number }[] {
  if (winter) return [];
  const chosen: { x: number; z: number; r: number }[] = [];
  for (const c of lakes.map(({ x, z, r }) => ({ x: x / SCALE, z: z / SCALE, r: r / SCALE })).sort((a, b) => b.r - a.r)) {
    if (chosen.length < 4 && chosen.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > 9)) chosen.push(c);
  }
  return chosen.flatMap(({ x, z, r }, i) => {
    const ducks = [[0.3, 0.2], [0.6, 0], [0.2, 0.6]].flatMap(([dx, dz]) => {
      const at = nearestOpen({ x: x + dx!, z: z + dz! }, swims);
      return at && Math.hypot(at.x - x, at.z - z) < r ? [{ kind: 'duck' as const, ...at }] : [];
    });
    // on the side that looks to the middle of the map
    const [cx, cz] = Math.hypot(x, z) > 1 ? [-x / Math.hypot(x, z), -z / Math.hypot(x, z)] : [1, 0];
    const shore = i < 2 ? nearestOpen({ x: x + cx * (r + 0.7), z: z + cz * (r + 0.7) }, open) : null;
    const frogs = [2.3, 2.75, 3.3].flatMap((turn) => {
      const [dx, dz] = [Math.cos(turn) * cx - Math.sin(turn) * cz, Math.sin(turn) * cx + Math.cos(turn) * cz];
      // from the land back to the water
      const at = Array.from({ length: Math.ceil(r / 0.1) + 12 }, (_, k) => ({ x: x + dx * (r + 1.2 - k * 0.1), z: z + dz * (r + 1.2 - k * 0.1) })).find((p) => swims(p.x, p.z) && swims(p.x + 0.3, p.z) && swims(p.x - 0.2, p.z + 0.2) && swims(p.x, p.z - 0.2));
      return at ? [{ kind: 'frog' as const, ...at }] : [];
    });
    return [...ducks, ...frogs, ...(shore ? [{ kind: 'stork' as const, ...shore }] : [])];
  });
}
