import * as THREE from 'three';
import { loadTexture, textured } from '../assets';
import { isDry, isSavanna } from '../water';
import { isDark, isWinter } from '../season';
import { Builder, type Surface } from './builder';
import { OWN_MODELS } from './models';
import { MILL_MODELS, MILL_PARTS } from './mills';
import { MARKET_MODELS } from './markets';
import { FACTORY_MODELS } from './factories';
import { STATION_MODELS } from './stations';
import { AIRFIELD_MODELS } from './airfields';
import { GILDED_MODELS } from './gilded';
import { FORT_MODELS } from './forts';
import { KEEP_MODELS } from './keeps';
import { BARRIER_MODELS } from './barriers';
import { BREWERY_MODELS } from './breweries';
import { SMITHY_MODELS } from './smithies';
import { CAMP_MODELS } from './camps';
import { SCHOOL_MODELS } from './schools';
import { LIGHTHOUSE_MODELS } from './lighthouses';
import { CITY_MODELS, FIGURES, type Standing } from './cities';
import { bakeFigure } from './bakeFigure';
import { WONDER_MODELS } from './wonders';

const materials = new Map<Surface, Promise<THREE.Material>>();

/** Colour, and the texture with its brightening where there is one. */
const PLAIN: Partial<Record<Surface, { colour: number; file?: string; tint?: [number, number, number] }>> = {
  earth: { colour: 0x6e5236, file: 'dirt.jpg', tint: [0.72, 0.58, 0.46] },
  pitch: { colour: 0x15110e },
  ember: { colour: 0xff5a12 },
  crop: { colour: 0xd9b44a, file: 'thatch.jpg', tint: [1.5, 1.25, 0.62] },
  turf: { colour: 0x6f8a45, file: 'thatch.jpg', tint: [0.62, 0.92, 0.42] },
  green: { colour: 0x4f7d33 },
  berry: { colour: 0xb3202c },
  // the red sandstone along the upper Rhine
  redstone: { colour: 0xb4583e, file: 'ashlar.jpg', tint: [1.0, 0.43, 0.3] },
  ochre: { colour: 0xe3b95c, file: 'plaster.jpg', tint: [1.05, 0.74, 0.3] },
  // the red of the copper mines of Falun, on boards
  falu: { colour: 0x8f3022, file: 'planks.jpg', tint: [1.0, 0.27, 0.19] },
  // old copper
  verdigris: { colour: 0x5f9c86, file: 'slate.jpg', tint: [0.95, 1.6, 1.3] },
  // hard grey sandstone with lichen
  sarsen: { colour: 0x8d8e86, file: 'plaster.jpg', tint: [0.52, 0.53, 0.5] },
  cloth: { colour: 0xe9dfc6 },
  stream: { colour: 0x4f8494 },
  pool: { colour: 0x3f6560 },
  cap: { colour: 0x8a5530 },
  steel: { colour: 0x6f787e },
  stem: { colour: 0xe6d9bd },
  fir: { colour: isWinter ? 0x2b4a35 : 0x2c5a34 },
  snow: { colour: 0xdfe6ee },
  straw: { colour: 0xe0c078 },
  carrot: { colour: 0xe8741e },
  bronze: { colour: 0xb98a45 },
};

const BARE: Partial<Record<Surface, number>> = { stone: 0x9aa3ae, planks: 0x9c6b3f, timber: 0x6b4526 };

async function createMaterial(surface: Surface): Promise<THREE.Material> {
  if (surface === 'banner') {
    const cloth = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    Object.assign(cloth.userData, { playerColour: 'banner', noSnow: true });
    return cloth;
  }
  // windows are lit from within once it gets dark
  if (isDark && (surface === 'dark' || surface === 'ember')) {
    const lit = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: surface === 'dark' ? 0xffb84a : 0xff5a12, emissiveIntensity: 1.15 });
    Object.assign(lit.userData, { noSnow: true, glows: true });
    return lit;
  }
  if (surface === 'dark') return new THREE.MeshLambertMaterial({ color: 0x14100c, vertexColors: true });
  const plain = PLAIN[surface];
  if (plain) {
    if (!plain.file || !textured()) {
      const bare = new THREE.MeshLambertMaterial({ color: plain.colour, vertexColors: true });
      bare.userData.noSnow = ['pitch', 'ember', 'berry', 'straw', 'carrot', 'fir', 'snow', 'cloth', 'stream', 'pool'].includes(surface);
      bare.userData.ripples = surface === 'pool';
      if (surface === 'fir' || surface === 'snow') bare.shadowSide = THREE.DoubleSide; // branches are open, not solid
      return bare;
    }
    const material = new THREE.MeshLambertMaterial({ map: await loadTexture(plain.file), vertexColors: true });
    material.color.setRGB(...plain.tint!);
    return material;
  }
  if (!textured()) {
    // borrowed by a look without our textures
    const bare = new THREE.MeshLambertMaterial({ color: BARE[surface] ?? 0x9a9a9a, vertexColors: true });
    if (surface === 'team') bare.userData.playerColour = 'solid';
    return bare;
  }
  const file = surface === 'leaves' ? 'leaves.png' : `${({ team: 'planks', ore: 'stone' } as Record<string, string>)[surface] ?? surface}.jpg`;
  const material = new THREE.MeshLambertMaterial({ map: await loadTexture(file), vertexColors: true });
  if (surface === 'ore') material.color.setRGB(3.4, 2.1, 0.35); // the grey stone picture turned golden
  if (surface === 'team') material.userData.playerColour = 'solid';
  if (surface === 'leaves' && isDry) material.color.setRGB(...(isSavanna ? [1.5, 0.98, 0.62] : [1.25, 1.05, 0.75]) as [number, number, number]); // dusty
  if (surface === 'leaves' && isWinter) material.color.setRGB(0.62, 0.58, 0.5); // tired leaves under the snow
  if (surface === 'leaves') Object.assign(material, { alphaTest: 0.4, side: THREE.DoubleSide });
  return material;
}

