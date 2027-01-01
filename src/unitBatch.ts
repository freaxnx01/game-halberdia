import * as THREE from 'three';
import { clipFrame, lodForZoom, type Clip } from './animation';
import { teamMaterial, type UnitEntry } from './assets';
import { loadFrames } from './unitFrames';
import type { Point } from './movement';
import { PIECES } from './own/sculptor';

export type Action = 'idle' | 'walk' | 'work' | 'attack' | 'death';

/** What is drawn of a unit; the simulation decides where it is and what it does. */
export interface Unit extends Point {
  /** Id in the simulation. */
  id: number;
  /** Height of the ground. */
  y: number;
  civ: string;
  kind: string;
  /** Radians around y; 0 looks along +z. */
  heading: number;
  action: Action;
  /** Milliseconds since the action started. */
  time: number;
  selected: boolean;
  /** Tick of the strike that was shown last. */
  struck: number;
  /** Thrown by a blast; map units and seconds. */
  flight?: { from: [number, number]; to: [number, number]; age: number; dead: boolean } | null;
  /** Leans back by this angle, in radians. */
  lean?: number;
  /** Heels to one side, in radians. */
  roll?: number;
  /** Tool in the hand and load on the back, numbers in PIECES; without it an axe and nothing. */
  gear?: [tool: number, load: number];
  /** Direction he looks in once he stands at this place in the line. */
  facing?: { x: number; z: number; heading: number };
  /** Counts the blows of a working citizen, for the sound. */
  beat: number;
  /** So high in the air for joy. */
  hop?: number;
  /** A gun whose barrel has burst. */
  split?: boolean;
  /** One of the women among the citizens, see isWoman. */
  woman?: boolean;
  /** Stands behind his shield or with the pike levelled. */
  braced?: boolean;
  /** On a bench or a cushion. */
  sits?: boolean;
  /** Size compared with a grown-up. */
  size?: number;
  /** How fast his legs go, compared with the usual walk. */
  stride?: number;
  /** On a horse that gallops. */
  gallops?: boolean;
  /** Works on his knees. */
  kneels?: 'kneel' | 'gather' | false;
  /** Only this much of them is left together: the rider on the ground, or his horse. */
  only?: 'rider' | 'horse';
}

const [HORSE, RIDER] = [PIECES.indexOf('horse'), PIECES.indexOf('rider')];

interface Part { mesh: THREE.InstancedMesh; lods: THREE.BufferAttribute[] }

const FRAME_SHADER = /* glsl */ `
  #define GROWN ${PIECES.indexOf('grown')}.0
  #define YOUNG ${PIECES.indexOf('young')}.0
  uniform sampler2D uPositions;
  uniform sampler2D uNormals;
  attribute vec3 aFrame; // frame a, frame b, blend
  #ifdef PIECES
    attribute float aPiece;
    attribute vec2 aGear;
  #endif
  vec3 framePosition() {
    #ifdef PIECES
      // what he does not carry shrinks to nothing
      // every man has his grown-up face, unless he is a boy
      if (abs(aPiece - GROWN) < 0.5) { if (abs(aGear.y - YOUNG) < 0.5) return vec3(0.0); }
      else if (aPiece > 0.5 && abs(aPiece - aGear.x) > 0.5 && abs(aPiece - aGear.y) > 0.5) return vec3(0.0);
    #endif
    return mix(texelFetch(uPositions, ivec2(gl_VertexID, int(aFrame.x)), 0).xyz,
               texelFetch(uPositions, ivec2(gl_VertexID, int(aFrame.y)), 0).xyz, aFrame.z);
  }
  vec3 frameNormal() {
    return mix(texelFetch(uNormals, ivec2(gl_VertexID, int(aFrame.x)), 0).xyz,
               texelFetch(uNormals, ivec2(gl_VertexID, int(aFrame.y)), 0).xyz, aFrame.z);
  }
`;

