import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { limb, oval, trunk } from './animals';
import { groundHeight, shoreDistance, WATER_LEVEL } from './ground';
import { Splashes } from './oasis';
import { seededRandom } from './random';

/** Dolphins, a whale, seals and gulls. They live only in the sea, and only for the eye. Sizes in map units, looking along +z. */
interface Place { x: number; z: number }

const [EYE, SLATE, FOAM] = [0x14161a, 0x55636f, 0xdfe5e6];
/** Flat fins to both sides. */
const flukes = (colour: number, z: number, y: number, wide: number, long: number) => [1, -1].map((s) =>
  oval(colour, [0, 0, 0], [wide * 0.58, long * 0.09, long * 0.42]).rotateY(s * 0.55).translate(s * wide * 0.46, y, z - long * 0.3));

export const dolphin = () => mergeGeometries([
  trunk(SLATE, [[-0.36, 0.0, 0, 0], [-0.35, 0, 0.012, 0.02], [-0.24, 0.0, 0.028, 0.042], [-0.08, 0.004, 0.066, 0.076], [0.08, 0.004, 0.078, 0.084], [0.2, 0.002, 0.062, 0.067], [0.275, -0.004, 0.036, 0.04], [0.3, -0.012, 0.018, 0.017], [0.37, -0.018, 0.012, 0.01], [0.376, -0.018, 0, 0]], { below: FOAM }),
  ...flukes(SLATE, -0.33, 0, 0.115, 0.075),
  // a fin that bends back
  limb(SLATE, [0, 0.05, 0.02], [0, 0.128, -0.05], 0.045, 0.012).scale(0.28, 1, 1), limb(SLATE, [0, 0.12, -0.044], [0, 0.146, -0.082], 0.014, 0.002).scale(0.4, 1, 1),
  ...[1, -1].flatMap((s) => [limb(SLATE, [s * 0.055, -0.03, 0.14], [s * 0.125, -0.085, 0.07], 0.03, 0.008).scale(1, 0.6, 1), oval(EYE, [s * 0.041, 0.004, 0.262], [0.005, 0.006, 0.007])]),
]);

/** In winter these hunt here instead: black above, white below, a white patch behind the eye and a tall fin. */
const [BLACK, WHITE] = [0x1b1e22, 0xf2f3f1];
export const orca = () => mergeGeometries([
  trunk(BLACK, [[-0.56, 0, 0, 0], [-0.55, 0, 0.018, 0.028], [-0.38, 0, 0.046, 0.066], [-0.12, 0.004, 0.115, 0.125], [0.12, 0.004, 0.135, 0.138], [0.32, 0, 0.115, 0.115], [0.47, -0.01, 0.075, 0.072], [0.55, -0.018, 0.036, 0.034], [0.57, -0.02, 0, 0]], { below: WHITE }),
  ...flukes(BLACK, -0.53, 0, 0.2, 0.13),
  limb(BLACK, [0, 0.09, 0.06], [0, 0.33, -0.05], 0.075, 0.014).scale(0.24, 1, 1),
  ...[1, -1].flatMap((s) => [
    oval(BLACK, [0, 0, 0], [0.085, 0.014, 0.05]).rotateZ(s * -0.5).rotateY(s * 0.5).translate(s * 0.17, -0.09, 0.2),
    oval(WHITE, [s * 0.093, 0.052, 0.355], [0.013, 0.02, 0.052]), oval(EYE, [s * 0.083, 0.018, 0.43], [0.006, 0.007, 0.008]),
    oval(0x8d949a, [s * 0.052, 0.112, -0.05], [0.035, 0.012, 0.06]),
  ]),
]);

