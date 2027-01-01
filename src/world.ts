import * as THREE from 'three';
import { COLOURS, custom } from './custom';
import { seededRandom } from './random';
import { loadModel, loadTexture, teamMaterial, type Manifest } from './assets';
import { buildOwnModel } from './own';
import { CIVS, CROSSINGS, contentOf, MAP_SIZE, ROCKS, SOFT_GROUND, scenerySpots, VILLAGES, villagePlacements, type Spot } from './layout';
import { PAVED, paveShader } from './paving';
import { groundHeight, groundShape, setBridge, type Square } from './ground';
import { isRainy, isWinter, snowOn } from './season';
import { allOf, sides } from './sides';
import { type Civ } from './sim/rules';
import { bannerTexture } from './bannerCloth';
import { drawing, isDry, isSavanna } from './water';

const meetsEngland = allOf(sides).includes('england');
export const TEAMS: Record<string, THREE.Color> = {
  england: new THREE.Color(0xc42a1c),
  france: new THREE.Color(0x2450c8),
  swiss: new THREE.Color(0xe8b010),
  // red like England, so white where the two meet
  habsburg: new THREE.Color(meetsEngland ? 0xe9e4d6 : 0xc01f2a),
  vikings: new THREE.Color(0xb3261a),
  saxons: new THREE.Color(0x2a62b8),
  // blue like the saltire, but not where it meets the blue of France
  scots: new THREE.Color(allOf(sides).includes('france') ? 0x16806a : 0x2558b4),
  // white like the eagle; where Habsburg is white already, orange
  // blue like the flag; its yellow where somebody else is blue already
  sweden: new THREE.Color(!allOf(sides).includes('france') && !allOf(sides).includes('scots') ? 0x2f6fb3 : allOf(sides).includes('swiss') ? 0x3fa3b8 : 0xe3b325),
  poland: new THREE.Color(meetsEngland && allOf(sides).includes('habsburg') ? 0xd9731c : 0xece6d8),
  // nothing to do with their banners, but no neighbour has it
  hussites: new THREE.Color(0x7a3f9c),
  // turquoise like the tiles of Iznik
  ottomans: new THREE.Color(0x12908c),
  // like the heather
  picts: new THREE.Color(0x7d3fa0),
  // saffron like their shirts; green would be lost in the grass
  irish: new THREE.Color(0xe08c1a),
};

for (const [civ, n] of Object.entries(custom?.colours ?? {})) TEAMS[civ] = new THREE.Color(COLOURS[n]![1]);

const objects = new Map<string, Promise<THREE.Object3D>>();

/** A model file, or `own:<name>` for a model that is built in code. */
function loadObject(file: string): Promise<THREE.Object3D> {
  let pending = objects.get(file);
  if (!pending) {
    pending = file.startsWith('own:') ? buildOwnModel(file.slice(4)) : loadModel(file).then((gltf) => gltf.scene);
    objects.set(file, pending);
  }
  return pending;
}

const [UNBURNT, CHARRED, tint] = [new THREE.Color(0xffffff), new THREE.Color().setRGB(0.95, 0.3, 0.45), new THREE.Color()];
/** Trees, bushes and ores. A felled tree is taken off the map by its name. */
export interface Scenery {
  hide(key: string): void;
  /** The trunk of this tree so high above its foot, null if it has none there. */
  trunk(key: string, height: number): { x: number; z: number; r: number } | null;
  /** Withered and burnt brown; `how` from 0 to 1. */
  char(key: string, how: number): void;
  pick(raycaster: THREE.Raycaster): string | null;
  /** One more, planted by the player. */
  add(key: string, x: number, z: number, size: number, turn: number): void;
  /** All of them anew, while the map is being drawn. */
  replant(spots: Map<string, Spot[]>): Promise<void>;
  /** One alone, for a picture. */
  example(name: string): Promise<THREE.Object3D | null>;
}

