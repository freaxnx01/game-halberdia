import { stonehenge } from './stonehenge';
import { archLine, archway } from './arches';
import * as THREE from 'three';
import { reachAt, TREE, TRIMMINGS } from '../xmas';
import { isWinter } from '../season';
import { Builder, type Surface } from './builder';
import {
  archedDoor, bands, chimney, doorAt, dormer, funnelWindow, oriel, roofStones, eachWall, flag, gableBoards, gabledVolume, pyramidRoof, quoins, steppedGables, stoneWindow, timberFrame, windowAt, type HouseShape,
} from './parts';
import { CAROLINE, cityHall, EMPIRE, BERNESE, THERESIAN, foundry, GEORGIAN, mews, regiment, townHouse } from './modern';

/** Our own designs, after typical medieval buildings, not after models of another game. */
export const OWN_MODELS: Record<string, (b: Builder) => void> = {
  cottage: (b) => cottage(b, 0.95, 0.68, 'thatch'),
  cottage_wide: (b) => cottage(b, 1.15, 0.7, 'thatch'),
  cottage_slate: (b) => cottage(b, 1.0, 0.7, 'slate'),
  longhouse,
  townhouse: (b) => townhouse(b, 0.8, 0.74),
  townhouse_wide: (b) => townhouse(b, 1.0, 0.76),
  barn,
  barracks_shingle: (b) => barracks(b, 'shingle'),
  barracks_slate: (b) => barracks(b, 'slate'),
  stable_thatch: (b) => stable(b, 'thatch'),
  stable_slate: (b) => stable(b, 'slate'),
  hall_thatch: (b) => hall(b, 'thatch'),
  hall_slate: (b) => hall(b, 'slate'),
  // the age of gunpowder: brick and tiles in England, light stone and slate in France
  house_brick: (b) => brickHouse(b, 0.95, 0.72),
  house_wide_brick: (b) => brickHouse(b, 1.15, 0.72),
  house_ashlar: (b) => stoneHouse(b, 0.86, 0.74),
  house_wide_ashlar: (b) => stoneHouse(b, 1.1, 0.76),
  barn_brick: (b) => barn(b, BRICK),
  barn_ashlar: (b) => barn(b, ASHLAR),
  barracks_brick: (b) => barracks(b, 'tile', BRICK),
  barracks_ashlar: (b) => barracks(b, 'slate', ASHLAR),
  stable_brick: (b) => stable(b, 'tile', BRICK),
  stable_ashlar: (b) => stable(b, 'slate', ASHLAR),
  hall_brick: (b) => hall(b, 'tile', BRICK),
  hall_ashlar: (b) => hall(b, 'slate', ASHLAR),
  workshop_brick: (b) => workshop(b, BRICK),
  workshop_ashlar: (b) => workshop(b, ASHLAR),
  // the age of revolutions
  house_georgian: (b) => townHouse(b, 0.95, 0.72, GEORGIAN),
  house_wide_georgian: (b) => townHouse(b, 1.2, 0.74, GEORGIAN),
  house_empire: (b) => townHouse(b, 0.92, 0.74, EMPIRE),
  house_theresian: (b) => townHouse(b, 0.92, 0.74, THERESIAN),
  house_wide_empire: (b) => townHouse(b, 1.18, 0.76, EMPIRE),
  house_wide_theresian: (b) => townHouse(b, 1.18, 0.76, THERESIAN),
  hall_georgian: (b) => cityHall(b, GEORGIAN),
  hall_empire: (b) => cityHall(b, EMPIRE),
  hall_theresian: (b) => cityHall(b, THERESIAN),
  barracks_georgian: (b) => regiment(b, GEORGIAN),
  barracks_empire: (b) => regiment(b, EMPIRE),
  barracks_theresian: (b) => regiment(b, THERESIAN),
  stable_georgian: (b) => mews(b, GEORGIAN),
  stable_empire: (b) => mews(b, EMPIRE),
  stable_theresian: (b) => mews(b, THERESIAN),
  workshop_georgian: (b) => foundry(b, GEORGIAN),
  workshop_empire: (b) => foundry(b, EMPIRE),
  workshop_theresian: (b) => foundry(b, THERESIAN),
  house_bernese: (b) => townHouse(b, 0.92, 0.74, BERNESE),
  house_wide_bernese: (b) => townHouse(b, 1.18, 0.76, BERNESE),
  hall_bernese: (b) => cityHall(b, BERNESE),
  barracks_bernese: (b) => regiment(b, BERNESE),
  stable_bernese: (b) => mews(b, BERNESE),
  workshop_bernese: (b) => foundry(b, BERNESE),
  house_caroline: (b) => townHouse(b, 0.95, 0.72, CAROLINE),
  house_wide_caroline: (b) => townHouse(b, 1.2, 0.74, CAROLINE),
  hall_caroline: (b) => cityHall(b, CAROLINE),
  barracks_caroline: (b) => regiment(b, CAROLINE),
  stable_caroline: (b) => mews(b, CAROLINE),
  workshop_caroline: (b) => foundry(b, CAROLINE),
  // Sweden: red boards, white corners, turf on the roofs
  stuga: (b) => stuga(b, 0.98, 0.7, 'turf'),
  stuga_wide: (b) => stuga(b, 1.28, 0.72, 'turf'),
  stuga_tile: (b) => stuga(b, 1.06, 0.72, 'shingle'),
  herrgard: manorHouse,
  tower_swedish: kastal,
  barn_swedish: (b) => barn(b, { ...FALU, cover: 'turf' }),
  barracks_swedish: (b) => barracks(b, 'shingle', FALU),
  stable_swedish: (b) => stable(b, 'shingle', FALU),
  workshop_swedish: (b) => workshop(b, FALU),
  church_sweden: (b) => church(b, { cover: 'shingle', walls: 'plaster', top: 'spire' }),
  // the Swiss: plastered stone houses of the Engadine and log houses, brick and stepped gables in the towns of the later age
  engadin: (b) => engadin(b, 0.98, 1.0),
  engadin_wide: (b) => engadin(b, 1.16, 1.02),
  engadin_rich: (b) => engadin(b, 0.98, 1.0, true),
  engadin_wide_rich: (b) => engadin(b, 1.16, 1.02, true),
  logs,
  hall_engadin: (b) => engadinHall(b),
  hall_engadin_rich: (b) => engadinHall(b, true),
  barn_alp: (b) => barn(b, undefined, 'shingle'),
  barn_alp_tile: (b) => barn(b, TOWN),
  barracks_alp: (b) => barracks(b, 'shingle', ALP),
  barracks_town: (b) => barracks(b, 'tile', TOWN),
  workshop_alp: (b) => workshop(b, ALP),
  aargau: (b) => tiledHouse(b, 0.92, 0.76),
  aargau_wide: (b) => tiledHouse(b, 1.16, 0.78),
  castle_habsburg: castle,
  croft: (b) => croft(b, 1.12, 0.66),
  croft_wide: (b) => croft(b, 1.34, 0.68),
  burgh: (b) => burghHouse(b, 0.84, 0.76),
  burgh_wide: (b) => burghHouse(b, 1.06, 0.78),
  tower_house: (b) => towerHouse(b),
  tower_house_rich: (b) => towerHouse(b, true),
  tower_peel: peelTower,
  barn_scots: (b) => barn(b, { ...HARLED, cover: 'thatch' }),
  barracks_scots: (b) => barracks(b, 'slate', HARLED),
  stable_scots: (b) => stable(b, 'slate', HARLED),
  workshop_scots: (b) => workshop(b, HARLED),
  dworek: (b) => manor(b, 1.02, 0.7),
  dworek_wide: (b) => manor(b, 1.28, 0.74),
  wawel,
  tower_polish: barbican,
  barn_polish: (b) => barn(b, { ...LOGS, cover: 'thatch' }),
  roubenka: (b) => logHouse(b, 1.02, 0.74),
  roubenka_wide: (b) => logHouse(b, 1.3, 0.76),
  tabor,
  tower_hussite: hussiteTower,
  barn_hussite: (b) => barn(b, LOGS),
  barracks_hussite: (b) => barracks(b, 'shingle', LOGS),
  workshop_hussite: (b) => workshop(b, LOGS),
  konak: (b) => konak(b, 0.92, 0.78),
  konak_wide: (b) => konak(b, 1.16, 0.8),
  seraglio,
  church_england: (b) => church(b, { cover: 'slate', walls: 'stone', top: 'battlements' }),
  church_france: (b) => church(b, { cover: 'slate', walls: 'ashlar', top: 'spire' }),
  church_swiss: (b) => church(b, { cover: 'shingle', walls: 'plaster', top: 'spire' }),
  church_habsburg: (b) => church(b, { cover: 'tile', walls: 'plaster', top: 'saddle' }),
  church_scots: (b) => church(b, { cover: 'slate', walls: 'stone', top: 'saddle' }),
  church_poland: (b) => church(b, { cover: 'tile', walls: 'brick', top: 'spire' }),
  church_hussites: (b) => church(b, { cover: 'shingle', walls: 'plaster', top: 'belfry' }),
  church_ottomans: mosque,
  tower_ottoman: ottomanTower,
  barn_ottoman: (b) => barn(b, OTTOMAN),
  barracks_ottoman: (b) => barracks(b, 'tile', OTTOMAN),
  stable_ottoman: (b) => stable(b, 'tile', OTTOMAN),
  workshop_ottoman: (b) => workshop(b, OTTOMAN),
  stable_town: (b) => stable(b, 'tile', TOWN),
  workshop_town: (b) => workshop(b, TOWN),
  tower_tile: (b) => tower(b, 'tile'),
  tower_letzi: letzi,
  tower_shingle: (b) => tower(b, 'shingle'),
  tower_slate: (b) => tower(b, 'slate'),
  wall_straight: wallStraight,
  wall_connector: wallConnector,
  wall_gate: wallGate,
  // vikings and saxons: everything of wood, thatch and turf
  norse: (b) => norseHouse(b, 1.25, 0.72, 'shingle'),
  norse_turf: (b) => norseHouse(b, 1.15, 0.74, 'turf'),
  norse_thatch: (b) => norseHouse(b, 1.3, 0.7, 'thatch'),
  hall_norse: (b) => woodenHall(b, true),
  barracks_norse: (b) => barracks(b, 'shingle', WOODEN),
  workshop_norse: (b) => workshop(b, { ...WOODEN, cover: 'shingle' }),
  saxon: (b) => saxonHouse(b, 1.05, 0.72),
  saxon_wide: (b) => saxonHouse(b, 1.3, 0.72),
  hall_saxon: (b) => woodenHall(b, false),
  barracks_saxon: (b) => barracks(b, 'thatch', WOODEN),
  workshop_saxon: (b) => workshop(b, { ...WOODEN, cover: 'thatch' }),
  tower_norse: (b) => watchtower(b, 'shingle'),
  tower_saxon: (b) => watchtower(b, 'thatch'),
  pict: (b) => { b.at(0, 0, -0.08, 0, () => roundHouse(b, 0.5)); },
  pict_pair: (b) => {
    b.at(-0.2, 0, -0.1, 0, () => roundHouse(b, 0.44));
    b.at(0.42, 0, 0.16, 0.5, () => roundHouse(b, 0.27));
  },
  pict_stone: (b) => {
    b.at(-0.12, 0, -0.1, -0.2, () => roundHouse(b, 0.47));
    b.at(0.5, 0, 0.32, 0.25, () => symbolStone(b, 0.5));
  },
  hall_pict: kingsFort,
  barracks_pict: (b) => barracks(b, 'turf', WOODEN),
  stable_pict: (b) => stable(b, 'turf'),
  workshop_pict: (b) => workshop(b, { ...WOODEN, cover: 'turf' }),
  tower_pict: broch,
  rath: (b) => rath(b, false),
  rath_wide: (b) => rath(b, true),
  hall_irish: cashel,
  barracks_irish: (b) => barracks(b, 'thatch', { ground: 'stone', walls: 'plaster', timbered: false, stepped: false }),
  tower_irish: roundTower,
  palisade_straight: palisade,
  palisade_connector: palisadePost,
  palisade_gate: palisadeGate,
  portcullis,
  well,
  haystack,
  trough: waterTrough,
  woodpile,
  fence,
  christmas_tree: christmasTree,
  brazier,
  snowman,
  stonehenge,
  flowers,
  // in winter broad-leaved trees are bare, and only firs stay green
  tree_round: (b) => (isWinter ? bareTree(b, 0.55, [0.5, 0.42]) : tree(b, 0.55, [0.5, 0.42], 6)),
  tree_tall: (b) => (isWinter ? fir(b, 1.75, 0.46) : tree(b, 0.62, [0.38, 0.62], 7)),
  tree_wide: (b) => (isWinter ? bareTree(b, 0.5, [0.66, 0.4]) : tree(b, 0.5, [0.66, 0.4], 8)),
  bush: (b) => (isWinter ? bareBush(b) : crown(b, 0.14, [0.24, 0.17], 2)),
  palm: (b) => palm(b, 1.25),
  acacia,
  baobab,
  tuft,
  berries: (b) => {
    crown(b, 0.17, [0.27, 0.19], 3);
    berries(b, 0.17, 0.27, 0.2);
  },
  berries_plain: (b) => {
    for (const [x, y, z, r] of [[0, 0.17, 0, 0.2], [0.15, 0.12, 0.06, 0.14], [-0.13, 0.12, 0.09, 0.15], [0.02, 0.11, -0.16, 0.14]] as const) {
      ball(b, 'green', [x, y, z], r, 1);
    }
    berries(b, 0.15, 0.24, 0.18);
  },
  mushroom: (b) => {
    for (const [x, z, high, wide, lean] of [[0, 0, 0.2, 0.125, 0.1], [0.16, 0.08, 0.13, 0.09, -0.25], [-0.13, 0.12, 0.15, 0.095, 0.3], [0.03, 0.2, 0.09, 0.06, 0.1], [-0.08, -0.15, 0.11, 0.075, -0.15]] as const) mushroom(b, x, z, high, wide, lean);
  },
  farm,
  trench: (b) => trench(b, true),
  trench_empty: (b) => trench(b, false),
  trench_rim: trenchRim,
  sap,
  pit: (b) => pit(b, true),
  pit_open: (b) => pit(b, false),
  fireball,
  powder,
  petard,
  dock,
  bridge,
  bridge_broken: (b) => bridge(b, true),
  stone: (b) => rocks(b, 7, 'stone'),
  gold: (b) => {
    rocks(b, 6, 'stone');
    rocks(b, 13, 'ore', 0.6, 0.06);
  },
};

/** What a side builds with. Without timber the walls get corner stones. */
interface Style { cover: Surface; ground: Surface; walls: Surface; timbered: boolean; stepped: boolean }
const TIMBERED: Omit<Style, 'cover'> = { ground: 'stone', walls: 'plaster', timbered: true, stepped: false };
const BRICK: Style = { cover: 'tile', ground: 'brick', walls: 'brick', timbered: false, stepped: true };
const ASHLAR: Style = { cover: 'slate', ground: 'ashlar', walls: 'ashlar', timbered: false, stepped: false };
const ALP: Style = { cover: 'shingle', ground: 'stone', walls: 'plaster', timbered: false, stepped: false };
const TOWN: Style = { cover: 'tile', ground: 'ashlar', walls: 'plaster', timbered: false, stepped: true };

/** Rough stone and crow steps on the gables, as in Scotland. */
const HARLED: Style = { cover: 'slate', ground: 'stone', walls: 'stone', timbered: false, stepped: true };

/** Field stones below, logs above, shingles. */
const LOGS: Style = { cover: 'shingle', ground: 'stone', walls: 'planks', timbered: false, stepped: false };

const FALU: Style = { cover: 'shingle', ground: 'stone', walls: 'falu', timbered: false, stepped: false };

/** Light stone below, plaster and wood above, red tiles. */
const OTTOMAN: Style = { cover: 'tile', ground: 'ashlar', walls: 'plaster', timbered: true, stepped: false };

const WOODEN: Omit<Style, 'cover'> = { ground: 'planks', walls: 'planks', timbered: false, stepped: false };

/** A painted round shield hung on a wall that looks to +z. */
function hungShield(b: Builder, x: number, y: number, z: number, r: number, own: boolean): void {
  const sides = 12;
  const at = (i: number, k: number, out: number): [number, number, number] => [x + Math.cos((i * 2 * Math.PI) / sides) * r * k, y + Math.sin((i * 2 * Math.PI) / sides) * r * k, z + out];
  for (let i = 0; i < sides; i++) {
    b.quad('timber', [at(i, 1, 0.012), at(i + 1, 1, 0.012), at(i + 1, 0.86, 0.016), at(i, 0.86, 0.016)]);
    const quarter = Math.floor((i * 4) / sides) % 2 === 0;
    b.quad(quarter === own ? 'team' : 'crop', [at(i, 0.86, 0.014), at(i + 1, 0.86, 0.014), at(i + 1, 0.25, 0.02), at(i, 0.25, 0.02)], { shade: 1.1 });
    b.triangle('bronze', [at(i, 0.27, 0.02), at(i + 1, 0.27, 0.02), at(0, 0, 0.045)]);
  }
}

/** Barge boards that cross above the ridge; the roof runs along x. */
export function crossedGables(b: Builder, { length, depth, wall, roof, base = 0 }: HouseShape, over: number, beast = false): void {
  for (const end of [-1, 1]) {
    const x = end * (length / 2 + over);
    const [eaves, ridge] = [base + wall, base + wall + roof];
    const lean = depth / 2 / roof;
    for (const side of [-1, 1]) {
      const up = beast ? 0.24 : 0.15;
      b.beam('timber', [x, eaves - 0.08, side * (depth / 2 + 0.08 * lean)], [x, ridge + up, -side * up * lean], 0.05, 1.35);
      if (beast) b.beam('team', [x, ridge + up - 0.01, -side * up * lean], [x + end * 0.02, ridge + up + 0.06, -side * (up * lean + 0.12)], 0.05, 1.2);
    }
  }
}

/** Stone below, timber frame above, and a steep roof of red tiles. */
function tiledHouse(b: Builder, length: number, depth: number): void {
  b.box('ashlar', 0, 0, 0, length, 0.32, depth);
  const shape: HouseShape = { length: length + 0.07, depth: depth + 0.07, wall: 0.3, roof: 0.62, cover: 'tile', walls: 'plaster', timbered: true, base: 0.32, overhang: 0.08 };
  gabledVolume(b, shape);
  gableBoards(b, shape);
  chimney(b, -length * 0.28, -depth * 0.16, 1.26);
  for (const x of length > 1 ? [-0.27, 0.27] : [0.12]) dormer(b, x, 0.68, depth / 2 - 0.12, 'tile', 'plaster');
  eachWall(b, length, depth, (w, side) => {
    if (side === 'front') {
      archedDoor(b, -w * 0.22, 0.18, 0.27);
      for (const x of [0.12, 0.34]) windowAt(b, x * w, 0.11, 0.09, 0.12);
    } else if (side === 'right') windowAt(b, 0, 0.11, 0.09, 0.12);
  });
  eachWall(b, length + 0.07, depth + 0.07, (w, side) => {
    if (side === 'front') for (const x of [-0.3, 0, 0.3]) windowAt(b, x * w, 0.4, 0.1, 0.13, 'team');
    else if (side === 'right') for (const x of [-0.2, 0.2]) windowAt(b, x * w, 0.4, 0.1, 0.13, 'team');
  });
}

/** White manor below a roof that breaks in the middle, with a porch on columns. */
function manor(b: Builder, length: number, depth: number): void {
  b.box('stone', 0, 0, 0, length + 0.05, 0.08, depth + 0.05);
  b.box('plaster', 0, 0.08, 0, length, 0.42, depth, 1.08);
  quoins(b, length, depth, 0.08, 0.5);
  eachWall(b, length, depth, (w, side) => {
    b.box('ashlar', 0, 0.47, 0.01, w + 0.02, 0.035, 0.03, 1.1);
    if (side === 'back') return;
    for (const x of side === 'front' ? [-0.4, -0.27, 0.27, 0.4] : [-0.22, 0.22]) stoneWindow(b, x * w, 0.2, 0.1, 0.17);
  });
  // lower and upper part of the roof with a strip of wall between them
  const [l, d] = [length + 0.18, depth + 0.18];
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    const [x, z] = i % 2 ? [d / 2, l / 2] : [l / 2, d / 2];
    b.quad('shingle', [[-x, 0.49, z], [x, 0.49, z], [x - 0.2, 0.74, z - 0.2], [-x + 0.2, 0.74, z - 0.2]]);
    b.beam('shingle', [x, 0.49, z], [x - 0.2, 0.74, z - 0.2], 0.04, 1.15);
    b.quad('timber', [[-x, 0.465, z - 0.01], [x, 0.465, z - 0.01], [x, 0.49, z], [-x, 0.49, z]], { shade: 0.8 });
  });
  b.box('plaster', 0, 0.7, 0, l - 0.44, 0.1, d - 0.44, 1.05);
  hipRoof(b, l - 0.3, d - 0.3, 0.8, 0.26, 'shingle');
  for (const x of [-0.2, 0.2]) { b.box('brick', x * length, 0.8, -0.05, 0.1, 0.42, 0.1); b.box('ashlar', x * length, 1.22, -0.05, 0.13, 0.03, 0.13); }
  // the porch
  b.at(0, 0, depth / 2, 0, () => {
    b.box('stone', 0, 0, 0.12, 0.46, 0.07, 0.26);
    for (const x of [-0.19, -0.075, 0.075, 0.19]) turned(b, 'plaster', [x, 0.07, 0.2], [[0, 0.034], [0.03, 0.026], [0.38, 0.022], [0.42, 0.036]], false, 10);
    b.box('ashlar', 0, 0.49, 0.12, 0.48, 0.045, 0.24, 1.1);
    b.triangle('plaster', [[-0.24, 0.535, 0.24], [0.24, 0.535, 0.24], [0, 0.71, 0.24]], 1.1);
    for (const side of [-1, 1]) {
      const [x, y] = [side * 0.27, 0.52];
      b.quad('shingle', side > 0 ? [[x, y, 0.27], [x, y, -0.1], [0, 0.73, -0.1], [0, 0.73, 0.27]] : [[x, y, -0.1], [x, y, 0.27], [0, 0.73, 0.27], [0, 0.73, -0.1]]);
      b.beam('team', [x, y, 0.265], [0, 0.73, 0.265], 0.026, 1.1);
    }
    b.box('team', 0, 0.565, 0.246, 0.09, 0.09, 0.008, 1.15);
    doorAt(b, 0, 0.17, 0.33);
  });
}

