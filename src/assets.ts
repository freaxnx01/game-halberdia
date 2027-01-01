import { LAMPS, LIT } from './dusk';
import { ripples, waves } from './wind';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Clip } from './animation';
import { MARKETS } from './own/markets';
import { FACTORIES } from './own/factories';
import { STATIONS } from './own/stations';
import { AIRFIELDS } from './own/airfields';
import { GILDED } from './own/gilded';
import { FORTS } from './own/forts';
import { KEEPS } from './own/keeps';
import { SMITHIES } from './own/smithies';
import { BREWERIES } from './own/breweries';
import { SCHOOLS } from './own/schools';
import { TOWN_GATES } from './own/cities';
import { LIGHTHOUSES } from './own/lighthouses';
import { MILLS } from './own/mills';
import { chosenOf, TRAINING, USELESS, type Civ } from './sim/rules';
import { isDry, isSavanna } from './water';

export interface BuildingEntry { files: string[]; /** Models for the age of gunpowder */ later?: string[]; /** and for that of the revolutions */ modern?: string[]; /** and for that of industry */ steam?: string[]; scale: number; /** quarter turns to match the original's axes */ turns?: number }
export interface UnitEntry {
  file: string;
  scale: number;
  speed: number;
  /** Frame ranges, for models that bring ready-made frames. */
  clips?: Record<string, Clip>;
  /** Action -> animation name, for models with a skeleton. */
  animations?: Record<string, string>;
  /** Meshes of a skeletal model to show, and those painted in the team colour. */
  parts?: string[];
  teamParts?: string[];
}
export interface SceneryEntry { file: string; scale: number }
export interface Manifest {
  buildings: Record<string, Record<string, BuildingEntry>>;
  units: Record<string, Record<string, UnitEntry>>;
  scenery: Record<string, SceneryEntry>;
  terrain: Record<string, string>;
}

const loader = new GLTFLoader();
const cache = new Map<string, Promise<GLTF>>();
let base = './';

