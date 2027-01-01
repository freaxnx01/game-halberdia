import * as THREE from 'three';
import { bannerTexture } from './bannerCloth';
import { groundHeight } from './ground';
import { turnTowards } from './movement';
import type { Civ } from './sim/rules';
import { UnitBatch, type Unit } from './unitBatch';

/** Whom somebody follows with the banner. */
export interface Lord { key: string; civ: Civ; x: number; z: number; heading: number; falls: boolean }
export interface Soldier { id: number; civ: Civ; x: number; z: number; shape: string }

/** Formations from this size on have somebody with the banner. */
export const ENOUGH = 6;
/** Closer than that, in map units, soldiers belong to the same formation. */
const TOGETHER = 1.3;

/** One lord for every formation that is big enough, at the middle of its last row. Heading in radians. */
export function lordsOf(soldiers: (Soldier & { heading: number })[]): Lord[] {
  const left = [...soldiers].sort((a, b) => a.id - b.id);
  const lords: Lord[] = [];
  while (left.length) {
    const group = [left.shift()!];
    for (const one of group) for (let i = left.length - 1; i >= 0; i--) {
      const other = left[i]!;
      if (other.civ === one.civ && other.shape === one.shape && Math.hypot(other.x - one.x, other.z - one.z) < TOGETHER) group.push(...left.splice(i, 1));
    }
    if (group.length < ENOUGH) continue;
    const { id, civ } = group[0]!;
    const [sx, sz] = [group.reduce((s, u) => s + Math.sin(u.heading), 0), group.reduce((s, u) => s + Math.cos(u.heading), 0)];
    const heading = Math.atan2(sx, sz);
    const [x, z] = [group.reduce((s, u) => s + u.x, 0) / group.length, group.reduce((s, u) => s + u.z, 0) / group.length];
    const back = Math.max(...group.map((u) => (x - u.x) * Math.sin(heading) + (z - u.z) * Math.cos(heading)));
    lords.push({ key: `form${id}`, civ, x: x - Math.sin(heading) * back, z: z - Math.cos(heading) * back, heading, falls: false });
  }
  return lords;
}

const [BEHIND, ROOM, PACE, FAR] = [0.52, 0.24, 1.5, 6];
/** Where to stand: behind on the left, or wherever there is room around him. */
export function placeBy({ x, z, heading }: Lord, isFree: (x: number, z: number) => boolean): { x: number; z: number } | null {
  for (const far of [BEHIND, BEHIND * 1.6]) for (const turn of [2.5, -2.5, Math.PI, 1.8, -1.8]) {
    const at = { x: x + Math.sin(heading + turn) * far, z: z + Math.cos(heading + turn) * far };
    if (isFree(at.x, at.z)) return at;
  }
  return null;
}

interface Bearer { unit: Unit; lord: Lord; goal: { x: number; z: number }; asked: number }

/** Somebody with the banner behind every hero and every formation. They are nobody in the game: they block no way and cannot be hit. */
export class Standards {
  private readonly bearers = new Map<string, Bearer>();
  private readonly batches = new Map<string, UnitBatch | null>();
  private readonly flags = new Map<Civ, { cloth: THREE.InstancedMesh; pole: THREE.InstancedMesh }>();
  private readonly clock = { value: 0 };
  private readonly matrix = new THREE.Matrix4();
  private readonly lean = new THREE.Matrix4();

  constructor(private readonly scene: THREE.Scene, private readonly teams: Record<string, THREE.Color>, private readonly look: (civ: Civ) => string) {}

  get list(): Unit[] { return [...this.bearers.values()].map((b) => b.unit); }

  /** `isFree`: may somebody stand there, is nobody else there? */
  update(dt: number, lords: Lord[], isFree: (x: number, z: number) => boolean): void {
    this.clock.value += dt;
    const now = new Set(lords.map((l) => l.key));
    for (const key of this.bearers.keys()) if (!now.has(key)) this.bearers.delete(key);
    for (const lord of lords) {
      let bearer = this.bearers.get(lord.key);
      if (!bearer) {
        const at = placeBy(lord, isFree);
        if (!at || lord.falls) continue;
        const unit: Unit = { id: -1, civ: lord.civ, kind: 'bannerman', ...at, y: 0, heading: lord.heading, action: 'idle', time: this.bearers.size * 700, selected: false, struck: 0, beat: 0 };
        this.bearers.set(lord.key, bearer = { unit, lord, goal: at, asked: 0 });
      }
      bearer.lord = lord;
      this.follow(bearer, dt, isFree);
    }
  }