/** The castle above the Vistula made small: palace with arcades around the yard, brick towers, and a chapel with a golden dome. */
function wawel(b: Builder): void {
  b.box('ashlar', 0, 0, 0, 2.36, 0.06, 2.2, 0.85);
  const [length, depth, high] = [1.5, 0.62, 0.98];
  b.at(0.22, 0, -0.62, 0, () => {
    b.box('plaster', 0, 0.06, 0, length, high, depth, 1.05);
    quoins(b, length, depth, 0.06, high + 0.06);
    // three storeys of arcades in front, the highest one with slender columns
    for (const [y, h, r] of [[0.06, 0.3, 0.028], [0.38, 0.27, 0.022], [0.67, 0.33, 0.015]] as const) {
      b.box('ashlar', 0, y + h, depth / 2 + 0.09, length + 0.02, 0.035, 0.2, 1.1);
      for (let i = 0; i < 7; i++) {
        const x = (-0.5 + (i + 0.02) / 6.04) * length;
        turned(b, 'ashlar', [x, y, depth / 2 + 0.16], [[0, r * 1.5], [0.02, r], [h - 0.03, r * 0.9], [h, r * 1.7]], false, 8);
        if (i < 6) {
          b.box('dark', x + length / 12, y + 0.04, depth / 2 + 0.004, 0.1, h * 0.62, 0.006);
          b.box('ashlar', x + length / 12, y + 0.02 + h * 0.66, depth / 2 + 0.008, 0.14, 0.02, 0.014, 1.1);
        }
      }
    }
    b.box('team', 0, 0.355, depth / 2 + 0.192, length, 0.03, 0.006, 1.1);
    eachWall(b, length, depth, (w, side) => { if (side === 'right') for (const y of [0.18, 0.62]) for (const x of [-0.24, 0.24]) stoneWindow(b, x * w, y, 0.1, 0.17); });
    hipRoof(b, length + 0.12, depth + 0.44, high + 0.09, 0.42);
    for (const x of [-0.45, 0.45]) { b.box('brick', x, 1.2, -0.12, 0.12, 0.42, 0.12); b.box('ashlar', x, 1.62, -0.12, 0.15, 0.03, 0.15); }
  });
  // brick tower at the corner with a hat in two steps
  b.at(-0.78, 0, -0.6, 0, () => {
    b.box('stone', 0, 0.06, 0, 0.62, 0.3, 0.62, 0.95);
    b.box('brick', 0, 0.36, 0, 0.55, 1.35, 0.55);
    quoins(b, 0.55, 0.55, 0.36, 1.7);
    for (const y of [0.8, 1.68]) b.box('ashlar', 0, y, 0, 0.6, 0.045, 0.6, 1.1);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      stoneWindow(b, 0, 1.2, 0.12, 0.22, false);
      b.box('dark', 0, 0.55, 0.277, 0.04, 0.16, 0.006);
    });
    pyramidRoof(b, 'slate', 0.33, 1.73, 0.36);
    b.box('ashlar', 0, 1.9, 0, 0.24, 0.24, 0.24, 1.05);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.box('dark', 0, 1.99, 0.121, 0.09, 0.12, 0.004));
    pyramidRoof(b, 'slate', 0.17, 2.14, 0.6);
    flag(b, 0, 2.7, 0, 0.42);
  });
  // chapel
  b.at(-0.78, 0, 0.28, 0, () => {
    b.box('ashlar', 0, 0.06, 0, 0.56, 0.5, 0.56, 1.05);
    b.box('ashlar', 0, 0.56, 0, 0.6, 0.04, 0.6, 1.12);
    turned(b, 'ashlar', [0, 0.6, 0], [[0, 0.24], [0.15, 0.24], [0.16, 0.26], [0.18, 0.26]], false, 16);
    turned(b, 'ore', [0, 0.77, 0], Array.from({ length: 8 }, (_, i): Ring => [Math.sin((i * Math.PI) / 14) * 0.23, Math.max(0.02, Math.cos((i * Math.PI) / 14) * 0.235)]), false, 16);
    turned(b, 'ashlar', [0, 0.99, 0], [[0, 0.05], [0.09, 0.045], [0.1, 0.06], [0.16, 0.004]], false, 8);
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => b.box('dark', 0, 0.63, 0.238, 0.05, 0.08, 0.008));
    eachWall(b, 0.56, 0.56, (_, side) => { if (side === 'front') archedDoor(b, 0, 0.17, 0.32); else if (side === 'right') stoneWindow(b, 0, 0.2, 0.12, 0.24, false); });
  });
  // wall of brick with battlements, and a gate
  for (const [x, z, w, d] of [[-0.66, 0.99, 0.94, 0.13], [0.86, 0.99, 0.56, 0.13], [1.08, 0.36, 0.13, 1.16], [-1.08, 0.78, 0.13, 0.36]] as const) {
    b.box('brick', x, 0.06, z, w, 0.32, d);
    const [along, steps] = [Math.max(w, d), Math.max(1, Math.round(Math.max(w, d) / 0.2))];
    for (let i = 0; i < steps; i++) {
      const at = -along / 2 + (along * (i + 0.5)) / steps;
      b.box('brick', x + (w > d ? at : 0), 0.38, z + (w > d ? 0 : at), w > d ? 0.11 : 0.13, 0.08, w > d ? d : 0.11, 1.06);
    }
  }
  b.at(0.19, 0, 0.97, 0, () => {
    for (const x of [-0.27, 0.27]) b.box('brick', x, 0.06, 0, 0.2, 0.62, 0.26);
    b.box('brick', 0, 0.5, 0, 0.74, 0.2, 0.26, 1.04);
    b.box('team', 0, 0.54, 0.134, 0.16, 0.13, 0.01, 1.15);
    const roof: HouseShape = { length: 0.74, depth: 0.26, wall: 0.02, roof: 0.26, cover: 'tile', walls: 'brick', base: 0.7, overhang: 0.02 };
    gabledVolume(b, roof);
    steppedGables(b, roof, 'brick');
  });
}

/** Round and of brick like the barbican of Cracow, with little turrets around the great hat. */
function barbican(b: Builder): void {
  turned(b, 'stone', [0, 0, 0], [[0, 0.48], [0.2, 0.44]], false, 18);
  turned(b, 'brick', [0, 0, 0], [[0.2, 0.42], [1.3, 0.4]], false, 18);
  turned(b, 'brick', [0, 0, 0], [[1.24, 0.4], [1.4, 0.49], [1.74, 0.49]], false, 18);
  for (const [y, r] of [[0.74, 0.418], [1.38, 0.496], [1.72, 0.5]] as const) turned(b, 'ashlar', [0, 0, 0], [[y, r], [y + 0.045, r]], false, 18);
  for (let i = 0; i < 12; i++) b.at(0, 0, 0, (i * Math.PI) / 6, () => b.box('dark', 0, 1.5, 0.485, 0.07, 0.11, 0.012));
  turned(b, 'tile', [0, 0, 0], [[1.74, 0.55], [1.78, 0.55], [2.4, 0.03]], false, 18);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, Math.PI / 4 + (i * Math.PI) / 2, () => {
    turned(b, 'brick', [0, 0, 0.44], [[1.6, 0.08], [1.94, 0.08]], false, 8);
    turned(b, 'tile', [0, 0, 0.44], [[1.93, 0.11], [2.28, 0.006]], false, 8);
  });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.box('team', 0, 0.88, 0.408, 0.17, 0.28, 0.012, 1.15);
    b.box('dark', 0, 0.5, 0.413, 0.04, 0.16, 0.012);
  });
  b.at(0, 0, 0.45, 0, () => archedDoor(b, 0, 0.19, 0.32));
  flag(b, 0, 2.34, 0, 0.36);
}

/** The chalice for everybody, which they had on their banners and shields. */
function chalice(b: Builder, x: number, y: number, z: number, size: number): void {
  b.box('team', x, y, z, size, size * 1.15, 0.012, 1.1);
  const part = (at: number, w: number, h: number) => b.box('ore', x, y + size * at, z + 0.009, size * w, size * h, 0.008, 1.25);
  part(0.14, 0.46, 0.08); part(0.22, 0.12, 0.3); part(0.5, 0.38, 0.1); part(0.6, 0.5, 0.34);
}

/** Logs on a footing of stone, white joints between them, and a roof higher than the house. */
function logHouse(b: Builder, length: number, depth: number): void {
  b.box('stone', 0, 0, 0, length + 0.05, 0.13, depth + 0.05);
  const shape: HouseShape = { length, depth, wall: 0.42, roof: 0.7, cover: 'shingle', walls: 'planks', base: 0.13, overhang: 0.07 };
  gabledVolume(b, shape);
  gableBoards(b, shape);
  eachWall(b, length, depth, (w, side) => {
    // the topmost log would look out of the roof
    for (let i = 0; i < (side === 'front' || side === 'back' ? 3 : 5); i++) {
      const y = 0.18 + i * 0.09;
      b.box('plaster', 0, y - 0.047, 0.003, w, 0.016, 0.006, 1.1);
      b.beam('timber', [-w / 2 - 0.05, y, 0], [w / 2 + 0.05, y, 0], 0.062, 1.25);
    }
    if (side === 'front') {
      doorAt(b, -w * 0.12, 0.19, 0.31);
      for (const x of w > 1.1 ? [-0.36, 0.12, 0.34] : [-0.36, 0.26]) windowAt(b, x * w, 0.24, 0.12, 0.13, 'team');
    } else if (side !== 'back') for (const x of [-0.22, 0.22]) windowAt(b, x * w, 0.24, 0.11, 0.13, 'team');
  });
  // gable: a gallery for drying corn
  b.at(length / 2, 0, 0, Math.PI / 2, () => {
    b.box('timber', 0, 0.53, 0.05, depth * 0.72, 0.03, 0.1, 1.1);
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) b.beam('timber', [x, 0.55, 0.09], [x, 0.66, 0.09], 0.018, 1.2);
    b.beam('timber', [-0.27, 0.66, 0.09], [0.27, 0.66, 0.09], 0.024, 1.2);
    b.box('dark', 0, 0.62, 0.006, 0.12, 0.17, 0.008);
  });
  chimney(b, -length * 0.24, -depth * 0.1, 1.24);
}

/** White boards on the corners of a red house. */
function whiteCorners(b: Builder, length: number, depth: number, from: number, to: number): void {
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('plaster', (x * length) / 2, from, (z * depth) / 2, 0.062, to - from, 0.062, 1.2);
}

/** Window with a white frame and white bars. */
function whiteWindow(b: Builder, x: number, y: number, width: number, height: number): void {
  b.box('plaster', x, y - 0.026, 0.004, width + 0.052, height + 0.052, 0.018, 1.25);
  b.quad('dark', [[x - width / 2, y, 0.0145], [x + width / 2, y, 0.0145], [x + width / 2, y + height, 0.0145], [x - width / 2, y + height, 0.0145]]);
  b.beam('plaster', [x, y, 0.016], [x, y + height, 0.016], 0.01, 1.25);
  b.beam('plaster', [x - width / 2, y + height * 0.55, 0.016], [x + width / 2, y + height * 0.55, 0.016], 0.01, 1.25);
}

/** The red cottage with white corners, and grass on its roof. */
function stuga(b: Builder, length: number, depth: number, cover: Surface): void {
  b.box('stone', 0, 0, 0, length + 0.05, 0.09, depth + 0.05);
  const shape: HouseShape = { length, depth, wall: 0.42, roof: 0.42, cover, walls: 'falu', base: 0.09, overhang: 0.08 };
  gabledVolume(b, shape);
  whiteCorners(b, length, depth, 0.09, 0.5);
  // white boards along the edge of the roof
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam('plaster', [x * (length / 2 + 0.085), 0.45, z * (depth / 2 + 0.08)], [x * (length / 2 + 0.085), 0.95, 0], 0.034, 1.2);
  eachWall(b, length, depth, (w, side) => {
    if (side === 'front') {
      for (const x of w > 1.1 ? [-0.38, 0.2, 0.38] : [-0.32, 0.32]) whiteWindow(b, x * w, 0.21, 0.12, 0.16);
      const door = w > 1.1 ? -0.09 * w : 0;
      b.box('team', door, 0.09, 0.006, 0.17, 0.29, 0.02, 0.95);
      for (const s of [-1, 1]) b.box('plaster', door + s * 0.1, 0.09, 0.006, 0.03, 0.31, 0.03, 1.2);
      // a small roof on two posts
      for (const s of [-1, 1]) {
        b.beam('plaster', [door + s * 0.15, 0.03, 0.2], [door + s * 0.15, 0.42, 0.2], 0.028, 1.2);
        b.quad('shingle', s > 0 ? [[door + 0.21, 0.4, 0.25], [door + 0.21, 0.4, 0], [door, 0.52, 0], [door, 0.52, 0.25]] : [[door - 0.21, 0.4, 0], [door - 0.21, 0.4, 0.25], [door, 0.52, 0.25], [door, 0.52, 0]]);
        b.beam('plaster', [door + s * 0.21, 0.4, 0.25], [door, 0.52, 0.25], 0.026, 1.2);
      }
      b.box('stone', door, 0, 0.11, 0.36, 0.05, 0.22, 1.05);
    } else if (side !== 'back') {
      for (const x of [-0.22, 0.22]) whiteWindow(b, x * w, 0.21, 0.11, 0.15);
      whiteWindow(b, 0, 0.58, 0.1, 0.12);
    }
  });
  chimney(b, length * 0.16, -depth * 0.05, 1.12);
}

/** A manor: two storeys of red boards, white pilasters, a roof in two steps, and a small tower with a clock. */
function manorHouse(b: Builder): void {
  const [length, depth, wall] = [1.55, 0.86, 0.86];
  b.box('stone', 0, 0, 0.1, length + 0.5, 0.05, depth + 0.7, 0.95);
  b.at(0, 0.03, -0.18, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.06, 0.1, depth + 0.06);
    b.box('falu', 0, 0.1, 0, length, wall - 0.1, depth);
    whiteCorners(b, length, depth, 0.1, wall);
    eachWall(b, length, depth, (w, side) => {
      b.box('plaster', 0, 0.48, 0.006, w, 0.03, 0.02, 1.2);
      b.box('plaster', 0, wall - 0.04, 0.01, w + 0.06, 0.05, 0.05, 1.2);
      if (side === 'back') return;
      const places = side === 'front' ? [-0.4, -0.25, 0.25, 0.4] : [-0.26, 0.26];
      for (const x of places) for (const y of [0.2, 0.57]) whiteWindow(b, x * w, y, 0.12, 0.18);
      if (side !== 'front') return;
      whiteWindow(b, 0, 0.57, 0.16, 0.2);
      for (const x of [-0.33, -0.155, 0.155, 0.33]) b.box('plaster', x * w, 0.1, 0.012, 0.05, wall - 0.12, 0.024, 1.2);
      b.box('team', 0, 0.1, 0.008, 0.2, 0.31, 0.022, 0.95);
      b.box('ashlar', 0, 0.41, 0.03, 0.34, 0.04, 0.08, 1.1);
      for (const x of [-0.13, 0.13]) turned(b, 'ashlar', [x, 0.1, 0.05], [[0, 0.03], [0.02, 0.024], [0.29, 0.02], [0.31, 0.032]], false, 8);
    });
    // the lower and the upper roof, and a strip of wall between them
    const [l, d] = [length + 0.16, depth + 0.16];
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      const [x, z] = i % 2 ? [d / 2, l / 2] : [l / 2, d / 2];
      b.quad('shingle', [[-x, wall, z], [x, wall, z], [x - 0.22, wall + 0.25, z - 0.22], [-x + 0.22, wall + 0.25, z - 0.22]]);
      b.beam('shingle', [x, wall, z], [x - 0.22, wall + 0.25, z - 0.22], 0.04, 1.15);
      for (const k of x > 0.6 ? [-0.3, 0, 0.3] : [0]) b.at(0, 0, z - 0.235, 0, () => b.box('dark', k * x * 1.4, wall + 0.262, 0.004, 0.12, 0.05, 0.004));
    });
    b.box('falu', 0, wall + 0.2, 0, l - 0.47, 0.135, d - 0.47);
    hipRoof(b, l - 0.32, d - 0.32, wall + 0.335, 0.24, 'shingle');
    for (const x of [-0.42, 0.42]) { b.box('brick', x, wall + 0.3, -0.02, 0.13, 0.42, 0.13); b.box('ashlar', x, wall + 0.72, -0.02, 0.16, 0.03, 0.16); }
    // the tower with the clock
    const top = wall + 0.5;
    b.box('falu', 0, top, 0, 0.24, 0.26, 0.24);
    whiteCorners(b, 0.24, 0.24, top, top + 0.26);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => turned(b, 'plaster', [0, top + 0.14, 0.122], [[0, 0.075], [0.008, 0.075], [0.009, 0.004]], true, 14));
    b.beam('dark', [0, top + 0.14, 0.134], [0, top + 0.2, 0.134], 0.012);
    b.beam('dark', [0, top + 0.14, 0.134], [0.04, top + 0.12, 0.134], 0.012);
    turned(b, 'slate', [0, top + 0.26, 0], [[0, 0.2], [0.03, 0.2], [0.09, 0.13], [0.16, 0.12], [0.2, 0.05], [0.42, 0.008]], false, 8);
    turned(b, 'ore', [0, top + 0.66, 0], [[0, 0.015], [0.03, 0.03], [0.06, 0.012], [0.12, 0.003]], false, 8);
  });
  for (const x of [-0.82, 0.82]) flag(b, x, 0.04, 0.6, 1.0);
}

/** Round tower of field stones, as they once stood along the coast against pirates. */
function kastal(b: Builder): void {
  turned(b, 'stone', [0, 0, 0], [[0, 0.5], [0.1, 0.47], [1.5, 0.41]], false, 16);
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => {
    b.beam('timber', [0, 1.38, 0.38], [0, 1.5, 0.54], 0.045);
    if (i % 2 === 0) b.box('dark', 0, i % 4 ? 0.95 : 0.7, 0.432, 0.05, 0.16, 0.03);
  });
  // the wooden top, red like the houses
  turned(b, 'falu', [0, 1.5, 0], [[0, 0.56], [0.3, 0.56]], false, 8);
  turned(b, 'plaster', [0, 1.49, 0], [[0, 0.575], [0.04, 0.575]], false, 8);
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 4, () => {
    b.box('dark', 0, 1.62, 0.518, 0.15, 0.09, 0.006);
    b.beam('plaster', [0.215, 1.5, 0.518], [0.215, 1.8, 0.518], 0.035, 1.2);
    if (i % 4 === 0) b.box('team', 0, 1.535, 0.522, 0.2, 0.06, 0.006, 1.1);
  });
  turned(b, 'shingle', [0, 1.78, 0], [[0, 0.68], [0.55, 0.02]], false, 8);
  flag(b, 0, 2.3, 0, 0.4);
  b.at(0, 0, 0.47, 0, () => doorAt(b, 0, 0.2, 0.34));
}

/** A cart with high boards, as it stands around until the next march. */
function parkedWagon(b: Builder): void {
  for (const z of [-0.2, 0.2]) for (const x of [-0.13, 0.13]) b.at(x, 0, z, Math.PI / 2, () => b.at(0, 0.1, 0, 0, () => wheel(b, 0.1)));
  b.box('planks', 0, 0.13, 0, 0.24, 0.05, 0.66, 0.85);
  for (const x of [-0.13, 0.13]) {
    b.box('planks', x, 0.16, 0, 0.022, 0.24, 0.66, 1.05);
    for (const z of [-0.2, 0, 0.2]) b.box('dark', x + Math.sign(x) * 0.012, 0.29, z, 0.004, 0.05, 0.035);
  }
  b.box('team', 0.143, 0.18, 0, 0.004, 0.07, 0.5, 1.1);
}

/** Tábor, which they founded on a hill: the church as a tower to look out from, the town hall with stepped gables, wagons in the yard. */
function tabor(b: Builder): void {
  b.box('stone', 0, 0, 0, 2.36, 0.06, 2.2, 0.85);
  const hall: HouseShape = { length: 1.22, depth: 0.84, wall: 0.72, roof: 0.7, cover: 'tile', walls: 'plaster', base: 0.06, overhang: 0.02 };
  b.at(0.42, 0, -0.44, 0, () => {
    gabledVolume(b, hall);
    steppedGables(b, hall, 'ashlar');
    quoins(b, hall.length, hall.depth, 0.06, 0.78);
    b.box('ashlar', 0, 0.42, 0, hall.length + 0.03, 0.035, hall.depth + 0.03, 1.1);
    for (const x of [-0.3, 0.3]) dormer(b, x, 0.82, hall.depth / 2 - 0.13, 'tile', 'plaster');
    eachWall(b, hall.length, hall.depth, (w, side) => {
      if (side === 'back') return;
      if (side === 'front') {
        archedDoor(b, 0, 0.25, 0.36);
        for (const x of [-0.36, 0.36]) stoneWindow(b, x * w, 0.18, 0.11, 0.17, false);
        chalice(b, 0, 0.5, 0.008, 0.2);
      }
      for (const x of side === 'front' ? [-0.38, -0.22, 0.22, 0.38] : [-0.24, 0.24]) stoneWindow(b, x * w, 0.52, 0.11, 0.18);
    });
  });
  // the tower with a gallery and four little hats around the great one
  b.at(-0.62, 0, -0.5, 0, () => {
    b.box('stone', 0, 0, 0, 0.78, 0.14, 0.78, 0.85);
    b.box('stone', 0, 0.14, 0, 0.68, 1.62, 0.68);
    quoins(b, 0.68, 0.68, 0.14, 1.76);
    b.box('ashlar', 0, 1.76, 0, 0.8, 0.06, 0.8, 1.1);
    b.box('plaster', 0, 1.82, 0, 0.6, 0.3, 0.6);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      for (const y of [0.7, 1.15]) b.box('dark', 0, y, 0.342, 0.05, 0.2, 0.006);
      b.box('dark', 0, 1.88, 0.302, 0.12, 0.17, 0.006);
      for (const x of [-0.38, 0, 0.38]) b.beam('timber', [x, 1.82, 0.38], [x, 1.94, 0.38], 0.022, 1.2);
      b.beam('timber', [-0.38, 1.94, 0.38], [0.38, 1.94, 0.38], 0.026, 1.2);
      b.at(0.27, 0, 0.27, 0, () => pyramidRoof(b, 'shingle', 0.09, 2.13, 0.34));
      if (i % 2 === 0) chalice(b, 0, 1.42, 0.345, 0.2);
    });
    pyramidRoof(b, 'shingle', 0.36, 2.12, 0.95);
    flag(b, 0, 3.02, 0, 0.4);
  });
  // palisade with a gap, and two wagons
  for (let i = 0; i < 38; i++) {
    const k = i / 37;
    const [x, z] = k < 0.27 ? [-1.1, -0.05 + (k / 0.27) * 1.05] : k < 0.78 ? [-1.1 + ((k - 0.27) / 0.51) * 2.2, 1.02] : [1.1, 1.02 - ((k - 0.78) / 0.22) * 1.0];
    if (Math.abs(x - 0.35) < 0.24 && z > 1) continue;
    const h = 0.36 + ((i * 7) % 4) * 0.025;
    b.box('timber', x, 0.04, z, 0.055, h, 0.055, 1.15 + ((i * 5) % 3) * 0.08);
    b.at(x, 0, z, 0, () => { for (let q = 0; q < 4; q++) b.at(0, 0, 0, (q * Math.PI) / 2, () => b.triangle('timber', [[-0.027, h + 0.04, 0.027], [0.027, h + 0.04, 0.027], [0, h + 0.1, 0]], 1.3)); });
  }
  for (const x of [0.1, 0.6]) b.box('timber', x, 0.04, 1.02, 0.08, 0.62, 0.08, 1.2);
  b.box('timber', 0.35, 0.62, 1.02, 0.62, 0.07, 0.09, 1.1);
  b.at(-0.62, 0.06, 0.52, Math.PI / 2 - 0.12, () => parkedWagon(b));
  b.at(0.84, 0.06, 0.52, 0.2, () => parkedWagon(b));
}

/** Stone below, and above it a wooden storey that leans out under a tall hat. */
function hussiteTower(b: Builder): void {
  b.box('stone', 0, 0, 0, 0.88, 0.14, 0.88, 0.85);
  b.box('stone', 0, 0.14, 0, 0.76, 1.16, 0.76);
  quoins(b, 0.76, 0.76, 0.14, 1.3);
  b.box('planks', 0, 1.36, 0, 1.0, 0.44, 1.0, 0.95);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    for (const x of [-0.32, 0, 0.32]) b.beam('timber', [x, 1.1, 0.38], [x, 1.36, 0.49], 0.05);
    for (const y of [1.37, 1.8]) b.beam('timber', [-0.51, y, 0.5], [0.51, y, 0.5], 0.045, 1.2);
    for (const x of [-0.5, 0.5]) b.beam('timber', [x, 1.36, 0.5], [x, 1.82, 0.5], 0.045, 1.2);
    for (const x of [-0.3, 0.3]) b.box('dark', x, 1.55, 0.501, 0.13, 0.1, 0.006);
    chalice(b, 0, 1.46, 0.503, 0.19);
    b.box('dark', 0, 0.72, 0.382, 0.045, 0.2, 0.006);
  });
  b.at(0, 0, 0.38, 0, () => doorAt(b, 0, 0.18, 0.3));
  pyramidRoof(b, 'shingle', 0.62, 1.86, 0.98);
  flag(b, 0, 2.78, 0, 0.34);
}

/** Flat roof with four slopes and a short ridge along x. */
export function hipRoof(b: Builder, length: number, depth: number, y: number, height: number, cover: Surface = 'tile'): void {
  const [x, z, top] = [length / 2, depth / 2, y + height];
  const ridge = Math.max(0.02, x - z);
  for (const side of [1, -1]) {
    b.quad(cover, [[-side * x, y, side * z], [side * x, y, side * z], [side * ridge, top, 0], [-side * ridge, top, 0]]);
    b.triangle(cover, [[side * x, y, side * z], [side * x, y, -side * z], [side * ridge, top, 0]], 0.94);
    for (const end of [1, -1]) b.beam(cover, [end * x, y, side * z], [end * ridge, top, 0], 0.045, 1.15);
  }
  b.beam(cover, [-ridge - 0.02, top, 0], [ridge + 0.02, top, 0], 0.05, 1.15);
  b.box('timber', 0, y - 0.035, 0, length - 0.02, 0.035, depth - 0.02, 0.75);
}

/** Half a ball on a low drum, with a gilded tip. */
export function dome(b: Builder, x: number, y: number, z: number, r: number, drum = 0.1): void {
  turned(b, 'ashlar', [x, y, z], [[0, r * 1.05], [drum, r * 1.05], [drum + 0.015, r * 1.1], [drum + 0.035, r * 1.1]], false, 20);
  const rings: Ring[] = Array.from({ length: 8 }, (_, i) => [drum + 0.03 + Math.sin((i * Math.PI) / 14) * r * 0.92, Math.max(0.012, Math.cos((i * Math.PI) / 14) * r)]);
  turned(b, 'slate', [x, y, z], rings, false, 20);
  turned(b, 'ore', [x, y + drum + r * 0.92, z], [[0, 0.018], [0.05, 0.028], [0.08, 0.012], [0.16, 0.004]], false, 8);
}