export async function loadManifest(folder: string): Promise<Manifest> {
  base = folder;
  const response = await fetch(`${base}manifest.json`);
  if (!response.ok || response.headers.get('content-type')?.includes('html')) {
    throw new Error('Modelle nicht gefunden (siehe README.md).');
  }
  const manifest: Manifest = await response.json();
  // the list only knows the first two peoples, all others are built here
  manifest.buildings.swiss ??= textured() ? swissBuildings() : { ...manifest.buildings.france };
  manifest.units.swiss ??= {};
  manifest.buildings.habsburg ??= textured() ? habsburgBuildings() : { ...manifest.buildings.france };
  manifest.units.habsburg ??= { cavalry: { file: 'own:cavalry_habsburg', scale: 0.4, speed: 0.8 } };
  manifest.buildings.scots ??= textured() ? scottishBuildings() : { ...manifest.buildings.france };
  manifest.units.scots ??= { cavalry: { file: 'own:cavalry_scots', scale: 0.38, speed: 0.9 } };
  manifest.buildings.poland ??= textured() ? polishBuildings() : { ...manifest.buildings.france };
  manifest.units.poland ??= { cavalry: { file: 'own:cavalry_poland', scale: 0.4, speed: 0.8 }, horsearcher: { file: 'own:horsearcher_poland', scale: 0.37, speed: 0.95 } };
  manifest.buildings.sweden ??= textured() ? swedishBuildings() : { ...manifest.buildings.france };
  manifest.units.sweden ??= { cavalry: { file: 'own:cavalry_sweden', scale: 0.4, speed: 0.8 } };
  manifest.buildings.hussites ??= textured() ? hussiteBuildings() : { ...manifest.buildings.france };
  manifest.units.hussites ??= {};
  manifest.buildings.ottomans ??= textured() ? ottomanBuildings() : { ...manifest.buildings.france };
  manifest.units.ottomans ??= { cavalry: { file: 'own:cavalry_ottomans', scale: 0.39, speed: 0.85 }, horsearcher: { file: 'own:horsearcher_ottomans', scale: 0.37, speed: 0.95 } };
  manifest.units.picts ??= { cavalry: { file: 'own:cavalry_picts', scale: 0.36, speed: 0.9 } };
  for (const civ of ['vikings', 'saxons', 'picts', 'irish'] as const) {
    manifest.buildings[civ] ??= textured() ? woodenBuildings(civ) : { ...manifest.buildings.france };
    manifest.units[civ] ??= {};
  }
  if (textured()) {
    for (const [civ, buildings] of Object.entries(manifest.buildings)) if (!USELESS[civ as Civ].includes('temple')) buildings.temple ??= { files: [`own:church_${civ}`], scale: 1 };
  }
  if (textured()) for (const [civ, manner] of [['england', 'georgian'], ['france', 'empire'], ['habsburg', 'theresian'], ['sweden', 'caroline'], ['swiss', 'bernese']] as const) {
    for (const [type, names] of Object.entries({ town_center: ['hall'], house: ['house', 'house_wide'], barracks: ['barracks'], stable: ['stable'], siege_workshop: ['workshop'] })) {
      const entry = manifest.buildings[civ]?.[type];
      if (entry) entry.modern = names.map((name) => `own:${name}_${manner}`);
    }
  }
  if (textured()) for (const [civ, style] of GILDED) {
    for (const [type, names] of Object.entries({ town_center: ['hall'], house: ['house', 'house_wide'], barracks: ['barracks'], stable: ['stable'], siege_workshop: ['workshop'] })) {
      const entry = manifest.buildings[civ]?.[type];
      if (entry) entry.steam = names.map((name) => `own:${name}_${style}`);
    }
  }
  for (const [civ, buildings] of Object.entries(manifest.buildings)) {
    const [early, later] = MARKETS[civ]!;
    buildings.market = { files: [`own:${early}`], scale: 1, ...(later && { later: [`own:${later}`] }) };
    const [light, lens] = LIGHTHOUSES[civ]!;
    buildings.lighthouse = { files: [`own:${light}`], scale: 1, ...(lens && { modern: [`own:${lens}`] }) };
    if (FACTORIES[civ]) buildings.factory = { files: [`own:${FACTORIES[civ]}`], scale: 1 };
    if (STATIONS[civ]) buildings.station = { files: [`own:${STATIONS[civ]}`], scale: 1 };
    if (AIRFIELDS[civ]) buildings.airfield = { files: [`own:${AIRFIELDS[civ]}`], scale: 1 };
    if (KEEPS[civ]) buildings.keep = { files: [`own:${KEEPS[civ]}`], scale: 1 };
    if (FORTS[civ]) buildings.fort = { files: [`own:${FORTS[civ]}`], scale: 1 };
    if (TOWN_GATES[civ as Civ]) buildings.postern = { files: ['own:postern'], scale: 1 };
    if (TOWN_GATES[civ as Civ]) buildings.towngate = { files: [`own:towngate_${civ}`], scale: 1 };
    for (const name of ['fountain', 'statue']) buildings[name] = { files: [`own:${name}_${civ}`], scale: 1 };
    buildings.lantern = { files: ['own:lantern'], scale: 1 };
    const [brewery, newer] = BREWERIES[civ]!;
    buildings.brewery = { files: [`own:${brewery}`], scale: 1, ...(newer && { modern: [`own:${newer}`] }) };
    buildings.smithy = { files: [`own:${SMITHIES[civ]!}`], scale: 1 };
    const [school, academy] = SCHOOLS[civ]!;
    buildings.school = { files: [`own:${school}`], scale: 1, ...(academy && { modern: [`own:${academy}`] }) };
    const { wind, water, modern } = MILLS[civ]!;
    buildings.mill = { files: [`own:${wind}`, `own:${water}`], scale: 1, ...(modern && { modern: [`own:${modern}`] }) };
  }
  for (const [civ, buildings] of Object.entries(manifest.buildings)) buildings.wonder = { files: [`own:wonder_${civ}`], scale: 1 };
  // food looks the same everywhere, only the textures of our own look are missing elsewhere
  manifest.scenery.berries = { file: textured() ? 'own:berries' : 'own:berries_plain', scale: 1 };
  manifest.scenery.mushroom = { file: 'own:mushroom', scale: 0.8 };
  if (isDry) {
    for (const name of Object.keys(manifest.scenery)) if (!['gold', 'stone', 'berries', 'mushroom'].includes(name)) delete manifest.scenery[name];
    for (const [name, scale] of (isSavanna ? [['acacia', 1.12], ['baobab', 1], ['bush', 1.35]] : [['palm', 1], ['acacia', 1], ['bush', 1]]) as [string, number][]) manifest.scenery[name] = { file: name === 'bush' ? 'own:tuft' : `own:${name}`, scale };
  }
  for (const buildings of Object.values(manifest.buildings)) Object.assign(buildings, { farm: { files: ['own:farm'], scale: 1 }, trench: { files: ['own:trench'], scale: 1 }, brazier: { files: ['own:brazier'], scale: 1 }, fireball: { files: ['own:fireball'], scale: 1 }, pit: { files: ['own:pit'], scale: 1 }, sap: { files: ['own:sap'], scale: 1 }, ...Object.fromEntries(['palisade', 'rampart', 'stakes', 'caltrops', 'wire', 'drawbridge'].map((type) => [type, { files: [`own:${type}`], scale: 1 }])), moat: { files: ['own:moat_shown'], scale: 1 }, wicket: { files: ['own:palisade_gate'], scale: 1 }, dock: { files: ['own:dock'], scale: 1 }, bridge: { files: ['own:bridge'], scale: 1 }, powder: { files: ['own:powder'], scale: 1 }, petard: { files: ['own:petard'], scale: 1 }, christmas_tree: { files: ['own:christmas_tree'], scale: 1 } });
  for (const buildings of Object.values(manifest.buildings)) {
    if (!buildings.wall) continue;
    // only our own look has a gate, the others borrow it
    const { files, scale, turns } = buildings.wall;
    const own = files.find((file) => file.includes('gate'));
    buildings.gate = own ? { files: [own], scale, turns } : { files: ['own:wall_gate'], scale: 1 };
  }
  for (const [civ, units] of Object.entries(manifest.units)) {
    units.hero ??= { file: `own:hero_${civ}`, scale: 0.4, speed: 0.8 };
    if ('marshal' in TRAINING[civ as Civ]) units.marshal ??= { file: `own:marshal_${civ}`, scale: 0.4, speed: 0.8 };
    if ('general' in TRAINING[civ as Civ]) units.general ??= { file: `own:general_${civ}`, scale: 0.4, speed: 0.8 };
    for (const kind of chosenOf(civ as Civ)) units[kind] ??= { file: `own:${kind}_${civ}`, scale: 0.4, speed: 0.8 };
    // the CC0 look has no riders for England and France
    for (const kind of Object.keys(TRAINING[civ as Civ])) if (kind !== 'cavalry') units[kind] ??= { file: `own:${kind}_${civ}`, scale: 0.36, speed: 0.6 };
  }
  return manifest;
}