export async function buildWorld(scene: THREE.Scene, manifest: Manifest, decorated: Civ[] = CIVS): Promise<Scenery> {
  const [scenery] = await Promise.all([
    addScenery(scene, manifest),
    addBridge(scene),
    addGround(scene, manifest),
    ...decorated.map((civ) => addDecoration(scene, manifest, civ)),
  ]);
  return scenery;
}

/** Snow over all, thin where many walk, with soft drifts. */
const SNOW_FIELD = `
        float drifts = noise(vGround * 0.9 + 3.0) * 0.55 + noise(vGround * vec2(2.6, 1.7)) * 0.3 + noise(vGround * 9.0) * 0.15;
        vec3 snow = mix(vec3(0.62, 0.7, 0.8), vec3(0.8, 0.85, 0.91), smoothstep(0.2, 0.75, drifts));
        float bare = smoothstep(0.45, 0.95, worn) * smoothstep(0.42, 0.7, noise(vGround * 1.9) * 0.6 + noise(vGround * 5.3) * 0.4);
        diffuseColor.rgb = mix(snow, diffuseColor.rgb * 0.9, bare * 0.7);`;

/** Sand with ripples of the wind; grass only where the pond is near. */
const SAND = `
        float grains = noise(vGround * 0.5 + 9.0) * 0.5 + noise(vGround * 2.3) * 0.3 + noise(vGround * 17.0) * 0.2;
        vec3 sand = mix(vec3(0.5, 0.31, 0.14), vec3(0.74, 0.52, 0.27), grains);
        float ripple = sin(dot(vGround, vec2(7.0, 11.0)) + noise(vGround * 0.9) * 7.0 + noise(vGround * 3.1) * 1.5);
        sand *= 1.0 + 0.07 * ripple * (1.0 - worn) * smoothstep(0.35, 0.6, noise(vGround * 0.23 + 4.0));
        sand = mix(sand, sand * vec3(0.8, 0.74, 0.68), 0.55 * smoothstep(0.55, 0.9, worn));
        float pond = vPond;
        float green = smoothstep(2.6, 0.7, pond + (noise(vGround * 0.9) - 0.5) * 2.2 + (noise(vGround * 4.0) - 0.5) * 0.8);
        diffuseColor.rgb = mix(sand, diffuseColor.rgb * vec3(1.05, 1.05, 0.8), green * 0.92);`;

/** Tall grass bleached by the sun, red earth where it is worn, mud and a little green at the waterhole. */
const DRY_GRASS = `
        float tone = noise(vGround * 0.42 + 5.0) * 0.55 + noise(vGround * 1.7) * 0.3 + noise(vGround * vec2(13.0, 9.0)) * 0.15;
        float blades = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
        vec3 straw = mix(vec3(0.36, 0.25, 0.075), vec3(0.6, 0.45, 0.17), tone) * (0.62 + 2.6 * blades);
        vec3 soil = vec3(0.36, 0.2, 0.095) * (0.8 + 0.4 * noise(vGround * 7.0));
        straw = mix(straw, soil, 0.75 * smoothstep(0.5, 0.95, worn + (noise(vGround * 3.3) - 0.5) * 0.35));
        float pond = vPond;
        float edge = pond + (noise(vGround * 0.9) - 0.5) * 1.6 + (noise(vGround * 4.0) - 0.5) * 0.7;
        straw = mix(straw, soil * 0.72, smoothstep(1.5, 0.4, edge) * 0.85);
        float green = smoothstep(2.9, 1.9, edge) * smoothstep(0.7, 1.5, edge);
        diffuseColor.rgb = mix(straw, diffuseColor.rgb * vec3(1.0, 0.95, 0.7), green * 0.5);`;