/** Slender, with a gallery all around and a pointed hat. */
export function minaret(b: Builder, x: number, z: number, height: number, r = 0.1): void {
  b.box('ashlar', x, 0.04, z, r * 2.6, height * 0.2, r * 2.6, 1.02);
  turned(b, 'ashlar', [x, 0, z], [[height * 0.2, r * 1.25], [height * 0.26, r], [height * 0.68, r * 0.92], [height * 0.71, r * 1.5], [height * 0.77, r * 1.5]], false, 14);
  turned(b, 'ashlar', [x, 0, z], [[height * 0.7, r * 0.78], [height * 0.88, r * 0.76]], false, 14);
  turned(b, 'slate', [x, 0, z], [[height * 0.88, r * 0.95], [height * 1.06, 0.012]], false, 14);
  turned(b, 'ore', [x, height * 1.05, z], [[0, 0.014], [0.03, 0.02], [0.12, 0.003]], false, 8);
  b.at(x, 0, z, 0, () => {
    for (const y of [0.36, 0.52]) b.box('dark', 0, height * y, r * 0.96, 0.022, 0.09, 0.02);
    b.box('dark', 0, height * 0.775, r * 0.76, 0.06, 0.12, 0.012);
  });
}

/** House of a well-to-do family: few openings below, and rooms above that lean out over the street on beams. */
function konak(b: Builder, length: number, depth: number): void {
  b.box('ashlar', 0, 0, 0, length, 0.36, depth);
  const [l, d] = [length + 0.1, depth + 0.1];
  b.box('plaster', 0, 0.36, 0, l, 0.4, d, 1.04);
  eachWall(b, length, depth, (w, side) => {
    if (side === 'back') return;
    if (side === 'front') { archedDoor(b, -w * 0.2, 0.19, 0.29); windowAt(b, w * 0.26, 0.15, 0.09, 0.1, null); }
    for (let i = 0; i < 4; i++) { const x = (-0.5 + (i + 0.5) / 4) * w; b.beam('timber', [x, 0.24, 0], [x, 0.36, 0.055], 0.03); }
  });
  eachWall(b, l, d, (w, side) => {
    for (const y of [0.375, 0.745]) b.beam('timber', [-w / 2, y, 0.004], [w / 2, y, 0.004], 0.034, 1.1);
    for (const x of [-w / 2 + 0.015, w / 2 - 0.015]) b.beam('timber', [x, 0.37, 0.004], [x, 0.75, 0.004], 0.034, 1.1);
    if (side === 'back') return;
    const count = Math.round(w / 0.24);
    for (let i = 0; i < count; i++) windowAt(b, (-0.5 + (i + 0.5) / count) * w, 0.46, 0.09, 0.19, i % 2 ? 'planks' : 'team');
  });
  // the bay in the middle
  b.at(length * 0.2, 0, d / 2 + 0.06, 0, () => {
    b.box('plaster', 0, 0.38, -0.02, 0.32, 0.38, 0.16, 1.08);
    for (const x of [-0.12, 0.12]) b.beam('timber', [x, 0.26, -0.1], [x, 0.38, 0.05], 0.03);
    for (const x of [-0.075, 0.075]) b.at(0, 0, 0.062, 0, () => windowAt(b, x, 0.47, 0.085, 0.19, null));
    b.box('timber', 0, 0.37, -0.01, 0.34, 0.03, 0.17, 1.1);
  });
  hipRoof(b, l + 0.26, d + 0.3, 0.785, 0.27);
  b.at(0, 0, 0, 0, () => chimney(b, -length * 0.3, -depth * 0.18, 1.08));
}

/** Palace of the sultan: the hall below its great dome, an arcade with small ones, a slender tower and the court with its gate. */
function seraglio(b: Builder): void {
  b.box('ashlar', 0, 0, 0, 2.36, 0.05, 2.2, 0.85);
  b.at(0.12, 0, -0.38, 0, () => {
    b.box('ashlar', 0, 0.05, 0, 1.24, 0.8, 1.06);
    b.box('ashlar', 0, 0.85, 0, 1.3, 0.045, 1.12, 1.1);
    b.box('ashlar', 0, 0.895, 0, 0.92, 0.14, 0.92, 0.98);
    dome(b, 0, 1.03, 0, 0.44, 0.12);
    for (let i = 0; i < 12; i++) b.at(0, 0, 0, (i * Math.PI) / 6, () => b.box('dark', 0, 1.055, 0.462, 0.05, 0.075, 0.006));
    for (const [x, z] of [[-0.52, -0.44], [0.52, -0.44], [-0.52, 0.44], [0.52, 0.44]] as const) dome(b, x, 0.89, z, 0.1, 0.05);
    eachWall(b, 1.24, 1.06, (w, side) => {
      if (side === 'front') return;
      for (const x of [-0.3, 0, 0.3]) { stoneWindow(b, x * w, 0.18, 0.1, 0.19, false); stoneWindow(b, x * w, 0.54, 0.1, 0.17, false); }
      b.box('team', 0, 0.44, 0.004, w * 0.96, 0.05, 0.008, 1.1);
    });
    // arcade in front
    b.at(0, 0, 0.68, 0, () => {
      b.box('ashlar', 0, 0.05, 0, 1.24, 0.05, 0.36, 1.05);
      for (const x of [-0.58, -0.2, 0.2, 0.58]) {
        turned(b, 'ashlar', [x, 0.1, 0.14], [[0, 0.045], [0.04, 0.032], [0.3, 0.03], [0.35, 0.05]], false, 10);
      }
      for (const x of [-0.39, 0, 0.39]) {
        const [r, y] = [0.16, 0.45];
        for (let i = 0; i < 8; i++) {
          const p = (k: number): [number, number] => [x + Math.cos((k * Math.PI) / 8) * r, y + Math.sin((k * Math.PI) / 8) * r * 0.95];
          const [a, c] = [p(i), p(i + 1)];
          b.quad(i % 2 ? 'brick' : 'ashlar', [[a[0], a[1], 0.17], [a[0], 0.65, 0.17], [c[0], 0.65, 0.17], [c[0], c[1], 0.17]], { shade: 1.08 });
          b.quad('ashlar', [[a[0], a[1], 0.11], [c[0], c[1], 0.11], [c[0], c[1], 0.17], [a[0], a[1], 0.17]], { shade: 0.75 });
        }
      }
      for (const x of [-0.6, -0.2, 0.2, 0.6]) b.box('ashlar', x, 0.44, 0.14, 0.08, 0.21, 0.065, 1.08);
      b.box('ashlar', 0, 0.64, 0, 1.28, 0.06, 0.38, 1.1);
      for (const x of [-0.4, 0, 0.4]) dome(b, x, 0.69, 0, 0.155, 0.04);
    });
    b.at(0, 0, 0.53, 0, () => {
      archedDoor(b, 0, 0.26, 0.42);
      for (const x of [-0.39, 0.39]) stoneWindow(b, x, 0.2, 0.1, 0.2, false);
    });
  });
  minaret(b, -0.8, -0.62, 2.3);
  // private rooms to the side
  b.at(-0.82, 0, 0.12, Math.PI / 2, () => {
    b.box('ashlar', 0, 0.05, 0, 0.72, 0.3, 0.42);
    b.box('plaster', 0, 0.35, 0, 0.78, 0.32, 0.5, 1.04);
    eachWall(b, 0.78, 0.5, (w, side) => {
      if (side === 'back') return;
      for (const y of [0.36, 0.65]) b.beam('timber', [-w / 2, y, 0.004], [w / 2, y, 0.004], 0.03, 1.1);
      const count = Math.round(w / 0.24);
      for (let i = 0; i < count; i++) windowAt(b, (-0.5 + (i + 0.5) / count) * w, 0.43, 0.09, 0.17, i % 2 ? 'planks' : 'team');
    });
    hipRoof(b, 0.96, 0.7, 0.7, 0.2);
  });
  // wall of the court, a gate with a wide roof, a fountain
  for (const [x, z, w, d] of [[-0.74, 0.99, 0.8, 0.12], [0.78, 0.99, 0.72, 0.12], [-1.09, 0.72, 0.12, 0.62], [1.09, 0.4, 0.12, 1.26]] as const) {
    b.box('ashlar', x, 0.05, z, w, 0.3, d);
    b.box('tile', x, 0.35, z, w + 0.04, 0.05, d + 0.06, 1.05);
  }
  b.at(0.04, 0, 0.97, 0, () => {
    for (const x of [-0.27, 0.27]) b.box('ashlar', x, 0.05, 0, 0.17, 0.55, 0.22);
    b.box('ashlar', 0, 0.44, 0, 0.71, 0.18, 0.22, 1.05);
    b.box('team', 0, 0.48, 0.112, 0.4, 0.1, 0.01, 1.15);
    hipRoof(b, 0.95, 0.46, 0.64, 0.17);
    flag(b, 0.3, 0.78, 0, 0.4);
  });
  turned(b, 'ashlar', [0.76, 0.05, 0.52], [[0, 0.17], [0.13, 0.17], [0.14, 0.14]], false, 8);
  turned(b, 'ashlar', [0.76, 0.05, 0.52], [[0.1, 0.03], [0.26, 0.025], [0.28, 0.07], [0.31, 0.07]], false, 8);
}

/** Round, with battlements and a pointed hat of lead, like those above the Bosporus. */
function ottomanTower(b: Builder): void {
  turned(b, 'stone', [0, 0, 0], [[0, 0.48], [0.14, 0.46], [0.16, 0.42], [1.5, 0.385]], false, 18);
  for (const y of [0.6, 1.12]) turned(b, 'brick', [0, 0, 0], [[y, 0.418], [y + 0.07, 0.416]], false, 18);
  turned(b, 'ashlar', [0, 0, 0], [[1.44, 0.4], [1.56, 0.48], [1.7, 0.48]], false, 18);
  for (let i = 0; i < 12; i++) b.at(0, 0, 0, (i * Math.PI) / 6, () => {
    b.box('ashlar', 0, 1.7, 0.445, 0.13, 0.13, 0.075, 1.06);
    b.box('ashlar', 0, 1.83, 0.445, 0.06, 0.05, 0.075, 1.06);
  });
  turned(b, 'stone', [0, 0, 0], [[1.68, 0.29], [2.0, 0.29]], false, 16);
  turned(b, 'slate', [0, 0, 0], [[1.98, 0.36], [2.02, 0.36], [2.68, 0.02]], false, 16);
  turned(b, 'ore', [0, 2.66, 0], [[0, 0.022], [0.04, 0.032], [0.13, 0.004]], false, 8);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.box('dark', 0, 0.82, 0.4, 0.04, 0.18, 0.02);
    b.box('dark', 0, 1.8, 0.285, 0.09, 0.12, 0.012);
    b.box('team', 0, 1.18, 0.402, 0.15, 0.26, 0.012, 1.15);
  });
  b.at(0, 0, 0.44, 0, () => archedDoor(b, 0, 0.2, 0.32));
  flag(b, 0.42, 1.7, 0, 0.42);
}

/** Tall window with a pointed arch in a frame of light stone, in the wall plane z = 0. */
export function lancet(b: Builder, x: number, y: number, width: number, height: number): void {
  const arch = width * 0.95;
  for (const [surface, w, extra, z] of [['ashlar', width / 2 + 0.024, 0.024, 0.008], ['dark', width / 2, 0, 0.014]] as const) {
    const top = y + height - arch;
    b.quad(surface, [[x - w, y - extra, z], [x + w, y - extra, z], [x + w, top, z], [x - w, top, z]], { shade: 1.1 });
    b.triangle(surface, [[x - w, top, z], [x + w, top, z], [x, y + height + extra * 1.6, z]], 1.1);
  }
  b.beam('ashlar', [x, y, 0.016], [x, y + height * 0.86, 0.016], 0.01, 0.9);
}

interface ChurchStyle { cover: Surface; walls: Surface; top: 'spire' | 'battlements' | 'saddle' | 'belfry' }
/** A village church: tower in the west, nave with buttresses, round choir in the east. */
function church(b: Builder, { cover, walls, top }: ChurchStyle): void {
  const stony = walls !== 'plaster';
  const nave: HouseShape = { length: 1.24, depth: 0.92, wall: 0.66, roof: 0.62, cover, walls, overhang: 0.06 };
  b.box('stone', -0.08, 0, 0, 2.06, 0.05, 1.12, 0.85);
  // choir, lower than the nave
  turned(b, walls, [0.8, 0, 0], [[0, 0.36], [0.56, 0.36]], false, 14);
  turned(b, cover, [0.8, 0, 0], [[0.54, 0.41], [0.57, 0.41], [0.94, 0.02]], false, 14);
  for (const turn of [0.35, Math.PI / 2, Math.PI - 0.35]) b.at(0.8, 0, 0, turn, () => b.at(0, 0, 0.358, 0, () => lancet(b, 0, 0.17, 0.08, 0.27)));
  b.at(0.16, 0, 0, 0, () => {
    gabledVolume(b, nave);
    if (stony) quoins(b, nave.length, nave.depth, 0.05, nave.wall);
    if (walls === 'brick') steppedGables(b, nave, 'brick');
    eachWall(b, nave.length, nave.depth, (w, side) => {
      if (side === 'left' || side === 'right') return;
      for (const x of [-0.33, 0, 0.33]) lancet(b, x * w, 0.2, 0.1, 0.36);
      for (const x of [-0.49, -0.165, 0.165, 0.49]) {
        b.box(stony ? walls : 'stone', x * w, 0, 0.045, 0.09, 0.42, 0.11, 0.95);
        b.quad('ashlar', [[x * w - 0.05, 0.41, 0.105], [x * w + 0.05, 0.41, 0.105], [x * w + 0.05, 0.53, 0], [x * w - 0.05, 0.53, 0]], { shade: 1.05 });
      }
    });
  });
  const [half, high] = [0.31, top === 'belfry' ? 1.02 : 1.42];
  b.at(-0.74, 0, 0, 0, () => {
    b.box('stone', 0, 0, 0, half * 2 + 0.1, 0.12, half * 2 + 0.1, 0.9);
    b.box(walls, 0, 0.12, 0, half * 2, high - 0.12, half * 2);
    quoins(b, half * 2, half * 2, 0.12, high);
    for (const y of [0.62, high - 0.38]) b.box('ashlar', 0, y, 0, half * 2 + 0.05, 0.03, half * 2 + 0.05, 1.08);
    let roof = high;
    if (top === 'belfry') {
      b.box('planks', 0, high, 0, half * 2 + 0.16, 0.42, half * 2 + 0.16, 0.8);
      roof = high + 0.42;
    }
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      const [z, y] = top === 'belfry' ? [half + 0.08, high + 0.1] : [half, high - 0.32];
      b.at(0, 0, z, 0, () => {
        for (const x of [-0.11, 0.11]) lancet(b, x, y, 0.09, 0.24);
        if (top !== 'belfry') return;
        for (const e of [high + 0.02, high + 0.4]) b.beam('timber', [-half - 0.08, e, 0], [half + 0.08, e, 0], 0.035);
      });
      if (top !== 'battlements') return;
      b.box('ashlar', 0, high, half, half * 2 + 0.08, 0.06, 0.08, 1.05);
      for (const x of [-0.31, -0.105, 0.105]) b.box(walls, x, high + 0.06, half, 0.12, 0.12, 0.07, 1.05);
    });
    if (top === 'battlements') {
      b.box('slate', 0, high, 0, half * 2, 0.03, half * 2, 0.7);
      pyramidRoof(b, cover, half * 0.72, high + 0.03, 0.26);
      flag(b, 0, high + 0.27, 0, 0.42);
    } else if (top === 'saddle') {
      const saddle: HouseShape = { length: half * 2, depth: half * 2, wall: 0, roof: 0.5, base: roof, cover, walls, overhang: 0.04 };
      gabledVolume(b, saddle);
      if (stony) steppedGables(b, saddle, walls);
      cross(b, 0, roof + 0.53, 0);
    } else {
      const tall = top === 'spire' ? 1.05 : 0.62;
      pyramidRoof(b, cover, half + (top === 'spire' ? 0.05 : 0.14), roof, tall);
      cross(b, 0, roof + tall - 0.02, 0);
    }
    // way in, towards the viewer
    b.at(0, 0, half, 0, () => {
      archedDoor(b, 0, 0.26, 0.44);
      if (top !== 'belfry') turned(b, 'ashlar', [0, 0.78, 0], [[0, 0.09], [0.02, 0.09]], true, 14);
      if (top !== 'belfry') turned(b, 'dark', [0, 0.78, 0], [[0.02, 0.065], [0.026, 0.065]], true, 14);
      b.box('team', 0, 0.5, 0.012, 0.3, 0.06, 0.02, 1.15);
    });
  });
  // a few graves behind the choir
  for (const [x, z] of [[1.0, 0.66], [0.72, 0.78], [1.06, -0.62]] as const) {
    b.box('stone', x, 0, z, 0.1, 0.13, 0.035, 1.05);
    b.box('stone', x, 0.13, z, 0.06, 0.03, 0.035, 1.05);
  }
}

export function cross(b: Builder, x: number, y: number, z: number): void {
  turned(b, 'ore', [x, y, z], [[0, 0.02], [0.03, 0.03], [0.06, 0.01]], false, 8);
  b.beam('ore', [x, y + 0.04, z], [x, y + 0.26, z], 0.02, 1.2);
  b.beam('ore', [x - 0.055, y + 0.18, z], [x + 0.055, y + 0.18, z], 0.02, 1.2);
}

/** A small mosque: one dome over a square room, a porch with three little ones, a slim minaret. */
function mosque(b: Builder): void {
  b.box('ashlar', 0, 0, 0, 2.2, 0.05, 1.8, 0.85);
  b.at(0.18, 0, -0.18, 0, () => {
    b.box('ashlar', 0, 0.05, 0, 1.2, 0.76, 1.1);
    b.box('ashlar', 0, 0.81, 0, 1.26, 0.045, 1.16, 1.1);
    turned(b, 'ashlar', [0, 0.85, 0], [[0, 0.52], [0.18, 0.52]], false, 16);
    dome(b, 0, 1.02, 0, 0.5, 0.1);
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 4, () => b.box('dark', 0, 0.89, 0.515, 0.07, 0.1, 0.008));
    eachWall(b, 1.2, 1.1, (w, side) => {
      if (side === 'front') return;
      for (const x of [-0.28, 0, 0.28]) { stoneWindow(b, x * w, 0.18, 0.1, 0.19, false); lancet(b, x * w, 0.5, 0.09, 0.2); }
    });
    b.at(0, 0, 0.72, 0, () => {
      b.box('ashlar', 0, 0.05, 0, 1.2, 0.04, 0.36, 1.05);
      for (const x of [-0.56, -0.19, 0.19, 0.56]) {
        turned(b, 'ashlar', [x, 0.09, 0.13], [[0, 0.045], [0.04, 0.032], [0.36, 0.03], [0.41, 0.05]], false, 10);
        b.box('brick', x, 0.5, 0.13, 0.1, 0.08, 0.07);
      }
      b.box('ashlar', 0, 0.56, 0, 1.26, 0.07, 0.38, 1.08);
      for (const x of [-0.39, 0, 0.39]) dome(b, x, 0.62, 0, 0.155, 0.04);
    });
    b.at(0, 0, 0.55, 0, () => {
      archedDoor(b, 0, 0.26, 0.42);
      b.box('team', 0, 0.49, 0.01, 0.5, 0.05, 0.016, 1.15);
    });
  });
  minaret(b, -0.72, -0.5, 2.1);
}

/** Red, white, red, on a shield. */
function bindenschild(b: Builder, x: number, y: number, z: number, size: number): void {
  for (const [i, surface] of (['team', 'plaster', 'team'] as const).entries()) b.box(surface, x, y + (2 - i) * size * 0.4, z, size * (i === 2 ? 0.7 : 1), size * 0.4, 0.014, 1.15);
  b.box('team', x, y - size * 0.2, z, size * 0.32, size * 0.2, 0.014, 1.15);
}

/** The Habichtsburg made small: a massive keep, the hall beside it, a wall around the yard. */
function castle(b: Builder): void {
  b.box('stone', 0, 0, 0, 2.36, 0.06, 2.2, 0.85);
  // hall with stepped gables
  const hall: HouseShape = { length: 1.3, depth: 0.86, wall: 0.86, roof: 0.66, cover: 'tile', walls: 'ashlar', base: 0.06, overhang: 0.02 };
  b.at(0.42, 0, -0.42, 0, () => {
    gabledVolume(b, hall);
    steppedGables(b, hall, 'ashlar');
    quoins(b, hall.length, hall.depth, 0.06, 0.92);
    b.box('stone', 0, 0.5, 0, hall.length + 0.04, 0.03, hall.depth + 0.04, 1.05);
    for (const x of [-0.34, 0, 0.34]) dormer(b, x, 0.96, hall.depth / 2 - 0.13, 'tile', 'plaster');
    eachWall(b, hall.length, hall.depth, (w, side) => {
      if (side === 'front') {
        archedDoor(b, 0.1, 0.24, 0.36);
        for (const x of [-0.38, -0.17, 0.33]) stoneWindow(b, x * w, 0.2, 0.09, 0.16, false);
        for (const x of [-0.38, -0.13, 0.13, 0.38]) stoneWindow(b, x * w, 0.6, 0.11, 0.2);
      } else if (side === 'right') for (const y of [0.2, 0.6]) for (const x of [-0.2, 0.2]) stoneWindow(b, x * w, y, 0.1, 0.17, y > 0.5);
    });
  });
  // keep
  b.at(-0.62, 0, -0.44, 0, () => {
    b.box('stone', 0, 0, 0, 0.92, 0.14, 0.92, 0.85);
    b.box('stone', 0, 0.14, 0, 0.82, 1.72, 0.82);
    quoins(b, 0.82, 0.82, 0.14, 1.86);
    b.box('planks', 0, 1.86, 0, 1.0, 0.3, 1.0, 0.85);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      for (const x of [-0.32, 0, 0.32]) b.beam('timber', [x, 1.66, 0.41], [x, 1.86, 0.49], 0.045);
      for (const x of [-0.27, 0, 0.27]) b.box('dark', x, 1.97, 0.501, 0.09, 0.09, 0.004);
      for (const y of [1.87, 2.15]) b.beam('timber', [-0.5, y, 0.5], [0.5, y, 0.5], 0.035);
      for (const y of [0.75, 1.2]) b.box('dark', 0.2, y, 0.411, 0.04, 0.2, 0.004);
      bindenschild(b, -0.08, 1.24, 0.42, 0.24);
    });
    pyramidRoof(b, 'tile', 0.6, 2.16, 0.62);
    flag(b, 0, 2.74, 0, 0.4);
  });
  // low wall with a gateway to the front
  for (const [x, z, w, d] of [[-0.72, 0.98, 0.84, 0.14], [0.72, 0.98, 0.84, 0.14], [-1.07, 0.55, 0.14, 1.0], [1.07, 0.55, 0.14, 1.0]] as const) {
    b.box('stone', x, 0.06, z, w, 0.36, d);
    const [along, steps] = [w > d ? w : d, w > d ? 4 : 5];
    for (let i = 0; i < steps; i++) {
      const at = -along / 2 + (along * (i + 0.5)) / steps;
      b.box('stone', x + (w > d ? at : 0), 0.42, z + (w > d ? 0 : at), w > d ? 0.12 : d === 1 ? 0.14 : w, 0.09, w > d ? d : 0.12, 1.05);
    }
  }
  for (const x of [-0.28, 0.28]) {
    b.box('ashlar', x, 0.06, 0.98, 0.18, 0.62, 0.2);
    pyramidRoof(b, 'tile', 0.14, 0.68, 0.17);
    b.box('team', x, 0.3, 1.09, 0.1, 0.26, 0.012, 1.15);
  }
}

/** The low house of the highlands: thick walls of field stones, thatch held down by ropes with stones, and peat smoke. */
function croft(b: Builder, length: number, depth: number): void {
  const shape: HouseShape = { length: length - 0.06, depth: depth - 0.06, wall: 0.3, roof: 0.36, cover: 'thatch', walls: 'stone', base: 0, overhang: 0.03 };
  b.box('stone', 0, 0, 0, length + 0.06, 0.12, depth + 0.06, 0.85);
  b.box('stone', 0, 0, 0, length, 0.3, depth, 0.95);
  gabledVolume(b, shape);
  const ridge = 0.3 + shape.roof + 0.07;
  const half = depth / 2 + 0.05;
  for (let i = 0; i < 6; i++) {
    const x = -length * 0.42 + (length * 0.84 * i) / 5;
    for (const side of [-1, 1]) {
      b.beam('timber', [x, ridge, 0], [x, 0.33, side * half], 0.014, 1.25);
      b.box('stone', x, 0.24, side * (half + 0.005), 0.07, 0.07, 0.05, 1.12);
    }
  }
  b.box('stone', -length * 0.24, 0.5, 0, 0.17, 0.3, 0.17, 0.9);
  b.box('stone', -length * 0.24, 0.8, 0, 0.21, 0.04, 0.21, 1.05);
  eachWall(b, length, depth, (w, side) => {
    if (side !== 'front') return;
    doorAt(b, 0.04, 0.16, 0.25);
    b.box('team', 0.04, 0.255, 0.03, 0.18, 0.035, 0.02, 1.1);
    for (const x of [-0.3, 0.32]) windowAt(b, x * w, 0.11, 0.09, 0.09, null);
  });
  // stack of peat
  b.at(length / 2 + 0.1, 0, 0.06, 0, () => { for (let i = 0; i < 3; i++) b.box('earth', 0, i * 0.055, 0, 0.12 - i * 0.02, 0.055, 0.34 - i * 0.07, 0.6 + i * 0.05); });
}