/** Houses after those of the Engadine and the wooden ones of the Alps; brick and tiles in the towns of the later age. */
function swissBuildings(): Record<string, BuildingEntry> {
  const entry = (files: string[], later?: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1, ...(later && { later: later.map((f) => `own:${f}`) }) });
  return {
    town_center: entry(['hall_engadin'], ['hall_engadin_rich']),
    house: entry(['engadin', 'logs', 'engadin_wide'], ['engadin_rich', 'engadin_wide_rich']),
    settlement: entry(['camp', 'camp_stores']),
    barracks: entry(['barracks_alp'], ['barracks_town']),
    siege_workshop: entry(['workshop_alp']),
    tower: entry(['tower_letzi']),
    wall: entry(['wall_straight', 'wall_connector', 'wall_gate']),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry([name])])),
  };
}

/** A castle with its keep, houses under steep tiled roofs. */
function habsburgBuildings(): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  return {
    town_center: entry('castle_habsburg'),
    house: entry('aargau', 'aargau_wide'),
    settlement: entry('camp', 'camp_stores'),
    barracks: entry('barracks_town'),
    stable: entry('stable_town'),
    siege_workshop: entry('workshop_town'),
    tower: entry('tower_tile'),
    wall: entry('wall_straight', 'wall_connector', 'wall_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry(name)])),
  };
}

