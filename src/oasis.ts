import * as THREE from 'three';
import { groundHeight, shoreDistance, WATER_LEVEL } from './ground';
import { LongLegs, type Pose, type Species } from './longlegs';
import { seededRandom } from './random';

/** Map units for one metre. */
const METRE = 0.4;
/** How large they are beside the plans, how fast they walk (metres a second), and the way of one step. */
const SIZE: Record<Species, number> = { giraffe: 1, calf: 0.56, camel: 1 };
const PACE: Record<Species, number> = { giraffe: 1.15, calf: 1.25, camel: 1.05 };

export interface Water { x: number; z: number; r: number }
interface Place { x: number; z: number }
type Doing = 'walk' | 'look' | 'spread' | 'bow' | 'drink' | 'rise' | 'close' | 'graze';
/** Seconds each of them takes; the ones without are given when it begins. */
const TAKES: Partial<Record<Doing, number>> = { spread: 2.2, bow: 2.4, drink: 7, rise: 1.3, close: 1.5 };
/** Leaning down to the water: the body, how far it sinks, the head on the neck; and how far from the shore they stand then, in map units. */
export const BOW: Record<Species, { pitch: number; up: number; head: number; edge: number }> = {
  giraffe: { pitch: 0.55, up: 0, head: -1.3, edge: 0.45 }, calf: { pitch: 0.62, up: -0.42, head: -1, edge: 0.13 }, camel: { pitch: 0.2, up: 0, head: -0.85, edge: 0.31 },
};
/** The calf trips now and then, and catches itself. */
export const STUMBLE = 1.9;

const smooth = (t: number) => { const s = Math.min(1, Math.max(0, t)); return s * s * (3 - 2 * s); };
const turnBy = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The circle around the pond on which this place lies, and places on it. */
export class Shore {
  readonly x: number; readonly z: number;
  /** Is there nothing to drink? */
  readonly dry: boolean = false;
  constructor(waters: Water[]) {
    const all = waters.reduce((sum, w) => sum + w.r, 0);
    this.x = waters.reduce((sum, w) => sum + w.x * w.r, 0) / all;
    this.z = waters.reduce((sum, w) => sum + w.z * w.r, 0) / all;
  }
  angle(p: Place): number { return Math.atan2(p.z - this.z, p.x - this.x); }
  /** The place in this direction that is `away` from the water. */
  at(angle: number, away: number): Place {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    let r = 0.5;
    while (r < 16 && !(shoreDistance(this.x + c * r, this.z + s * r) >= away)) r += 0.05;
    return { x: this.x + c * r, z: this.z + s * r };
  }
}

/** Around a home far from any water. */
class Pasture extends Shore {
  override readonly dry = true;
  constructor(home: Place) { super([{ ...home, r: 1 }]); }
  override at(angle: number): Place {
    const r = 1.7 + 0.7 * Math.sin(angle * 3 + this.x);
    return { x: this.x + Math.cos(angle) * r, z: this.z + Math.sin(angle) * r };
  }
}

/** Rings on the water and drops from the mouth. */
export class Splashes {
  private readonly rings: { mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; age: number }[];
  private readonly drops: THREE.InstancedMesh;
  private readonly falling: { x: number; y: number; z: number; speed: number; to: number }[] = [];
  private next = 0;
  private readonly at = new THREE.Matrix4();