/** House of a merchant in a burgh: tall and narrow, with a round stair tower beside the door. */
function burghHouse(b: Builder, length: number, depth: number): void {
  const shape: HouseShape = { length, depth, wall: 0.78, roof: 0.5, cover: 'slate', walls: 'plaster', base: 0.05, overhang: 0.03 };
  b.box('stone', 0, 0, 0, length + 0.05, 0.055, depth + 0.05);
  gabledVolume(b, shape);
  steppedGables(b, shape, 'stone');
  quoins(b, length, depth, 0.05, 0.83);
  chimney(b, length * 0.3, 0, 1.42);
  b.at(-length * 0.3, 0, depth / 2 + 0.02, 0, () => {
    turned(b, 'stone', [0, 0, 0], [[0, 0.17], [0.95, 0.16]], false, 12);
    turned(b, 'slate', [0, 0, 0], [[0.93, 0.2], [0.95, 0.2], [1.32, 0.01]], false, 12);
    for (const y of [0.42, 0.72]) b.box('dark', 0, y, 0.16, 0.04, 0.12, 0.01);
    b.at(0, 0, 0.16, 0, () => doorAt(b, 0, 0.14, 0.24));
  });
  eachWall(b, length, depth, (w, side) => {
    if (side === 'front') for (const y of [0.14, 0.48]) for (const x of [0.02, 0.32]) stoneWindow(b, x * w, y, 0.1, 0.15, y > 0.3);
    else if (side === 'right') for (const y of [0.14, 0.48]) for (const x of [-0.2, 0.2]) stoneWindow(b, x * w, y, 0.09, 0.15, y > 0.3);
  });
}

/** White cross from corner to corner on the colour of the side. */
function saltire(b: Builder, x: number, y: number, z: number, w: number, h: number): void {
  b.box('team', x, y - h / 2, z, w, h, 0.012, 1.15);
  for (const side of [-1, 1]) b.beam('plaster', [x - (side * w) / 2, y - h / 2, z + 0.008], [x + (side * w) / 2, y + h / 2, z + 0.008], 0.03, 1.2);
}

/** Round turret that hangs on a corner. */
function bartizan(b: Builder, x: number, y: number, z: number, r = 0.13): void {
  turned(b, 'ashlar', [x, y, z], [[-0.2, 0.03], [-0.1, r * 0.75], [0, r]], false, 10);
  turned(b, 'stone', [x, y, z], [[0, r], [0.34, r]], false, 10);
  turned(b, 'slate', [x, y, z], [[0.33, r * 1.22], [0.35, r * 1.22], [0.66, 0.008]], false, 10);
}

/** Merlons around a square roof walk. */
function parapet(b: Builder, half: number, y: number, count: number): void {
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.box('stone', 0, y, half - 0.03, half * 2, 0.1, 0.06, 1.02);
    for (let k = 0; k < count; k++) b.box('stone', -half + (half * 2 * (k + 0.5)) / count, y + 0.1, half - 0.03, half / count, 0.09, 0.06, 1.05);
    for (let k = 0; k < count + 1; k++) b.box('ashlar', -half + 0.05 + ((half * 2 - 0.1) * k) / count, y - 0.07, half - 0.05, 0.05, 0.07, 0.07, 1.05);
  });
}

/** Seat of a lord: a tall house shaped like an L, turrets on its corners, and a wall around the yard. */
function towerHouse(b: Builder, rich = false): void {
  const walls: Surface = rich ? 'plaster' : 'stone';
  b.box('stone', 0, 0, 0, 2.36, 0.06, 2.2, 0.85);
  const main: HouseShape = { length: 1.2, depth: 0.84, wall: 1.42, roof: 0.52, cover: 'slate', walls, base: 0.06, overhang: 0.01 };
  b.at(-0.24, 0, -0.42, 0, () => {
    b.box('stone', 0, 0.06, 0, 1.28, 0.12, 0.92, 0.85);
    gabledVolume(b, main);
    steppedGables(b, main, 'stone');
    quoins(b, main.length, main.depth, 0.18, 1.46);
    b.box('ashlar', 0, 0.62, 0, 1.23, 0.03, 0.87, 1.05);
    for (const [x, z] of [[-0.6, 0.42], [-0.6, -0.42], [0.6, -0.42]] as const) bartizan(b, x, 1.3, z);
    for (const side of [-1, 1]) {
      b.box('stone', side * 0.53, 1.8, 0, 0.13, 0.42, 0.24, 0.95);
      b.box('stone', side * 0.53, 2.22, 0, 0.17, 0.04, 0.28, 1.05);
    }
    eachWall(b, main.length, main.depth, (w, side) => {
      if (side === 'back') return;
      for (const y of [0.3, 0.76, 1.1]) for (const x of side === 'front' ? [-0.36, -0.12] : [-0.2, 0.2]) stoneWindow(b, x * w, y, 0.1, y < 0.5 ? 0.1 : 0.17, y > 0.5);
    });
    if (rich) for (const x of [-0.3, 0.02]) dormer(b, x, 1.52, main.depth / 2 - 0.1, 'slate', 'plaster');
  });
  // the wing with the stairs, higher than the house
  b.at(0.34, 0, 0.14, 0, () => {
    b.box('stone', 0, 0.06, 0, 0.66, 0.12, 0.66, 0.85);
    b.box(walls, 0, 0.06, 0, 0.58, 1.78, 0.58);
    quoins(b, 0.58, 0.58, 0.18, 1.8);
    parapet(b, 0.34, 1.84, 4);
    const cap: HouseShape = { length: 0.46, depth: 0.44, wall: 0.12, roof: 0.3, cover: 'slate', walls: 'stone', base: 1.84, overhang: 0.02 };
    gabledVolume(b, cap);
    steppedGables(b, cap, 'stone');
    flag(b, 0, 2.24, 0, 0.42);
    b.at(0, 0, 0.29, 0, () => {
      archedDoor(b, 0, 0.22, 0.36);
      saltire(b, 0, 0.68, 0.012, 0.26, 0.22);
      for (const y of [0.98, 1.4]) stoneWindow(b, 0, y, 0.1, 0.17, true);
    });
    b.at(0.29, 0, 0, Math.PI / 2, () => { for (const y of [0.4, 0.98, 1.4]) b.box('dark', 0, y, 0.004, 0.05, 0.16, 0.01); });
  });
  // low wall around the yard
  for (const [x, z, w, d] of [[-0.62, 0.98, 1.0, 0.13], [0.86, 0.98, 0.52, 0.13], [-1.08, 0.5, 0.13, 1.0], [1.08, 0.28, 0.13, 1.5]] as const) {
    b.box('stone', x, 0.06, z, w, 0.3, d);
    b.box('stone', x, 0.36, z, w + 0.03, 0.05, d + 0.03, 1.08);
  }
  for (const x of [-0.08, 0.56]) {
    b.box('ashlar', x, 0.06, 0.98, 0.16, 0.5, 0.18);
    pyramidRoof(b, 'slate', 0.11, 0.56, 0.13);
    b.box('team', x, 0.24, 1.08, 0.09, 0.22, 0.012, 1.15);
  }
}

/** Tower of the borders: a parapet all around and a small roof inside it, with a basket for the beacon. */
function peelTower(b: Builder): void {
  b.box('stone', 0, 0, 0, 0.9, 0.14, 0.9, 0.85);
  b.box('stone', 0, 0, 0, 0.8, 1.6, 0.8);
  quoins(b, 0.8, 0.8, 0.14, 1.56);
  parapet(b, 0.46, 1.6, 5);
  const cap: HouseShape = { length: 0.62, depth: 0.52, wall: 0.14, roof: 0.36, cover: 'slate', walls: 'stone', base: 1.6, overhang: 0.02 };
  gabledVolume(b, cap);
  steppedGables(b, cap, 'stone');
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.box('dark', 0, 0.62, 0.401, 0.04, 0.2, 0.004);
    saltire(b, 0, 1.18, 0.408, 0.22, 0.24);
  });
  b.at(0, 0, 0.4, 0, () => doorAt(b, 0, 0.17, 0.28));
  for (let i = 0; i < 6; i++) {
    const [u, v] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)];
    b.beam('dark', [0.36 + u * 0.03, 1.75, 0.36 + v * 0.03], [0.36 + u * 0.075, 1.95, 0.36 + v * 0.075], 0.014, 1.4);
  }
  turned(b, 'timber', [0.36, 1.75, 0.36], [[0.04, 0.03], [0.14, 0.055], [0.22, 0.01]], false, 6);
  flag(b, 0, 2.08, 0, 0.36);
}

/** Longhouse of the north: low walls held by leaning posts, a steep roof of shingles, thatch or turf. */
function norseHouse(b: Builder, length: number, depth: number, cover: Surface): void {
  const shape: HouseShape = { length, depth, wall: 0.3, roof: 0.5, cover, walls: 'planks', base: 0.05, overhang: 0.08 };
  b.box('stone', 0, 0, 0, length + 0.06, 0.07, depth + 0.06);
  gabledVolume(b, shape);
  crossedGables(b, shape, 0.07);
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = -length / 2 + 0.06 + ((length - 0.12) * i) / 4;
    b.beam('timber', [x, 0, side * (depth / 2 + 0.17)], [x, 0.33, side * (depth / 2 + 0.01)], 0.042, 1.2);
  }
  // hole for the smoke
  b.box('timber', length * 0.12, 0.8, 0, 0.18, 0.09, 0.12, 0.8);
  eachWall(b, length, depth, (w, side) => {
    if (side === 'front') {
      doorAt(b, -w * 0.2, 0.16, 0.24);
      hungShield(b, w * 0.1, 0.2, 0.01, 0.075, true);
      hungShield(b, w * 0.33, 0.2, 0.01, 0.075, false);
    } else if (side === 'right') hungShield(b, 0, 0.42, 0.01, 0.085, true);
  });
}

/** Wattle and daub between posts under deep thatch. */
function saxonHouse(b: Builder, length: number, depth: number): void {
  const shape: HouseShape = { length, depth, wall: 0.36, roof: 0.56, cover: 'thatch', walls: 'plaster', base: 0.03, overhang: 0.13 };
  b.box('timber', 0, 0, 0, length + 0.04, 0.05, depth + 0.04, 0.9);
  gabledVolume(b, shape);
  gableBoards(b, shape);
  eachWall(b, length, depth, (w, side) => {
    const posts = side === 'front' || side === 'back' ? 5 : 3;
    for (let i = 0; i < posts; i++) b.box('timber', -w / 2 + (w * i) / (posts - 1), 0.03, 0.01, 0.05, 0.36, 0.035, 1.1);
    b.box('timber', 0, 0.36, 0.01, w, 0.035, 0.035, 1.1);
    if (side === 'front') {
      doorAt(b, w * 0.13, 0.16, 0.27);
      windowAt(b, -w * 0.13, 0.19, 0.1, 0.1, 'team');
      windowAt(b, -w * 0.37, 0.19, 0.1, 0.1, 'team');
    } else if (side === 'right') windowAt(b, depth * 0.24, 0.19, 0.09, 0.1, 'team');
  });
}

/** The hall of a chief, or of a king of Wessex with a bell turret. */
function woodenHall(b: Builder, norse: boolean): void {
  b.box('planks', 0, 0, 0, 2.34, 0.05, 1.9, 0.8);
  const shape: HouseShape = { length: 2.0, depth: 1.15, wall: 0.5, roof: 0.8, cover: norse ? 'shingle' : 'thatch', walls: norse ? 'planks' : 'plaster', base: 0.12, overhang: 0.13 };
  b.at(0, 0, -0.18, 0, () => {
    b.box('stone', 0, 0.05, 0, shape.length + 0.08, 0.1, shape.depth + 0.08);
    gabledVolume(b, shape);
    if (norse) crossedGables(b, shape, 0.12, true);
    else gableBoards(b, shape);
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
      const x = -0.94 + (1.88 * i) / 7;
      if (norse) b.beam('timber', [x, 0.05, side * 0.76], [x, 0.6, side * 0.58], 0.05, 1.25);
      else b.box('timber', x, 0.12, side * 0.585, 0.06, 0.5, 0.04, 1.1);
    }
    eachWall(b, shape.length, shape.depth, (w, side) => {
      if (side === 'front') {
        if (norse) for (const [i, x] of [-0.4, -0.28, 0.28, 0.4].entries()) hungShield(b, x * w, 0.4, 0.02, 0.1, i % 2 === 0);
        else for (const x of [-0.4, -0.26, 0.26, 0.4]) windowAt(b, x * w, 0.3, 0.12, 0.17, 'team');
      } else if (side === 'right') {
        if (norse) hungShield(b, 0, 0.85, 0.02, 0.13, true);
        else windowAt(b, 0, 0.8, 0.14, 0.18, 'team');
      }
    });
    if (norse) b.box('timber', 0.35, 1.32, 0, 0.3, 0.12, 0.2, 0.8);
    else {
      b.box('planks', 0, 1.18, 0, 0.36, 0.42, 0.36, 0.9);
      for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.box('dark', 0, 1.42, 0.181, 0.14, 0.13, 0.004));
      pyramidRoof(b, 'shingle', 0.25, 1.6, 0.4);
    }
  });
  // porch, its gable looks to the front
  b.at(0, 0, 0.6, -Math.PI / 2, () => {
    const porch: HouseShape = { length: 0.5, depth: 0.62, wall: 0.52, roof: 0.42, cover: shape.cover, walls: shape.walls, base: 0.05, overhang: 0.09 };
    gabledVolume(b, porch);
    if (norse) crossedGables(b, porch, 0.08, true);
    else gableBoards(b, porch);
  });
  b.at(0, 0, 0.855, 0, () => {
    doorAt(b, 0, 0.28, 0.42);
    for (const x of [-0.25, 0.25]) b.box('timber', x, 0.05, 0, 0.06, 0.52, 0.05, 1.2);
    b.box('team', 0, 0.62, 0.01, 0.16, 0.2, 0.012, 1.15);
  });
  flag(b, -0.98, 1.36, -0.18, 0.42);
}

/** Low wall of field stones under a cone of thatch. */
function roundHouse(b: Builder, r: number): void {
  const [wall, top] = [0.3, 0.3 + r * 1.5];
  turned(b, 'stone', [0, 0, 0], [[0, r * 1.04], [wall, r]], false, 14);
  turned(b, 'thatch', [0, 0, 0], [[wall - 0.07, r * 1.24], [wall - 0.01, r * 1.26], [wall + (top - wall) * 0.5, r * 0.68], [top, 0.05]], false, 14);
  // the tip is bound together, and ropes hold the thatch
  turned(b, 'timber', [0, 0, 0], [[top - 0.05, 0.06], [top + 0.05, 0.045]], false, 8);
  for (let i = 0; i < 7; i++) {
    const [u, v] = [Math.cos(((i + 0.5) * 2 * Math.PI) / 7), Math.sin(((i + 0.5) * 2 * Math.PI) / 7)];
    const mid = wall + (top - wall) * 0.5;
    b.beam('timber', [u * r * 1.27, wall, v * r * 1.27], [u * r * 0.7, mid + 0.01, v * r * 0.7], 0.014, 1.2);
    b.beam('timber', [u * r * 0.7, mid + 0.01, v * r * 0.7], [u * 0.06, top, v * 0.06], 0.014, 1.2);
  }
  // porch
  b.at(0, 0, r * 1.08, 0, () => {
    for (const x of [-0.12, 0.12]) b.box('timber', x, 0, 0.05, 0.045, 0.34, 0.045, 1.2);
    doorAt(b, 0, 0.17, 0.27);
    b.at(0, 0, 0, -Math.PI / 2, () => gabledVolume(b, { length: 0.3, depth: 0.26, wall: 0.02, roof: 0.14, cover: 'thatch', walls: 'planks', base: 0.3, overhang: 0.05 }));
    b.box('team', 0, 0.3, 0.175, 0.13, 0.05, 0.01, 1.15);
  });
}

/** Carved stone: crescent with a broken arrow and a serpent, in lines of paint. */
export function symbolStone(b: Builder, height: number): void {
  const k = height;
  b.box('earth', 0, 0, 0, k * 0.62, 0.03, k * 0.34, 0.9);
  b.box('stone', 0, 0, 0, k * 0.46, k * 0.82, k * 0.14, 1.12);
  b.box('stone', 0, k * 0.82, 0, k * 0.36, k * 0.12, k * 0.12, 1.12);
  const z = k * 0.075;
  const line = (surface: Surface, points: [number, number][]) => {
    for (let i = 0; i + 1 < points.length; i++) b.beam(surface, [points[i]![0] * k, points[i]![1] * k, z], [points[i + 1]![0] * k, points[i + 1]![1] * k, z], k * 0.022, 1);
  };
  const arc = (x: number, y: number, r: number, from: number, to: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const a = from + ((to - from) * i) / 8; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
  // the horns of the crescent look down, the arrow is broken over it
  line('plaster', [...arc(0, 0.62, 0.17, 0, Math.PI), ...arc(0, 0.6, 0.1, Math.PI, 0), [0.17, 0.62]]);
  line('team', [[-0.18, 0.56], [0, 0.86], [0.18, 0.56]]);
  // a serpent winds itself around a staff bent like a Z
  line('plaster', Array.from({ length: 13 }, (_, n): [number, number] => [-0.17 + (0.34 * n) / 12, 0.32 + Math.sin(n * 1.05) * 0.075]));
  line('team', [[-0.17, 0.45], [0.02, 0.42], [-0.02, 0.2], [0.17, 0.17]]);
}

/** Tower of stones laid without mortar, wide below and narrow above. */
/** Tall and slender, with a cap of stone and the door high above the ground, as beside the monasteries of Ireland. */
export function slenderTower(b: Builder, height: number, r: number): void {
  turned(b, 'stone', [0, 0, 0], [[0, r * 1.22], [height * 0.06, r * 1.18], [height * 0.07, r], [height * 0.78, r * 0.8]], false, 16);
  turned(b, 'stone', [0, 0, 0], [[height * 0.78, r * 0.88], [height * 0.8, r * 0.88], [height, 0.02]], false, 16);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.box('dark', 0, height * 0.69, r * 0.815, r * 0.24, height * 0.065, 0.03));
  b.at(0, 0, 0, 0, () => {
    b.box('ashlar', 0, height * 0.17, r * 0.97, r * 0.62, height * 0.15, 0.05, 1.15);
    b.box('dark', 0, height * 0.18, r * 0.99, r * 0.38, height * 0.12, 0.05);
    b.box('dark', 0, height * 0.47, r * 0.885, r * 0.16, height * 0.05, 0.03);
  });
}

/** Cross with a ring around its middle, carved from one stone. */
export function highCross(b: Builder, height: number): void {
  const k = height;
  b.box('stone', 0, 0, 0, k * 0.44, k * 0.12, k * 0.34, 0.9);
  b.box('ashlar', 0, k * 0.12, 0, k * 0.16, k * 0.88, k * 0.12, 1.15);
  b.box('ashlar', 0, k * 0.64, 0, k * 0.56, k * 0.13, k * 0.11, 1.15);
  const at = (i: number): [number, number, number] => [Math.cos((i * Math.PI) / 8) * k * 0.2, k * 0.705 + Math.sin((i * Math.PI) / 8) * k * 0.2, 0];
  for (let i = 0; i < 16; i++) b.beam('ashlar', at(i), at(i + 1), k * 0.06, 1.05);
  for (const y of [0.24, 0.38, 0.52]) b.box('stone', 0, k * y, k * 0.061, k * 0.1, k * 0.09, 0.006, 1.2);
}

/** A bank of earth with a fence around the house; the opening looks to the front. */
function bank(b: Builder, rx: number, rz: number, gap: number, posts: number): void {
  for (let i = 0; i < posts; i++) {
    const a = (i * 2 * Math.PI) / posts;
    const [x, z] = [Math.cos(a) * rx, Math.sin(a) * rz];
    if (z > 0 && Math.abs(x) < gap) continue;
    b.at(x, 0, z, -a, () => {
      b.box('turf', 0, 0, 0, 0.17, 0.1, (7 * Math.max(rx, rz)) / posts, 0.92 + ((i * 5) % 3) * 0.06);
      b.box('timber', 0, 0.08, 0, 0.035, 0.2 + ((i * 7) % 3) * 0.02, 0.035, 1.15);
    });
    const next = ((i + 1) * 2 * Math.PI) / posts;
    const [nx, nz] = [Math.cos(next) * rx, Math.sin(next) * rz];
    if (!(nz > 0 && Math.abs(nx) < gap)) for (const y of [0.15, 0.22]) b.beam('timber', [x, y, z], [nx, y, nz], 0.022, 1);
  }
}

/** The farm of a free man: a house of wattle and thatch inside its ring. */
function rath(b: Builder, wide: boolean): void {
  b.box('earth', 0, 0, 0, 1.25, 0.025, 1.1, 0.95);
  bank(b, 0.7, 0.6, 0.2, 22);
  b.at(0, 0, -0.08, 0, () => {
    if (!wide) return roundHouse(b, 0.4);
    const shape: HouseShape = { length: 0.95, depth: 0.58, wall: 0.3, roof: 0.5, cover: 'thatch', walls: 'plaster', base: 0.03, overhang: 0.1 };
    gabledVolume(b, shape);
    crossedGables(b, shape, 0.07);
    eachWall(b, shape.length, shape.depth, (w, side) => {
      if (side !== 'front') return;
      doorAt(b, 0, 0.17, 0.27);
      for (const x of [-0.3, 0.3]) windowAt(b, x * w, 0.15, 0.1, 0.1, 'team');
    });
  });
}

/** Seat of a king, after the rock of Cashel: the hall, a steep chapel of stone, the slender tower and a high cross. */
function cashel(b: Builder): void {
  b.box('stone', 0, 0, 0, 2.36, 0.05, 2.2, 0.85);
  const hall: HouseShape = { length: 1.5, depth: 0.85, wall: 0.5, roof: 0.72, cover: 'thatch', walls: 'planks', base: 0.05, overhang: 0.12 };
  b.at(0.32, 0, -0.38, 0, () => {
    b.box('stone', 0, 0.05, 0, hall.length + 0.06, 0.12, hall.depth + 0.06);
    gabledVolume(b, hall);
    crossedGables(b, hall, 0.1);
    eachWall(b, hall.length, hall.depth, (w, side) => {
      if (side === 'front') {
        doorAt(b, w * 0.2, 0.24, 0.4);
        for (const x of [-0.38, -0.2, 0, 0.4]) windowAt(b, x * w, 0.26, 0.11, 0.15, 'team');
      } else if (side === 'right') hungShield(b, 0, 0.72, 0.02, 0.13, true);
    });
    flag(b, 0.72, 1.28, 0, 0.42);
  });
  b.at(-0.82, 0.04, -0.5, 0, () => slenderTower(b, 2.75, 0.27));
  const chapel: HouseShape = { length: 0.8, depth: 0.5, wall: 0.38, roof: 0.62, cover: 'slate', walls: 'ashlar', base: 0.05, overhang: 0.03 };
  b.at(-0.55, 0, 0.42, 0, () => {
    gabledVolume(b, chapel);
    gableBoards(b, chapel);
    eachWall(b, chapel.length, chapel.depth, (w, side) => {
      if (side === 'front') { archedDoor(b, -w * 0.12, 0.17, 0.28); stoneWindow(b, w * 0.27, 0.16, 0.08, 0.14); }
      else if (side === 'right') stoneWindow(b, 0, 0.2, 0.1, 0.18);
    });
  });
  b.at(0.5, 0.04, 0.6, 0.15, () => highCross(b, 0.82));
  // low wall of field stones, open to the front
  for (let i = 0; i < 28; i++) {
    const a = (i * 2 * Math.PI) / 28;
    const [x, z] = [Math.cos(a) * 1.12, Math.sin(a) * 1.03];
    if (z > 0.6 && x > -0.15 && x < 0.95) continue;
    b.at(x, 0, z, -a, () => b.box('stone', 0, 0, 0, 0.14, 0.18 + ((i * 7) % 4) * 0.025, 0.26, 0.95 + ((i * 3) % 4) * 0.06));
  }
}

function roundTower(b: Builder): void {
  b.box('earth', 0, 0, 0, 0.98, 0.05, 0.98, 0.9);
  slenderTower(b, 2.9, 0.4);
  // ladder up to the door
  for (const x of [-0.08, 0.08]) b.beam('timber', [x, 0, 0.49], [x, 0.54, 0.41], 0.025, 1.2);
  for (let i = 1; i < 6; i++) b.beam('timber', [-0.09, i * 0.09, 0.49 - i * 0.0135], [0.09, i * 0.09, 0.49 - i * 0.0135], 0.02, 1.3);
  for (const a of [Math.PI / 2, Math.PI, -Math.PI / 2]) b.at(0, 0, 0, a, () => b.box('team', 0, 1.05, 0.375, 0.15, 0.42, 0.012, 1.1));
  b.box('team', 0, 1.0, 0.375, 0.15, 0.34, 0.012, 1.1);
  flag(b, 0, 2.86, 0, 0.36);
}

