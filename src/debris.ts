import * as THREE from 'three';
import { groundHeight, groundNormal } from './ground';

/** Only for the eye: who is hurt by a blast is decided in the simulation. Lengths in map units, times in seconds. */
export interface Piece {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  size: number;
  /** Friction; what is steeper than this does not hold it. */
  grip: number;
  resting: boolean;
}
/** What is below a place; `block`: height of a building there, 0 for bare ground. */
export type Ground = (x: number, z: number) => { y: number; normal: [number, number, number]; block: number };

const GRAVITY = 7;
const STEP = 1 / 60;
const BOUNCE = 0.42;

/** Flies, bounces, slides and rolls for `dt` seconds. */
export function move(p: Piece, ground: Ground, dt: number): void {
  for (let left = dt; left > 1e-9 && !p.resting; left -= STEP) once(p, ground, Math.min(STEP, left));
}

function once(p: Piece, ground: Ground, dt: number): void {
  p.vy -= GRAVITY * dt;
  const [x, z] = [p.x, p.z];
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;
  let { y, normal: [nx, ny, nz], block } = ground(p.x, p.z);
  const low = p.size / 2;
  if (block && p.y - low < y - 0.15) {
    // against the side of a building
    [p.x, p.z] = [x, z];
    p.vx *= -BOUNCE;
    p.vz *= -BOUNCE;
    ({ y, normal: [nx, ny, nz], block } = ground(x, z));
    if (block && p.y - low < y - 0.15) return; // it started inside: let it fall out of sight
  }
  if (p.y - low >= y) return;
  p.y = y + low;
  const into = p.vx * nx + p.vy * ny + p.vz * nz;
  if (into >= 0) return;
  const push = -into * (into < -0.6 ? 1 + BOUNCE : 1);
  p.vx += push * nx;
  p.vy += push * ny;
  p.vz += push * nz;
  const out = p.vx * nx + p.vy * ny + p.vz * nz;
  const along = [p.vx - out * nx, p.vy - out * ny, p.vz - out * nz] as const;
  const speed = Math.hypot(...along);
  const kept = speed > 0 ? Math.max(0, 1 - (p.grip * push) / speed) : 0;
  p.vx = along[0] * kept + out * nx;
  p.vy = along[1] * kept + out * ny;
  p.vz = along[2] * kept + out * nz;
  if (Math.hypot(p.vx, p.vy, p.vz) < 0.06 && Math.hypot(nx, nz) / ny < p.grip) p.resting = true;
}

export interface Solid { x: number; z: number; halfX: number; halfZ: number; top: number }
interface Chunk extends Piece { beam: boolean; shape: THREE.Vector3; turn: THREE.Quaternion; spin: THREE.Vector3; tint: number; lies: number }

const MOST = 500;
/** Rubble lies this long, then sinks into the ground. */
const LIES = 40;
const SINKS = 4;
const STONES = [0x8d8a82, 0x77746d, 0xa19c90, 0x6a675f];
const WOODS = [0x6b4a2b, 0x553a20, 0x7d5a36, 0x3b2a1a];
const MARKS = 16;
const dummy = new THREE.Object3D();
const colour = new THREE.Color();
const axis = new THREE.Vector3();
const extra = new THREE.Quaternion();
const between = (from: number, to: number) => from + Math.random() * (to - from);

/** Stones and beams that fly around, and the burnt ground. */
export class Debris {
  private readonly chunks: Chunk[] = [];
  private readonly stones = mesh(new THREE.DodecahedronGeometry(0.5));
  private readonly beams = mesh(new THREE.BoxGeometry(1, 1, 1));
  private readonly marks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private nextMark = 0;

  constructor(private readonly scene: THREE.Scene) {
    scene.add(this.stones, this.beams);
  }

  /** Breaks something apart that stood here; away from `blast` if there was one, otherwise it only falls down. */
  scatter(at: { x: number; y: number; z: number; halfX: number; halfZ: number; high: number }, count: number, stone: number, blast: { x: number; z: number; power: number } | null): void {
    for (let i = 0; i < count; i++) {
      const isStone = Math.random() < stone;
      const size = isStone ? between(0.05, 0.17) : between(0.03, 0.06);
      const [x, y, z] = [at.x + between(-at.halfX, at.halfX), at.y + 0.08 + Math.random() * at.high, at.z + between(-at.halfZ, at.halfZ)];
      const [dx, dz] = blast ? [x - blast.x, z - blast.z] : [x - at.x, z - at.z];
      const away = Math.max(0.25, Math.hypot(dx, dz));
      const speed = blast ? (blast.power * between(0.5, 1.2)) / (0.7 + away * 0.45) : between(0.2, 1);
      const angle = Math.atan2(dz, dx) + between(-0.5, 0.5);
      if (this.chunks.length >= MOST) this.chunks.shift();
      this.chunks.push({
        x, y, z, vx: Math.cos(angle) * speed, vz: Math.sin(angle) * speed, vy: blast ? speed * between(0.5, 1.5) : between(0, 0.8),
        size, grip: isStone ? 0.3 : 0.75, resting: false, beam: !isStone, lies: 0,
        shape: isStone ? new THREE.Vector3(size * between(0.8, 1.3), size, size * between(0.8, 1.3)) : new THREE.Vector3(size, size, between(0.14, 0.5)),
        turn: new THREE.Quaternion().random(), spin: new THREE.Vector3(between(-9, 9), between(-9, 9), between(-9, 9)),
        tint: (isStone ? STONES : WOODS)[Math.floor(Math.random() * 4)]!,
      });
    }
  }