  private follow(bearer: Bearer, dt: number, isFree: (x: number, z: number) => boolean): void {
    const { unit, lord } = bearer;
    const act = (action: Unit['action']) => { if (unit.action !== action) [unit.action, unit.time] = [action, 0]; };
    if (lord.falls) return act('death');
    bearer.asked -= dt;
    const gone = Math.hypot(bearer.goal.x - lord.x, bearer.goal.z - lord.z);
    if (bearer.asked <= 0) {
      bearer.asked = 0.35;
      if (gone > BEHIND * 1.9 || gone < ROOM || !isFree(bearer.goal.x, bearer.goal.z)) bearer.goal = placeBy(lord, isFree) ?? bearer.goal;
    }
    const [dx, dz] = [bearer.goal.x - unit.x, bearer.goal.z - unit.z];
    const far = Math.hypot(dx, dz);
    if (far > FAR) [unit.x, unit.z] = [bearer.goal.x, bearer.goal.z];
    else if (far > (unit.action === 'walk' ? 0.03 : 0.12)) {
      const step = Math.min(far, PACE * Math.max(1, far) * dt);
      unit.x += (dx / far) * step;
      unit.z += (dz / far) * step;
      unit.heading = turnTowards(unit.heading, dx, dz, dt);
      act('walk');
    } else {
      unit.heading = turnTowards(unit.heading, Math.sin(lord.heading), Math.cos(lord.heading), dt);
      act('idle');
    }
    unit.y = groundHeight(unit.x, unit.z);
  }

  /** `ms`: time that has passed for the figures; `wind`: turn of the cloths, so that one sees them from the side. Returns how many are drawn. */
  draw(ms: number, viewHeight: number, wind: number, visible: (unit: Unit) => boolean): number {
    let drawn = 0;
    const wanted = new Set([...this.bearers.values()].map(({ unit }) => unit.civ as Civ));
    for (const civ of wanted) this.batchOf(civ);
    for (const [key, batch] of this.batches) {
      if (!batch) continue;
      batch.extras = this.list.filter((u) => `${u.civ}|${this.look(u.civ as Civ)}` === key);
      drawn += batch.update(ms, viewHeight, visible);
    }
    for (const [civ, { cloth, pole }] of this.flags) {
      let n = 0;
      for (const { unit } of this.bearers.values()) {
        if (unit.civ !== civ || !visible(unit) || n >= MANY || !this.batches.get(`${civ}|${this.look(civ)}`)) continue;
        this.matrix.makeRotationY(unit.heading).setPosition(unit.x, unit.y, unit.z);
        const fallen = unit.action === 'death' ? Math.min(1, unit.time / 700) ** 2 : 0;
        const stride = unit.action === 'walk' ? Math.sin(unit.time / 74) * 0.02 : 0;
        this.matrix.multiply(this.lean.makeRotationX(stride + fallen * 1.5));
        pole.setMatrixAt(n, this.matrix);
        cloth.setMatrixAt(n++, this.matrix.multiply(this.lean.makeRotationY(wind - unit.heading).setPosition(FIST[0], 0, FIST[1])));
      }
      for (const mesh of [cloth, pole]) {
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    return drawn;
  }

  /** Is only made when somebody needs it. */
  private batchOf(civ: Civ): void {
    const look = this.look(civ);
    const key = `${civ}|${look}`;
    if (this.batches.has(key)) return;
    this.batches.set(key, null);
    if (!this.flags.has(civ)) this.flags.set(civ, this.makeFlag(civ));
    void UnitBatch.create({ file: `own:bannerman_${look}`, scale: SCALE, speed: 0.8 }, this.teams[civ]!, MANY).then((batch) => {
      this.batches.set(key, batch);
      this.scene.add(batch.group);
    });
  }

  private makeFlag(civ: Civ) {
    const [x, z] = FIST;
    const [wide, high, top] = [0.46, 0.31, 1.22];
    const cut = 8;
    const shape = new THREE.PlaneGeometry(wide, high, cut, 1).translate(wide / 2, top - high / 2, 0);
    // the light of the sky, wherever the sun is
    const normals = shape.getAttribute('normal');
    for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 0.88, 0.47);
    const material = new THREE.MeshLambertMaterial({ map: bannerTexture(civ), side: THREE.DoubleSide });
    const wave = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uClock = this.clock;
      shader.vertexShader = `uniform float uClock;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        float wind = sin(uv.x * 6.5 - uClock * 5.0 + instanceMatrix[3].x * 3.0) * 0.045 * uv.x;
        transformed += vec3(0.0, 0.0, 1.0) * wind; transformed.y -= uv.x * uv.x * 0.03;`);
    };
    material.onBeforeCompile = wave;
    const cloth = new THREE.InstancedMesh(shape, material, MANY);
    cloth.customDepthMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0085, 0.01, top + 0.06, 6).translate(x, (top + 0.06) / 2, z), new THREE.MeshLambertMaterial({ color: 0x6b4526 }), MANY);
    for (const mesh of [cloth, pole]) {
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.scene.add(mesh);
    }
    return { cloth, pole };
  }
}
const MANY = 24;
const SCALE = 0.4;
/** Where the pole is, seen from the middle of the figure. */
const FIST = [-0.27 * SCALE, 0.23 * SCALE] as const;