function broch(b: Builder): void {
  b.box('earth', 0, 0, 0, 0.98, 0.05, 0.98, 0.9);
  turned(b, 'stone', [0, 0, 0], [[0, 0.5], [0.35, 0.475], [0.8, 0.42], [1.25, 0.385], [1.5, 0.39]], false, 16);
  turned(b, 'planks', [0, 0, 0], [[1.5, 0.47], [1.74, 0.48]], false, 16);
  for (let i = 0; i < 16; i++) {
    const [u, v] = [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)];
    b.beam('timber', [u * 0.48, 1.48, v * 0.48], [u * 0.49, 1.8, v * 0.49], 0.035, 1.2);
    if (i % 4 === 2) b.box('timber', u * 0.4, 1.72, v * 0.4, 0.05, 0.32, 0.05, 1.1);
  }
  turned(b, 'turf', [0, 0, 0], [[1.96, 0.58], [2.0, 0.58], [2.4, 0.05]], false, 14);
  flag(b, 0, 2.38, 0, 0.36);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.box('dark', 0, 1.02, 0.405, 0.07, 0.14, 0.02);
    b.box('team', 0, 1.52, 0.475, 0.2, 0.2, 0.02, 1.15);
  });
  b.at(0, 0, 0.485, 0, () => {
    doorAt(b, 0, 0.18, 0.28);
    b.box('stone', 0, 0.3, 0.01, 0.34, 0.07, 0.07, 1.15);
  });
}

/** Seat of a king: a great round hall inside a ring of stones, with a carved stone at the gate. */
function kingsFort(b: Builder): void {
  b.box('earth', 0, 0, 0, 2.36, 0.04, 2.2, 0.9);
  b.at(0, 0, -0.16, 0, () => {
    turned(b, 'stone', [0, 0, 0], [[0, 0.86], [0.52, 0.8]], false, 20);
    for (let i = 0; i < 20; i++) {
      const [u, v] = [Math.cos((i * Math.PI) / 10), Math.sin((i * Math.PI) / 10)];
      b.beam('timber', [u * 1.0, 0, v * 1.0], [u * 0.94, 0.5, v * 0.94], 0.045, 1.2);
    }
    turned(b, 'thatch', [0, 0, 0], [[0.42, 1.02], [0.5, 1.04], [1.0, 0.62], [1.2, 0.5]], false, 20);
    // smoke leaves between the two roofs
    turned(b, 'pitch', [0, 0, 0], [[1.18, 0.4], [1.32, 0.4]], false, 16);
    turned(b, 'thatch', [0, 0, 0], [[1.3, 0.54], [1.35, 0.55], [1.95, 0.05]], false, 16);
    turned(b, 'timber', [0, 0, 0], [[1.9, 0.065], [2.0, 0.05]], false, 8);
    flag(b, 0, 1.98, 0, 0.42);
  });
  b.at(0, 0, 0.78, -Math.PI / 2, () => {
    const porch: HouseShape = { length: 0.5, depth: 0.6, wall: 0.48, roof: 0.36, cover: 'thatch', walls: 'planks', base: 0.04, overhang: 0.08 };
    gabledVolume(b, porch);
    crossedGables(b, porch, 0.08);
  });
  b.at(0, 0, 1.035, 0, () => {
    doorAt(b, 0, 0.26, 0.4);
    b.box('team', 0, 0.55, 0.01, 0.17, 0.18, 0.012, 1.15);
  });
  // ring of stones, open to the front
  for (let i = 0; i < 26; i++) {
    const a = (i * 2 * Math.PI) / 26;
    const [x, z] = [Math.cos(a) * 1.1, Math.sin(a) * 1.02];
    if (z > 0.72 && Math.abs(x) < 0.75) continue;
    b.at(x, 0, z, -a, () => b.box('stone', 0, 0, 0, 0.15, 0.2 + ((i * 7) % 4) * 0.03, 0.27, 0.95 + ((i * 3) % 4) * 0.06));
  }
  b.at(0.66, 0, 0.92, 0.12, () => symbolStone(b, 0.8));
  b.at(-0.62, 0, 0.96, -0.2, () => symbolStone(b, 0.55));
}

/** Logs side by side with sharpened ends, along x at depth `z`. */
function logRow(b: Builder, from: number, to: number, z: number, low: number, high: number): void {
  const count = Math.max(1, Math.round((to - from) / 0.115));
  const wide = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const x = from + wide * (i + 0.5);
    const top = high + (((i * 7) % 5) - 2) * 0.012;
    b.box('bark', x, low, z, wide * 0.94, top - low, wide, 0.95 + ((i * 3) % 4) * 0.08);
    const [r, y] = [(wide * 0.94) / 2, top];
    const tip: [number, number, number] = [x, y + 0.1, z];
    const c = [[x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r]] as [number, number, number][];
    for (let k = 0; k < 4; k++) b.triangle('timber', [c[k]!, c[(k + 1) % 4]!, tip], 1.35);
  }
}

/** As long and as high as a piece of stone wall: earth and logs on both sides, boards to walk on between them. */
function palisade(b: Builder): void {
  b.at(0, 0, 0, Math.PI / 2, () => {
    for (const side of [-1, 1]) {
      logRow(b, -0.5, 0.5, side * 0.15, 0, 0.92);
      for (const y of [0.34, 0.7]) b.box('timber', 0, y, side * 0.215, 1, 0.045, 0.03, 0.85);
    }
    b.box('planks', 0, WALL_HEIGHT, 0, 1, 0.02, 0.24, 0.8);
    b.box('earth', 0, 0, 0, 1, 0.09, 0.56, 0.9);
  });
}

function palisadePost(b: Builder): void {
  b.box('earth', 0, 0, 0, 0.66, 0.09, 0.66, 0.9);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    logRow(b, -0.27, 0.27, 0.24, 0, 1.24);
    for (const y of [0.4, 0.95]) b.box('timber', 0, y, 0.305, 0.6, 0.05, 0.03, 0.85);
    b.box('team', 0, 1.0, 0.322, 0.34, 0.1, 0.012, 1.1);
  });
  b.box('planks', 0, 1.18, 0, 0.44, 0.03, 0.44, 0.8);
}

/** Same opening as the stone gate, passage along x. */
function palisadeGate(b: Builder): void {
  b.at(0, 0, 0, Math.PI / 2, () => {
    const half = 0.36;
    for (const side of [-1, 1]) {
      for (const [from, to] of [[-1, -half - 0.08], [half + 0.08, 1]] as const) logRow(b, from, to, side * 0.16, 0, 1.06);
      logRow(b, -half, half, side * 0.16, 0.76, 1.06);
      b.box('timber', 0, 0.72, side * 0.18, 2, 0.07, 0.06, 0.85);
      for (const x of [-half - 0.04, half + 0.04]) b.box('timber', x, 0, side * 0.17, 0.1, 1.24, 0.12, 1.1);
      b.at(0, 0, 0, side === 1 ? 0 : Math.PI, () => {
        hungShield(b, 0, 0.92, 0.235, 0.13, true);
      });
    }
    b.box('planks', 0, 1.02, 0, 2, 0.02, 0.26, 0.8);
    gateWings(b, half, 0.215, () => 0.7);
  });
}

/** Watchtower: a box of logs, a platform on struts and a roof on posts. */
function watchtower(b: Builder, cover: Surface): void {
  b.box('earth', 0, 0, 0, 0.98, 0.09, 0.98, 0.9);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    logRow(b, -0.36, 0.36, 0.33, 0, 1.28);
    b.box('timber', 0.36, 0, 0.36, 0.1, 1.95, 0.1, 1.1);
    for (const y of [0.42, 0.9]) b.box('timber', 0, y, 0.39, 0.76, 0.05, 0.03, 0.85);
    for (const x of [-0.3, 0.3]) b.beam('timber', [x, 1.12, 0.36], [x, 1.38, 0.5], 0.05, 1.2);
    b.box('planks', 0, 1.4, 0.47, 0.98, 0.25, 0.04, 0.9);
    b.box('timber', 0, 1.65, 0.47, 1.02, 0.035, 0.06, 1.2);
    hungShield(b, -0.24, 1.52, 0.492, 0.1, i % 2 === 0);
    hungShield(b, 0.24, 1.52, 0.492, 0.1, i % 2 === 1);
    b.box('team', 0, 0.98, 0.408, 0.14, 0.26, 0.01, 1.1);
  });
  b.box('planks', 0, 1.37, 0, 0.98, 0.04, 0.98, 0.8);
  pyramidRoof(b, cover, 0.6, 1.93, 0.52);
  flag(b, 0, 2.42, 0, 0.34);
}

/** House of the Engadine: thick white walls, funnel windows, an oriel and the round door to the Sulèr. The gable looks to the front. */
function engadin(b: Builder, width: number, depth: number, rich = false): void {
  const wall = 0.74;
  const shape: HouseShape = { length: depth, depth: width, wall, roof: 0.3, cover: rich ? 'slate' : 'shingle', walls: 'plaster', base: 0.03, overhang: 0.13 };
  b.box('stone', 0, 0, 0, width + 0.06, 0.09, depth + 0.06);
  b.at(0, 0, 0, -Math.PI / 2, () => {
    gabledVolume(b, shape);
    gableBoards(b, shape);
    roofStones(b, shape);
  });
  chimney(b, -width * 0.22, -depth * 0.2, 1.22);
  eachWall(b, width, depth, (w, side) => {
    bands(b, w, 0.09, 0.03 + wall, rich);
    if (side === 'front') {
      archedDoor(b, -w * 0.17, 0.3, 0.38);
      funnelWindow(b, w * 0.27, 0.16, 0.1, 0.12, rich);
      funnelWindow(b, -w * 0.3, 0.52, 0.09, 0.11, rich);
      oriel(b, w * 0.12, 0.44, 0.24, 0.24);
      funnelWindow(b, 0, 0.83, 0.07, 0.08, rich);
    } else if (side === 'right') {
      for (const x of [-0.28, 0.06, 0.32]) funnelWindow(b, x * w, 0.5, 0.09, 0.11, rich);
      for (const x of [-0.2, 0.26]) funnelWindow(b, x * w, 0.18, 0.09, 0.11, rich);
    }
  });
  b.box('timber', width * 0.27, 0.03, depth / 2 + 0.1, 0.28, 0.07, 0.09); // the bench beside the door
}

/** Log house on a stone base, with a gallery under the roof. */
function logs(b: Builder): void {
  const [width, depth] = [0.98, 0.92];
  b.box('stone', 0, 0, 0, width + 0.04, 0.24, depth + 0.04);
  const shape: HouseShape = { length: depth, depth: width, wall: 0.46, roof: 0.3, cover: 'shingle', walls: 'planks', base: 0.24, overhang: 0.16 };
  b.at(0, 0, 0, -Math.PI / 2, () => {
    gabledVolume(b, shape);
    gableBoards(b, shape);
    roofStones(b, shape);
  });
  // the logs cross at the corners
  for (let y = 0.28; y < 0.7; y += 0.083) {
    for (const z of [-1, 1]) b.beam('timber', [-width / 2 - 0.06, y, (z * depth) / 2], [width / 2 + 0.06, y, (z * depth) / 2], 0.05, 1.45);
    for (const x of [-1, 1]) b.beam('timber', [(x * width) / 2, y + 0.04, -depth / 2 - 0.06], [(x * width) / 2, y + 0.04, depth / 2 + 0.06], 0.05, 1.3);
  }
  eachWall(b, width + 0.05, depth + 0.05, (w, side) => {
    if (side === 'front') {
      doorAt(b, -w * 0.24, 0.15, 0.22);
      for (const x of [-0.27, 0, 0.27]) windowAt(b, x * w, 0.36, 0.1, 0.12, 'team');
    } else if (side === 'right') for (const x of [-0.2, 0.2]) windowAt(b, x * w, 0.36, 0.1, 0.12, 'team');
  });
  b.at(0, 0.62, depth / 2 + 0.07, 0, () => {
    b.box('planks', 0, 0, 0, width, 0.025, 0.14, 0.8);
    for (let i = 0; i <= 8; i++) b.beam('timber', [-width / 2 + (width * i) / 8, 0.02, 0.06], [-width / 2 + (width * i) / 8, 0.14, 0.06], 0.02, 1.3);
    b.beam('timber', [-width / 2, 0.15, 0.06], [width / 2, 0.15, 0.06], 0.028, 1.3);
  });
}

/** Town centre of the Swiss: a great Engadine house with its bell tower. */
function engadinHall(b: Builder, rich = false): void {
  const [width, depth, wall] = [1.42, 1.5, 0.98];
  const cover: Surface = rich ? 'slate' : 'shingle';
  b.box('stone', 0, 0, 0, 2.3, 0.05, 1.9);
  b.at(0.3, 0, -0.05, 0, () => {
    const shape: HouseShape = { length: depth, depth: width, wall, roof: 0.44, cover, walls: 'plaster', base: 0.05, overhang: 0.16 };
    b.box('stone', 0, 0.05, 0, width + 0.07, 0.1, depth + 0.07);
    b.at(0, 0, 0, -Math.PI / 2, () => {
      gabledVolume(b, shape);
      gableBoards(b, shape);
      roofStones(b, shape);
    });
    chimney(b, width * 0.25, -depth * 0.22, 1.62);
    eachWall(b, width, depth, (w, side) => {
      bands(b, w, 0.15, 0.05 + wall, true);
      if (side === 'front') {
        archedDoor(b, 0, 0.42, 0.54);
        for (const x of [-0.36, 0.36]) funnelWindow(b, x * w, 0.26, 0.11, 0.14, true);
        for (const x of [-0.37, 0.37]) funnelWindow(b, x * w, 0.68, 0.11, 0.14, true);
        oriel(b, 0, 0.62, 0.34, 0.3);
        funnelWindow(b, 0, 1.13, 0.1, 0.12, true);
        for (const x of [-0.2, 0.2]) b.box('team', x * w, 0.62, 0.02, 0.09, 0.34, 0.01, 1.1);
      } else if (side === 'right') {
        for (const x of [-0.36, -0.12, 0.12, 0.36]) funnelWindow(b, x * w, 0.68, 0.1, 0.13, rich);
        for (const x of [-0.24, 0.24]) funnelWindow(b, x * w, 0.26, 0.1, 0.13, rich);
      }
    });
  });
  // bell tower with paired openings
  b.at(-0.76, 0, -0.42, 0, () => {
    b.box('plaster', 0, 0.05, 0, 0.5, 1.95, 0.5);
    for (const y of [0.72, 1.32, 1.98]) b.box('ashlar', 0, y, 0, 0.55, 0.04, 0.55, 0.9);
    eachWall(b, 0.5, 0.5, (w) => {
      bands(b, w, 0.05, 1.98, false);
      for (const [y, h] of [[0.86, 0.2], [1.46, 0.32]] as const) for (const x of [-0.08, 0.08]) {
        b.quad('dark', [[x - 0.05, y, 0.008], [x + 0.05, y, 0.008], [x + 0.05, y + h, 0.008], [x - 0.05, y + h, 0.008]]);
        b.triangle('dark', [[x - 0.05, y + h, 0.008], [x + 0.05, y + h, 0.008], [x, y + h + 0.05, 0.008]]);
      }
      funnelWindow(b, 0, 0.32, 0.06, 0.12, false);
    });
    pyramidRoof(b, cover, 0.31, 2.03, 0.52);
    flag(b, 0, 2.5, 0, 0.32);
  });
}

/** Tower as in the defence lines of the valleys: rough stone, and on top a wider storey of logs. */
function letzi(b: Builder): void {
  b.box('stone', 0, 0, 0, 0.88, 0.14, 0.88, 0.9);
  b.box('stone', 0, 0, 0, 0.78, 1.36, 0.78);
  quoins(b, 0.78, 0.78, 0.14, 1.36);
  b.box('planks', 0, 1.36, 0, 1.0, 0.42, 1.0, 0.85);
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      for (const x of [-0.34, 0, 0.34]) b.beam('timber', [x, 1.16, 0.39], [x, 1.37, 0.49], 0.05);
      for (let y = 1.4; y < 1.78; y += 0.09) b.beam('timber', [-0.56, y + (i % 2) * 0.045, 0.5], [0.56, y + (i % 2) * 0.045, 0.5], 0.05, 1.4);
      for (const x of [-0.26, 0, 0.26]) b.box('dark', x, 1.55, 0.527, 0.1, 0.09, 0.004);
      b.box('dark', 0, 0.62, 0.391, 0.035, 0.2, 0.004);
      b.box('team', 0, 0.92, 0.396, 0.15, 0.26, 0.01, 1.1);
    });
  }
  pyramidRoof(b, 'shingle', 0.64, 1.82, 0.42);
  flag(b, 0, 2.2, 0, 0.36);
}

/** Gable ends in the manner of the style. */
function gables(b: Builder, shape: HouseShape, style: Omit<Style, 'cover'>): void {
  if (style.stepped) steppedGables(b, shape, style.walls);
  else gableBoards(b, shape);
}

/** Two storeys of brick, stepped gables and a tall chimney at each end. */
function brickHouse(b: Builder, length: number, depth: number): void {
  const shape: HouseShape = { length, depth, wall: 0.62, roof: 0.42, cover: 'tile', walls: 'brick', base: 0.05, overhang: 0.06 };
  b.box('stone', 0, 0, 0, length + 0.05, 0.055, depth + 0.05);
  gabledVolume(b, shape);
  steppedGables(b, shape, 'brick');
  quoins(b, length, depth, 0.05, 0.67);
  b.box('ashlar', 0, 0.35, 0, length + 0.025, 0.028, depth + 0.025, 1.05);
  for (const side of [-1, 1]) {
    b.box('brick', side * length * 0.32, 0.8, -depth * 0.12, 0.13, 0.62, 0.17);
    b.box('ashlar', side * length * 0.32, 1.42, -depth * 0.12, 0.17, 0.035, 0.21);
  }
  eachWall(b, length, depth, (width, wall) => {
    if (wall === 'front') {
      doorAt(b, 0, 0.16, 0.26);
      b.box('ashlar', 0, 0.275, 0.02, 0.24, 0.03, 0.05, 1.1);
      for (const x of [-0.31, 0.31]) stoneWindow(b, x * width, 0.12, 0.1, 0.14, false);
      for (const x of [-0.31, 0, 0.31]) stoneWindow(b, x * width, 0.43, 0.1, 0.15);
    } else if (wall === 'right') {
      for (const x of [-0.2, 0.2]) stoneWindow(b, x * width, 0.12, 0.09, 0.14, false);
      for (const x of [-0.2, 0.2]) stoneWindow(b, x * width, 0.43, 0.09, 0.15);
      b.at(0, 0, 0.09, 0, () => windowAt(b, 0, 0.76, 0.08, 0.1, null));
    }
  });
}

/** Light stone, a high slate roof with dormers. */
function stoneHouse(b: Builder, length: number, depth: number): void {
  const shape: HouseShape = { length, depth, wall: 0.6, roof: 0.62, cover: 'slate', walls: 'ashlar', base: 0.05, overhang: 0.07 };
  b.box('stone', 0, 0, 0, length + 0.05, 0.055, depth + 0.05);
  gabledVolume(b, shape);
  gableBoards(b, shape);
  b.box('ashlar', 0, 0.345, 0, length + 0.03, 0.026, depth + 0.03, 1.1);
  b.box('ashlar', 0, 0.62, 0, length + 0.04, 0.03, depth + 0.04, 1.1);
  for (const x of length > 1 ? [-0.3, 0, 0.3] : [-0.2, 0.2]) dormer(b, x, 0.68, depth / 2 - 0.13, 'slate', 'ashlar');
  b.box('ashlar', -length * 0.36, 0.8, -depth * 0.1, 0.14, 0.68, 0.2, 0.95);
  b.box('stone', -length * 0.36, 1.48, -depth * 0.1, 0.18, 0.035, 0.24);
  eachWall(b, length, depth, (width, wall) => {
    if (wall === 'front') {
      doorAt(b, -width * 0.02, 0.16, 0.27);
      for (const x of [-0.31, 0.31]) stoneWindow(b, x * width, 0.12, 0.1, 0.15, false);
      for (const x of [-0.31, 0, 0.31]) stoneWindow(b, x * width, 0.41, 0.1, 0.16);
    } else if (wall === 'right') {
      for (const x of [-0.2, 0.2]) stoneWindow(b, x * width, 0.12, 0.09, 0.15, false);
      for (const x of [-0.2, 0.2]) stoneWindow(b, x * width, 0.41, 0.09, 0.16);
      windowAt(b, 0, 0.8, 0.09, 0.12, null);
    }
  });
}

/** A gun barrel lying along z on two blocks. */
export function barrel(b: Builder, x: number, z: number, length: number, y = 0.13): void {
  for (const k of [-0.3, 0.3]) b.box('timber', x, 0, z + k * length, 0.24, y - 0.03, 0.07);
  const parts: [from: number, to: number, r: number][] = [[-0.5, -0.42, 0.075], [-0.42, 0.05, 0.064], [0.05, 0.42, 0.052], [0.42, 0.5, 0.066]];
  const sides = 8;
  for (const [from, to, r] of parts) {
    const [z0, z1] = [z + from * length, z + to * length];
    const at = (i: number, depth: number, k = 1): [number, number, number] =>
      [x + Math.sin((i * 2 * Math.PI) / sides) * r * k, y + 0.03 + Math.cos((i * 2 * Math.PI) / sides) * r * k, depth];
    for (let i = 0; i < sides; i++) {
      b.quad('bronze', [at(i, z1), at(i + 1, z1), at(i + 1, z0), at(i, z0)], { shade: 0.95 + 0.25 * Math.cos((i + 0.5) * 2 * Math.PI / sides) });
      b.triangle('bronze', [at(i + 1, z1), at(i, z1), at(i, z1, 0)]);
    }
  }
  b.box('pitch', x, y + 0.008, z + length / 2 + 0.002, 0.045, 0.045, 0.004);
}

export function wheel(b: Builder, r: number): void {
  const sides = 10;
  const point = (i: number, k = 1): [number, number, number] => [Math.cos((i * 2 * Math.PI) / sides) * r * k, r + 0.02 + Math.sin((i * 2 * Math.PI) / sides) * r * k, 0];
  for (let i = 0; i < sides; i++) b.beam('timber', point(i), point(i + 1), 0.036, 1.2);
  for (let i = 0; i < sides / 2; i++) b.beam('timber', point(i, 0.95), point(i + sides / 2, 0.95), 0.022, 1.2);
}

/** Gun foundry: an open shed with a furnace, barrels and wheels in the yard. */
function workshop(b: Builder, style: Style): void {
  const [length, depth] = [1.85, 0.85];
  b.at(0, 0, -0.6, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.05, 0.06, depth + 0.05);
    b.box(style.ground, 0, 0.06, -depth / 2 + 0.06, length, 0.5, 0.12);
    b.box(style.ground, length / 2 - 0.3, 0.06, 0, 0.6, 0.5, depth);
    b.box('pitch', -0.3, 0.061, 0, length - 0.62, 0.004, depth - 0.1);
    // posts of the open side
    for (const x of [-0.9, -0.48, -0.06, 0.32]) {
      b.beam('timber', [x, 0.06, depth / 2 - 0.05], [x, 0.56, depth / 2 - 0.05], 0.06);
      b.beam('timber', [x, 0.42, depth / 2 - 0.05], [x + 0.12, 0.55, depth / 2 - 0.05], 0.034);
    }
    b.box(style.ground, -length / 2 + 0.05, 0.06, -0.1, 0.1, 0.5, depth - 0.25);
    const shape: HouseShape = { length, depth, wall: 0.1, roof: 0.44, cover: style.cover, walls: style.walls, base: 0.54, overhang: 0.1 };
    gabledVolume(b, shape);
    gables(b, shape, style);
    b.at(length / 2 - 0.3, 0, depth / 2, 0, () => {
      doorAt(b, 0.03, 0.2, 0.32);
      stoneWindow(b, -0.18, 0.2, 0.09, 0.14);
    });
    // anvil and work bench in the shade
    b.box('timber', -0.55, 0.06, 0.05, 0.14, 0.12, 0.14);
    b.box('stone', -0.55, 0.18, 0.05, 0.2, 0.06, 0.09, 0.5);
    b.box('planks', 0.1, 0.24, -0.2, 0.4, 0.03, 0.18);
  });
  // furnace with a broad chimney
  b.at(-0.72, 0, -0.98, 0, () => {
    b.box(style.ground, 0, 0, 0, 0.46, 1.05, 0.4);
    b.box('ashlar', 0, 1.05, 0, 0.5, 0.035, 0.44);
    b.box(style.ground, 0, 1.08, 0, 0.3, 0.55, 0.28);
    b.box('ashlar', 0, 1.63, 0, 0.35, 0.05, 0.33);
    b.box('pitch', 0, 1.681, 0, 0.2, 0.004, 0.18);
  });
  // yard
  barrel(b, -0.62, 0.42, 0.8);
  barrel(b, -0.28, 0.5, 0.72);
  b.at(0.2, 0, 0.1, 0.25, () => wheel(b, 0.17));
  b.at(0.34, 0, 0.16, 0.25, () => wheel(b, 0.17));
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 3 - layer; i++) {
      for (let k = 0; k < 3 - layer; k++) ball(b, 'pitch', [0.7 + (i - (2 - layer) / 2) * 0.1, 0.05 + layer * 0.078, 0.5 + (k - (2 - layer) / 2) * 0.1], 0.052, 0);
    }
  }
  for (let i = 0; i < 4; i++) b.box('timber', 0.35, 0.03 + (i % 2) * 0.055, 0.86 + (i - 1.5) * 0.06, 0.62, 0.05, 0.055, 0.95 + i * 0.05);
  flag(b, 1.02, 0, 0.98, 0.72);
}