/** Size of the pattern in the stone before it repeats, in its own units. */
const STONE = 24;
/** Worked out beforehand, as weak graphics chips are much faster at looking it up. */
function stoneNoise(): THREE.Data3DTexture {
  const random = seededRandom(31);
  const fine = 4;
  const size = STONE * fine;
  const grid = Float32Array.from({ length: STONE ** 3 }, random);
  const at = (i: number, j: number, k: number) => grid[((k % STONE) * STONE + (j % STONE)) * STONE + (i % STONE)]!;
  const soft = Array.from({ length: fine }, (_, i) => (i / fine) ** 2 * (3 - (2 * i) / fine));
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const data = new Uint8Array(size ** 3);
  for (let z = 0, n = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++, n++) {
        const [i, j, k] = [x >> 2, y >> 2, z >> 2];
        const [u, v, w] = [soft[x & 3]!, soft[y & 3]!, soft[z & 3]!];
        const layer = (l: number) => mix(mix(at(i, j, l), at(i + 1, j, l), u), mix(at(i, j + 1, l), at(i + 1, j + 1, l), u), v);
        data[n] = 255 * mix(layer(k), layer(k + 1), w);
      }
    }
  }
  const texture = new THREE.Data3DTexture(data, size, size, size);
  texture.format = THREE.RedFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
/** Noise in space, so that nothing is stretched on a cliff. */
const ROCK_NOISE = `
        uniform mediump sampler3D uStone;
        float noise3(vec3 p) { return texture(uStone, p / ${STONE.toFixed(1)}).r; }
        /** Broken stone: sharp edges, more of them upright than level. */
        float broken(vec3 p) { return abs(2.0 * noise3(p * vec3(2.4, 1.3, 2.4)) - 1.0) + 0.5 * abs(2.0 * noise3(p * vec3(6.5, 4.0, 6.5) + 7.0) - 1.0); }`;
/** Grey stone in layers with dark cracks, grass on the low ledges and snow on the high ones. */
const ROCK = `
        if (vRock > -0.3) {
          vec3 at = vec3(vGround.x, vBed, vGround.y) + 100.0;
          float cracks = noise3(at * 2.3);
          float grain = noise3(at * 13.0);
          float layers = noise3(vec3(at.x * 0.5, at.y * 6.0 + cracks * 1.2, at.z * 0.5));
          float edges = broken(at);
          vec3 stone = mix(vec3(0.1, 0.095, 0.09), vec3(0.33, 0.31, 0.28), layers * 0.4 + grain * 0.3 + cracks * 0.3);
          stone = mix(stone, vec3(0.27, 0.21, 0.14), 0.4 * smoothstep(0.5, 0.75, noise3(at * 0.8)));
          stone *= 0.45 + 0.55 * smoothstep(0.02, 0.3, edges);
          float ledge = smoothstep(0.5, 0.25, vSteep + (grain - 0.5) * 0.25);
          stone = mix(stone, diffuseColor.rgb * 0.75, ledge * smoothstep(1.7, 0.7, vBed) * 0.8);
          float snowLine = ${isWinter ? '0.05' : '2.3'} + (cracks - 0.5) * 1.2;
          stone = mix(stone, mix(vec3(0.6, 0.68, 0.78), vec3(0.8, 0.85, 0.91), grain), smoothstep(snowLine, snowLine + 0.3, vBed) * smoothstep(0.66, 0.4, vSteep + (grain - 0.5) * 0.3 + (cracks - 0.5) * 0.3));
          // rubble at the foot
          diffuseColor.rgb = mix(diffuseColor.rgb, stone, smoothstep(-0.16, 0.0, vRock + (grain - 0.5) * 0.3));
        }`;
/** Light and shade on every edge of the stone. */
const ROCK_NORMAL = `
        if (vRock > 0.0) {
          vec3 at = vec3(vGround.x, vBed, vGround.y) + 100.0;
          float here = broken(at);
          vec3 slope = vec3(broken(at + vec3(0.04, 0, 0)), broken(at + vec3(0, 0.04, 0)), broken(at + vec3(0, 0, 0.04))) - here;
          normal = normalize(normal - (viewMatrix * vec4(slope / 0.04, 0.0)).xyz * 0.16);
        }`;