  constructor(scene: THREE.Scene) {
    const ring = new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 10 }, () => {
      const mesh = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0, depthWrite: false }));
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, age: 9 };
    });
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0075, 6, 5).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: 0xd8f0ff }), 24);
    this.drops.count = 0;
    this.drops.frustumCulled = false;
    scene.add(this.drops);
  }
  remove(scene: THREE.Scene): void { scene.remove(this.drops, ...this.rings.map((r) => r.mesh)); }
  ring(x: number, z: number): void {
    const one = this.rings[this.next++ % this.rings.length]!;
    one.age = 0;
    one.mesh.position.set(x, WATER_LEVEL + 0.012, z);
  }
  drop(x: number, y: number, z: number): void {
    const wet = shoreDistance(x, z) < 0;
    if (this.falling.length < 24) this.falling.push({ x, y, z, speed: 0, to: wet ? WATER_LEVEL : groundHeight(x, z) });
  }
  update(dt: number): void {
    for (const one of this.rings) {
      one.age += dt;
      const t = one.age / 2.2;
      one.mesh.visible = t < 1;
      one.mesh.scale.setScalar(0.03 + 0.38 * Math.sqrt(Math.min(1, t)));
      one.mesh.material.opacity = 0.5 * (1 - t);
    }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const d = this.falling[i]!;
      d.speed += 3.9 * dt;
      d.y -= d.speed * dt;
      if (d.y > d.to) continue;
      if (d.to === WATER_LEVEL) this.ring(d.x, d.z);
      this.falling.splice(i, 1);
    }
    this.drops.count = this.falling.length;
    this.falling.forEach((d, i) => this.drops.setMatrixAt(i, this.at.makeTranslation(d.x, d.y, d.z)));
    this.drops.instanceMatrix.needsUpdate = true;
  }
}

/** One animal and what it is about. */
class Wanderer {
  readonly body: LongLegs;
  x = 0; z = 0; heading = 0;
  doing: Doing = 'look';
  /** Seconds in it, and until when. */
  since = 0; until = 1;
  private way: Place[] = [];
  private thirsty = false;
  private phase: number;
  private speed = 0;
  private neck = 0; private look = 0; private down = 0; private bend = 1.6; private pitch = 0;
  trip = 99;
  private untilTrip = 9;
  private wet = 0; private ringed = 0;

  constructor(readonly species: Species, readonly seed: number, private readonly random: () => number, readonly mother: Wanderer | null, private readonly shore: Shore) {
    this.body = new LongLegs(species, seed);
    this.body.mesh.scale.setScalar(METRE * SIZE[species]);
    this.phase = random();
  }
  private get metre(): number { return METRE * SIZE[this.species]; }
  private begin(doing: Doing, seconds = TAKES[doing] ?? 4): void { this.doing = doing; this.since = 0; this.until = seconds; }

  /** Where it is going, or stands. */
  get goal(): Place { return this.way.at(-1) ?? this; }