function cottage(b: Builder, length: number, depth: number, cover: Surface): void {
  const shape: HouseShape = { length, depth, wall: 0.36, roof: 0.4, cover, timbered: true, base: 0.07 };
  b.box('stone', 0, 0, 0, length + 0.05, 0.075, depth + 0.05);
  gabledVolume(b, shape);
  gableBoards(b, shape);
  chimney(b, -length * 0.3, -depth * 0.18, 0.98);
  eachWall(b, length, depth, (width, wall) => {
    if (wall === 'front') {
      doorAt(b, -width * 0.12, 0.15, 0.31);
      windowAt(b, width * 0.27, 0.22, 0.12, 0.13, 'team');
    } else if (wall === 'right') {
      windowAt(b, width * 0.02, 0.22, 0.12, 0.13);
      windowAt(b, 0, 0.54, 0.09, 0.1, null);
    }
  });
}

function longhouse(b: Builder): void {
  cottage(b, 1.35, 0.66, 'thatch');
  // side building in front
  b.at(0.36, 0, 0.4, Math.PI / 2, () => {
    const shape: HouseShape = { length: 0.5, depth: 0.44, wall: 0.3, roof: 0.26, cover: 'thatch', timbered: true };
    gabledVolume(b, shape);
  });
}

/** Stone ground floor, timbered upper floor that juts out, steep slate roof. */
function townhouse(b: Builder, length: number, depth: number): void {
  b.box('stone', 0, 0, 0, length, 0.36, depth);
  const jut = 0.09;
  const shape: HouseShape = {
    length: length + jut, depth: depth + jut, wall: 0.34, roof: 0.56, cover: 'slate', timbered: true, base: 0.36, overhang: 0.07,
  };
  gabledVolume(b, shape);
  gableBoards(b, shape);
  for (let i = 0; i < 6; i++) {
    const x = -length / 2 + (length * i) / 5;
    b.beam('timber', [x, 0.345, -(depth + jut) / 2], [x, 0.345, (depth + jut) / 2], 0.034);
  }
  chimney(b, length * 0.28, -depth * 0.2, 1.32);
  eachWall(b, length, depth, (width, wall) => {
    if (wall === 'front') doorAt(b, -width * 0.2, 0.16, 0.29);
    if (wall === 'front') windowAt(b, width * 0.24, 0.14, 0.1, 0.13);
    if (wall === 'right') windowAt(b, 0, 0.14, 0.1, 0.13);
  });
  eachWall(b, length + jut, depth + jut, (width, wall) => {
    if (wall === 'back' || wall === 'left') return;
    for (const side of [-1, 1]) windowAt(b, side * width * 0.25, 0.49, 0.1, 0.13, 'team');
    if (wall === 'right') windowAt(b, 0, 0.82, 0.1, 0.12, null);
  });
}

function barn(b: Builder, style?: Style, cover: Surface = 'thatch'): void {
  const shape: HouseShape = { length: 1.3, depth: 0.85, wall: 0.42, roof: 0.48, cover: style?.cover ?? cover, walls: style?.walls ?? 'planks', base: 0.06 };
  b.box('stone', 0, 0, 0, 1.34, 0.065, 0.89);
  gabledVolume(b, shape);
  if (style) {
    gables(b, shape, style);
    quoins(b, 1.3, 0.85, 0.06, 0.48);
  }
  eachWall(b, 1.3, 0.85, (width, wall) => {
    if (!style) timberFrame(b, width, 0.06, 0.48, 3);
    if (style && wall === 'right') stoneWindow(b, 0, 0.18, 0.12, 0.15);
    if (wall !== 'front') return;
    b.quad('dark', [[-0.17, 0, 0.012], [0.17, 0, 0.012], [0.17, 0.4, 0.012], [-0.17, 0.4, 0.012]]);
    for (const side of [-1, 1]) {
      b.at(side * 0.17, 0, 0.02, side * -1.1, () => b.box('team', side * 0.085, 0.02, 0, 0.17, 0.37, 0.018));
    }
  });
  b.at(0.35, 0, 0.62, 0.3, () => b.box('thatch', 0, 0, 0, 0.2, 0.12, 0.14));
}

/** Stone guard house with a watch turret, and a drill yard behind a palisade. */
function barracks(b: Builder, cover: Surface, style: Omit<Style, 'cover'> = TIMBERED): void {
  const [length, depth, ground] = [1.75, 0.8, 0.44];
  b.at(0, 0, -0.62, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.05, 0.07, depth + 0.05, 0.85);
    b.box(style.ground, 0, 0, 0, length, ground, depth);
    const shape: HouseShape = { length: length + 0.08, depth: depth + 0.08, wall: 0.3, roof: 0.42, cover, walls: style.walls, timbered: style.timbered, base: ground, overhang: 0.07 };
    gabledVolume(b, shape);
    gables(b, shape, style);
    if (!style.timbered) b.box(style.ground === 'planks' ? 'timber' : 'ashlar', 0, ground - 0.02, 0, length + 0.12, 0.035, depth + 0.12, 1.05);
    eachWall(b, length, depth, (_, wall) => {
      if (wall === 'front') {
        doorAt(b, 0.1, 0.26, 0.34);
        for (const x of [-0.62, -0.34, 0.5]) windowAt(b, x, 0.16, 0.06, 0.16, null);
      } else if (wall === 'right') windowAt(b, 0, 0.16, 0.06, 0.16, null);
    });
    eachWall(b, length + 0.08, depth + 0.08, (width, wall) => {
      if (wall === 'front') for (const x of [-0.3, 0.1, 0.5]) windowAt(b, x, ground + 0.09, 0.11, 0.14, 'team');
      if (wall === 'right') for (const x of [-0.2, 0.2]) windowAt(b, x * width, ground + 0.09, 0.11, 0.14, 'team');
    });
  });
  // corner turret with battlements
  b.at(-0.78, 0, -0.26, 0, () => {
    b.box(style.ground, 0, 0, 0, 0.5, 1.22, 0.5);
    b.box('stone', 0, 1.22, 0, 0.58, 0.06, 0.58, 0.85);
    if (!style.timbered) {
      if (style.ground === 'planks') for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.box('timber', x * 0.25, 0, z * 0.25, 0.07, 1.24, 0.07, 1.1);
      else quoins(b, 0.5, 0.5, 0, 1.22);
      pyramidRoof(b, cover, 0.33, 1.3, 0.5);
    } else for (let i = 0; i < 4; i++) {
      b.at(0, 1.28, 0, (i * Math.PI) / 2, () => { for (const x of [-0.24, 0, 0.24]) b.box('stone', x, 0, 0.25, 0.12, 0.12, 0.07); });
    }
    eachWall(b, 0.5, 0.5, (_, wall) => {
      if (wall === 'back' || wall === 'left') return;
      windowAt(b, 0, 0.8, 0.055, 0.18, null);
      b.box('team', 0, 0.42, 0.01, 0.17, 0.3, 0.012);
    });
    flag(b, 0, style.timbered ? 1.24 : 1.72, 0, style.timbered ? 0.62 : 0.4);
  });
  // drill yard
  const [x0, x1, front] = [-1.02, 1.02, 1.05];
  const stakes = (count: number, at: (t: number) => [number, number]) => {
    for (let i = 0; i <= count; i++) {
      const [x, z] = at(i / count);
      b.box('bark', x, 0, z, 0.06, 0.27 + b.random() * 0.05, 0.06, 0.95 + b.random() * 0.2);
    }
  };
  stakes(18, (t) => [x1, -0.2 + t * (front + 0.2)]);
  stakes(13, (t) => [x0, 0.05 + t * (front - 0.05)]);
  stakes(10, (t) => [x0 + t * 0.72, front]);
  stakes(10, (t) => [x1 - t * 0.72, front]);
  for (const x of [-0.27, 0.27]) b.box('timber', x, 0, front, 0.075, 0.44, 0.075);
  // rack with spears and shields
  b.at(0.72, 0, -0.02, 0, () => {
    for (const x of [-0.17, 0.17]) b.beam('timber', [x, 0, 0], [x, 0.26, -0.03], 0.03);
    b.beam('timber', [-0.2, 0.24, -0.03], [0.2, 0.24, -0.03], 0.026);
    for (let i = 0; i < 4; i++) b.beam('timber', [-0.13 + i * 0.085, 0, 0.05], [-0.13 + i * 0.085, 0.44, -0.05], 0.014, 1.3);
    for (const x of [-0.09, 0.09]) b.box('team', x, 0.05, 0.055, 0.12, 0.15, 0.016);
  });
  // practice posts and a straw target
  for (const x of [-0.5, -0.08]) {
    b.beam('timber', [x, 0, 0.5], [x, 0.36, 0.5], 0.045);
    b.beam('timber', [x - 0.12, 0.25, 0.5], [x + 0.12, 0.25, 0.5], 0.032);
    b.box('thatch', x, 0.12, 0.5, 0.11, 0.2, 0.1);
  }
  b.at(0.66, 0, 0.66, -0.5, () => {
    b.beam('timber', [-0.12, 0, -0.06], [0, 0.4, 0], 0.028);
    b.beam('timber', [0.12, 0, -0.06], [0, 0.4, 0], 0.028);
    b.box('thatch', 0, 0.1, 0.03, 0.26, 0.26, 0.07, 1.1);
    b.box('team', 0, 0.18, 0.068, 0.1, 0.1, 0.006);
  });
}

/** Long low building with open stalls towards a fenced paddock. */
function stable(b: Builder, cover: Surface, style?: Style): void {
  const [length, depth] = [1.95, 0.72];
  b.at(0, 0, -0.6, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.05, 0.1, depth + 0.05);
    const shape: HouseShape = { length, depth, wall: 0.36, roof: 0.4, cover, walls: style?.walls ?? 'planks', base: 0.08, overhang: 0.12 };
    gabledVolume(b, shape);
    if (style) gables(b, shape, style);
    else gableBoards(b, shape);
    // hay loft over the middle
    b.at(0, 0, 0.2, -Math.PI / 2, () => {
      const loft: HouseShape = { length: 0.5, depth: 0.5, wall: 0.36, roof: 0.3, cover, walls: style?.walls ?? 'planks', base: 0.36, overhang: 0.06 };
      gabledVolume(b, loft);
      gableBoards(b, loft);
      b.at(0.25, 0, 0, Math.PI / 2, () => {
        b.quad('dark', [[-0.1, 0.52, 0.012], [0.1, 0.52, 0.012], [0.1, 0.74, 0.012], [-0.1, 0.74, 0.012]]);
        b.box('thatch', 0, 0.52, 0.02, 0.17, 0.08, 0.05, 1.1);
        b.beam('timber', [0, 0.86, 0], [0, 0.86, 0.2], 0.03);
      });
    });
    eachWall(b, length, depth, (width, wall) => {
      if (!style) timberFrame(b, width, 0.08, 0.44, wall === 'front' ? 5 : 2);
      if (wall !== 'front') return;
      for (let i = 0; i < 5; i++) {
        const x = -length / 2 + (length * (i + 0.5)) / 5;
        b.quad('dark', [[x - 0.13, 0.02, 0.026], [x + 0.13, 0.02, 0.026], [x + 0.13, 0.38, 0.026], [x - 0.13, 0.38, 0.026]]);
        for (const side of [-1, 1]) b.beam('timber', [x + side * 0.14, 0, 0.03], [x + side * 0.14, 0.4, 0.03], 0.036);
        b.beam('timber', [x - 0.15, 0.39, 0.03], [x + 0.15, 0.39, 0.03], 0.036);
        if (i !== 2) b.box('team', x, 0.03, 0.045, 0.25, 0.17, 0.02); // half doors, the middle one is open
      }
    });
  });
  // paddock
  const [x0, x1, front] = [-1.08, 1.08, 1.05];
  const rail = (from: [number, number], to: [number, number], posts: number) => {
    for (const y of [0.11, 0.21]) b.beam('timber', [from[0], y, from[1]], [to[0], y, to[1]], 0.022, 1.15);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      b.box('timber', from[0] + (to[0] - from[0]) * t, 0, from[1] + (to[1] - from[1]) * t, 0.04, 0.27, 0.04);
    }
  };
  rail([x0, -0.2], [x0, front], 4);
  rail([x1, -0.2], [x1, front], 4);
  rail([x0, front], [-0.1, front], 3);
  rail([0.42, front], [x1, front], 2);
  // water trough, hay, a flag
  b.at(-0.62, 0, 0.62, 0.15, () => {
    b.box('planks', 0, 0, 0, 0.42, 0.13, 0.17, 0.8);
    b.box('pitch', 0, 0.131, 0, 0.36, 0.004, 0.11);
  });
  b.box('thatch', 0.72, 0, 0.55, 0.3, 0.17, 0.22);
  b.box('thatch', 0.68, 0.17, 0.53, 0.2, 0.12, 0.17, 1.08);
  flag(b, x1, 0, front, 0.72);
}

/** The town centre: a long hall on an open arcade, with a cross wing and a bell turret. */
function hall(b: Builder, cover: Surface, style: Omit<Style, 'cover'> = TIMBERED): void {
  const [length, depth, ground] = [1.75, 0.95, 0.42];
  b.box('stone', 0, 0, 0, length + 0.5, 0.05, depth + 0.6);
  b.box(style.ground, 0, 0.05, -0.12, length - 0.08, ground - 0.05, depth - 0.3);
  // arcade
  for (let i = 0; i <= 6; i++) {
    const x = -length / 2 + 0.04 + ((length - 0.08) * i) / 6;
    b.beam(style.timbered ? 'timber' : 'ashlar', [x, 0.05, depth / 2 - 0.03], [x, ground, depth / 2 - 0.03], style.timbered ? 0.062 : 0.085);
    if (style.timbered) for (const side of [-1, 1]) {
      if (Math.abs(x + side * 0.1) > length / 2) continue;
      b.beam('timber', [x, ground - 0.13, depth / 2 - 0.03], [x + side * 0.1, ground, depth / 2 - 0.03], 0.034);
    }
  }
  b.at(0, 0.05, depth / 2 - 0.27, 0, () => {
    doorAt(b, 0, 0.24, 0.3);
    for (const x of [-0.6, -0.33, 0.33, 0.6]) windowAt(b, x, 0.13, 0.11, 0.13, null);
  });
  const shape: HouseShape = { length, depth, wall: 0.36, roof: 0.56, cover, walls: style.walls, timbered: style.timbered, base: ground, overhang: 0.1 };
  gabledVolume(b, shape);
  gables(b, shape, style);
  if (!style.timbered) {
    b.box('ashlar', 0, ground - 0.02, 0, length + 0.05, 0.035, depth + 0.05, 1.05);
    quoins(b, length, depth, ground, ground + 0.36);
    if (!style.stepped) for (const x of [-0.7, 0.62]) dormer(b, x, ground + 0.42, depth / 2 - 0.16, cover, style.walls);
  }
  eachWall(b, length, depth, (width, wall) => {
    if (wall === 'front') for (const x of [-0.62, 0.62]) windowAt(b, x, ground + 0.12, 0.13, 0.16, 'team');
    if (wall === 'right') for (const x of [-0.24, 0.24]) windowAt(b, x * width, ground + 0.12, 0.13, 0.16, 'team');
    if (wall === 'right') windowAt(b, 0, ground + 0.5, 0.12, 0.15, null);
  });
  // cross wing over the entrance, on its own posts
  b.at(0, 0, depth / 2 + 0.02, -Math.PI / 2, () => {
    const wing: HouseShape = { length: 0.5, depth: 0.62, wall: 0.4, roof: 0.42, cover, walls: style.walls, timbered: style.timbered, base: ground, overhang: 0.07 };
    gabledVolume(b, wing);
    gableBoards(b, wing);
  });
  b.at(0, 0, depth / 2 + 0.27, 0, () => {
    (style.timbered ? windowAt(b, 0, ground + 0.13, 0.2, 0.17, null) : stoneWindow(b, 0, ground + 0.12, 0.2, 0.2, false));
    for (const x of [-0.29, 0.29]) b.beam('timber', [x, 0, -0.02], [x, ground, -0.02], 0.06);
    // banner
    b.box('team', -0.2, ground + 0.02, 0.02, 0.09, 0.3, 0.008, 1.1);
    b.box('team', 0.2, ground + 0.02, 0.02, 0.09, 0.3, 0.008, 1.1);
  });
  // bell turret
  b.at(-0.45, 0, 0, 0, () => {
    b.box(style.timbered ? 'planks' : style.walls, 0, 1.0, 0, 0.32, 0.5, 0.32, style.timbered ? 0.8 : 1);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) b.beam('timber', [x * 0.15, 1.5, z * 0.15], [x * 0.15, 1.72, z * 0.15], 0.036);
    b.box('timber', 0, 1.56, 0, 0.09, 0.1, 0.09, 1.6);
    pyramidRoof(b, cover === 'thatch' ? 'shingle' : cover, 0.23, 1.72, 0.42);
    flag(b, 0, 2.08, 0, 0.32);
  });
  chimney(b, 0.6, -0.2, 1.55);
}

/** Battlements along x, on a wall top at height y; `z` is the outer edge. */
export function battlements(b: Builder, length: number, y: number, z: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (length * (i + 0.5)) / count;
    b.box('stone', x, y, z, (length / count) * 0.58, 0.13, 0.075);
    b.box('stone', x, y + 0.13, z, (length / count) * 0.64, 0.022, 0.1, 1.1);
  }
}

const WALL_HEIGHT = 0.86;
const WALL_DEPTH = 0.34;

/** Exactly one unit long, along z like the placeholder pieces; both faces get battlements. */
function wallStraight(b: Builder): void {
  b.at(0, 0, 0, Math.PI / 2, () => {
    b.box('stone', 0, 0, 0, 1, WALL_HEIGHT, WALL_DEPTH);
    b.box('stone', 0, 0, 0, 1, 0.13, WALL_DEPTH + 0.09, 0.9);
    b.box('planks', 0, WALL_HEIGHT, 0, 1, 0.012, WALL_DEPTH - 0.15, 0.8);
    for (const side of [1, -1]) b.at(0, 0, 0, side === 1 ? 0 : Math.PI, () => battlements(b, 1, WALL_HEIGHT, WALL_DEPTH / 2 - 0.035, 4));
  });
}

function wallConnector(b: Builder): void {
  b.box('stone', 0, 0, 0, 0.6, 0.12, 0.6, 0.9);
  b.box('stone', 0, 0, 0, 0.52, 1.16, 0.52);
  b.box('stone', 0, 1.16, 0, 0.6, 0.06, 0.6, 0.85);
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      battlements(b, 0.6, 1.22, 0.26, 3);
      b.box('dark', 0, 0.62, 0.261, 0.03, 0.17, 0.004);
      b.box('team', 0, 1.0, 0.268, 0.5, 0.05, 0.012);
    });
  }
}

/** Closes the two units wide gap between the middle connectors, passage along x. */
function wallGate(b: Builder): void {
  b.at(0, 0, 0, Math.PI / 2, () => {
    const [half, crown] = [0.36, 0.74];
    for (const side of [-1, 1]) b.box('stone', side * ((half + 1) / 2), 0, 0, 1 - half, 1.02, 0.4);
    b.box('stone', 0, crown, 0, half * 2, 1.02 - crown, 0.4);
    archway(b, { half, spring: 0.2, crown }, 0.2, 'stone');
    for (const face of [1, -1]) {
      b.at(0, 0, 0, face === 1 ? 0 : Math.PI, () => {
        battlements(b, 2, 1.02, 0.165, 8);
        b.box('team', 0, 0.85, 0.216, 0.14, 0.15, 0.01, 1.1);
      });
    }
    b.box('planks', 0, 1.02, 0, 2, 0.012, 0.25, 0.8);
    const line = archLine({ half, spring: 0.2, crown });
    gateWings(b, half, 0.225, (x) => {
      const i = Math.max(1, line.findIndex(([at]) => at <= x));
      const [[x0, y0], [x1, y1]] = [line[i - 1]!, line[i]!];
      return y0 + ((x0 - x) / (x0 - x1)) * (y1 - y0) - 0.015;
    });
  });
}

/** Both wings of a gate, opened to the same side and folded back. Closed, they would fill the opening, that is as high as `top` at x. */
function gateWings(b: Builder, half: number, z: number, top: (x: number) => number): void {
  const [planks, thick] = [5, 0.035];
  const wide = (half - 0.01) / planks;
  for (const side of [1, -1]) b.at(side * half, 0, z, side * 1.9, () => {
    for (let i = 0; i < planks; i++) {
      const from = (i + 0.5) * wide;
      b.box('planks', -side * from, 0.02, 0, wide - 0.004, top(half - from) - 0.02, thick, 0.66 + ((i * 3) % 4) * 0.05);
    }
    for (const y of [0.1, 0.3]) for (const face of [1, -1]) b.box('pitch', -side * half * 0.45, y, face * (thick / 2 + 0.003), half * 0.86, 0.028, 0.006);
    for (const face of [1, -1]) b.box('pitch', -side * (half - 0.05), 0.21, face * (thick / 2 + 0.008), 0.035, 0.05, 0.012);
  });
}

/** Square tower with a jutting timber gallery. */
function portcullis(b: Builder): void {
  for (let i = -3; i <= 3; i++) {
    b.box('timber', 0, 0, i * 0.11, 0.045, 0.72, 0.035);
    b.box('pitch', 0, 0, i * 0.11, 0.05, 0.05, 0.04);
  }
  for (const y of [0.12, 0.3, 0.48, 0.64]) b.box('timber', 0, y, 0, 0.055, 0.035, 0.72, 0.8);
}

function tower(b: Builder, cover: Surface): void {
  b.box('stone', 0, 0, 0, 0.86, 0.16, 0.86, 0.9);
  b.box('stone', 0, 0, 0, 0.76, 1.45, 0.76);
  b.box('planks', 0, 1.45, 0, 0.98, 0.3, 0.98, 0.85);
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      for (const x of [-0.3, 0, 0.3]) b.beam('timber', [x, 1.24, 0.38], [x, 1.45, 0.48], 0.045);
      for (const x of [-0.24, 0, 0.24]) b.box('dark', x, 1.56, 0.491, 0.09, 0.09, 0.004);
      for (const y of [1.46, 1.74]) b.beam('timber', [-0.49, y, 0.49], [0.49, y, 0.49], 0.035);
      b.beam('timber', [0.49, 1.45, 0.49], [0.49, 1.86, 0.49], 0.045);
      b.box('dark', 0, 0.75, 0.381, 0.035, 0.2, 0.004);
      b.box('team', 0, 1.02, 0.386, 0.13, 0.24, 0.01, 1.1);
    });
  }
  pyramidRoof(b, cover, 0.6, 1.86, 0.6);
  flag(b, 0, 2.42, 0, 0.34);
}

function well(b: Builder): void {
  const sides = 10;
  for (let i = 0; i < sides; i++) b.at(0, 0, 0, (i * 2 * Math.PI) / sides, () => b.box('stone', 0, 0, 0.13, 0.1, 0.15, 0.05));
  b.box('pitch', 0, 0.1, 0, 0.2, 0.004, 0.2);
  for (const x of [-0.16, 0.16]) b.beam('timber', [x, 0, 0], [x, 0.42, 0], 0.032);
  b.beam('timber', [-0.16, 0.33, 0], [0.16, 0.33, 0], 0.03);
  b.at(0, 0, 0, 0, () => gabledRoofOnly(b));
}

function gabledRoofOnly(b: Builder): void {
  for (const side of [1, -1]) {
    b.at(0, 0, 0, side === 1 ? 0 : Math.PI, () => {
      b.quad('shingle', [[-0.23, 0.4, 0.17], [0.23, 0.4, 0.17], [0.23, 0.54, 0], [-0.23, 0.54, 0]]);
      b.quad('shingle', [[0.23, 0.395, 0.17], [-0.23, 0.395, 0.17], [-0.23, 0.535, 0], [0.23, 0.535, 0]], { shade: 0.4 });
    });
  }
}

function haystack(b: Builder): void {
  const rings: [number, number][] = [[0.2, 0], [0.24, 0.12], [0.18, 0.27], [0.07, 0.38], [0, 0.4]];
  const sides = 10;
  const point = (r: number, y: number, i: number) => {
    const angle = (i * 2 * Math.PI) / sides;
    return new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);
  };
  for (let k = 0; k + 1 < rings.length; k++) {
    const [[r0, y0], [r1, y1]] = [rings[k]!, rings[k + 1]!];
    for (let i = 0; i < sides; i++) {
      const corners = [point(r0, y0, i), point(r0, y0, i + 1), point(r1, y1, i + 1), point(r1, y1, i)];
      const at = [0, 1, 2, 0, 2, 3];
      const uv = [i * 0.12, y0, i * 0.12 + 0.12, y0, i * 0.12 + 0.12, y1, i * 0.12, y1];
      const normal = (p: THREE.Vector3) => new THREE.Vector3(p.x, 0.12, p.z).normalize();
      b.push('thatch', at.map((c) => corners[c]!), at.map((c) => normal(corners[c]!)), at.flatMap((c) => uv.slice(c * 2, c * 2 + 2)), 1.1);
    }
  }
  b.beam('timber', [0, 0.3, 0], [0, 0.52, 0], 0.02);
}