const BLUE = 0x3c4850;
export const whale = () => mergeGeometries([
  trunk(BLUE, [[-1.12, 0.03, 0, 0], [-1.1, 0.03, 0.035, 0.05], [-0.8, 0.02, 0.085, 0.12], [-0.35, 0, 0.21, 0.24], [0.1, -0.02, 0.27, 0.28], [0.5, -0.03, 0.25, 0.25], [0.85, -0.04, 0.17, 0.16], [1.06, -0.05, 0.08, 0.075], [1.13, -0.055, 0, 0]], { below: 0xb8c2c4 }),
  ...flukes(BLUE, -1.06, 0.03, 0.42, 0.24),
  limb(BLUE, [0, 0.16, -0.5], [0, 0.29, -0.64], 0.1, 0.015).scale(0.25, 1, 1),
  ...[1, -1].flatMap((s) => [limb(0xc6cfd0, [s * 0.2, -0.12, 0.5], [s * 0.6, -0.24, 0.16], 0.09, 0.03).scale(1, 0.35, 1), oval(EYE, [s * 0.158, -0.065, 0.78], [0.012, 0.014, 0.018])]),
  // the lines on its throat
  ...[-0.12, -0.06, 0, 0.06, 0.12].map((x) => limb(0x7f8c90, [x, -0.262 + x * x * 3, 0.15], [x * 0.7, -0.2 + x * x * 3, 0.88], 0.007, 0.004)),
]);

/** It lies on its belly; the coat is spotted. */
const sealBody = () => mergeGeometries([
  trunk(0x8b8578, [[-0.3, 0.035, 0, 0], [-0.29, 0.035, 0.018, 0.016], [-0.2, 0.05, 0.05, 0.046], [-0.05, 0.078, 0.082, 0.076], [0.08, 0.088, 0.082, 0.082], [0.17, 0.1, 0.058, 0.064], [0.2, 0.108, 0, 0]], { patches: 0x69645a, below: 0xb5ad9b }),
  ...[1, -1].flatMap((s) => [limb(0x6b665c, [s * 0.012, 0.03, -0.27], [s * 0.055, 0.016, -0.375], 0.02, 0.013).scale(1, 0.5, 1), limb(0x6b665c, [s * 0.066, 0.05, 0.1], [s * 0.135, 0.012, 0.065], 0.024, 0.012)]),
]);
const sealHead = () => mergeGeometries([
  trunk(0x8b8578, [[-0.05, -0.03, 0, 0], [-0.04, -0.027, 0.05, 0.056], [0.03, 0.012, 0.046, 0.047], [0.07, 0.024, 0.04, 0.039], [0.1, 0.014, 0.024, 0.024], [0.118, 0.01, 0.014, 0.014], [0.121, 0.01, 0, 0]], { below: 0xb5ad9b }),
  oval(EYE, [0, 0.018, 0.118], [0.007, 0.005, 0.004]), ...[1, -1].map((s) => oval(EYE, [s * 0.031, 0.033, 0.083], [0.0075, 0.0085, 0.0075])),
]);

/** Twice as heavy as a seal, wrinkled, with whiskers and two long tusks. */
const HIDE = 0x8a5f49;
const walrusBody = () => mergeGeometries([
  trunk(HIDE, [[-0.42, 0.05, 0, 0], [-0.4, 0.05, 0.03, 0.026], [-0.26, 0.085, 0.09, 0.078], [-0.05, 0.13, 0.15, 0.128], [0.1, 0.155, 0.152, 0.145], [0.2, 0.185, 0.115, 0.12], [0.25, 0.2, 0, 0]], { below: 0xa57a60 }),
  ...[0.0, 0.07, 0.14].map((z, i) => oval(0x7b5340, [0, 0.16 + i * 0.014, z], [0.15 - i * 0.006, 0.128, 0.012])),
  ...[1, -1].flatMap((s) => [limb(0x6d4937, [s * 0.02, 0.045, -0.38], [s * 0.09, 0.02, -0.5], 0.03, 0.02).scale(1, 0.5, 1), limb(0x6d4937, [s * 0.11, 0.1, 0.12], [s * 0.21, 0.015, 0.1], 0.042, 0.024)]),
]);
const walrusHead = () => mergeGeometries([
  trunk(HIDE, [[-0.06, -0.03, 0, 0], [-0.05, -0.025, 0.08, 0.086], [0.03, 0.012, 0.072, 0.074], [0.085, 0.016, 0.06, 0.055], [0.12, 0.006, 0.05, 0.042], [0.14, 0.002, 0, 0]]),
  ...[1, -1].flatMap((s) => [
    oval(0xb08d76, [s * 0.028, -0.006, 0.125], [0.032, 0.03, 0.026]), oval(EYE, [s * 0.052, 0.046, 0.088], [0.008, 0.009, 0.008]),
    limb(0xf1ead6, [s * 0.026, -0.018, 0.138], [s * 0.034, -0.15, 0.15], 0.0105, 0.004),
  ]),
  oval(EYE, [0, 0.022, 0.14], [0.012, 0.007, 0.006]),
]);