/** How wet the ground is, 0 to 1, and the time in seconds, for the wind on the puddles. */
export const PUDDLES = { wet: { value: 0 }, time: { value: 0 } };
/** Wet ground is darker. On level ground, most of all where the grass is worn, there is water that mirrors the clouds. */
const PUDDLE = `
        if (uWet > 0.0) {
          diffuseColor.rgb *= 1.0 - 0.24 * uWet;
          float hollow = noise(vGround * 0.75 + 31.0) * 0.6 + noise(vGround * 2.1 + 7.0) * 0.3 + noise(vGround * 6.0) * 0.1 + worn * 0.1;
          float level = hollow - (0.98 - 0.265 * uWet) - 4.0 * smoothstep(0.01, 0.05, vSteep) - step(0.001, -vBed);
          // a broad rim of dark, wet mud, or the water looks like haze
          diffuseColor.rgb = mix(diffuseColor.rgb, dryColour * vec3(0.34, 0.3, 0.27), 0.85 * smoothstep(-0.075, -0.01, level));
          vec2 wind = vec2(uTime * 0.05, uTime * 0.03);
          float clouds = noise(vGround * 0.9 + wind) * 0.6 + noise(vGround * 2.6 - wind * 2.0) * 0.4;
          float ripple = noise(vGround * vec2(9.0, 14.0) + vec2(uTime * 1.3, -uTime));
          // dark at the edge, where one sees the ground through it, with bright sky further in
          vec3 mirror = mix(vec3(0.035, 0.05, 0.055), vec3(0.3, 0.4, 0.48), smoothstep(0.35, 0.7, clouds + (ripple - 0.5) * 0.12) * smoothstep(0.0, 0.05, level));
          mirror += 0.16 * smoothstep(0.8, 0.95, ripple) * smoothstep(0.02, 0.06, level);
          diffuseColor.rgb = mix(diffuseColor.rgb, mirror, 0.95 * smoothstep(0.0, 0.012, level));
        }`;

const boggy = SOFT_GROUND.length > 0 || drawing;
/** Dark peat between cushions of moss, green and rust-red; the bed of the brook is gravel. */
const BOG = `
        if (vMire.x + vMire.y > 0.0) {
          float tuft = noise(vGround * 5.5) * 0.6 + noise(vGround * 15.0) * 0.4;
          float high = smoothstep(-0.15, -0.05, vBed + (tuft - 0.5) * 0.07);
          vec3 peat = mix(vec3(0.045, 0.03, 0.018), vec3(0.12, 0.08, 0.042), tuft);
          vec3 moss = mix(vec3(0.085, 0.12, 0.028), vec3(0.2, 0.22, 0.06), tuft);
          moss = mix(moss, vec3(0.2, 0.09, 0.04) * (0.6 + 0.8 * tuft), 0.6 * smoothstep(0.56, 0.72, noise(vGround * 1.1 + 40.0)));
          vec3 bog = mix(peat, moss, high);
          ${isWinter ? 'bog = mix(bog, vec3(0.72, 0.78, 0.85), 0.8 * high);' : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, bog, smoothstep(0.05, 0.6, vMire.x) * 0.92);
          float stones = noise(vGround * 13.0) * 0.6 + noise(vGround * 27.0) * 0.4;
          vec3 gravel = mix(vec3(0.13, 0.11, 0.08), vec3(0.4, 0.37, 0.31), smoothstep(0.35, 0.75, stones));
          diffuseColor.rgb = mix(diffuseColor.rgb, gravel, smoothstep(0.3, 0.9, vMire.y) * (1.0 - vMire.x) * 0.85);
        }`;