/** For the animals on the meadow: boards on two feet, full of water, with a bucket beside it. In winter there is ice on it. */
function waterTrough(b: Builder): void {
  const [length, depth, low, high] = [0.62, 0.22, 0.045, 0.165];
  for (const x of [-0.22, 0.22]) b.box('timber', x, 0, 0, 0.05, low, depth + 0.04, 0.85);
  b.box('planks', 0, low, 0, length, 0.02, depth, 0.7);
  for (const z of [-1, 1]) b.box('planks', 0, low, z * (depth / 2 - 0.011), length, high - low, 0.022, 0.95);
  for (const x of [-1, 1]) b.box('planks', x * (length / 2 - 0.012), low, 0, 0.024, high - low + 0.012, depth + 0.02, 0.8);
  b.box(isWinter ? 'snow' : 'stream', 0, high - 0.032, 0, length - 0.05, 0.004, depth - 0.044, isWinter ? 0.95 : 1.05);
  b.box('planks', 0.4, 0, 0.09, 0.075, 0.085, 0.075, 0.9);
  b.box('stream', 0.4, 0.086, 0.09, 0.055, 0.002, 0.055, 0.8);
}

function woodpile(b: Builder): void {
  [[-0.12, 0], [-0.04, 0], [0.04, 0], [0.12, 0], [-0.08, 0.07], [0, 0.07], [0.08, 0.07], [-0.04, 0.14], [0.04, 0.14]]
    .forEach(([x, y]) => b.beam('bark', [x!, y! + 0.035, -0.16 - b.random() * 0.03], [x!, y! + 0.035, 0.16 + b.random() * 0.03], 0.066, 1.1));
}

/** One unit of wattle fence along x. */
function fence(b: Builder): void {
  for (let i = 0; i <= 4; i++) b.beam('timber', [-0.5 + i * 0.25, 0, 0], [-0.5 + i * 0.25, 0.2 + b.random() * 0.03, 0], 0.026, 1.4);
  for (const y of [0.08, 0.15]) b.beam('timber', [-0.5, y, 0], [0.5, y + (b.random() - 0.5) * 0.02, 0], 0.02, 1.5);
}

function ball(b: Builder, surface: Surface, [x, y, z]: readonly [number, number, number], radius: number, detail: number): void {
  const shape = new THREE.IcosahedronGeometry(radius, detail);
  const p = shape.getAttribute('position');
  const corner = (k: number): [number, number, number] => [x + p.getX(k), y + p.getY(k), z + p.getZ(k)];
  for (let k = 0; k < p.count; k += 3) b.triangle(surface, [corner(k), corner(k + 1), corner(k + 2)], 1 + (b.random() - 0.5) * 0.12);
}

/** A boletus: thick stem, brown cap. Much too big, like everything one has to see from far. */
function mushroom(b: Builder, x: number, z: number, high: number, wide: number, lean: number): void {
  const parts: [Surface, THREE.BufferGeometry][] = [
    ['stem', new THREE.CylinderGeometry(wide * 0.36, wide * 0.52, high, 9, 1).translate(0, high / 2, 0)],
    ['stem', new THREE.CircleGeometry(wide * 0.97, 14).rotateX(Math.PI / 2).translate(0, high * 0.93, 0)],
    ['cap', new THREE.SphereGeometry(wide, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0, high * 0.92, 0)],
  ];
  for (const [surface, shape] of parts) {
    const flat = shape.toNonIndexed().rotateZ(lean).translate(x, 0, z);
    const p = flat.getAttribute('position');
    const corner = (k: number): [number, number, number] => [p.getX(k), Math.max(0, p.getY(k)), p.getZ(k)];
    for (let k = 0; k < p.count; k += 3) b.triangle(surface, [corner(k), corner(k + 1), corner(k + 2)], surface === 'cap' ? 0.85 + (p.getY(k) / (high + wide)) * 0.35 : 1);
  }
}

/** Red dots on the outside of a bush. */
function berries(b: Builder, y: number, radius: number, height: number): void {
  for (let i = 0; i < 26; i++) {
    const up = 0.95 - (i / 26) * 1.2;
    const flat = Math.sqrt(1 - up * up);
    const angle = i * 2.39996;
    ball(b, 'berry', [Math.cos(angle) * flat * radius, y + up * height, Math.sin(angle) * flat * radius], 0.026, 0);
  }
}

/** Two by two units of ploughed earth with rows of corn. */
function farm(b: Builder): void {
  b.box('earth', 0, 0, 0, 1.94, 0.035, 1.94, 1.45);
  const rows = 8;
  const steps = 16;
  for (let row = 0; row < rows; row++) {
    const z = -0.84 + (row * 1.68) / (rows - 1);
    const height = Array.from({ length: steps + 1 }, () => 0.15 + b.random() * 0.06);
    const sway = Array.from({ length: steps + 1 }, () => (b.random() - 0.5) * 0.04);
    for (let i = 0; i < steps; i++) {
      const [x0, x1] = [-0.88 + (i * 1.76) / steps, -0.88 + ((i + 1) * 1.76) / steps];
      const [h0, h1, s0, s1] = [height[i]!, height[i + 1]!, sway[i]!, sway[i + 1]!];
      const shade = 1.05 + b.random() * 0.25;
      b.quad('crop', [[x0, 0.03, z + 0.075], [x1, 0.03, z + 0.075], [x1, h1, z + s1], [x0, h0, z + s0]], { shade });
      b.quad('crop', [[x1, 0.03, z - 0.075], [x0, 0.03, z - 0.075], [x0, h0, z + s0], [x1, h1, z + s1]], { shade });
      // single ears stand out of the row
      const x = (x0 + x1) / 2;
      b.box('crop', x, (h0 + h1) / 2 - 0.02, z + (s0 + s1) / 2, 0.02, 0.05 + b.random() * 0.03, 0.02, 1.4);
    }
  }
}

/** One piece of a ditch full of pitch, or burnt out. */
function trench(b: Builder, full: boolean): void {
  b.box('earth', 0, 0, 0, 1, 0.012, 1, full ? 0.5 : 0.75);
  if (full) b.box('pitch', 0, 0.012, 0, 0.99, 0.006, 0.99);
  for (let i = 0; i < 5; i++) {
    const [x, z, turn] = [(b.random() - 0.5) * 0.6, (b.random() - 0.5) * 0.6, b.random() * 3];
    b.at(x, 0.015, z, turn, () => b.beam(full ? 'timber' : 'pitch', [-0.16, 0, 0], [0.16, 0.02, 0], 0.03, 0.8));
  }
}

/** The way down into a tunnel: a frame of timber in a heap of earth, tools beside it. */
function sap(b: Builder): void {
  // the heap behind and beside the opening
  turned(b, 'earth', [0, -0.02, -0.12], [[0, 0.5], [0.12, 0.44], [0.27, 0.27], [0.36, 0.1], [0.38, 0]], false, 11);
  b.at(0, 0, 0.16, 0, () => {
    b.box('dark', 0, 0.01, 0.02, 0.3, 0.27, 0.16);
    for (const x of [-0.17, 0.17]) b.beam('timber', [x, 0, 0.12], [x * 0.92, 0.32, 0.1], 0.05, 1.15);
    b.beam('timber', [-0.24, 0.32, 0.1], [0.24, 0.33, 0.1], 0.055, 1.2);
    for (const [z, y] of [[0.02, 0.335], [-0.06, 0.34]] as const) b.beam('planks', [-0.2, y, z], [0.2, y, z], 0.05, 0.9);
    // planks lead down
    for (let i = 0; i < 4; i++) b.box('planks', 0, 0.004, 0.14 + i * 0.055, 0.25, 0.012, 0.045, 0.75 + b.random() * 0.25);
  });
  // spoil, a basket full of it, props in store, pick and shovel
  for (const [x, z, r] of [[0.33, 0.28, 0.13], [0.4, 0.1, 0.1]] as const) turned(b, 'earth', [x, 0, z], [[0, r], [r * 0.45, r * 0.6], [r * 0.7, 0]], false, 8);
  turned(b, 'straw', [-0.32, 0, 0.36], [[0, 0.055], [0.09, 0.075], [0.095, 0.065]], false, 9);
  turned(b, 'earth', [-0.32, 0.08, 0.36], [[0, 0.065], [0.03, 0]], false, 9);
  for (let i = 0; i < 4; i++) b.beam('timber', [-0.45 + (i % 2) * 0.05, 0.025 + Math.floor(i / 2) * 0.045, -0.12], [-0.43 + (i % 2) * 0.05, 0.025 + Math.floor(i / 2) * 0.045, 0.24], 0.042, 0.95 + b.random() * 0.2);
  b.beam('timber', [0.24, 0, 0.36], [0.21, 0.34, 0.24], 0.018, 1.3);
  b.beam('pitch', [0.13, 0.32, 0.25], [0.29, 0.35, 0.24], 0.018, 1.6);
}

/** A pit with spikes, or the branches and leaves that hide it. */
function pit(b: Builder, covered: boolean): void {
  if (covered) {
    for (let i = 0; i < 9; i++) {
      const [x, z, half] = [(b.random() - 0.5) * 0.6, (b.random() - 0.5) * 0.6, 0.16 + b.random() * 0.2];
      b.at(x, 0.012, z, b.random() * Math.PI, () => b.beam('timber', [-half, 0, 0], [half, 0.02, 0], 0.016, 0.7 + b.random() * 0.4));
    }
    // thick in the middle and loose at the edge, so that no square shows
    for (let i = 0; i < 230; i++) {
      const [turn, far, s] = [b.random() * Math.PI * 2, Math.sqrt(b.random()) * 0.52, 0.022 + b.random() * 0.03];
      b.at(Math.cos(turn) * far, 0.012 + b.random() * 0.035, Math.sin(turn) * far, b.random() * 6, () => {
        b.quad(i % 5 ? 'leaves' : 'earth', [[-s, 0, s * 0.6], [s, 0.012, s * 0.6], [s, 0.02, -s * 0.6], [-s, 0.004, -s * 0.6]], { shade: 0.6 + b.random() * 0.6 });
      });
    }
    return;
  }
  b.box('pitch', 0, 0, 0, 0.84, 0.008, 0.84);
  // the ground cannot be cut open, so the walls slope up to a rim
  for (let side = 0; side < 4; side++) b.at(0, 0, 0, (side * Math.PI) / 2, () => {
    b.quad('earth', [[-0.47, 0.09, 0.47], [0.47, 0.09, 0.47], [0.4, 0.01, 0.4], [-0.4, 0.01, 0.4]], { shade: 0.6 });
    b.quad('earth', [[-0.55, 0, 0.55], [0.55, 0, 0.55], [0.47, 0.09, 0.47], [-0.47, 0.09, 0.47]], { shade: 1.1 });
  });
  for (let i = 0; i < 12; i++) {
    const [x, z] = [-0.27 + (i % 4) * 0.18 + (b.random() - 0.5) * 0.06, -0.24 + Math.floor(i / 4) * 0.24 + (b.random() - 0.5) * 0.06];
    const [lx, lz] = [(b.random() - 0.5) * 0.08, (b.random() - 0.5) * 0.08];
    b.beam('timber', [x, 0, z], [x + lx, 0.17, z + lz], 0.032, 1);
    b.beam('timber', [x + lx, 0.17, z + lz], [x + lx * 1.4, 0.24, z + lz * 1.4], 0.014, 1.6);
  }
}

/** Heaped earth along the side of a ditch, towards -z. */
function trenchRim(b: Builder): void {
  for (let i = 0; i < 6; i++) {
    const x = -0.42 + i * 0.168;
    const height = 0.07 + b.random() * 0.05;
    b.at(x, 0, -0.46 + (b.random() - 0.5) * 0.03, b.random() * 0.5, () => {
      b.quad('earth', [[-0.13, 0, 0.09], [0.13, 0, 0.09], [0.07, height, 0], [-0.07, height, 0]], { shade: 1.25 });
      b.quad('earth', [[0.13, 0, -0.09], [-0.13, 0, -0.09], [-0.07, height, 0], [0.07, height, 0]], { shade: 1.05 });
      b.triangle('earth', [[0.13, 0, 0.09], [0.13, 0, -0.09], [0.07, height, 0]], 1.15);
      b.triangle('earth', [[-0.13, 0, -0.09], [-0.13, 0, 0.09], [-0.07, height, 0]], 1.15);
    });
  }
}

/** Where the torch beside a burning ball burns, before turning. */
export const TORCH: [number, number, number] = [0.5, 0.72, -0.38];
/** A ball of straw smeared with pitch on a frame, held by wedges; it smoulders already, and a torch stands ready. */
/** Landing stage on piles with a shed on the shore and nets that dry. The front (+z) stands in the water. */
/** Boards on beams, carried by trestles; the middle is higher. Fits `deckHeight` in ground.ts. */
function bridge(b: Builder, broken = false): void {
  const [half, wide] = [2.4, 1.25];
  const deck = (x: number) => 0.03 + 0.3 * (1 - (x / half) ** 2);
  const boards = 38;
  for (let i = 0; i < boards; i++) {
    const x = -half + ((i + 0.5) * 2 * half) / boards;
    if (broken && Math.abs(x) < 1.3 + b.random() * 0.35) continue;
    b.box('planks', x, deck(x) - 0.045, (b.random() - 0.5) * 0.05, (2 * half) / boards - 0.012, 0.045, 2 * wide + 0.1, 0.8 + b.random() * 0.35);
  }
  const posts = [-2.3, -1.5, -0.75, 0, 0.75, 1.5, 2.3];
  for (const side of [-1, 1]) {
    const z = side * wide;
    for (let i = 0; i + 1 < posts.length; i++) {
      const [p, q] = [posts[i]!, posts[i + 1]!];
      if (broken && Math.max(Math.abs(p), Math.abs(q)) < 2) continue;
      b.beam('timber', [p, deck(p) - 0.1, z * 0.86], [q, deck(q) - 0.1, z * 0.86], 0.11, 0.85);
      b.beam('timber', [p, deck(p) + 0.33, z], [q, deck(q) + 0.33, z], 0.05, 1.2);
      b.beam('timber', [p, deck(p) + 0.17, z], [q, deck(q) + 0.17, z], 0.035, 1.05);
    }
    for (const x of posts) if (!broken || Math.abs(x) > 1.4) b.beam('timber', [x, deck(x) - 0.12, z], [x, deck(x) + 0.38, z], 0.07, 1.15);
  }
  for (const x of [-1.15, 0, 1.15]) {
    if (broken) {
      // charred stumps, and what hangs from them
      for (const z of [-0.95, 0, 0.95]) b.beam('timber', [x, -0.72, z * 1.12], [x + (b.random() - 0.5) * 0.2, -0.06 + b.random() * 0.22, z * 1.05], 0.13, 0.35);
      b.beam('planks', [x * 1.25, 0.06, -0.5 + b.random()], [x * 0.55, -0.2, -0.6 + b.random()], 0.09, 0.45);
      continue;
    }
    for (const z of [-0.95, 0, 0.95]) b.beam('timber', [x, -0.72, z * 1.12], [x, deck(x) - 0.1, z], 0.13, 0.8);
    b.beam('timber', [x, deck(x) - 0.14, -1.2], [x, deck(x) - 0.14, 1.2], 0.12, 0.9);
    b.beam('timber', [x, -0.25, -1.05], [x, deck(x) - 0.15, 0.9], 0.06, 0.95);
  }
  // stones hold the banks
  for (const end of [-1, 1]) for (let i = 0; i < 7; i++) b.box('stone', end * (half - 0.08 - ((i * 5) % 3) * 0.05), -0.12, -1.35 + i * 0.45, 0.3, 0.14, 0.42, 0.9 + ((i * 3) % 4) * 0.06);
}

function dock(b: Builder): void {
  // piles go down to the bed of the lake
  for (const z of [-0.2, 0.36, 0.92]) for (const x of [-0.92, -0.32, 0.32, 0.92]) {
    const top = z > 0.9 && Math.abs(x) > 0.5 ? 0.3 : 0.08;
    b.beam('timber', [x, -0.75, z], [x, top, z], 0.075);
  }
  for (const x of [-0.92, 0, 0.92]) b.beam('timber', [x, 0.05, -0.3], [x, 0.05, 0.98], 0.06, 0.9);
  for (let i = 0; i < 11; i++) {
    const z = -0.26 + i * 0.122;
    b.box('planks', (b.random() - 0.5) * 0.04, 0.08, z, 1.94, 0.035, 0.108, 0.8 + b.random() * 0.35);
  }
  // steps down to the boats
  for (let i = 0; i < 3; i++) b.box('planks', 0, 0.02 - i * 0.06, 1.02 + i * 0.04, 0.4, 0.03, 0.06, 0.75);
  // shed
  b.at(-0.36, 0, -0.56, 0, () => {
    const shape: HouseShape = { length: 1.14, depth: 0.76, wall: 0.44, roof: 0.34, cover: 'shingle', walls: 'planks', base: 0.05, overhang: 0.09 };
    b.box('stone', 0, -0.25, 0, 1.18, 0.32, 0.8);
    gabledVolume(b, shape);
    gableBoards(b, shape);
    eachWall(b, 1.14, 0.76, (w, side) => {
      if (side === 'front') { doorAt(b, -w * 0.2, 0.24, 0.33); windowAt(b, w * 0.24, 0.2, 0.13, 0.13, 'team'); }
      if (side === 'right') windowAt(b, 0, 0.2, 0.12, 0.13, 'team');
    });
  });
  // a net on its rack
  const [x0, x1, z] = [0.36, 0.94, -0.62];
  for (const x of [x0, x1]) b.beam('timber', [x, 0, z], [x, 0.56, z], 0.04, 1.2);
  b.beam('timber', [x0 - 0.05, 0.54, z], [x1 + 0.05, 0.54, z], 0.032, 1.2);
  for (let i = 0; i <= 9; i++) b.beam('timber', [x0 + 0.03 + i * 0.058, 0.53, z], [x0 + 0.05 + i * 0.054, 0.14 + 0.05 * Math.sin(i), z + 0.07], 0.009, 1.9);
  for (let i = 0; i < 5; i++) b.beam('timber', [x0 + 0.03, 0.47 - i * 0.075, z + 0.012 * i], [x1 - 0.03, 0.47 - i * 0.075 + 0.015 * Math.sin(i * 2), z + 0.012 * i], 0.009, 1.9);
  // barrels and a crate with the catch
  for (const [x, bz, s] of [[0.74, 0.02, 1], [0.58, -0.12, 0.9], [0.8, -0.2, 0.85]] as const) {
    b.box('timber', x, 0.11, bz, 0.13 * s, 0.17 * s, 0.13 * s, 1.15);
    b.box('pitch', x, 0.11 + 0.055 * s, bz, 0.137 * s, 0.016, 0.137 * s);
    b.box('pitch', x, 0.11 + 0.115 * s, bz, 0.137 * s, 0.016, 0.137 * s);
  }
  b.box('planks', -0.62, 0.115, 0.42, 0.26, 0.09, 0.18, 1.1);
  for (let i = 0; i < 4; i++) b.box('stone', -0.7 + i * 0.055, 0.2, 0.42 + 0.02 * (i % 2), 0.03, 0.02, 0.13, 1.35);
  flag(b, 0.92, 0.3, 0.92, 0.5);
}

/** Where the fuses burn. */
export const FUSE_TIP = { powder: [0.36, 0.09, 0.36], petard: [0.02, 0.56, -0.2] } as const;

type Ring = [along: number, radius: number];
/** Something round: rings from one end to the other, standing at (x, y, z) or lying along z. */
export function turned(b: Builder, surface: Surface, [x, y, z]: [number, number, number], rings: Ring[], lying = false, sides = 12): void {
  const at = (i: number, [along, r]: Ring): [number, number, number] => {
    const [u, v] = [Math.cos((i * 2 * Math.PI) / sides) * r, Math.sin((i * 2 * Math.PI) / sides) * r];
    return lying ? [x + u, y + v, z + along] : [x + u, y + along, z - v];
  };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < sides; i++) {
    const [p, q] = [rings[k]!, rings[k + 1]!];
    b.quad(surface, [at(i, p), at(i + 1, p), at(i + 1, q), at(i, q)], { shade: 0.9 + 0.18 * ((i * 5) % 3) / 2 });
  }
  for (const [ring, flip] of [[rings[0]!, true], [rings.at(-1)!, false]] as const) {
    const middle: [number, number, number] = lying ? [x, y, z + ring[0]] : [x, y + ring[0], z];
    for (let i = 0; i < sides; i++) b.triangle(surface, flip ? [middle, at(i + 1, ring), at(i, ring)] : [middle, at(i, ring), at(i + 1, ring)], 0.85);
  }
}

/** A barrel of staves with dark hoops. */
export function keg(b: Builder, at: [number, number, number], size: number, lying = false): void {
  const belly = (t: number) => size * (0.36 + 0.09 * Math.sin(Math.PI * t));
  turned(b, 'planks', at, [0, 0.25, 0.5, 0.75, 1].map((t): Ring => [t * size, belly(t)]), lying);
  for (const t of [0.12, 0.34, 0.66, 0.88]) turned(b, 'pitch', at, [[(t - 0.035) * size, belly(t) * 1.03], [(t + 0.035) * size, belly(t) * 1.03]], lying);
}

/** Kegs of gunpowder on boards, one is open, and a fuse runs from them. */
function powder(b: Builder): void {
  for (const x of [-0.27, 0, 0.27]) b.box('planks', x, 0, 0, 0.24, 0.045, 0.82, 0.8);
  keg(b, [-0.2, 0.045, -0.2], 0.36);
  keg(b, [0.19, 0.045, -0.2], 0.36);
  keg(b, [-0.2, 0.045, 0.19], 0.36);
  keg(b, [-0.02, 0.4, -0.12], 0.34);
  keg(b, [0.2, 0.17, 0.06], 0.3, true);
  // black powder and the fuse
  turned(b, 'pitch', [0.2, 0.045, 0.3], [[0, 0.1], [0.05, 0.02]], false, 8);
  b.beam('straw', [0.2, 0.07, 0.3], [0.3, 0.07, 0.37], 0.022);
  b.beam('straw', [0.3, 0.07, 0.37], [0.36, 0.09, 0.36], 0.022);
}

/** A bronze pot full of powder, its mouth screwed to a thick board that is leant against a gate. */
function petard(b: Builder): void {
  b.box('timber', 0, 0, 0.12, 0.62, 0.62, 0.09, 1.1);
  for (const y of [0.1, 0.46]) b.box('pitch', 0, y, 0.12, 0.64, 0.05, 0.1);
  for (const x of [-0.24, 0.24]) b.beam('timber', [x, 0.02, -0.42], [x, 0.4, 0.08], 0.055);
  b.beam('timber', [-0.28, 0.05, -0.4], [0.28, 0.05, -0.4], 0.055);
  turned(b, 'bronze', [0, 0.31, -0.3], [[0, 0.09], [0.04, 0.14], [0.2, 0.17], [0.32, 0.21], [0.37, 0.24]], true, 14);
  b.beam('straw', [0, 0.44, -0.2], [0.02, 0.56, -0.2], 0.022);
}

function fireball(b: Builder): void {
  for (const z of [-0.2, 0.2]) b.beam('timber', [-0.46, 0.05, z], [0.46, 0.05, z], 0.07, 1.1);
  for (const x of [-0.4, 0.4]) b.beam('timber', [x, 0.1, -0.32], [x, 0.1, 0.32], 0.06, 1.1);
  for (const x of [-0.36, 0.36]) b.beam('timber', [x, 0.08, 0], [x * 0.75, 0.26, 0], 0.07);
  const shape = new THREE.IcosahedronGeometry(0.34, 8);
  const p = shape.getAttribute('position');
  for (let k = 0; k < p.count; k += 3) {
    const corners = [0, 1, 2].map((i): [number, number, number] => [p.getX(k + i), 0.45 + p.getY(k + i), p.getZ(k + i)]) as [[number, number, number], [number, number, number], [number, number, number]];
    const [x, y, z] = corners[0];
    // pitch runs down from the top, straw shows through below it, a few places glow
    const smear = Math.sin(x * 17 + 1) * Math.sin(z * 15) + (y - 0.45) * 2.6 + b.random() * 0.5;
    const surface: Surface = Math.abs(Math.sin(x * 21 + Math.sin(y * 17) * 1.4) + Math.sin(z * 19 + y * 9)) < 0.13 && b.random() < 0.75 ? 'ember' : smear > -0.25 ? 'pitch' : 'crop';
    b.triangle(surface, corners, surface === 'crop' ? 0.42 + b.random() * 0.16 : surface === 'pitch' ? 1 + b.random() * 1.4 : 1);
  }
  const [tx, ty, tz] = TORCH;
  b.beam('timber', [tx + 0.03, 0, tz + 0.03], [tx, ty - 0.08, tz], 0.035, 1.2);
  b.beam('pitch', [tx, ty - 0.1, tz], [tx, ty + 0.02, tz], 0.06);
  const around = 14;
  for (let i = 0; i < around; i++) {
    const [a, c] = [(i * 2 * Math.PI) / around, ((i + 1) * 2 * Math.PI) / around];
    const [u, v, w, k] = [Math.cos(a) * 0.35, Math.sin(a) * 0.35, Math.cos(c) * 0.35, Math.sin(c) * 0.35];
    b.beam('timber', [u, 0.45 + v, 0], [w, 0.45 + k, 0], 0.025, 0.7);
    b.beam('timber', [0, 0.45 + v, u], [0, 0.45 + k, w], 0.025, 0.7);
    b.beam('timber', [u, 0.45, v], [w, 0.45, k], 0.025, 0.7);
  }
}