const gullBody = () => mergeGeometries([
  trunk(0xf7f8f7, [[-0.13, 0, 0, 0], [-0.12, 0, 0.022, 0.006], [-0.05, 0, 0.024, 0.022], [0.02, 0, 0.03, 0.028], [0.075, 0.006, 0.02, 0.02], [0.1, 0.007, 0.012, 0.012], [0.105, 0.007, 0, 0]]), limb(0xe5b33a, [0, 0.005, 0.1], [0, -0.001, 0.128], 0.005, 0.002),
]);
const gullWing = (side: number) => mergeGeometries([
  oval(0xa9b2b8, [side * 0.075, 0, 0.01], [0.08, 0.005, 0.034]), limb(0xa9b2b8, [side * 0.13, 0, 0.018], [side * 0.225, 0, -0.03], 0.027, 0.012).scale(1, 0.22, 1), limb(0x23262a, [side * 0.215, 0, -0.025], [side * 0.262, 0, -0.056], 0.013, 0.003).scale(1, 0.3, 1),
]);

/** One of them for a picture; undefined for everybody else. */
export function seaFigure(kind: string): THREE.Object3D | undefined {
  const on = (body: THREE.BufferGeometry, head: THREE.BufferGeometry, y: number, z: number) => mergeGeometries([body, head.translate(0, y, z)]);
  const shape = {
    dolphin: () => dolphin().rotateX(-0.35), orca: () => orca().rotateX(-0.25), whale, seal: () => on(sealBody(), sealHead(), 0.112, 0.155), walrus: () => on(walrusBody(), walrusHead(), 0.215, 0.235),
    gull: () => mergeGeometries([gullBody(), gullWing(1).rotateZ(0.2), gullWing(-1).rotateZ(-0.2)]).rotateX(-0.15).rotateZ(0.25),
  }[kind];
  return shape && new THREE.Mesh(shape(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/** The middle of the sea from one edge of the map to the other. */
export function seaRoute(sea: { x: number; z: number; r: number }[]): (along: number) => { x: number; z: number; r: number; heading: number } {
  const line = [...sea].sort((a, b) => a.z - b.z);
  const at = (t: number) => {
    const k = Math.min(line.length - 2, Math.max(0, Math.floor(t * (line.length - 1)))), part = Math.min(1, Math.max(0, t * (line.length - 1) - k));
    const [a, b] = [line[k]!, line[k + 1]!];
    return { x: a.x + (b.x - a.x) * part, z: a.z + (b.z - a.z) * part, r: Math.min(a.r, b.r) };
  };
  return (t) => {
    const [a, b] = [at(t - 0.02), at(t + 0.02)];
    return { ...at(t), heading: Math.atan2(b.x - a.x, b.z - a.z) };
  };
}

/** Out of the water and back in: height over the surface and how far the nose points up, at each moment of a round of `round` seconds. */
export function leap(time: number, round = 3.4): { up: number; pitch: number; out: boolean } {
  const t = (((time % round) + round) % round) / 1.05;
  if (t > 1) return { up: -0.24, pitch: 0, out: false };
  return { up: -0.24 + 0.62 * Math.sin(t * Math.PI), pitch: 0.95 * Math.cos(t * Math.PI), out: true };
}

/** It breathes three times and then dives; the tail comes out of the water last. */
export const BREATHS = { round: 46, first: 5, every: 6, many: 3, dive: 24, down: 6 };
export function surfacing(time: number): { up: number; pitch: number; blows: boolean } {
  const t = ((time % BREATHS.round) + BREATHS.round) % BREATHS.round;
  if (t > BREATHS.dive && t < BREATHS.dive + BREATHS.down) {
    const s = (t - BREATHS.dive) / BREATHS.down;
    return { up: -0.16 - 0.72 * s * s, pitch: -1.0 * Math.sin(Math.min(1, s * 1.25) * Math.PI * 0.62), blows: false };
  }
  if (t >= BREATHS.dive) return { up: -0.9, pitch: 0, blows: false };
  const since = (t - BREATHS.first) % BREATHS.every;
  const near = t < BREATHS.first - 2 ? 99 : Math.min(Math.abs(since), Math.abs(since - BREATHS.every));
  const high = Math.max(0, 1 - near / 2) ** 0.7;
  return { up: -0.42 + 0.34 * high, pitch: near < 2 ? 0.1 * Math.sin((since > 3 ? since - BREATHS.every : since) * -1.4) : 0, blows: t >= BREATHS.first && since < 0.9 };
}

interface Seal { mesh: THREE.Group; head: THREE.Mesh; land: Place; sea: Place; /** 0 on land, 1 out at sea. */ gone: number; away: number; phase: number }

export class SeaLife {
  readonly dolphins: { mesh: THREE.Mesh; aside: number; behind: number; delay: number; wet: boolean }[];
  readonly whale: THREE.Mesh;
  readonly seals: Seal[] = [];
  /** Where the gulls are, for their cries. */
  *cries(): Generator<{ x: number; z: number }> {
    for (const { group } of this.gulls) if (group.visible) yield group.position;
  }

  private readonly gulls: { group: THREE.Group; wings: THREE.Mesh[]; start: number }[];
  private readonly spout: THREE.InstancedMesh;
  private readonly splashes: Splashes;
  private readonly route: ReturnType<typeof seaRoute>;
  private time = 20;
  private puffs: { x: number; y: number; z: number; age: number; seed: number }[] = [];

  constructor(scene: THREE.Scene, sea: { x: number; z: number; r: number }[], private readonly free: (x: number, z: number) => boolean, winter = false) {
    this.route = seaRoute(sea);
    this.splashes = new Splashes(scene);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const add = (shape: THREE.BufferGeometry) => { const mesh = new THREE.Mesh(shape, material); mesh.castShadow = true; mesh.rotation.order = 'YXZ'; return mesh; };
    const one = winter ? orca() : dolphin();
    this.dolphins = [[0, 0, 0], [0.5, 0.5, 0.5], [-0.45, 0.8, 1.2], [0.1, 1.5, 1.9]].map(([aside, behind, delay]) => ({ mesh: add(one), aside: aside! * (winter ? 1.8 : 1), behind: behind! * (winter ? 1.8 : 1), delay: delay!, wet: true }));
    this.whale = add(whale());
    scene.add(this.whale, ...this.dolphins.map((d) => d.mesh));
    this.spout = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xf2f8fa, transparent: true, opacity: 0.3, depthWrite: false }), 40);
    this.spout.count = 0;
    this.spout.frustumCulled = false;
    this.spout.renderOrder = 3;
    scene.add(this.spout);
    const random = seededRandom(77);
    const shapes = { seal: { body: sealBody(), head: sealHead(), neck: [0.112, 0.155] }, walrus: { body: walrusBody(), head: walrusHead(), neck: [0.215, 0.235] } } as const;
    // two groups on each shore
    for (const [t, side] of [[0.34, 1], [0.66, -1], [0.2, -1], [0.8, 1]] as const) for (let i = 0; i < 3; i++) {
      const land = this.beach(t + i * 0.011, side, 0.22 + (i % 2) * 0.24);
      const water = this.beach(t + i * 0.011, side, -1.1);
      if (!land || !water) continue;
      const { body, head, neck } = shapes[winter && (t === 0.34 || t === 0.66) ? 'walrus' : 'seal'];
      const mesh = new THREE.Group(), top = add(head);
      top.position.set(0, neck[0], neck[1]);
      mesh.add(add(body), top);
      mesh.rotation.order = 'YXZ';
      mesh.position.set(land.x, 0, land.z);
      mesh.rotation.y = random() * 6.28;
      scene.add(mesh);
      this.seals.push({ mesh, head: top, land, sea: water, gone: 0, away: 0, phase: random() * 9 });
    }
    const [bird, wings] = [gullBody(), [gullWing(1), gullWing(-1)]];
    this.gulls = Array.from({ length: 6 }, (_, i) => {
      const group = new THREE.Group(), pair = wings.map((w) => add(w));
      group.rotation.order = 'YXZ';
      group.add(add(bird), ...pair);
      scene.add(group);
      return { group, wings: pair, start: i * 1.07 };
    });
  }

  /** So far from the water, on this side of the sea. */
  private beach(t: number, side: number, away: number): Place | null {
    const { x, z } = this.route(t);
    for (let out = 0; out < 9; out += 0.05) if (shoreDistance(x + side * out, z) >= away) return { x: x + side * out, z };
    return null;
  }

  update(dt: number, sees: (x: number, z: number) => boolean, boats: Place[], people: Place[]): void {
    this.time += dt;
    this.swim(sees, boats);
    this.dive(dt, sees, boats);
    this.rest(dt, sees, people);
    for (const { group, wings, start } of this.gulls) {
      // a loose flock that drifts along the coast
      const { x, z } = this.route(0.5 + 0.36 * Math.sin(this.time * 0.021));
      const turn = this.time * 0.5 + start * 1.1, wide = 1.5 + 0.7 * Math.sin(start * 5);
      const [px, pz] = [x + Math.cos(turn) * wide + start * 0.3, z + Math.sin(turn) * wide];
      group.visible = sees(px, pz);
      group.position.set(px, 1.5 + 0.35 * Math.sin(this.time * 0.6 + start * 2), pz);
      group.rotation.set(0, -turn, 0.3);
      const lift = (this.time + start * 2.3) % 6 < 3.4 ? 0.5 * Math.sin(this.time * 10 + start * 4) : 0.12;
      wings.forEach((w, k) => { w.rotation.z = k ? -lift : lift; });
    }
    this.splashes.update(dt);
  }

  private swim(sees: (x: number, z: number) => boolean, boats: Place[]): void {
    for (const one of this.dolphins) {
      const { mesh, aside, behind, delay } = one;
      // to and fro between the edges of the map; it turns outside
      const lap = (this.time * 0.95 - behind) / 60, there = Math.floor(lap) % 2 === 0;
      const t = there ? lap % 1 : 1 - (lap % 1);
      const { x, z, r, heading } = this.route(t);
      const off = Math.sin(this.time * 0.13) * (r - 2.2) + aside;
      const place = { x: x + Math.cos(heading) * off, z: z - Math.sin(heading) * off };
      const { up, pitch, out } = leap(this.time - delay);
      const calm = boats.every((b) => Math.hypot(b.x - place.x, b.z - place.z) > 1.3) && shoreDistance(place.x, place.z) < -1;
      mesh.visible = sees(place.x, place.z) && shoreDistance(place.x, place.z) < -0.7;
      mesh.position.set(place.x, WATER_LEVEL + (calm ? up : -0.24), place.z);
      mesh.rotation.set(calm ? -pitch : 0, heading + (there ? 0 : Math.PI), 0);
      const wet = !calm || !out || up < 0;
      if (wet !== one.wet && mesh.visible) this.splashes.ring(place.x, place.z);
      one.wet = wet;
    }
  }

  private dive(dt: number, sees: (x: number, z: number) => boolean, boats: Place[]): void {
    const lap = (this.time * 0.34 + 24) / 60, there = Math.floor(lap) % 2 === 0;
    const { x, z, heading } = this.route(there ? lap % 1 : 1 - (lap % 1));
    const { up, pitch, blows } = surfacing(this.time);
    const calm = boats.every((b) => Math.hypot(b.x - x, b.z - z) > 2.6);
    const turned = heading + (there ? 0 : Math.PI);
    this.whale.visible = sees(x, z);
    const high = calm ? up : Math.min(up, -0.6);
    this.whale.position.set(x, this.whale.position.y + (WATER_LEVEL + high - this.whale.position.y) * Math.min(1, dt * 5), z);
    this.whale.rotation.set(calm ? -pitch : 0, turned, 0);
    if (blows && calm && this.whale.visible && this.puffs.length < 38) this.puffs.push({ x: x + Math.sin(turned) * 0.62, y: WATER_LEVEL + 0.12, z: z + Math.cos(turned) * 0.62, age: 0, seed: this.puffs.length + this.time });
    const at = new THREE.Object3D();
    this.puffs = this.puffs.filter((p) => (p.age += dt) < 1.7);
    this.puffs.forEach((p, i) => {
      const t = p.age / 1.7, wide = 0.16 * t;
      at.position.set(p.x + Math.sin(p.seed * 40) * wide, p.y + 0.75 * Math.sqrt(t) - 0.25 * t * t, p.z + Math.cos(p.seed * 57) * wide);
      at.scale.setScalar((0.03 + 0.09 * t) * (t > 0.7 ? (1 - t) / 0.3 : 1));
      at.updateMatrix();
      this.spout.setMatrixAt(i, at.matrix);
    });
    this.spout.count = this.puffs.length;
    this.spout.instanceMatrix.needsUpdate = true;
  }

  private rest(dt: number, sees: (x: number, z: number) => boolean, people: Place[]): void {
    for (const seal of this.seals) {
      const { mesh, head, land, sea, phase } = seal;
      const disturbed = !this.free(land.x, land.z) || people.some((p) => Math.hypot(p.x - land.x, p.z - land.z) < 1.5);
      seal.away = disturbed ? 14 : Math.max(0, seal.away - dt);
      const goes = seal.away > 0 ? 1 : -1;
      const moves = seal.away > 0 ? seal.gone < 1 : seal.gone > 0;
      seal.gone = Math.min(1, Math.max(0, seal.gone + (goes * dt) / (seal.away > 0 ? 1.8 : 4)));
      const [x, z] = [land.x + (sea.x - land.x) * seal.gone, land.z + (sea.z - land.z) * seal.gone];
      mesh.visible = seal.gone < 1 && sees(x, z);
      if (!mesh.visible) continue;
      const wet = shoreDistance(x, z) < 0;
      // on land it throws itself forward on its belly
      const hop = moves && !wet ? Math.abs(Math.sin(this.time * 9)) : 0;
      mesh.position.set(x, wet ? WATER_LEVEL - 0.07 : groundHeight(x, z) + 0.035 * hop, z);
      if (moves) mesh.rotation.y = Math.atan2(sea.x - land.x, sea.z - land.z) + (goes < 0 ? Math.PI : 0);
      mesh.rotation.x = -0.12 * hop;
      const looks = Math.sin(this.time * 0.33 + phase);
      head.rotation.set(moves ? -0.2 : looks > 0.1 ? -0.55 : 0.42, moves ? 0 : 0.5 * Math.sin(this.time * 0.5 + phase * 3) * Math.max(0, looks), 0);
    }
  }
}