  /** To another place at the pond, along its shore; to drink or just to stand there. */
  private leave(shore: Shore, free: (x: number, z: number) => boolean, others: Wanderer[]): void {
    const thirsty = this.random() < 0.8 && !shore.dry;
    const from = shore.angle(this);
    const side = this.random() < 0.5 ? 1 : -1;
    const far = side * (0.5 + this.random() * 1.4);
    this.way = [];
    this.thirsty = false;
    const steps = Math.ceil(Math.abs(far) / 0.18);
    for (let i = 1; i <= steps; i++) {
      const p = shore.at(from + (far * i) / steps, this.species === 'camel' ? 1.9 : 1.5);
      if (!free(p.x, p.z)) break;
      this.way.push(p);
    }
    // nobody goes where another one stands or is going
    const crowded = (p: Place) => others.some((o) => o !== this && [o, o.goal].some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.5));
    while (this.way.length && crowded(this.way.at(-1)!)) this.way.pop();
    if (thirsty && this.way.length) {
      this.way.push(shore.at(shore.angle(this.way.at(-1)!), this.edge));
      this.thirsty = true;
    }
    this.begin(this.way.length ? 'walk' : 'look', this.way.length ? 60 : 4);
  }
  /** How far from the water it stands to drink: the mouth has to get over it. */
  private get edge(): number { return BOW[this.species].edge; }

  think(dt: number, free: (x: number, z: number) => boolean, others: Wanderer[]): void {
    const { shore } = this;
    this.since += dt;
    if (this.doing === 'walk') for (const o of others) {
      // they give way to each other
      const [dx, dz] = [this.x - o.x, this.z - o.z], far = Math.hypot(dx, dz), room = this.mother === o || o.mother === this ? 0.55 : 0.95;
      if (o === this || far >= room || far < 0.001) continue;
      this.x += (dx / far) * dt * 0.35 * (1 - far / room);
      this.z += (dz / far) * dt * 0.35 * (1 - far / room);
    }
    if (this.doing === 'walk') {
      if (this.mother?.doing === 'walk') { this.thirsty = false; this.follow(shore); }
      else if (this.mother && !this.way.length && !this.thirsty) this.follow(shore);
      const to = this.way[0];
      if (!to || this.since > 60) {
        const wait = this.mother && this.mother.doing === 'walk';
        if (!wait) this.begin('look', 1.2 + this.random() * 2);
      } else {
        const [dx, dz] = [to.x - this.x, to.z - this.z], far = Math.hypot(dx, dz);
        const off = turnBy(this.heading, Math.atan2(dx, dz));
        this.heading += Math.sign(off) * Math.min(Math.abs(off), dt * (this.species === 'calf' ? 1.5 : 0.95));
        // on the last piece it slows down, and it does not walk sideways
        const wanted = PACE[this.species] * METRE * Math.max(0.12, Math.cos(off)) * Math.min(1, 0.35 + far) * (this.species === 'calf' && far > 1.6 ? 1.7 : 1) * (this.trip < STUMBLE ? 0.75 : 1);
        this.speed += (wanted - this.speed) * Math.min(1, dt * 3);
        this.x += Math.sin(this.heading) * this.speed * dt;
        this.z += Math.cos(this.heading) * this.speed * dt;
        if (far < (this.way.length > 1 ? 0.35 : 0.03) || (far < 0.12 && Math.cos(off) < 0.3)) this.way.shift();
      }
    } else this.speed = 0;
    // never into the water
    const wet = 0.11 - shoreDistance(this.x, this.z);
    if (wet > 0) {
      const [dx, dz] = [this.x - shore.x, this.z - shore.z], far = Math.hypot(dx, dz);
      this.x += (dx / far) * wet;
      this.z += (dz / far) * wet;
    }
    if (this.doing !== 'walk' && this.since >= this.until) this.after(shore, free, others);
    if (this.doing === 'look' && this.thirsty && this.since < 90) {
      // turns to the water before it spreads its legs
      const off = turnBy(this.heading, Math.atan2(shore.x - this.x, shore.z - this.z));
      this.heading += Math.sign(off) * Math.min(Math.abs(off), dt * 0.7);
      if (Math.abs(off) > 0.05) this.until = this.since + 0.6;
    }
    if (this.species === 'calf') {
      this.trip += dt;
      if (this.doing === 'walk' && this.speed > 0.15 && (this.untilTrip -= dt) < 0) { this.trip = 0; this.untilTrip = 14 + this.random() * 16; }
    }
  }

  /** Beside its mother and a little behind; when she drinks, it does too. */
  private follow(shore: Shore): void {
    const m = this.mother!;
    const [c, s] = [Math.cos(m.heading), Math.sin(m.heading)];
    // on the side away from the water
    const out = (m.x - shore.x) * c - (m.z - shore.z) * s > 0 ? 1 : -1;
    const at = { x: m.x + out * 0.62 * c - 0.55 * s, z: m.z - out * 0.62 * s - 0.55 * c };
    if (Math.hypot(at.x - this.x, at.z - this.z) > 0.3) this.way = [at];
  }

  private after(shore: Shore, free: (x: number, z: number) => boolean, others: Wanderer[]): void {
    if (this.doing === 'look' && this.thirsty) return this.begin(this.species === 'camel' ? 'bow' : 'spread');
    if (this.doing === 'spread') return this.begin('bow');
    if (this.doing === 'bow') return this.begin('drink', 5 + this.random() * 4);
    if (this.doing === 'drink') { this.wet = 2.6; return this.begin('rise'); }
    if (this.doing === 'rise') return this.begin('close', this.species === 'camel' ? 0.1 : undefined);
    if (this.doing === 'close') { this.thirsty = false; return this.begin('look', 3 + this.random() * 4); }
    if (this.mother) {
      const m = this.mother;
      if (['spread', 'bow', 'drink'].includes(m.doing) && !this.thirsty && Math.hypot(m.x - this.x, m.z - this.z) < 3) {
        // to the water beside her
        const side = shore.angle(this) > shore.angle(m) ? 1 : -1;
        this.thirsty = true;
        this.way = [shore.at(shore.angle(m) + side * 0.24, this.edge)];
        return this.begin('walk', 60);
      }
      this.thirsty = false;
      this.follow(shore);
      return this.begin(m.doing === 'walk' ? 'walk' : 'look', m.doing === 'walk' ? 60 : 1.5);
    }
    if (this.species === 'camel' && this.doing === 'look' && this.random() < 0.4) return this.begin('graze', 6 + this.random() * 5);
    // a mother waits until her calf has had enough
    if (others.some((o) => o.mother === this && (o.thirsty || o.doing === 'rise'))) return this.begin('look', 1.5);
    this.leave(shore, free, others);
  }

  /** From what it does to how it stands. */
  draw(dt: number, time: number, splashes: Splashes, seen: boolean): void {
    const { mesh } = this.body;
    mesh.visible = seen;
    if (!seen) return;
    const m = this.metre;
    const feet = this.body.stand();
    const pose: Pose = { feet, up: 0, pitch: 0, roll: 0, neck: 0, look: 0, head: 0, tail: 0.12 * Math.sin(time * 1.3 + this.seed) + 0.5 * Math.max(0, Math.sin(time * 0.7 + this.seed * 2) - 0.8) * Math.sin(time * 9), ears: 0.35 * Math.max(0, Math.sin(time * 0.9 + this.seed * 3) - 0.6) };
    // spreads its forelegs to get down to the water
    const t = this.since / this.until;
    const low = { spread: smooth(t), bow: 1, drink: 1, rise: 1, close: 1 - smooth(t), walk: 0, look: 0, graze: 0 }[this.doing];
    const bowed = { bow: smooth(t), drink: 1, rise: 1 - smooth(t * 1.15), graze: smooth(this.since / 1.8) * smooth((this.until - this.since) / 1.5), spread: 0.12 * smooth(t), close: 0, walk: 0, look: 0 }[this.doing];
    this.down += (low - this.down) * Math.min(1, dt * 9);
    const camel = this.species === 'camel';
    if (this.speed > 0.01) this.walk(feet, pose, dt, m);
    if (this.down > 0.001 && !camel) {
      // first one leg to the side, then the other
      const [a, b] = [smooth(this.down * 1.7), smooth(this.down * 1.7 - 0.7)];
      feet[0].x += 0.92 * a; feet[1].x -= 0.92 * b;
      feet[0].z += 0.2 * a; feet[1].z += 0.2 * b;
      if (this.doing === 'spread' || this.doing === 'close') { feet[0].y += 0.12 * Math.sin(Math.PI * a); feet[1].y += 0.12 * Math.sin(Math.PI * b); }
    }
    this.pitch += (BOW[this.species].pitch * (camel ? bowed : this.down) - this.pitch) * Math.min(1, dt * 6);
    pose.pitch += this.pitch;
    pose.up += (BOW[this.species].up * this.pitch) / BOW[this.species].pitch;
    this.neck += (bowed - this.neck) * Math.min(1, dt * 7);
    const nod = BOW[this.species].head;
    if (this.neck > 0.002) {
      const [x, z] = [this.x + Math.sin(this.heading) * 0.75 * m * 2.2, this.z + Math.cos(this.heading) * 0.75 * m * 2.2];
      if (this.neck < 0.5 || this.doing === 'graze') {
        const ground = this.doing === 'graze' ? groundHeight(x, z) + 0.02 : WATER_LEVEL - 0.004;
        this.bend = this.body.bendTo((ground - groundHeight(this.x, this.z)) / m, { ...pose, pitch: BOW[this.species].pitch, up: BOW[this.species].up, head: nod });
      }
      pose.neck += this.bend * this.neck;
      pose.head += nod * this.neck;
    }
    // stands and looks around
    const wide = this.doing === 'look' ? 0.9 * Math.sin(time * 0.45 + this.seed * 5) : 0;
    this.look += (wide - this.look) * Math.min(1, dt * 1.5);
    pose.look = this.look;
    if (this.doing === 'drink') pose.head += 0.05 * Math.sin(time * 5);
    if (this.doing === 'look' || this.doing === 'graze') pose.head += 0.03 * Math.sin(time * 6 + this.seed);
    if (this.trip < STUMBLE) this.stumble(feet, pose);
    this.body.set(pose);
    // on a slope it stands between its feet
    mesh.position.set(this.x, groundHeight(this.x, this.z), this.z);
    mesh.rotation.y = this.heading;
    if (this.doing === 'drink' || this.wet > 0) this.splash(dt, splashes);
  }

  /** At a walk both legs of one side go almost together. */
  private walk(feet: Pose['feet'], pose: Pose, dt: number, m: number): void {
    const stride = this.body.leg * 0.78, run = this.speed / m;
    const stand = 0.62;
    this.phase = (this.phase + (dt * run * stand) / stride) % 1;
    const much = Math.min(1, run / 0.5);
    feet.forEach((foot, n) => {
      const p = (this.phase + (n % 2 ? 0.5 : 0) + (n < 2 ? 0 : 0.13)) % 1;
      if (p < stand) foot.z += stride * (0.5 - p / stand) * much;
      else {
        const s = (p - stand) / (1 - stand);
        foot.z += stride * (smooth(s) - 0.5) * much;
        foot.y += 0.2 * Math.sin(Math.PI * s) * much * (n < 2 ? 1 : 0.7);
      }
    });
    const beat = this.phase * 2 * Math.PI;
    pose.roll = 0.022 * Math.sin(beat) * much;
    pose.up = -0.045 * much + 0.02 * Math.cos(beat * 2) * much;
    // the neck swings along to keep the balance
    pose.neck += (0.13 + 0.07 * Math.cos(beat * 2 + 0.6)) * much;
    pose.head -= 0.06 * Math.cos(beat * 2) * much;
  }

  /** The forelegs give way, the neck goes up to catch the balance, a few quick steps, and on it goes. */
  private stumble(feet: Pose['feet'], pose: Pose): void {
    const t = this.trip / STUMBLE;
    const fall = Math.sin(Math.PI * Math.min(1, t * 2.1)) * (t < 0.48 ? 1 : 0);
    const shake = t > 0.4 ? Math.sin(t * 40) * (1 - t) : 0;
    pose.pitch += 0.34 * fall;
    pose.roll += 0.1 * fall + 0.05 * shake;
    pose.up -= 0.06 * fall;
    pose.neck += -0.5 * fall + 0.35 * Math.sin(Math.PI * smooth((t - 0.4) * 1.7));
    pose.head += 0.35 * fall + 0.12 * shake;
    pose.ears += 0.7 * Math.abs(shake);
    feet[0].z += 0.35 * fall; feet[0].x += 0.24 * fall;
    feet[1].z -= 0.3 * fall; feet[1].x -= 0.16 * fall; feet[1].y += 0.1 * fall;
  }

  private splash(dt: number, splashes: Splashes): void {
    const mouth = this.body.muzzle().applyMatrix4(this.body.mesh.matrixWorld.compose(this.body.mesh.position, this.body.mesh.quaternion, this.body.mesh.scale));
    this.ringed -= dt;
    if (this.doing === 'drink') {
      if (this.ringed > 0 || shoreDistance(mouth.x, mouth.z) > -0.02) return;
      this.ringed = 0.75;
      splashes.ring(mouth.x, mouth.z);
      return;
    }
    this.wet -= dt;
    if (this.ringed > 0) return;
    this.ringed = 0.09 + (2.6 - this.wet) * 0.12;
    splashes.drop(mouth.x, mouth.y - 0.02, mouth.z);
  }
}