function animate(material: THREE.Material, positions: THREE.Texture, normals: THREE.Texture, pieces: boolean): void {
  const previous = material.onBeforeCompile.bind(material);
  const previousKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.uPositions = { value: positions };
    shader.uniforms.uNormals = { value: normals };
    shader.vertexShader = (pieces ? '#define PIECES\n' : '') + FRAME_SHADER + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = frameNormal();')
      .replace('#include <begin_vertex>', 'vec3 transformed = framePosition();');
  };
  material.customProgramCacheKey = () => `${previousKey}|frames${pieces ? '|pieces' : ''}`;
}

/**
 * All units of one type and civ. Every animation frame of the model lives in a
 * texture that the vertex shader reads, so hundreds of units need only one draw
 * call per material, each with its own animation state.
 */
export class UnitBatch {
  readonly units: Unit[] = [];
  /** Drawn in the same way, but they are nobody in the game. */
  extras: Unit[] = [];
  /** Horses that run home without their riders. */
  readonly strays: Unit[] = [];
  readonly group = new THREE.Group();
  private readonly toWorld = new THREE.Matrix4();
  private readonly matrix = new THREE.Matrix4();
  private readonly tilt = new THREE.Matrix4();
  private level = 0;
  private drawn = 0;
  /** The women, who look different and move at the same pace. */
  private women: UnitBatch | null = null;
  /** The same gun with a burst barrel; only made when the first one bursts. */
  private broken: UnitBatch | null = null;
  private breaks: (() => Promise<UnitBatch>) | null = null;

  private constructor(
    private readonly parts: Part[],
    private readonly frames: THREE.InstancedBufferAttribute,
    private readonly gear: THREE.InstancedBufferAttribute,
    private readonly clips: Record<string, Clip>,
    base: THREE.Matrix4,
    readonly scale: number,
    private readonly capacity: number,
    /** Is there a horse, which could run away alone? */
    readonly horsed: boolean,
  ) {
    this.toWorld.makeScale(scale, scale, scale).multiply(base);
    for (const part of parts) this.group.add(part.mesh);
  }