function rocks(b: Builder, count: number, surface: 'stone' | 'ore', scale = 1, lift = 0): void {
  for (let i = 0; i < count; i++) {
    const size = (0.1 + b.random() * 0.16) * scale;
    b.at((b.random() - 0.5) * 0.55, lift - size * 0.25, (b.random() - 0.5) * 0.45, b.random() * 3, () => {
      const rock = new THREE.IcosahedronGeometry(size, 1);
      const p = rock.getAttribute('position');
      const points = Array.from({ length: p.count }, (_, k) => {
        const v = new THREE.Vector3().fromBufferAttribute(p, k);
        // the same corner must move the same way in every triangle
        return v.multiplyScalar(0.85 + 0.25 * Math.abs(Math.sin(v.x * 91 + v.y * 57 + v.z * 33 + i))).setY(v.y * 0.8);
      });
      for (let k = 0; k < points.length; k += 3) {
        b.triangle(surface, points.slice(k, k + 3).map((v) => v.toArray()) as [[number, number, number], [number, number, number], [number, number, number]], 1.15);
      }
    });
  }
}

/** Leaf cards spread over a few overlapping balls, lit like one round crown. */
function crown(b: Builder, y: number, [radius, height]: [number, number], balls: number): void {
  const centre = new THREE.Vector3(0, y, 0);
  const blobs = Array.from({ length: balls }, (_, i) => {
    const angle = (i * 2 * Math.PI) / Math.max(1, balls - 1) + b.random();
    const out = i === 0 ? 0 : 0.5;
    return new THREE.Vector3(Math.cos(angle) * radius * out, y + (i === 0 ? height * 0.45 : (b.random() - 0.4) * height * 0.8), Math.sin(angle) * radius * out);
  });
  for (const blob of blobs) {
    const size = radius * (0.62 + b.random() * 0.16);
    for (let i = 0; i < 15; i++) {
      // evenly spread directions
      const h = 1 - (2 * (i + 0.5)) / 15;
      const angle = i * 2.39996 + b.random() * 0.5;
      const flat = Math.sqrt(1 - h * h);
      const out = new THREE.Vector3(Math.cos(angle) * flat, h, Math.sin(angle) * flat);
      const at = blob.clone().addScaledVector(out, size * 0.55);
      const facing = out.clone().add(new THREE.Vector3((b.random() - 0.5) * 0.9, 0.35, (b.random() - 0.5) * 0.9)).normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(facing).normalize().applyAxisAngle(facing, b.random() * 6);
      const up = facing.clone().cross(right);
      const half = size * 0.62;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) =>
        at.clone().addScaledVector(right, s! * half).addScaledVector(up, t! * half));
      const order = [0, 1, 2, 0, 2, 3];
      const uv = [0, 0, 1, 0, 1, 1, 0, 1];
      const normal = (p: THREE.Vector3) => p.clone().sub(centre).divide(new THREE.Vector3(radius, height, radius)).add(new THREE.Vector3(0, 0.35, 0)).normalize();
      const light = (p: THREE.Vector3) => 0.62 + 0.55 * THREE.MathUtils.clamp((p.y - y + height) / (2 * height), 0, 1);
      b.push('leaves', order.map((c) => corners[c]!), order.map((c) => normal(corners[c]!)),
        order.flatMap((c) => uv.slice(c * 2, c * 2 + 2)), order.map((c) => light(corners[c]!)));
    }
  }
}

/** A date palm: a rough, slightly curved trunk and fronds that hang in a bow. */
function palm(b: Builder, height: number): void {
  const lean = [0.16, 0.05] as const;
  const at = (t: number): [number, number, number] => [lean[0] * t * t, height * t - 0.02, lean[1] * t * t];
  const steps = 9, sides = 7;
  for (let i = 0; i < steps; i++) {
    const [low, high] = [at(i / steps), at((i + 1) / steps)];
    // old leaf bases make every piece wider on top
    const [r0, r1] = [0.05 - i * 0.0016 + (i ? 0 : 0.022), 0.062 - i * 0.0018];
    for (let k = 0; k < sides; k++) {
      const p = ([x, y, z]: [number, number, number], r: number, n: number): [number, number, number] => [x + Math.sin((n * 2 * Math.PI) / sides) * r, y, z + Math.cos((n * 2 * Math.PI) / sides) * r];
      b.quad('bark', [p(low, r0, k), p(low, r0, k + 1), p(high, r1, k + 1), p(high, r1, k)], { shade: 1.25 + (i % 2) * 0.18 });
    }
  }
  const [cx, cy, cz] = at(1);
  for (let f = 0; f < 15; f++) {
    // the young ones stand up, the old ones hang
    const turn = f * 2.4 + b.random() * 0.3, age = f / 14, long = 0.62 + b.random() * 0.1;
    const rise = 1.15 - age * 1.45;
    const spine = Array.from({ length: 8 }, (_, i) => {
      const t = i / 7, out = long * (t * Math.cos(rise * (1 - t * 0.5)) + 0.02);
      return new THREE.Vector3(cx + Math.sin(turn) * out, cy + long * (Math.sin(rise) * t - (0.55 + age * 0.25) * t * t), cz + Math.cos(turn) * out);
    });
    const side = new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn));
    for (let i = 0; i < 7; i++) {
      const [p, q] = [spine[i]!, spine[i + 1]!], along = q.clone().sub(p);
      const wide = 0.15 * Math.sin(Math.PI * Math.min(1, 0.2 + (i / 7) * 0.85));
      for (const s of [1, -1]) for (const part of [0, 0.5]) {
        const root = p.clone().addScaledVector(along, part), end = p.clone().addScaledVector(along, part + 0.42);
        const tip = root.clone().addScaledVector(side, s * wide).addScaledVector(along, 1.1).add(new THREE.Vector3(0, -wide * 0.45, 0));
        const [u, v, w] = [root, end, tip].map((c): [number, number, number] => [c.x, c.y, c.z]) as [[number, number, number], [number, number, number], [number, number, number]];
        const shade = (0.78 + 0.35 * (1 - age)) * (0.9 + 0.2 * b.random());
        b.triangle('green', [u, v, w], shade);
        b.triangle('green', [u, w, v], shade * 0.8);
      }
    }
  }
  for (let i = 0; i < 5; i++) b.box('tile', cx + Math.sin(i * 1.26) * 0.07, cy - 0.14 - (i % 2) * 0.03, cz + Math.cos(i * 1.26) * 0.07, 0.045, 0.09, 0.045, 1.2);
}

/** Flat like an umbrella, on a few slanting limbs. */
function acacia(b: Builder): void {
  b.beam('bark', [0, -0.02, 0], [0.02, 0.3, 0.01], 0.075, 1.1);
  for (let i = 0; i < 5; i++) {
    const turn = i * 1.26 + b.random() * 0.4, far = 0.34 + b.random() * 0.1;
    const fork: [number, number, number] = [0.02 + Math.sin(turn) * far * 0.45, 0.58, 0.01 + Math.cos(turn) * far * 0.45];
    b.beam('bark', [0.02, 0.27, 0.01], fork, 0.045, 1.1);
    b.beam('bark', fork, [Math.sin(turn) * far, 0.84, Math.cos(turn) * far], 0.026, 1.1);
  }
  // small leaves in a thin layer, a little higher in the middle
  for (let i = 0; i < 46; i++) {
    const turn = i * 2.39996, r = 0.66 * Math.sqrt((i + 0.5) / 46), size = 0.12 + b.random() * 0.05;
    const at = new THREE.Vector3(Math.sin(turn) * r, 0.96 - r * r * 0.22 + b.random() * 0.05, Math.cos(turn) * r);
    for (const facing of [new THREE.Vector3(b.random() - 0.5, 1.5, b.random() - 0.5), new THREE.Vector3(Math.sin(turn), 0.5, Math.cos(turn))]) {
      facing.normalize();
      const right = new THREE.Vector3(0.3, 0, 1).cross(facing).normalize(), up = facing.clone().cross(right);
      const flat = facing.y < 0.7 ? 0.5 : 1;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => at.clone().addScaledVector(right, s! * size).addScaledVector(up, t! * size * flat));
      b.push('leaves', [0, 1, 2, 0, 2, 3].map((c) => corners[c]!), Array.from({ length: 6 }, () => new THREE.Vector3(Math.sin(turn) * r * 0.6, 1, Math.cos(turn) * r * 0.6).normalize()), [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 0.95 + b.random() * 0.3);
    }
  }
}

/** A trunk like a barrel, and short limbs that look like roots, with few leaves. */
function baobab(b: Builder): void {
  const rings = [[0, 0.33], [0.06, 0.27], [0.3, 0.245], [0.65, 0.235], [0.95, 0.2], [1.12, 0.13], [1.2, 0.05]] as const;
  const sides = 11, bump = Array.from({ length: sides }, () => 0.9 + b.random() * 0.2);
  const p = (ring: number, k: number): [number, number, number] => { const [y, r] = rings[ring]!, turn = (k * 2 * Math.PI) / sides, wide = r * bump[k % sides]!; return [Math.sin(turn) * wide, y - 0.02, Math.cos(turn) * wide]; };
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) b.quad('bark', [p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k)], { shade: 1.75 + (k % 3) * 0.06 });
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.4 + b.random() * 0.4, far = 0.38 + b.random() * 0.24, high = 1.32 + b.random() * 0.28;
    const at = (t: number, up: number): [number, number, number] => [Math.sin(turn) * far * t, up, Math.cos(turn) * far * t];
    b.beam('bark', at(0.2, 0.98), at(0.62, 1.2), 0.085, 1.45);
    b.beam('bark', at(0.6, 1.18), at(1, high), 0.045, 1.45);
    for (const aside of [0.45, -0.45]) {
      const [x, , z] = at(1.15, 0), end: [number, number, number] = [x * Math.cos(aside) + z * Math.sin(aside), high + 0.06, z * Math.cos(aside) - x * Math.sin(aside)];
      b.beam('bark', at(0.85, high - 0.08), end, 0.024, 1.45);
      for (let k = 0; k < 3; k++) {
        const middle = new THREE.Vector3(...end).add(new THREE.Vector3(b.random() - 0.5, (b.random() - 0.2) * 0.5, b.random() - 0.5).multiplyScalar(0.17));
        const facing = new THREE.Vector3(b.random() - 0.5, 1.1, b.random() - 0.5).normalize(), right = new THREE.Vector3(0.3, 0, 1).cross(facing).normalize(), up = facing.clone().cross(right);
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => middle.clone().addScaledVector(right, s! * 0.1).addScaledVector(up, t! * 0.1));
        b.push('leaves', [0, 1, 2, 0, 2, 3].map((c) => corners[c]!), Array.from({ length: 6 }, () => new THREE.Vector3(0, 1, 0)), [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 0.95 + b.random() * 0.3);
      }
    }
  }
}

/** Dry grass. */
function tuft(b: Builder): void {
  for (let i = 0; i < 26; i++) {
    const turn = i * 2.4, lean = 0.05 + b.random() * 0.13, high = 0.09 + b.random() * 0.1, r = b.random() * 0.05;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const [p, q, tip]: [number, number, number][] = [[s * r + c * 0.008, 0, c * r - s * 0.008], [s * r - c * 0.008, 0, c * r + s * 0.008], [s * (r + lean), high, c * (r + lean)]] as [[number, number, number], [number, number, number], [number, number, number]];
    b.triangle('straw', [p!, q!, tip!], 0.75 + b.random() * 0.3);
    b.triangle('straw', [q!, p!, tip!], 0.75 + b.random() * 0.3);
  }
}

/** An iron basket full of wood on three legs; it is lit in the evening. */
function brazier(b: Builder): void {
  const at = (r: number, y: number, turn: number): [number, number, number] => [Math.sin(turn) * r, y, Math.cos(turn) * r];
  const part = (Math.PI * 2) / 9;
  for (let i = 0; i < 9; i++) {
    b.beam('pitch', at(0.055, 0.2, i * part), at(0.12, 0.36, i * part), 0.014, 1.5);
    for (const [r, y] of [[0.075, 0.25], [0.12, 0.36]] as const) b.beam('pitch', at(r, y, i * part), at(r, y, (i + 1) * part), 0.016, 1.5);
  }
  for (let i = 0; i < 3; i++) b.beam('pitch', at(0.05, 0.22, i * part * 3), at(0.13, 0, i * part * 3), 0.018, 1.5);
  for (let i = 0; i < 6; i++) b.beam(i % 2 ? 'bark' : 'pitch', at(0.08, 0.27 + i * 0.014, i * 1.1), at(0.09, 0.31 + i * 0.016, i * 1.1 + 2.7), 0.036, 1);
}

/** A fir as the guilds of the 15th and 16th century had it: apples, wafers and stars of straw. Candles, glass and presents came later. */
function christmasTree(b: Builder): void {
  b.beam('bark', [0, 0, 0], [0, TREE.top - 0.3, 0], 0.1, 1.1);
  const tiers = 15;
  for (let k = 0; k < tiers; k++) {
    const y = TREE.foot + ((TREE.top - TREE.foot - 0.04) * k) / tiers;
    const out = reachAt(y) + 0.02;
    const count = Math.round(9 + out * 22);
    for (let i = 0; i < count; i++) {
      const angle = ((i + (k % 2) / 2 + (b.random() - 0.5) * 0.5) * 2 * Math.PI) / count;
      const far = out * (0.86 + b.random() * 0.2);
      const half = 0.055 + out * 0.09;
      const lift = 0.16 + out * 0.2;
      const point = (r: number, side: number, h: number) => new THREE.Vector3(Math.cos(angle) * r - Math.sin(angle) * side, h, Math.sin(angle) * r + Math.cos(angle) * side);
      const [root, left, right, tip] = [point(0.02, 0, y + lift), point(far * 0.66, half, y + lift * 0.3), point(far * 0.66, -half, y + lift * 0.3), point(far, 0, y - 0.03)];
      const corners = [root, left, right, left, tip, right];
      const normal = (p: THREE.Vector3) => new THREE.Vector3(p.x, 0.35 * out + 0.12, p.z).normalize();
      const tone = 0.75 + b.random() * 0.5;
      // snow lies on some of the branches only, so that it stays green
      b.push(isWinter && b.random() < 0.18 ? 'snow' : 'fir', corners, corners.map(normal), corners.flatMap(() => [0, 0]), corners.map((p) => tone * (p === tip ? 1.35 : p === root ? 0.45 : 0.95)));
    }
  }
  // in turn an apple, a wafer and a star of straw
  TRIMMINGS.forEach(([x, y, z], i) => {
    if (i % 5 < 3) return ball(b, 'berry', [x, y, z], 0.034, 2);
    b.at(x, y, z, Math.atan2(x, z), () => (i % 5 === 3 ? disc(b, 0.045) : strawStar(b, 0.075)));
  });
  for (const turn of [0, Math.PI / 2]) b.at(0, TREE.top + 0.08, 0, turn + Math.PI / 4, () => strawStar(b, 0.13));
}

/** Upright, seen from the front and from behind. */
function disc(b: Builder, r: number): void {
  const at = (k: number): [number, number, number] => [Math.sin((k * Math.PI) / 5) * r, Math.cos((k * Math.PI) / 5) * r, 0.01];
  for (let k = 0; k < 10; k++) {
    b.triangle('plaster', [[0, 0, 0.01], at(k + 1), at(k)], 1.1);
    b.triangle('plaster', [[0, 0, 0.01], at(k), at(k + 1)], 0.9);
  }
}

function snowman(b: Builder): void {
  ball(b, 'snow', [0, 0.15, 0], 0.18, 3);
  ball(b, 'snow', [0, 0.38, 0], 0.13, 3);
  ball(b, 'snow', [0, 0.56, 0], 0.09, 3);
  for (const side of [-1, 1]) {
    ball(b, 'pitch', [side * 0.032, 0.585, 0.08], 0.013, 1);
    b.beam('bark', [side * 0.1, 0.41, 0], [side * 0.29, 0.52, 0.04], 0.018);
    b.beam('bark', [side * 0.23, 0.485, 0.03], [side * 0.27, 0.45, 0.05], 0.012);
  }
  for (const y of [0.33, 0.39, 0.45]) ball(b, 'pitch', [0, y, 0.128 - Math.abs(y - 0.38) * 0.35], 0.013, 1);
  b.beam('carrot', [0, 0.56, 0.08], [0, 0.55, 0.18], 0.024);
  // an old straw hat
  b.box('straw', 0, 0.625, 0, 0.23, 0.014, 0.23);
  b.box('straw', 0, 0.635, 0, 0.12, 0.07, 0.12, 0.9);
  b.box('berry', 0, 0.638, 0, 0.126, 0.02, 0.126);
}

/** A bed of flowers with a few stones around it. */
function flowers(b: Builder): void {
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    ball(b, 'stone', [Math.cos(angle) * 0.22, 0.015, Math.sin(angle) * 0.22], 0.035 + b.random() * 0.012, 1);
  }
  b.box('earth', 0, 0, 0, 0.32, 0.03, 0.32);
  for (let i = 0; i < 22; i++) {
    const [angle, far] = [i * 2.39996, 0.19 * Math.sqrt((i + 0.5) / 22)];
    const [x, z, y] = [Math.cos(angle) * far, Math.sin(angle) * far, 0.1 + b.random() * 0.08];
    b.beam('green', [x, 0.02, z], [x, y, z], 0.012);
    ball(b, 'green', [x, 0.045, z], 0.03, 1);
    ball(b, (['berry', 'straw', 'plaster'] as const)[i % 3]!, [x, y, z], 0.026, 1);
  }
}

function strawStar(b: Builder, r: number): void {
  for (let k = 0; k < 4; k++) {
    const [x, y] = [Math.sin((k * Math.PI) / 4) * r, Math.cos((k * Math.PI) / 4) * r];
    b.beam('straw', [-x, -y, 0.012], [x, y, 0.012], r * 0.16);
  }
}

/** A piece of a branch: round enough from afar, and without ends, which nobody sees. */
function branch(b: Builder, from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, sides: number): void {
  const along = to.clone().sub(from).normalize();
  const side = new THREE.Vector3(0, 0, 1).cross(along);
  if (side.lengthSq() < 0.01) side.set(1, 0, 0);
  side.normalize();
  const other = along.clone().cross(side);
  const out = (i: number) => side.clone().multiplyScalar(Math.cos((i * 2 * Math.PI) / sides)).addScaledVector(other, Math.sin((i * 2 * Math.PI) / sides));
  for (let i = 0; i < sides; i++) {
    const [m, n] = [out(i), out(i + 1)];
    const at = (c: THREE.Vector3, way: THREE.Vector3, r: number) => c.clone().addScaledVector(way, r);
    const [p, q, s, t] = [at(from, m, r0), at(from, n, r0), at(to, n, r1), at(to, m, r1)];
    const [u, v] = [i / sides, (i + 1) / sides];
    b.push('bark', [p, q, s, p, s, t], [m, n, n, m, n, m], [u, 0, v, 0, v, 1, u, 0, v, 1, u, 1], 1.1);
  }
}

/** Splits into ever thinner twigs that strive outwards and up. */
function twigs(b: Builder, from: THREE.Vector3, way: THREE.Vector3, length: number, r: number, left: number): void {
  const to = from.clone().addScaledVector(way, length);
  branch(b, from, to, r, left ? r * 0.6 : r * 0.25, left > 1 ? 5 : 3);
  if (!left) return;
  const count = left > 1 ? 4 : 3;
  const turn = b.random() * 6;
  for (let i = 0; i < count; i++) {
    const angle = turn + (i * 2 * Math.PI) / count;
    const next = way.clone().add(new THREE.Vector3(Math.cos(angle), 0.25 + b.random() * 0.3, Math.sin(angle)).multiplyScalar(0.75)).normalize();
    // one goes on from the tip, the others leave further down
    twigs(b, from.clone().lerp(to, i ? 0.5 + b.random() * 0.45 : 1), next, length * (0.62 + b.random() * 0.2), r * 0.55, left - 1);
  }
}

/** A broad-leaved tree without its leaves. */
function bareTree(b: Builder, trunk: number, [wide, high]: [number, number]): void {
  const top = new THREE.Vector3((b.random() - 0.5) * 0.08, trunk, (b.random() - 0.5) * 0.08);
  branch(b, new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0, 0.08, 0), 0.1, 0.066, 7);
  branch(b, new THREE.Vector3(0, 0.08, 0), top, 0.066, 0.046, 7);
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.257 + b.random() * 0.5;
    const way = i ? new THREE.Vector3(Math.cos(angle) * wide, high * (0.9 + b.random() * 0.5), Math.sin(angle) * wide) : new THREE.Vector3(0.05, high * 1.3, 0.05);
    const from = new THREE.Vector3(0, 0.08, 0).lerp(top, i ? 0.78 + b.random() * 0.2 : 1);
    twigs(b, from, way.clone().normalize(), way.length() * 0.62, 0.034, 2);
  }
}

function bareBush(b: Builder): void {
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    twigs(b, new THREE.Vector3(Math.cos(angle) * 0.03, -0.01, Math.sin(angle) * 0.03), new THREE.Vector3(Math.cos(angle) * 0.7, 0.8 + b.random() * 0.5, Math.sin(angle) * 0.7).normalize(), 0.17 + b.random() * 0.06, 0.012, 1);
  }
}

/** A fir in the wood, with snow on some of its branches. */
function fir(b: Builder, height: number, wide: number): void {
  b.beam('bark', [0, -0.02, 0], [0, height * 0.8, 0], 0.09, 1.1);
  const [foot, tiers] = [0.22, 11];
  for (let k = 0; k < tiers; k++) {
    const y = foot + ((height - foot - 0.1) * k) / tiers;
    const out = wide * (1 - k / tiers) ** 0.85 + 0.03;
    const count = Math.round(7 + out * 16);
    for (let i = 0; i < count; i++) {
      const angle = ((i + (k % 2) / 2 + (b.random() - 0.5) * 0.5) * 2 * Math.PI) / count;
      const far = out * (0.8 + b.random() * 0.3);
      const half = 0.05 + out * 0.13;
      const lift = 0.14 + out * 0.25;
      const point = (r: number, side: number, h: number) => new THREE.Vector3(Math.cos(angle) * r - Math.sin(angle) * side, h, Math.sin(angle) * r + Math.cos(angle) * side);
      const [root, left, right, tip] = [point(0.02, 0, y + lift), point(far * 0.66, half, y + lift * 0.3), point(far * 0.66, -half, y + lift * 0.3), point(far, 0, y - 0.03)];
      const corners = [root, left, right, left, tip, right];
      const snowy = b.random() < 0.15;
      const tone = snowy ? 1 : 0.7 + b.random() * 0.45;
      b.push(snowy ? 'snow' : 'fir', corners, corners.map((p) => new THREE.Vector3(p.x, 0.35 * out + 0.12, p.z).normalize()),
        corners.flatMap(() => [0, 0]), corners.map((p) => tone * (p === tip ? 1.35 : p === root ? 0.45 : 0.95)));
    }
  }
}

function tree(b: Builder, trunk: number, size: [number, number], balls: number): void {
  const sides = 7;
  const limb = (from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number) => {
    const ring = (c: THREE.Vector3, r: number, i: number) => {
      const angle = (i * 2 * Math.PI) / sides;
      return [c.clone().add(new THREE.Vector3(Math.sin(angle) * r, 0, Math.cos(angle) * r)), new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))] as const;
    };
    for (let i = 0; i < sides; i++) {
      const corners = [ring(from, r0, i), ring(from, r0, i + 1), ring(to, r1, i + 1), ring(to, r1, i)];
      const order = [0, 1, 2, 0, 2, 3];
      const uv = [i / sides, 0, (i + 1) / sides, 0, (i + 1) / sides, 1, i / sides, 1];
      b.push('bark', order.map((c) => corners[c]![0]), order.map((c) => corners[c]![1]), order.flatMap((c) => uv.slice(c * 2, c * 2 + 2)), 1.2);
    }
  };
  const top = new THREE.Vector3((b.random() - 0.5) * 0.08, trunk, (b.random() - 0.5) * 0.08);
  limb(new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0, 0.08, 0), 0.1, 0.066);
  limb(new THREE.Vector3(0, 0.08, 0), top, 0.066, 0.042);
  for (let i = 0; i < 4; i++) {
    const angle = i * 1.6 + b.random();
    limb(top, top.clone().add(new THREE.Vector3(Math.cos(angle) * size[0] * 0.5, size[1] * 0.6, Math.sin(angle) * size[0] * 0.5)), 0.036, 0.012);
  }
  crown(b, trunk + size[1] * 0.62, size, balls);
}