type Who = [species: Species, seed: number, angle: number, follows?: number];
/** They move in another way than the pets. */
export const isLonglegged = (kind: string): boolean => kind === 'giraffe' || kind === 'camel';
/** Giraffes belong to the savanna, camels to the desert. */
const HERDS: Record<'oasis' | 'savanna', Who[]> = {
  savanna: [['giraffe', 1, 0.95], ['calf', 3, 1.05, 0], ['giraffe', 2, 2.3], ['giraffe', 4, -1.9]],
  oasis: [['camel', 5, -1.9], ['camel', 6, -2.25], ['camel', 7, -1.5], ['camel', 8, 1.1], ['camel', 9, 1.4]],
};

/** The same for each place that somebody has chosen. */
const FEW: typeof HERDS = {
  savanna: [['giraffe', 1, 0], ['calf', 3, 0.12, 0], ['giraffe', 2, 2.4]],
  oasis: [['camel', 5, 0], ['camel', 6, 0.9], ['camel', 8, 2.6]],
};

/** Who comes to the water: camels in the oasis; two cows, a calf and a bull of the giraffes in the savanna. Nobody hunts them, they are only there to be looked at. */
export class Oasis {
  readonly animals: Wanderer[] = [];
  private readonly splashes: Splashes;
  private time = 0;