async function addGround(scene: THREE.Scene, manifest: Manifest): Promise<void> {
  const [grass, dry] = await Promise.all([
    loadTexture(manifest.terrain.grass!), loadTexture(manifest.terrain.dry!),
  ]);
  // who draws may still put mountains there
  const rocky = ROCKS.length > 0 || drawing;
  grass.repeat.setScalar(MAP_SIZE / 5);
  const material = new THREE.MeshLambertMaterial({ map: grass });
  const centres = Object.values(VILLAGES).map((v) => new THREE.Vector2(v.x, v.z));
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDry = { value: dry };
    shader.uniforms.uVillages = { value: centres };
    if (creating) shader.uniforms.uPaved = { value: PAVED };
    const rains = isRainy;
    if (rains) Object.assign(shader.uniforms, { uWet: PUDDLES.wet, uTime: PUDDLES.time });
    if (rocky) shader.uniforms.uStone = { value: stoneNoise() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nvarying float vSteep;\nvarying float vBed;\nattribute float aRock;\nvarying float vRock;' + (isDry ? '\nattribute float aPond;\nvarying float vPond;' : '') + (boggy ? '\nattribute vec2 aMire;\nvarying vec2 vMire;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;\nvSteep = 1.0 - normal.y;\nvBed = position.y;\nvRock = aRock;' + (isDry ? '\nvPond = aPond;' : '') + (boggy ? '\nvMire = aMire;' : ''));
    shader.fragmentShader = shader.fragmentShader
      .replace('vSight.z > 0.03', 'false') // the clouds lie on the hills, see fog.ts
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        varying float vSteep;
        varying float vBed;
        varying float vRock;${rains ? '\n        uniform float uWet, uTime;' : ''}
        uniform sampler2D uDry;${creating ? '\n        uniform sampler2D uPaved;' : ''}${isDry ? '\n        varying float vPond;' : ''}${boggy ? '\n        varying vec2 vMire;' : ''}
        uniform vec2 uVillages[${centres.length}];
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }${rocky ? ROCK_NOISE : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${rocky ? ROCK_NORMAL : ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        // worn grass in patches and around the villages, which also hides the tiling
        float patches = noise(vGround * 0.35) * 0.6 + noise(vGround * 1.1) * 0.4;
        float worn = smoothstep(0.55, 0.85, patches);
        for (int i = 0; i < ${centres.length}; i++) {
          float d = distance(vGround, uVillages[i]) + (patches - 0.5) * 4.0;
          worn = max(worn, 0.85 * (1.0 - smoothstep(2.5, 6.5, d)));
        }
        // bare earth shows on slopes
        worn = max(worn, 0.6 * smoothstep(0.08, 0.2, vSteep + (patches - 0.5) * 0.3));
        vec3 dryColour = texture2D(uDry, vMapUv * 1.3).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, dryColour, worn);
        diffuseColor.rgb *= 0.85 + 0.3 * noise(vGround * 0.12);${isWinter ? SNOW_FIELD : isSavanna ? DRY_GRASS : isDry ? SAND : ''}
        // wet sand at the shore, mud below the water
        float wet = smoothstep(-0.015, -0.1, vBed + (patches - 0.5) * 0.05);
        diffuseColor.rgb = mix(diffuseColor.rgb, dryColour * vec3(0.78, 0.74, 0.64), wet * ${isWinter ? '0.75' : '0.9'});
        diffuseColor.rgb *= 1.0 - 0.6 * smoothstep(-0.12, -0.8, vBed);${boggy ? BOG : ''}${creating ? paveShader(isWinter) : ''}${rains ? PUDDLE : ''}${rocky ? ROCK : ''}`);
  };
  villageCentres = centres;
  for (const part of drawing ? tiles() : [undefined]) {
    const ground = new THREE.Mesh(groundShape(MAP_SIZE, part), material);
    ground.receiveShadow = true;
    scene.add(ground);
    if (part) pieces.set(`${part.x}|${part.z}`, ground);
  }
}
/** Only there one can pave the ground. */
const creating = new URLSearchParams(location.search).get('mode') === 'creative';
const TILE = 8;
/** The map in squares, for whoever draws: only those near the brush are made anew. */
export function tiles(): Square[] {
  const all: Square[] = [];
  for (let x = -MAP_SIZE / 2; x < MAP_SIZE / 2; x += TILE) for (let z = -MAP_SIZE / 2; z < MAP_SIZE / 2; z += TILE) all.push({ x, z, size: TILE });
  return all;
}
const pieces = new Map<string, THREE.Mesh>();
let villageCentres: THREE.Vector2[] = [];
/** The ground of this square as it is now. */
export function renewGround(part: Square): void {
  const piece = pieces.get(`${part.x}|${part.z}`)!;
  piece.geometry.dispose();
  piece.geometry = groundShape(MAP_SIZE, part);
}
/** The grass is worn around the villages. */
export function wearGround(): void {
  Object.values(VILLAGES).forEach((v, i) => villageCentres[i]?.set(v.x, v.z));
}

/** Small things; the buildings of the game are drawn by BuildingViews. */
async function addDecoration(scene: THREE.Scene, manifest: Manifest, civ: Civ): Promise<void> {
  const buildings = manifest.buildings[civ]!;
  const place = async (file: string, scale: number, x: number, z: number, turns = 0) => {
    const holder = await placeModel(file, scale, civ);
    holder.position.set(x, groundHeight(x, z), z);
    holder.rotation.y = (turns * Math.PI) / 2;
    scene.add(holder);
  };
  const jobs = villagePlacements(civ).flatMap(({ name, type, x, z, turns }) => {
    const entry = buildings[name];
    return entry && !type ? [place(entry.files[0]!, entry.scale, x, z, turns)] : [];
  });
  await Promise.all(jobs);
}

/** The bridge belongs to nobody. */
const spans: { x: number; z: number; whole: THREE.Object3D; broken: THREE.Object3D }[] = [];
/** Shows the bridge at this place, or what is left of it. */
export function showBridge(at: { x: number; z: number }, down: boolean): void {
  setBridge(at, down);
  for (const { x, z, whole, broken } of spans) if (x === at.x && z === at.z) [whole.visible, broken.visible] = [!down, down];
}
/** Counts how often the bridges have been put up, so that a late one of an old map does not appear. */
let turnOfBridges = 0;
export async function addBridge(scene: THREE.Scene): Promise<void> {
  const mine = ++turnOfBridges;
  for (const { whole, broken } of spans.splice(0)) scene.remove(whole, broken);
  for (const { x, z, long, wide } of CROSSINGS.filter((c) => c.kind === 'bridge')) {
    const [whole, broken] = await Promise.all(['own:bridge', 'own:bridge_broken'].map((file) => placeModel(file, 1, CIVS[0]))) as [THREE.Group, THREE.Group];
    if (mine !== turnOfBridges) return;
    for (const model of [whole, broken]) {
      model.position.set(x, 0, z);
      model.scale.x *= Math.max(long, wide) / 4.8;
      if (wide > long) model.rotation.y = Math.PI / 2;
      scene.add(model);
    }
    broken.visible = false;
    spans.push({ x, z, whole, broken });
  }
}

/** A copy of a model in the colours of its owner. */
export async function placeModel(file: string, scale: number, civ: Civ): Promise<THREE.Group> {
  const model = (await loadObject(file)).clone(true);
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = villageMaterial(civ, mesh.material as THREE.Material);
    mesh.castShadow = mesh.receiveShadow = true;
  });
  const holder = new THREE.Group();
  holder.add(model);
  holder.scale.setScalar(scale);
  return holder;
}

const materials = new Map<string, THREE.Material>();
/** Village material -> the model's own material it was made from. */
export const sourceMaterials = new Map<THREE.Material, THREE.Material>();

/** Flags, ridges in the colour of the side, pitch and embers stay free. */
const withSnow = (source: THREE.Material, material: THREE.Material, most = 1, from?: number) =>
  (source.userData.noSnow || ['solid', 'tint'].includes(source.userData.playerColour) ? material : snowOn(material, most, from));

function villageMaterial(civ: Civ, source: THREE.Material): THREE.Material {
  const key = `${civ}|${source.uuid}`;
  let material = materials.get(key);
  if (!material) {
    materials.set(key, (material = withSnow(source, teamMaterial(source, TEAMS[civ]!, true, source.userData.playerColour === 'banner' ? bannerTexture(civ) : undefined))));
    sourceMaterials.set(material, source);
  }
  return material;
}

/** Trees and bushes: a little snow on top only, so that they stay green. */
const POWDERED = [0.6, 0.72] as const;
/** One must be able to tell these apart, also in winter. */
const DEPOSITS = ['gold', 'stone', 'berries'];

/** Middle and half the thickness of a shape where a level plane cuts it. */
export function sliceOf(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, y: number): { x: number; z: number; r: number } | null {
  const { index, attributes: { position } } = geometry;
  const count = index ? index.count : position!.count;
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  const [low, high] = [new THREE.Vector2(Infinity, Infinity), new THREE.Vector2(-Infinity, -Infinity)];
  const cut = new THREE.Vector2();
  for (let k = 0; k < count; k += 3) {
    corners.forEach((corner, n) => corner.fromBufferAttribute(position!, index ? index.getX(k + n) : k + n).applyMatrix4(matrix));
    corners.forEach((a, n) => {
      const b = corners[(n + 1) % 3]!;
      if ((a.y - y) * (b.y - y) >= 0) return;
      const part = (y - a.y) / (b.y - a.y);
      cut.set(a.x + (b.x - a.x) * part, a.z + (b.z - a.z) * part);
      low.min(cut);
      high.max(cut);
    });
  }
  return low.x === Infinity ? null : { x: (low.x + high.x) / 2, z: (low.y + high.y) / 2, r: (high.x - low.x + high.y - low.y) / 4 };
}

/** Planted trees are drawn in groups of this many. */
const GROUP = 128;

async function addScenery(scene: THREE.Scene, manifest: Manifest): Promise<Scenery> {
  const drawn = new Map<string, THREE.InstancedMesh[]>();
  const spots = scenerySpots(contentOf(manifest));
  const dummy = new THREE.Object3D();
  interface Part { geometry: THREE.BufferGeometry; material: THREE.Material; within: THREE.Matrix4 }
  const known = new Map<string, Promise<Part[]>>();
  const partsOf = (name: string): Promise<Part[]> => {
    let pending = known.get(name);
    if (!pending) known.set(name, (pending = load(name)));
    return pending;
  };
  const load = async (name: string): Promise<Part[]> => {
    const entry = manifest.scenery[name];
    if (!entry) return [];
    const model = await loadObject(entry.file);
    model.updateMatrixWorld(true);
    const parts: Part[] = [];
    model.traverse((o) => {
      const { isMesh, geometry, material, matrixWorld } = o as THREE.Mesh;
      if (isMesh) parts.push({ geometry, material: withSnow(material as THREE.Material, teamMaterial(material as THREE.Material, new THREE.Color()), ...(DEPOSITS.includes(name) ? [0.3] : POWDERED)), within: matrixWorld });
    });
    return parts;
  };
  const place = (mesh: THREE.InstancedMesh, i: number, name: string, spot: Spot, within: THREE.Matrix4) => {
    dummy.position.set(spot.x, groundHeight(spot.x, spot.z), spot.z);
    dummy.rotation.y = spot.turn;
    dummy.scale.setScalar(manifest.scenery[name]!.scale * spot.size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix.multiply(within));
  };
  const show = (mesh: THREE.InstancedMesh, name: string) => {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    scene.add(mesh);
  };
  await Promise.all([...spots].map(async ([name, list]) => {
    for (const { geometry, material, within } of await partsOf(name)) {
      const mesh = new THREE.InstancedMesh(geometry, material, list.length);
      list.forEach((spot, i) => place(mesh, i, name, spot, within));
      drawn.set(name, [...(drawn.get(name) ?? []), mesh]);
      show(mesh, name);
    }
  }));
  const nothing = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Groups of planted ones, and which key stands where in them. */
  const planted = new Map<string, { meshes: THREE.InstancedMesh[]; keys: (string | null)[] }[]>();
  const changed = (mesh: THREE.InstancedMesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = null; // worked out again with the next picture
  };
  /** The meshes a plant is drawn with, and its place in them. */
  const find = (key: string): { meshes: THREE.InstancedMesh[]; i: number } => {
    const [name, index] = key.split(':') as [string, string];
    if (!index.startsWith('+')) return { meshes: drawn.get(name) ?? [], i: Number(index) };
    const group = planted.get(name)?.find((g) => g.keys.includes(key));
    return { meshes: group?.meshes ?? [], i: group?.keys.indexOf(key) ?? -1 };
  };
  let plantings = 0;
  return {
    async replant(now) {
      const mine = ++plantings;
      const names = [...new Set([...drawn.keys(), ...now.keys()])];
      const parts = await Promise.all(names.map(partsOf));
      if (mine !== plantings) return;
      names.forEach((name, n) => {
        const list = now.get(name) ?? [];
        const meshes = drawn.get(name) ?? [];
        drawn.set(name, parts[n]!.map(({ geometry, material, within }, k) => {
          let mesh = meshes[k];
          if (!mesh || mesh.instanceMatrix.count < list.length) {
            if (mesh) { scene.remove(mesh); mesh.dispose(); }
            show(mesh = new THREE.InstancedMesh(geometry, material, Math.ceil(list.length * 1.3) + 16), name);
          }
          mesh.count = list.length;
          list.forEach((spot, i) => place(mesh, i, name, spot, within));
          changed(mesh);
          return mesh;
        }));
      });
    },
    char(key, how) {
      const { meshes, i } = find(key);
      for (const mesh of meshes) {
        if (!mesh.instanceColor) for (let k = 0; k < mesh.count; k++) mesh.setColorAt(k, UNBURNT);
        mesh.setColorAt(i, tint.lerpColors(UNBURNT, CHARRED, how));
        mesh.instanceColor!.needsUpdate = true;
      }
    },
    hide(key) {
      const [name, index] = key.split(':') as [string, string];
      const group = index.startsWith('+') ? planted.get(name)?.find((g) => g.keys.includes(key)) : undefined;
      const i = group ? group.keys.indexOf(key) : Number(index);
      if (group) group.keys[i] = null;
      else if (index.startsWith('+')) return;
      for (const mesh of group?.meshes ?? drawn.get(name) ?? []) {
        mesh.setMatrixAt(i, nothing);
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    trunk(key, height) {
      const { meshes, i } = find(key);
      // leaves are cut out of their pictures, the trunk is not
      const mesh = meshes.find((m) => !(m.material as THREE.Material).alphaTest);
      if (!mesh || i < 0) return null;
      mesh.getMatrixAt(i, dummy.matrix);
      return sliceOf(mesh.geometry, dummy.matrix, dummy.matrix.elements[13]! + height);
    },
    pick(raycaster) {
      const groups = [...planted.values()].flat();
      const hit = raycaster.intersectObjects([...drawn.values(), ...groups.map((g) => g.meshes)].flat(), false)[0];
      if (!hit) return null;
      const group = groups.find((g) => g.meshes.includes(hit.object as THREE.InstancedMesh));
      return group ? group.keys[hit.instanceId!]! : `${hit.object.name}:${hit.instanceId}`;
    },
    add(key, x, z, size, turn) {
      const name = key.split(':')[0]!;
      if (!manifest.scenery[name]) return; // deer and fish are drawn elsewhere
      const groups = planted.get(name) ?? [];
      planted.set(name, groups);
      let group = groups.find((g) => g.keys.length < GROUP || g.keys.includes(null));
      if (!group) groups.push((group = { meshes: [], keys: [] }));
      const free = group.keys.indexOf(null);
      const i = free < 0 ? group.keys.length : free;
      group.keys[i] = key;
      const { meshes, keys } = group;
      void partsOf(name).then((parts) => {
        if (keys[i] !== key) return; // gone again already
        parts.forEach(({ geometry, material, within }, k) => {
          let mesh = meshes[k];
          if (!mesh) {
            meshes[k] = mesh = new THREE.InstancedMesh(geometry, material, GROUP);
            mesh.count = 0;
            show(mesh, name);
          }
          for (let empty = mesh.count; empty < i; empty++) mesh.setMatrixAt(empty, nothing);
          mesh.count = Math.max(mesh.count, i + 1);
          place(mesh, i, name, { x, z, size, turn }, within);
          changed(mesh);
        });
      });
    },
    async example(name) {
      const group = new THREE.Group();
      for (const { geometry, material, within } of await partsOf(name)) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.applyMatrix4(within);
        group.add(mesh);
      }
      return group.children.length ? group : null;
    },
  };
}