  static async create(entry: UnitEntry, team: THREE.Color, capacity: number, banner?: THREE.Texture): Promise<UnitBatch> {
    const model = await loadFrames(entry);
    const frames = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    const gear = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
    frames.setUsage(THREE.DynamicDrawUsage);
    gear.setUsage(THREE.DynamicDrawUsage);
    const parts = model.parts.map((part): Part => {
      const width = part.uv.count;
      const height = part.positions.length / width / 4;
      const positionMap = new THREE.DataTexture(part.positions, width, height, THREE.RGBAFormat, THREE.FloatType);
      const normalMap = new THREE.DataTexture(part.normals, width, height, THREE.RGBAFormat, THREE.ByteType);
      normalMap.internalFormat = 'RGBA8_SNORM';
      positionMap.needsUpdate = normalMap.needsUpdate = true;

      const geometry = new THREE.BufferGeometry();
      // only the vertex count matters, the shader takes positions and normals from the textures
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(width * 3), 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(width * 3), 3));
      geometry.setAttribute('uv', part.uv);
      if (part.colour) geometry.setAttribute('color', part.colour);
      geometry.setAttribute('aFrame', frames);
      if (part.piece) geometry.setAttribute('aPiece', part.piece).setAttribute('aGear', gear);
      geometry.setIndex(part.lods[0]!);
      const material = teamMaterial(part.material, team, false, banner);
      animate(material, positionMap, normalMap, !!part.piece);
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial();
      animate(mesh.customDepthMaterial, positionMap, normalMap, !!part.piece);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // culled per unit in update()
      return { mesh, lods: part.lods };
    });
    const horsed = model.parts.some(({ piece }) => piece && Array.prototype.includes.call(piece.array, HORSE));
    const batch = new UnitBatch(parts, frames, gear, model.clips, model.base, entry.scale, capacity, horsed);
    if (/^own:(cannon|fieldgun|horsegun)_/.test(entry.file)) batch.breaks = () => UnitBatch.create({ ...entry, file: entry.file.replace('own:', 'own:burst_') }, team, capacity);
    if (entry.file.startsWith('own:citizen_')) {
      batch.women = await UnitBatch.create({ ...entry, file: entry.file.replace('citizen', 'woman'), scale: entry.scale * 0.95 }, team, capacity);
      batch.group.add(batch.women.group);
    }
    return batch;
  }

  /** Upload state of every unit that `visible` lets through; returns how many are drawn. */
  update(dtMs: number, viewHeight: number, visible: (unit: Unit) => boolean): number {
    this.drawn = 0;
    if (this.women) this.women.drawn = 0;
    if (this.broken) this.broken.drawn = 0;
    for (const unit of this.extras.length || this.strays.length ? [...this.units, ...this.extras, ...this.strays] : this.units) {
      unit.time += unit.action === 'walk' ? dtMs * (unit.stride ?? 1) : dtMs;
      // a working citizen swings the axe, which is the attack animation in a loop; a ship that turns over needs no other way to sink
      const clip = this.clips[unit.action === 'work' ? (unit.kneels || 'attack') : unit.action === 'death' && unit.roll ? 'idle' : unit.action === 'idle' && unit.sits ? (this.clips.sit ? 'sit' : 'lounge') : unit.action === 'idle' && unit.braced && this.clips.brace ? 'brace' : unit.action === 'walk' && unit.gallops && this.clips.gallop ? 'gallop' : unit.action] ?? this.clips.idle!;
      const oneShot = unit.action === 'attack' || unit.action === 'death';
      const frame = clipFrame(clip, unit.time, !oneShot);
      if (frame.done && unit.action === 'attack') this.play(unit, 'idle');
      if (!visible(unit)) continue;
      this.matrix.makeRotationY(unit.heading);
      if (unit.roll) this.matrix.multiply(this.tilt.makeRotationZ(unit.roll));
      if (unit.lean) this.matrix.multiply(this.tilt.makeRotationX(unit.lean));
      if (unit.size) this.matrix.multiply(this.tilt.makeScale(unit.size, unit.size, unit.size));
      if (unit.split && this.breaks) {
        void this.breaks().then((batch) => { this.broken = batch; this.group.add(batch.group); });
        this.breaks = null;
      }
      const look = unit.woman && this.women ? this.women : unit.split && this.broken ? this.broken : this;
      if (look.drawn >= look.capacity) continue;
      this.matrix.setPosition(unit.x, unit.y, unit.z).multiply(look.toWorld);
      for (const part of look.parts) part.mesh.setMatrixAt(look.drawn, this.matrix);
      look.frames.setXYZ(look.drawn, frame.a, frame.b, frame.mix);
      if (this.horsed) look.gear.setXY(look.drawn, unit.only === 'horse' ? 0 : RIDER, unit.only === 'rider' ? 0 : HORSE);
      else look.gear.setXY(look.drawn, unit.gear?.[0] ?? 1, unit.action === 'death' ? 0 : unit.gear?.[1] ?? 0);
      look.drawn++;
    }
    this.women?.show(viewHeight);
    this.broken?.show(viewHeight);
    this.show(viewHeight);
    return this.drawn + (this.women?.drawn ?? 0) + (this.broken?.drawn ?? 0);
  }

  /** Sends what has been written to the graphics card, and no more than that. */
  private show(viewHeight: number): void {
    const { drawn } = this;
    const only = (attribute: THREE.BufferAttribute) => {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, drawn * attribute.itemSize);
      attribute.needsUpdate = true;
    };
    const level = lodForZoom(viewHeight, this.parts[0]!.lods.length);
    for (const part of this.parts) {
      if (level !== this.level) part.mesh.geometry.setIndex(part.lods[level]!);
      part.mesh.count = drawn;
      part.mesh.visible = drawn > 0;
      only(part.mesh.instanceMatrix);
    }
    this.level = level;
    only(this.frames);
    only(this.gear);
  }

  play(unit: Unit, action: Action): void {
    unit.action = action;
    unit.time = action === 'idle' || action === 'work' ? Math.random() * 3000 : 0; // not all in step
  }
}