  /** `homes`: where somebody has put a herd on a map of their own, instead of the usual ones. */
  constructor(private readonly scene: THREE.Scene, place: keyof typeof HERDS, waters: Water[], private readonly free: (x: number, z: number) => boolean, homes: Place[] | null = null) {
    this.splashes = new Splashes(scene);
    const random = seededRandom(23);
    const pond = waters.length ? new Shore(waters) : null;
    if (!homes && pond) this.settle(HERDS[place], pond, 0, random);
    for (const home of homes ?? []) {
      const isNear = pond && waters.some((w) => Math.hypot(w.x - home.x, w.z - home.z) < w.r + 4);
      this.settle(FEW[place], isNear ? pond : new Pasture(home), isNear ? pond.angle(home) : 0, random);
    }
  }

  private settle(herd: Who[], shore: Shore, turn: number, random: () => number): void {
    const first = this.animals.length;
    herd.forEach(([species, seed, angle, follows], i) => {
      const animal = new Wanderer(species, seed + first, random, follows === undefined ? null : this.animals[first + follows]!, shore);
      const at = shore.at(turn + angle, follows === undefined ? 1.5 + (i % 3) * 0.2 : 2.1);
      Object.assign(animal, { ...at, heading: angle + i });
      animal.until = 2 + i * 2.7;
      this.animals.push(animal);
      this.scene.add(animal.body.mesh);
    });
  }

  remove(): void {
    for (const { body } of this.animals) { this.scene.remove(body.mesh); body.mesh.skeleton.dispose(); }
    this.splashes.remove(this.scene);
  }

  update(dt: number, sees: (x: number, z: number) => boolean): void {
    this.time += dt;
    for (const animal of this.animals) animal.think(dt, this.free, this.animals);
    for (const animal of this.animals) animal.draw(dt, this.time, this.splashes, sees(animal.x, animal.z));
    this.splashes.update(dt);
  }
}