/** Manors with a porch, and brick for everything that has to be strong. */
function polishBuildings(): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  return {
    town_center: entry('wawel'),
    house: entry('dworek', 'dworek_wide'),
    settlement: entry('camp', 'camp_stores'),
    barracks: entry('barracks_brick'),
    stable: entry('stable_brick'),
    siege_workshop: entry('workshop_brick'),
    tower: entry('tower_polish'),
    wall: entry('wall_straight', 'wall_connector', 'wall_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry(name)])),
  };
}

/** Red boards and white corners. */
function swedishBuildings(): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  return {
    town_center: entry('herrgard'),
    house: entry('stuga', 'stuga_tile', 'stuga_wide'),
    settlement: entry('camp', 'camp_stores'),
    barracks: entry('barracks_swedish'),
    stable: entry('stable_swedish'),
    siege_workshop: entry('workshop_swedish'),
    tower: entry('tower_swedish'),
    wall: entry('wall_straight', 'wall_connector', 'wall_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry(name)])),
  };
}

/** Log houses under high roofs of shingles, and the town on its hill. */
function hussiteBuildings(): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  return {
    town_center: entry('tabor'),
    house: entry('roubenka', 'roubenka_wide'),
    settlement: entry('camp', 'camp_stores'),
    barracks: entry('barracks_hussite'),
    siege_workshop: entry('workshop_hussite'),
    tower: entry('tower_hussite'),
    wall: entry('wall_straight', 'wall_connector', 'wall_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry(name)])),
  };
}

/** Houses with bay rooms below flat roofs of tiles, and a palace with domes. */
function ottomanBuildings(): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  return {
    town_center: entry('seraglio'),
    house: entry('konak', 'konak_wide'),
    settlement: entry('camp', 'camp_stores'),
    barracks: entry('barracks_ottoman'),
    stable: entry('stable_ottoman'),
    siege_workshop: entry('workshop_ottoman'),
    tower: entry('tower_ottoman'),
    wall: entry('wall_straight', 'wall_connector', 'wall_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry(name)])),
  };
}

/** Low houses of field stones, crow steps on the gables, and a tower house for the lord. */
function scottishBuildings(): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  return {
    town_center: { ...entry('tower_house'), later: ['own:tower_house_rich'] },
    house: { ...entry('croft', 'croft_wide', 'croft'), later: ['own:burgh', 'own:burgh_wide'] },
    settlement: entry('camp', 'camp_stores'),
    barracks: entry('barracks_scots'),
    stable: entry('stable_scots'),
    siege_workshop: entry('workshop_scots'),
    tower: entry('tower_peel'),
    wall: entry('wall_straight', 'wall_connector', 'wall_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((name) => [name, entry(name)])),
  };
}