export async function buildOwnModel(name: string): Promise<THREE.Group> {
  const draw = OWN_MODELS[name] ?? WONDER_MODELS[name] ?? MILL_MODELS[name] ?? MARKET_MODELS[name] ?? LIGHTHOUSE_MODELS[name] ?? SCHOOL_MODELS[name] ?? BREWERY_MODELS[name] ?? SMITHY_MODELS[name] ?? CAMP_MODELS[name] ?? FORT_MODELS[name] ?? KEEP_MODELS[name] ?? BARRIER_MODELS[name] ?? FACTORY_MODELS[name] ?? STATION_MODELS[name] ?? AIRFIELD_MODELS[name] ?? GILDED_MODELS[name] ?? CITY_MODELS[name] ?? MILL_PARTS[name];
  if (!draw) throw new Error(`Eigenes Modell ${name} fehlt`);
  const builder = new Builder([...name].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7));
  draw(builder);
  const ready = new Map<Surface, THREE.Material>();
  await Promise.all([...builder.buffers.keys()].map(async (surface) => {
    if (!materials.has(surface)) materials.set(surface, createMaterial(surface));
    ready.set(surface, await materials.get(surface)!);
  }));
  const model = builder.build((surface) => ready.get(surface)!);
  if (FIGURES[name]) model.add(await standing(FIGURES[name]));
  return model;
}

/** Old bronze. */
let bronze: THREE.MeshLambertMaterial | null = null;
/** One of the soldiers as he stands, and never moves. */
async function standing({ figure, y, scale, painted, turn }: Standing): Promise<THREE.Group> {
  const map = await loadTexture(textured() ? 'figure.png' : '#f0f0f0');
  const group = new THREE.Group();
  for (const part of bakeFigure(figure, true).parts) {
    if (!part.lods[0]!.length) continue;
    const count = part.colour.length / 3;
    const [places, normals] = [new Float32Array(count * 3), new Float32Array(count * 3)];
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) [places[i * 3 + k], normals[i * 3 + k]] = [part.positions[i * 4 + k]!, part.normals[i * 4 + k]! / 127];
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.BufferAttribute(places, 3));
    shape.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    shape.setAttribute('uv', new THREE.BufferAttribute(part.uv, 2));
    shape.setAttribute('color', new THREE.BufferAttribute(part.colour, 3));
    shape.setIndex(new THREE.BufferAttribute(part.lods[0]!, 1));
    let material = (bronze ??= new THREE.MeshLambertMaterial({ color: 0x5d8a76 }));
    if (painted) {
      material = new THREE.MeshLambertMaterial({ map, vertexColors: true });
      if (part.team) material.userData.playerColour = 'tint';
    }
    group.add(new THREE.Mesh(shape, material));
  }
  if (painted) {
    // the banner of the town hangs from what he holds up
    const [body] = group.children as THREE.Mesh[];
    const at = body!.geometry.getAttribute('position');
    let top = 0;
    for (let i = 0; i < at.count; i++) if (at.getY(i) > at.getY(top)) top = i;
    const cloth = new Builder(3);
    const [x, y1, z] = [at.getX(top), at.getY(top) + 0.5, at.getZ(top)];
    cloth.beam('timber', [x, y1 - 0.55, z], [x, y1 + 0.06, z], 0.035);
    const wave = (k: number) => Math.sin(k * 5) * 0.05;
    for (let i = 0; i < 6; i++) for (const [low, high] of [[0, 0.5], [0.5, 1]] as const) {
      // two tails at the end
      const edge = (k: number, h: number) => y1 - 0.5 + 0.5 * (k <= 0.6 || h !== 0.5 ? h : 0.5 + (low ? 1 : -1) * (k - 0.6) * 0.8);
      const [k0, k1] = [i / 6, (i + 1) / 6];
      const p = (k: number, h: number): [number, number, number] => [x + 0.02 + k * 0.8, edge(k, h), z + wave(k)];
      cloth.quad('team', [p(k0, low), p(k1, low), p(k1, high), p(k0, high)], { shade: 1.1 });
      cloth.quad('team', [p(k1, low), p(k0, low), p(k0, high), p(k1, high)], { shade: 1.1 });
    }
    const [team, timber] = await Promise.all((['team', 'timber'] as const).map((s) => { if (!materials.has(s)) materials.set(s, createMaterial(s)); return materials.get(s)!; }));
    group.add(cloth.build((s) => (s === 'team' ? team! : timber!)));
  }
  group.scale.setScalar(scale);
  group.position.y = y;
  group.rotation.y = turn;
  return group;
}