  /** Black ground where it went off. */
  scorch(x: number, z: number, size: number): void {
    const i = this.nextMark++ % MARKS;
    let mark = this.marks[i];
    if (!mark) {
      mark = this.marks[i] = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: burnt(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      this.scene.add(mark);
    }
    // follows the ground, or a slope would cut it off
    const places = mark.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let k = 0; k < places.count; k++) {
      const [px, pz] = [x + ((k % 13) / 12 - 0.5) * size * 2, z + (Math.floor(k / 13) / 12 - 0.5) * size * 2];
      places.setXYZ(k, px, groundHeight(px, pz) + 0.03, pz);
    }
    places.needsUpdate = true;
    mark.geometry.computeBoundingSphere();
  }

  update(dt: number, solids: () => Solid[]): void {
    const moving = dt > 0 && this.chunks.some((c) => !c.resting);
    const around = moving ? solids() : [];
    const ground: Ground = (x, z) => {
      const on = around.find((s) => Math.abs(s.x - x) < s.halfX && Math.abs(s.z - z) < s.halfZ);
      if (on) return { y: on.top, normal: [0, 1, 0], block: on.top };
      const n = groundNormal(x, z);
      return { y: groundHeight(x, z), normal: [n.x, n.y, n.z], block: 0 };
    };
    this.stones.count = this.beams.count = 0;
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i]!;
      if (!c.resting && dt > 0) {
        move(c, ground, dt);
        this.tumble(c, dt);
        c.lies += dt * 0.5; // whatever never comes to rest goes as well
      } else c.lies += dt;
      if (c.lies > LIES + SINKS) {
        this.chunks.splice(i, 1);
        continue;
      }
      dummy.position.set(c.x, c.y - Math.max(0, c.lies - LIES) * (c.size / SINKS) * 1.5, c.z);
      dummy.quaternion.copy(c.turn);
      dummy.scale.copy(c.shape);
      dummy.updateMatrix();
      const mesh = c.beam ? this.beams : this.stones;
      mesh.setMatrixAt(mesh.count, dummy.matrix);
      mesh.setColorAt(mesh.count++, colour.set(c.tint));
    }
    for (const m of [this.stones, this.beams]) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true;
    }
  }

  /** Turns freely in the air, rolls on the ground; beams end up lying flat. */
  private tumble(c: Chunk, dt: number): void {
    const low = c.y - c.size / 2 - groundHeight(c.x, c.z) < 0.02;
    if (low || c.resting) {
      if (c.beam) {
        axis.set(0, 0, 1).applyQuaternion(c.turn);
        const flat = new THREE.Vector3(axis.x, 0, axis.z);
        if (flat.lengthSq() > 1e-4) extra.setFromUnitVectors(axis, flat.normalize());
        c.turn.premultiply(c.resting ? extra : new THREE.Quaternion().slerp(extra, Math.min(1, dt * 10)));
        c.spin.multiplyScalar(0.8);
      } else c.spin.set(c.vz, 0, -c.vx).divideScalar(c.size / 2);
    }
    const speed = c.spin.length();
    if (speed > 0.01 && !c.resting) c.turn.premultiply(extra.setFromAxisAngle(axis.copy(c.spin).divideScalar(speed), Math.min(speed, 25) * dt)).normalize();
  }
}

function mesh(geometry: THREE.BufferGeometry): THREE.InstancedMesh {
  const made = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ flatShading: true }), MOST);
  made.setColorAt(0, colour.set(0xffffff));
  made.frustumCulled = false;
  made.castShadow = made.receiveShadow = true;
  made.count = 0;
  return made;
}

let texture: THREE.CanvasTexture | null = null;
/** A ragged black spot. */
function burnt(): THREE.CanvasTexture {
  if (texture) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  for (let i = 0; i < 60; i++) {
    const [angle, out] = [i * 2.4, (i / 60) * 34];
    const [x, y, r] = [64 + Math.cos(angle) * out, 64 + Math.sin(angle) * out, 14 + (i % 5) * 4];
    const shade = pen.createRadialGradient(x, y, 0, x, y, r);
    shade.addColorStop(0, 'rgba(18,14,10,.2)');
    shade.addColorStop(1, 'rgba(18,14,10,0)');
    pen.fillStyle = shade;
    pen.fillRect(0, 0, 128, 128);
  }
  return (texture = new THREE.CanvasTexture(canvas));
}
