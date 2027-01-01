import * as THREE from 'three';
import { between, darkness } from './season';
import { seededRandom } from './random';
import { MAP_SIZE } from './layout';
import type { Sight } from './sim/sight';
import { edge, OldMap, PARCHMENT } from './oldMap';

/** Seconds until a place has become bright or dark. */
const FADE = 0.35;
/** Cells per side, as in the simulation. */
const SIDE = MAP_SIZE * 2;

/** Behind everything, where not even the clouds reach. */
/** Clouds in the sun, in the last light and under the moon: dark and light places. */
const CLOUDS: Record<'day' | 'evening' | 'night', { plain: number; dark: [number, number, number]; light: [number, number, number] }> = {
  day: { plain: 0x4a5054, dark: [0.17, 0.19, 0.21], light: [0.62, 0.65, 0.67] },
  evening: { plain: 0x4b4448, dark: [0.15, 0.13, 0.17], light: [0.62, 0.5, 0.46] },
  night: { plain: 0x141a28, dark: [0.035, 0.05, 0.09], light: [0.15, 0.19, 0.29] },
};
let isOld = edge() === 'old';
/** How the light falls on the parchment beyond the edge. */
const PAPER = new THREE.Color();
/** Chooses what lies beyond the edge of the map. The clouds over the map stay as they are. */
export function lieBeyond(wanted: ReturnType<typeof edge>): void {
  isOld = wanted === 'old';
}
export const UNKNOWN = new THREE.Color();
const [cloudDark, cloudLight] = [new THREE.Vector3(), new THREE.Vector3()];
cloudDark.clone = () => cloudDark;
cloudLight.clone = () => cloudLight;
/** Clouds and what is behind them, for this darkness. */
export function shade(dark: number): void {
  const [one, two, t] = between(dark);
  const [a, b] = [CLOUDS[one], CLOUDS[two]];
  PAPER.set(PARCHMENT[one]).lerp(new THREE.Color(PARCHMENT[two]), t);
  UNKNOWN.set(a.plain).lerp(new THREE.Color(b.plain), t);
  cloudDark.set(...a.dark).lerp(new THREE.Vector3(...b.dark), t);
  cloudLight.set(...a.light).lerp(new THREE.Vector3(...b.light), t);
}
shade(darkness(0).dark);
const CLOUD_SIZE = 256;

/** Soft noise of several sizes that repeats without a seam. */
function clouds(): THREE.DataTexture {
  const random = seededRandom(11);
  const sum = new Float32Array(CLOUD_SIZE * CLOUD_SIZE);
  const ease = (t: number) => t * t * (3 - 2 * t);
  for (let cells = 4, weight = 0.5; cells <= 64; cells *= 2, weight /= 2) {
    const grid = Array.from({ length: cells * cells }, random);
    const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)]!;
    for (let y = 0; y < CLOUD_SIZE; y++) {
      for (let x = 0; x < CLOUD_SIZE; x++) {
        const [u, v] = [(x * cells) / CLOUD_SIZE, (y * cells) / CLOUD_SIZE];
        const [i, k] = [Math.floor(u), Math.floor(v)];
        const [a, b] = [ease(u - i), ease(v - k)];
        sum[y * CLOUD_SIZE + x]! += weight * ((at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) + (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b);
      }
    }
  }
  const made = new THREE.DataTexture(Uint8Array.from(sum, (n) => n * 255), CLOUD_SIZE, CLOUD_SIZE, THREE.RedFormat);
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}

/** Red: known, green: seen right now. Everything is bright until update() is called, also for the portraits. */
const texture = new THREE.DataTexture(new Uint8Array(SIDE * SIDE * 2).fill(255), SIDE, SIDE, THREE.RGFormat);
texture.magFilter = texture.minFilter = THREE.LinearFilter;
texture.needsUpdate = true;
// all materials share this one instead of getting a copy that is never updated
texture.clone = () => texture;
const cloudTexture = clouds();
cloudTexture.clone = () => cloudTexture;
/** How far the clouds have drifted, and whether there is any fog at all. */
const drift = new THREE.Vector3();
drift.clone = () => drift;
/** For pictures that are taken in the middle of a game: nothing on them may be hidden, wherever it stands. */
export function withoutFog<T>(take: () => T): T {
  const before = drift.z;
  drift.z = 0;
  try { return take(); } finally { drift.z = before; }
}

// Everything solid on the map is Lambert; lines, bars and marks of the interface are not, and stay bright.
const { lambert } = THREE.ShaderLib;
Object.assign(lambert!.uniforms, { uSight: { value: texture }, uCloud: { value: cloudTexture }, uDrift: { value: drift }, uCloudDark: { value: cloudDark }, uCloudLight: { value: cloudLight } });
lambert!.vertexShader = lambert!.vertexShader
  .replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nvarying vec3 vSight;')
  .replace('#include <fog_vertex>', `#include <fog_vertex>
    vec4 sightPlace = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      sightPlace = instanceMatrix * sightPlace;
    #endif
    sightPlace = modelMatrix * sightPlace;
    vSight = vec3(sightPlace.xz / ${MAP_SIZE.toFixed(1)} + 0.5, sightPlace.y);`);