/** Halls, palisades and watchtowers. There is no later age. */
function woodenBuildings(civ: 'vikings' | 'saxons' | 'picts' | 'irish'): Record<string, BuildingEntry> {
  const entry = (...files: string[]): BuildingEntry => ({ files: files.map((f) => `own:${f}`), scale: 1 });
  const norse = civ === 'vikings';
  const name = { vikings: 'norse', saxons: 'saxon', picts: 'pict', irish: 'irish' }[civ];
  return {
    town_center: entry(`hall_${name}`),
    house: norse ? entry('norse', 'norse_turf', 'norse_thatch') : civ === 'picts' ? entry('pict', 'pict_pair', 'pict_stone') : civ === 'irish' ? entry('rath', 'rath_wide') : entry('saxon', 'saxon_wide'),
    ...(civ === 'picts' ? { stable: entry('stable_pict') } : {}),
    settlement: entry('camp', 'camp_stores'),
    barracks: entry(`barracks_${name}`),
    siege_workshop: entry(civ === 'irish' ? 'workshop_saxon' : `workshop_${name}`),
    tower: entry(`tower_${name}`),
    wall: entry('palisade_straight', 'palisade_connector', 'palisade_gate'),
    ...Object.fromEntries(['well', 'haystack', 'woodpile', 'fence', 'trough'].map((thing) => [thing, entry(thing)])),
  };
}

/** Does this look come with the textures of our own models? */
export const textured = () => base.endsWith('/own/');

export function loadModel(file: string): Promise<GLTF> {
  let pending = cache.get(file);
  if (!pending) {
    pending = loader.loadAsync(base + file);
    cache.set(file, pending);
  }
  return pending;
}

/** A texture file, or a plain colour written as #rrggbb. */
export async function loadTexture(file: string): Promise<THREE.Texture> {
  const texture = file.startsWith('#')
    ? new THREE.DataTexture(new Uint8Array([1, 3, 5].map((i) => parseInt(file.slice(i, i + 2), 16)).concat(255)), 1, 1)
    : await new THREE.TextureLoader().loadAsync(base + file);
  texture.needsUpdate = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

const windows: { material: THREE.MeshLambertMaterial; colour: THREE.Color }[] = [];
/** How bright it is behind the windows, 0 to 1. */
export function lightWindows(strength: number): void {
  LAMPS.value = strength;
  for (const { material, colour } of windows) material.emissive.copy(colour).multiplyScalar(strength);
}

/** Lambert version of a glTF material, with the team colour applied the way the original does. `house`: its lamps are lit when their turn comes. */
export function teamMaterial(source: THREE.Material, team: THREE.Color, house = false, banner?: THREE.Texture): THREE.MeshLambertMaterial {
  const from = source as THREE.MeshStandardMaterial;
  const material = new THREE.MeshLambertMaterial({
    map: from.map, color: from.color, side: from.side, shadowSide: from.shadowSide, alphaTest: from.alphaTest,
    vertexColors: from.vertexColors,
  });
  if (from.userData.glows) {
    material.emissive.copy(from.emissive).multiplyScalar(from.emissiveIntensity);
    if (house) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uLamps = LAMPS;
        shader.vertexShader = 'uniform float uLamps;\nvarying float vLit;\nvarying vec3 vPane;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>${LIT.vertex}${LIT.pane}`);
        shader.fragmentShader = 'varying float vLit;\nvarying vec3 vPane;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n        totalEmissiveRadiance *= vLit;${LIT.candles}`);
      };
      material.customProgramCacheKey = () => 'lamps';
    } else windows.push({ material, colour: material.emissive.clone() });
  }
  const mode = from.userData.playerColour as 'tint' | 'mask' | 'solid' | 'banner' | 'ensign' | undefined;
  if (from.userData.ripples) ripples(material);
  if (mode === 'banner') {
    waves(material);
    if (banner) material.map = banner;
    else material.color.copy(team);
  }
  if (mode === 'ensign' && banner) material.map = banner;
  if (mode === 'tint' || mode === 'solid') material.color.copy(team);
  if (mode === 'solid') material.map = null;
  if (mode === 'mask') {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTeam = { value: team };
      shader.fragmentShader = 'uniform vec3 uTeam;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor = vec4(mix(uTeam, diffuseColor.rgb, sampledDiffuseColor.a), 1.0);`,
      );
    };
    material.customProgramCacheKey = () => 'team-mask';
  }
  return material;
}