lambert!.fragmentShader = lambert!.fragmentShader
  .replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>
    varying vec3 vSight;
    uniform sampler2D uSight, uCloud;
    uniform vec3 uDrift, uCloudDark, uCloudLight;`)
  .replace('#include <fog_fragment>', `#include <fog_fragment>
    if (uDrift.z > 0.5) {
      vec2 place = (vSight.xy - 0.5) * ${MAP_SIZE.toFixed(1)};
      float big = texture2D(uCloud, place * 0.028 + uDrift.xy).r;
      float small = texture2D(uCloud, place * 0.075 - uDrift.yx * 1.7).r;
      // ragged edges: look a little beside the place
      vec2 sight = texture2D(uSight, vSight.xy + (vec2(big, small) - 0.48) * ${(5 / MAP_SIZE).toFixed(4)}).rg;
      vec2 inside = smoothstep(0.5, 0.47, abs(vSight.xy - 0.5));
      sight *= inside.x * inside.y;
      // no shapes in front of the clouds
      if (sight.r < 0.3 && vSight.z > 0.03) discard;
      float billow = smoothstep(0.28, 0.68, big * 0.62 + small * 0.38);
      vec3 cloud = mix(uCloudDark, uCloudLight, billow);
      float grey = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
      vec3 remembered = mix(mix(vec3(grey), gl_FragColor.rgb, 0.5) * 0.55, cloud, 0.12 + 0.3 * billow);
      vec3 clear = mix(remembered, gl_FragColor.rgb, smoothstep(0.05, 0.95, sight.g));
      gl_FragColor.rgb = mix(cloud, clear, smoothstep(0.1, 0.9, sight.r));
    }`);

/** Average with the neighbours, so that the edge is round and soft. */
function blur(cells: Uint8Array, out: Float32Array): void {
  for (let z = 0; z < SIDE; z++) {
    const [up, down] = [Math.max(0, z - 1) * SIDE, Math.min(SIDE - 1, z + 1) * SIDE];
    for (let x = 0; x < SIDE; x++) {
      const [left, right] = [Math.max(0, x - 1), Math.min(SIDE - 1, x + 1)];
      const row = z * SIDE;
      out[row + x] = ((cells[row + x]! * 2 + cells[row + left]! + cells[row + right]! + cells[up + x]! + cells[down + x]!) * 255) / 6;
    }
  }
}

/** Reaches a little below the edge of the map. */
function frame(): THREE.BufferGeometry {
  const square = (half: number) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(square(MAP_SIZE * 2));
  shape.holes.push(new THREE.Path(square(MAP_SIZE / 2 - 0.5)));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

/** Shows what one side sees, softly fading. */
export class FogView {
  private readonly goal = [new Float32Array(SIDE * SIDE).fill(255), new Float32Array(SIDE * SIDE).fill(255)] as const;
  private readonly now = [new Float32Array(SIDE * SIDE).fill(255), new Float32Array(SIDE * SIDE).fill(255)] as const;
  private version = -1;
  private started = false;
  /** Clouds beyond the edge of the map; open in the middle, because the lakes lie deeper. */
  private readonly beyond = new THREE.Mesh(frame(), new THREE.MeshLambertMaterial());

  private readonly oldMap: OldMap;

  constructor(scene: THREE.Scene) {
    this.oldMap = new OldMap(scene);
    this.beyond.position.y = -0.02;
    scene.add(this.beyond);
  }

  /** `sight` null: no fog. */
  update(sight: Sight | null, dt: number): void {
    this.beyond.visible = sight !== null && !isOld;
    this.oldMap.show(isOld);
    this.oldMap.shade(PAPER);
    drift.set(drift.x + dt * 0.0035, drift.y + dt * 0.0022, sight ? 1 : 0);
    const version = sight?.version ?? -1;
    if (version !== this.version) {
      this.version = version;
      if (sight) {
        blur(sight.known, this.goal[0]);
        blur(sight.seen, this.goal[1]);
      } else for (const goal of this.goal) goal.fill(255);
    }
    // the first picture must not give away the map
    const step = this.started ? (255 * dt) / FADE : 255;
    this.started ||= version > 0;
    const data = texture.image.data as Uint8Array;
    this.now.forEach((now, channel) => {
      const goal = this.goal[channel]!;
      for (let i = 0; i < now.length; i++) {
        const away = goal[i]! - now[i]!;
        now[i]! += Math.max(-step, Math.min(step, away));
        data[i * 2 + channel] = now[i]!;
      }
    });
    texture.needsUpdate = true;
  }
}
