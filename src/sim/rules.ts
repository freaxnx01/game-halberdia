import { t } from '../i18n';

/** Costs, build times and speeds from docs/design-england-france.md. */
export type Civ = 'england' | 'france' | 'swiss' | 'habsburg' | 'vikings' | 'saxons' | 'picts' | 'scots' | 'irish' | 'ottomans' | 'hussites' | 'poland' | 'sweden';
export const ALL_CIVS: Civ[] = ['england', 'france', 'swiss', 'habsburg', 'vikings', 'saxons', 'picts', 'scots', 'irish', 'ottomans', 'hussites', 'poland', 'sweden'];
/** Only sides from the same time meet; centuries lie between the vikings and Henry V. */
export const PERIODS = {
  late: { name: t('Mittelalter bis 1914'), civs: ['england', 'france', 'swiss', 'habsburg', 'scots', 'ottomans', 'hussites', 'poland', 'sweden'] },
  viking: { name: t('Wikingerzeit'), civs: ['vikings', 'saxons', 'picts', 'irish'] },
} satisfies Record<string, { name: string; civs: Civ[] }> as Record<Period, { name: string; civs: Civ[] }>;
export type Period = 'late' | 'viking';
export const periodOf = (civ: Civ): Period => (PERIODS.viking.civs.includes(civ) ? 'viking' : 'late');
/** One value for each civilisation. */
export const forAll = <T>(make: (civ: Civ) => T): Record<Civ, T> => Object.fromEntries(ALL_CIVS.map((civ) => [civ, make(civ)])) as Record<Civ, T>;
export type Resource = 'food' | 'wood' | 'gold' | 'stone';
export type Stock = Record<Resource, number>;
/** 1 = Middle Ages, 2 = age of gunpowder, 3 = age of revolutions, about 1700 to 1870, 4 = age of industry until 1914. */
export type Age = 1 | 2 | 3 | 4;
export type BuildingType = 'house' | 'settlement' | 'barracks' | 'stable' | 'siege_workshop' | 'temple' | 'town_center' | 'farm' | 'wall' | 'gate' | 'tower' | 'trench' | 'fireball' | 'dock' | 'bridge' | 'powder' | 'petard' | 'wonder' | 'mill' | 'market' | 'lighthouse' | 'school' | 'fort' | 'factory' | 'towngate' | 'postern' | 'brewery' | 'pit' | 'keep' | 'sap' | 'palisade' | 'rampart' | 'stakes' | 'caltrops' | 'wire' | 'moat' | 'drawbridge' | 'wicket' | 'smithy' | 'station' | 'airfield';

/** How far a side can get. */
export const LAST_AGE: Record<Civ, Age> = { england: 4, france: 4, swiss: 4, habsburg: 4, vikings: 1, saxons: 1, picts: 1, scots: 2, irish: 1, ottomans: 2, hussites: 2, poland: 2, sweden: 4 };

/** Positions are whole numbers, one map unit is SCALE steps. Fractions would drift apart between browsers. */
export const SCALE = 10000;
export const TICKS_PER_SECOND = 10;
export const GRID = SCALE / 2;

export interface BuildingRule {
  cost: Partial<Stock>;
  seconds: number;
  /** Ground it takes, in map units (x, z) before turning. */
  size: [number, number];
  /** From this age on; without it from the start. */
  age?: Age;
}

const common: Record<BuildingType, BuildingRule> = {
  house: { cost: { wood: 50, stone: 40 }, seconds: 28, size: [1.5, 1.5] },
  settlement: { cost: { wood: 50 }, seconds: 25, size: [2, 1.5] },
  barracks: { cost: { wood: 140 }, seconds: 72, size: [2.5, 2.5] },
  stable: { cost: { wood: 125 }, seconds: 72, size: [2.5, 2.5] },
  siege_workshop: { cost: { wood: 300 }, seconds: 90, size: [2.5, 2.5] },
  temple: { cost: { wood: 200 }, seconds: 72, size: [2.5, 2] },
  town_center: { cost: { wood: 100 }, seconds: 45, size: [2.5, 2.5] },
  /** Assumption: the numbers are not in our tables. */
  farm: { cost: { wood: 60 }, seconds: 18, size: [2, 2] },
  /** Our own, see MILL. */
  mill: { cost: { wood: 120, stone: 30 }, seconds: 40, size: [2, 2] },
  /** Our own, see MARKET. */
  market: { cost: { wood: 150 }, seconds: 45, size: [2.5, 2.5] },
  /** Our own, see LIGHTHOUSE. */
  lighthouse: { cost: { wood: 60, stone: 120 }, seconds: 60, size: [2, 2] },
  /** Our own, see FACTORY. */
  factory: { cost: { wood: 300, stone: 250, gold: 200 }, seconds: 100, size: [4, 3], age: 3 },
  station: { cost: { wood: 350, stone: 150, gold: 200 }, seconds: 80, size: [4, 3], age: 4 },
  airfield: { cost: { wood: 350, gold: 150 }, seconds: 60, size: [5, 4], age: 4 },
  /** Our own, see SAP. */
  sap: { cost: { wood: 80 }, seconds: 25, size: [1, 1] },
  /** Our own: quick and cheap, see BARRIERS. Earth costs nothing but work. */
  palisade: { cost: { wood: 8 }, seconds: 10, size: [1, 1] },
  rampart: { cost: {}, seconds: 30, size: [1, 1] },
  stakes: { cost: { wood: 10 }, seconds: 8, size: [1, 1] },
  /** Our own, see CALTROPS. */
  caltrops: { cost: { gold: 5 }, seconds: 3, size: [1, 1] },
  /** Our own, see WIRE. */
  wire: { cost: { wood: 5, gold: 6 }, seconds: 6, size: [1, 1], age: 4 },
  /** Our own: men on foot can fill a moat up again; the bridge goes into it and the wicket into a palisade, see HOSTS. */
  moat: { cost: { wood: 5 }, seconds: 30, size: [1, 1] },
  drawbridge: { cost: { wood: 80 }, seconds: 40, size: [1, 2] },
  wicket: { cost: { wood: 20 }, seconds: 20, size: [1, 2] },
  /** Our own, see KEEP. */
  keep: { cost: { wood: 80, stone: 380, gold: 60 }, seconds: 130, size: [4, 4] },
  /** Our own, see FORT. */
  fort: { cost: { wood: 100, stone: 450, gold: 200 }, seconds: 150, size: [5, 5], age: 2 },
  /** Our own, see BREWERY. */
  brewery: { cost: { wood: 140, stone: 40 }, seconds: 45, size: [2.5, 2.5] },
  /** Our own, see SMITHY. */
  smithy: { cost: { wood: 120, stone: 60 }, seconds: 45, size: [2.5, 2.5] },
  /** Our own, see SCHOOL. */
  school: { cost: { wood: 150, stone: 120 }, seconds: 70, size: [3, 2.5] },
  /** Costs from the data. English walls take 200 seconds there, far too long for our short games. Before turning, a gate lies along z. */
  wall: { cost: { stone: 10 }, seconds: 40, size: [1, 1] },
  gate: { cost: {}, seconds: 40, size: [1, 2] },
  /** From an unused English tower of the same age; the data of the real one could not be read. */
  tower: { cost: { stone: 175 }, seconds: 80, size: [1, 1] },
  /** Our own: a gate and a tower in one. */
  towngate: { cost: { wood: 40, stone: 220 }, seconds: 100, size: [1, 2] },
  /** Our own: a small door in the wall. */
  postern: { cost: { wood: 15, stone: 20 }, seconds: 30, size: [1, 1] },
  /** Our own, like everything about fire. */
  trench: { cost: { wood: 15 }, seconds: 12, size: [1, 1] },
  fireball: { cost: { wood: 60 }, seconds: 20, size: [1, 1] },
  /** Our own, see PIT. */
  pit: { cost: { wood: 25 }, seconds: 15, size: [1, 1] },
  powder: { cost: { wood: 30, gold: 40 }, seconds: 15, size: [1, 1], age: 2 },
  petard: { cost: { wood: 10, gold: 30 }, seconds: 8, size: [1, 1], age: 2 },
  /** Cost and time from the data. Before turning, its front looks to +z, over the water. */
  dock: { cost: { wood: 100 }, seconds: 70, size: [2, 2] },
  /** Our own: only where the old one stood. Once it is finished it belongs to everybody. */
  bridge: { cost: { wood: 150 }, seconds: 45, size: [5, 3] },
  /** Our own, like all about it. */
  wonder: { cost: { wood: 800, stone: 800, gold: 800 }, seconds: 300, size: [4, 5] },
};

export const BUILDINGS: Record<Civ, Record<BuildingType, BuildingRule>> = {
  england: common,
  france: {
    ...common,
    settlement: { ...common.settlement, seconds: 45 },
    barracks: { ...common.barracks, cost: { wood: 175 } },
    stable: { ...common.stable, cost: { wood: 175 } },
    town_center: { ...common.town_center, seconds: 36 },
    /** From the manual: the French pay nothing for fields. */
    farm: { ...common.farm, cost: {} },
    wall: { ...common.wall, cost: { stone: 5 }, seconds: 10 },
    gate: { ...common.gate, seconds: 10 },
    tower: { ...common.tower, cost: { stone: 170 }, seconds: 120 },
  },
  /** The Swiss are not in the original, so everything about them is our own. */
  swiss: {
    ...common,
    settlement: { ...common.settlement, seconds: 30 },
    barracks: { ...common.barracks, cost: { wood: 130 }, seconds: 60 },
    wall: { ...common.wall, cost: { stone: 8 }, seconds: 20 },
    gate: { ...common.gate, seconds: 20 },
  },
  /** Castles of stone. Everything about Habsburg is our own as well. */
  habsburg: {
    ...common,
    settlement: { ...common.settlement, seconds: 28 },
    stable: { ...common.stable, seconds: 60 },
    wall: { ...common.wall, seconds: 25 },
    gate: { ...common.gate, seconds: 25 },
    tower: { ...common.tower, cost: { stone: 190 }, seconds: 90 },
  },
  /** Everything of wood, quickly built: halls, palisades and watchtowers. All numbers of the vikings and saxons are our own. */
  vikings: {
    ...common,
    house: { ...common.house, cost: { wood: 75 } },
    settlement: { ...common.settlement, seconds: 30 },
    barracks: { ...common.barracks, cost: { wood: 130 }, seconds: 55 },
    wall: { ...common.wall, cost: { wood: 8 }, seconds: 12 },
    gate: { ...common.gate, seconds: 12 },
    tower: { ...common.tower, cost: { wood: 140 }, seconds: 60 },
    dock: { ...common.dock, cost: { wood: 70 }, seconds: 45 },
  },
  /** The fortified towns of Alfred: better palisades. */
  saxons: {
    ...common,
    house: { ...common.house, cost: { wood: 75 } },
    settlement: { ...common.settlement, seconds: 30 },
    wall: { ...common.wall, cost: { wood: 7 }, seconds: 10 },
    gate: { ...common.gate, seconds: 10 },
    tower: { ...common.tower, cost: { wood: 130 }, seconds: 50 },
  },
  /** Low houses of field stones, and tower houses for the lords. The Scots are our own as well. */
  scots: {
    ...common,
    house: { ...common.house, cost: { wood: 75 } },
    settlement: { ...common.settlement, seconds: 30 },
    barracks: { ...common.barracks, cost: { wood: 140 }, seconds: 60 },
    wall: { ...common.wall, cost: { stone: 8 }, seconds: 20 },
    gate: { ...common.gate, seconds: 20 },
    tower: { ...common.tower, cost: { stone: 150 }, seconds: 75 },
  },
  /** Manors of the many nobles, and castles of brick, as there is little stone in the plains. All our own. */
  /** Forests without end: log houses painted red stand quickly. */
  sweden: {
    ...common,
    house: { ...common.house, cost: { wood: 75 }, seconds: Math.round(common.house.seconds * 0.8) },
    settlement: { ...common.settlement, cost: { wood: 85 } },
    barracks: { ...common.barracks, seconds: Math.round(common.barracks.seconds * 0.9) },
    wall: { ...common.wall, seconds: 27 },
    tower: { ...common.tower, cost: { stone: 175 }, seconds: 84 },
  },
  poland: {
    ...common,
    house: { ...common.house, cost: { wood: 70, stone: 10 } },
    settlement: { ...common.settlement, seconds: 28 },
    stable: { ...common.stable, cost: { wood: 110 }, seconds: 52 },
    wall: { ...common.wall, seconds: 26 },
    gate: { ...common.gate, seconds: 26 },
    tower: { ...common.tower, cost: { stone: 170 }, seconds: 82 },
  },
  /** Farmers and craftsmen: log houses and sheds go up quickly, their town is a camp behind a wall. All our own. */
  hussites: {
    ...common,
    house: { ...common.house, cost: { wood: 70 } },
    settlement: { ...common.settlement, seconds: 26 },
    barracks: { ...common.barracks, cost: { wood: 125 }, seconds: 60 },
    siege_workshop: { ...common.siege_workshop, cost: { wood: 200 }, seconds: 65 },
    wall: { ...common.wall, cost: { stone: 8 }, seconds: 22 },
    gate: { ...common.gate, seconds: 22 },
    tower: { ...common.tower, cost: { stone: 150 }, seconds: 75 },
  },
  /** Stone below, bay rooms of wood above, domes over the palace. All numbers of the Ottomans are our own. */
  ottomans: {
    ...common,
    house: { ...common.house, cost: { wood: 65, stone: 20 } },
    settlement: { ...common.settlement, seconds: 28 },
    stable: { ...common.stable, cost: { wood: 115 }, seconds: 58 },
    wall: { ...common.wall, seconds: 25 },
    gate: { ...common.gate, seconds: 25 },
    tower: { ...common.tower, cost: { stone: 180 }, seconds: 85 },
  },
  /** Halls behind round banks, and slender towers of stone from which one sees far. */
  irish: {
    ...common,
    house: { ...common.house, cost: { wood: 70 } },
    settlement: { ...common.settlement, seconds: 28 },
    barracks: { ...common.barracks, cost: { wood: 135 }, seconds: 58 },
    wall: { ...common.wall, cost: { wood: 8 }, seconds: 12 },
    gate: { ...common.gate, seconds: 12 },
    tower: { ...common.tower, cost: { stone: 140 }, seconds: 70 },
  },
  /** Round houses, and towers of stones laid without mortar. */
  picts: {
    ...common,
    house: { ...common.house, cost: { wood: 70 }, seconds: Math.round(common.house.seconds * 0.9) },
    settlement: { ...common.settlement, seconds: 30 },
    stable: { ...common.stable, cost: { wood: 120 }, seconds: 50 },
    wall: { ...common.wall, cost: { wood: 8 }, seconds: 12 },
    gate: { ...common.gate, seconds: 12 },
    tower: { ...common.tower, cost: { stone: 130 }, seconds: 65 },
  },
};

/** English builders only lay the foundation, the building then finishes itself (their guild bonus). */
export const FOUNDATION_ONLY: Record<Civ, boolean> = { england: true, france: false, swiss: false, habsburg: false, vikings: false, saxons: false, picts: false, scots: false, irish: false, ottomans: false, hussites: false, poland: false, sweden: false };
/** Assumption, not taken from the original. */
export const FOUNDATION_SECONDS = 4;
/** Health per second that one citizen repairs, every further one adds half. It costs nothing. All assumptions. */
export const REPAIR = 24;

/** Siege engines are slow (assumptions). */
const ENGINES = { horsegun: 1, organ_gun: 0.55, ram: 0.5, catapult: 0.45, trebuchet: 0.35, ballista: 0.5, siege_tower: 0.4 };
/** From the data. */
const BOATS = { galley: 0.62, fishing_boat: 0.825, warship: 0.55, transport: 0.44, carrack: 0.5, fireship: 0.75, liner: 0.52, vasa: 0.46, cruiser: 0.72, minelayer: 0.68, torpedo_boat: 1.1, submarine: 0.5 };
/** Our own: marching boots, and guns on light carriages. */
const MODERN_PACE = { cyclist: 1.2, fusilier: 0.74, maxim: 0.56, quickgun: 0.68, skygun: 0.62, howitzer: 0.44, ambulance: 0.85, searchlight: 0.6, armoured_car: 1.15, balloon: 0.5, monoplane: 2.1, airship: 0.95 };
/** Map units per second. */
export const SPEEDS: Record<Civ, Record<string, number>> = {
  england: { crossbow: 0.54, grenadier: 0.66, dragoon: 0.98, line: 0.68, rifleman: 0.78, hussar: 1.12, fieldgun: 0.62, citizen: 0.55, archer: 0.605, infantry: 0.77, cavalry: 0.88, gunner: 0.66, cavalier: 0.88, mortar: 0.42, cannon: 0.495, hero: 0.77, marshal: 0.98, general: 1.00, ...MODERN_PACE, ...ENGINES, ...BOATS },
  france: { crossbow: 0.54, grenadier: 0.66, dragoon: 0.98, line: 0.72, guard: 0.66, hussar: 1.15, fieldgun: 0.66, citizen: 0.65, archer: 0.605, infantry: 0.66, cavalry: 0.88, gunner: 0.66, cavalier: 0.88, mortar: 0.42, cannon: 0.55, hero: 0.88, marshal: 0.98, general: 1.00, ...MODERN_PACE, ...ENGINES, ...BOATS, warship: 0.77 },
  vikings: { citizen: 0.6, archer: 0.63, infantry: 0.77, shieldmaid: 0.84, berserker: 0.95, hero: 0.8, ...ENGINES, ...BOATS, transport: 0.75, warship: 0.8 },
  sweden: { grenadier: 0.66, dragoon: 0.98, line: 0.78, hussar: 1.12, fieldgun: 0.68, citizen: 0.6, archer: 0.605, infantry: 0.77, pikeman: 0.7, cavalry: 0.92, gunner: 0.7, cavalier: 1.02, mortar: 0.42, cannon: 0.68, hero: 0.92, marshal: 1.02, general: 1.04, ...MODERN_PACE, ...ENGINES, ...BOATS, warship: 0.66 },
  scots: { crossbow: 0.54, citizen: 0.6, archer: 0.62, infantry: 0.78, pikeman: 0.7, cavalry: 0.96, gunner: 0.66, guard: 0.72, mortar: 0.42, cannon: 0.48, hero: 0.8, wallace: 0.86, ...ENGINES, ...BOATS },
  poland: { crossbow: 0.54, dragoon: 0.98, citizen: 0.6, archer: 0.61, infantry: 0.73, pikeman: 0.69, cavalry: 0.9, horsearcher: 0.98, gunner: 0.67, cavalier: 0.98, mortar: 0.42, cannon: 0.5, hero: 0.9, ...ENGINES, ...BOATS },
  hussites: { crossbow: 0.54, citizen: 0.6, archer: 0.61, infantry: 0.76, pikeman: 0.7, gunner: 0.66, wagon: 0.55, cannon: 0.55, hero: 0.76, ...ENGINES, ...BOATS },
  ottomans: { citizen: 0.61, archer: 0.63, infantry: 0.78, cavalry: 0.9, horsearcher: 1, guard: 0.66, mortar: 0.42, cannon: 0.42, hero: 0.88, ...ENGINES, ...BOATS, warship: 0.7 },
  picts: { slinger: 0.68, druid: 0.64, citizen: 0.62, archer: 0.63, infantry: 0.78, pikeman: 0.72, cavalry: 1, hero: 0.8, ...ENGINES, ...BOATS, transport: 0.7, warship: 0.7 },
  irish: { slinger: 0.7, druid: 0.64, citizen: 0.61, archer: 0.68, infantry: 0.77, pikeman: 0.72, guard: 0.74, hero: 0.77, ...ENGINES, ...BOATS, transport: 0.65, warship: 0.7 },
  saxons: { slinger: 0.66, citizen: 0.6, archer: 0.605, infantry: 0.72, pikeman: 0.7, hero: 0.77, ...ENGINES, ...BOATS, warship: 0.6 },
  habsburg: { crossbow: 0.54, grenadier: 0.66, dragoon: 0.98, line: 0.7, rifleman: 0.8, hussar: 1.18, fieldgun: 0.6, citizen: 0.6, archer: 0.605, infantry: 0.72, footknight: 0.58, cavalry: 0.88, gunner: 0.66, guard: 0.7, cavalier: 0.88, mortar: 0.42, cannon: 0.5, hero: 0.72, marshal: 0.98, general: 1.00, ...MODERN_PACE, ...ENGINES, ...BOATS },
  swiss: { crossbow: 0.54, grenadier: 0.66, line: 0.72, rifleman: 0.82, fieldgun: 0.62, marshal: 0.98, general: 1.00, ...MODERN_PACE, citizen: 0.6, archer: 0.605, infantry: 0.75, pikeman: 0.7, gunner: 0.66, guard: 0.66, cannon: 0.52, hero: 0.8, tell: 0.82, bubenberg: 0.76, royaume: 0.74, ...ENGINES, ...BOATS, warship: 0.66 },
};

/** What citizens work at, and fish for the boats. Four of them give food. */
export type Source = 'wood' | 'gold' | 'stone' | 'forage' | 'hunt' | 'farm' | 'fish';
/** Milliseconds one citizen needs for one unit. Numbers from the original's data; that they are milliseconds is our reading. */
export const GATHER_MS: Record<Civ, Record<Source, number>> = {
  england: { wood: 4000, gold: 2700, stone: 2550, forage: 1500, hunt: 2065, farm: 2500, fish: 1200 },
  france: { wood: 3200, gold: 2700, stone: 2550, forage: 1500, hunt: 1720, farm: 2700, fish: 1200 },
  vikings: { wood: 3000, gold: 2700, stone: 2700, forage: 1500, hunt: 1700, farm: 2900, fish: 1000 },
  sweden: { wood: 2900, gold: 2650, stone: 2650, forage: 1450, hunt: 1700, farm: 2750, fish: 1100 },
  scots: { wood: 3700, gold: 2800, stone: 2350, forage: 1450, hunt: 1650, farm: 2650, fish: 1100 },
  poland: { wood: 3200, gold: 2800, stone: 2700, forage: 1450, hunt: 1700, farm: 2250, fish: 1250 },
  hussites: { wood: 3400, gold: 2600, stone: 2450, forage: 1450, hunt: 1900, farm: 2350, fish: 1250 },
  ottomans: { wood: 3700, gold: 2500, stone: 2600, forage: 1450, hunt: 1750, farm: 2400, fish: 1200 },
  picts: { wood: 3500, gold: 2900, stone: 2450, forage: 1400, hunt: 1700, farm: 2600, fish: 1150 },
  irish: { wood: 3500, gold: 2800, stone: 2500, forage: 1450, hunt: 1900, farm: 2350, fish: 1100 },
  saxons: { wood: 3500, gold: 2700, stone: 2550, forage: 1500, hunt: 2000, farm: 2300, fish: 1200 },
  habsburg: { wood: 3600, gold: 2400, stone: 2550, forage: 1500, hunt: 1700, farm: 2500, fish: 1200 },
  swiss: { wood: 3500, gold: 2700, stone: 2300, forage: 1500, hunt: 1800, farm: 2600, fish: 1200 },
};
/** Load per trip. English citizens carry more; the numbers are assumptions. */
export const CAPACITY: Record<Civ, number> = { england: 15, france: 10, swiss: 12, habsburg: 12, vikings: 12, saxons: 12, picts: 12, scots: 12, irish: 13, ottomans: 12, hussites: 12, poland: 12, sweden: 12 };
/** A boat brings home more; our own, as is how fast it fishes: better than a field, as in the original. */
export const BOAT_CAPACITY = 30;
/** Winter, our own, in percent: how long gathering takes, and how fast one walks through the snow; some know it from home. */
export const WINTER = { gather: { farm: 160, forage: 170, hunt: 85, fish: 110, wood: 100, gold: 110, stone: 110 } as Record<Source, number>, foot: 88, heavy: 78, hardy: ['vikings', 'swiss', 'scots', 'sweden'] as Civ[] };
/** A frozen river, our own: pace on it in percent; holes that heavy things break into it, in map units, and seconds until they freeze again. */
export const ICE = { pace: 72, shot: 0.6, fire: 0.75, seconds: 60 };
/** How fast one gets through a ford, in percent (our own). */
export const WADING = 55;
/** Goes on the water and only there. */
export const isBoat = (kind: string): boolean => kind in BOATS;
/** Flies over everything. The balloon does not: it hangs on the rope of a cart. */
export const isAir = (kind: string): boolean => kind === 'airship' || kind === 'monoplane';
/** Neither pits nor wolves nor blasts on the ground bother them. */
export const isOffGround = (kind: string): boolean => isBoat(kind) || isAir(kind);
/** Out of the airfield, which also mends them. */
export const isAircraft = (kind: string): boolean => isAir(kind) || kind === 'balloon';
/** Sees over mountains. */
export const looksDown = isAircraft;
/** How many people a transport takes on board; our own, as is how much room riders and engines need. */
export const SEATS = 10;
export const seatsOf = (owner: Civ, kind: string): number => ({ siege_workshop: 3, stable: 2 }[TRAINING[owner][kind]?.building as string] ?? 1);
/** How many on foot fit into a tower, and how much further they shoot from up there, in map units; our own. */
export const ROOM = 5;
export const UPSTAIRS = 1;
/** Room on foot in a star fort, our own. */
export const GARRISON = 12;
/** Citizens find shelter in the town centre: how many, and every second one of them shoots; our own. */
export const SHELTER = { room: 10, each: 2, attack: 14, range: 5, reload: 3 };
/** How many a building takes in. */
export const roomOf = (type: BuildingType): number => ({ tower: ROOM, towngate: ROOM, fort: GARRISON, keep: GARRISON, town_center: SHELTER.room, station: RAIL.room } as Partial<Record<BuildingType, number>>)[type] ?? 0;
/** Archers on each piece of a wall, and how much of an arrow's damage gets past the battlements, in percent; our own. */
export const ON_WALL: Partial<Record<BuildingType, number>> = { wall: 2, gate: 4, rampart: 2 };
export const COVER = 50;
export const fitsInside = (owner: Civ, kind: string): boolean => !isBoat(kind) && !isAircraft(kind) && seatsOf(owner, kind) === 1;
/** Gathers and brings home. */
export const isWorker = (kind: string): boolean => kind === 'citizen' || kind === 'fishing_boat';
/** Never starts a fight, and does not strike back. */
export const isPeaceful = (kind: string): boolean => isWorker(kind) || kind === 'transport' || kind === 'minelayer' || kind === 'druid' || kind === 'monk' || kind === 'musician' || kind === 'ambulance' || kind === 'searchlight' || kind === 'scout' || kind === 'spy' || isAircraft(kind);
/** Our own, for Picts and Irish. He gives the wounded around him `life` per second, also in the middle of a fight, but two of them do no more than one. When his people are shot at he calls a fog that hides them: arrows and balls from outside do only `taken` percent. Seconds, and map units. */
export const DRUID = { reach: 2.6, life: 5, fog: { radius: 3, lasts: 12, rest: 45, taken: 40, danger: 7 } };
/**
 * Citizens at one place: 6 in the original, more in French mines. One at a field, as the manual says.
 * The French number and wood are assumptions. */
export const GATHERERS: Record<Civ, Record<Source, number>> = {
  england: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  france: { wood: 4, gold: 8, stone: 8, forage: 6, hunt: 6, farm: 1, fish: 2 },
  vikings: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 3 },
  sweden: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  scots: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  poland: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  hussites: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  ottomans: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  picts: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  irish: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  saxons: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  habsburg: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
  swiss: { wood: 4, gold: 6, stone: 6, forage: 6, hunt: 6, farm: 1, fish: 2 },
};
/** What one tree, deposit, bush or deer holds (assumption). Fields never run out. */
export const AMOUNTS: Record<Exclude<Source, 'farm'>, number> = { wood: 100, gold: 2000, stone: 2000, forage: 200, hunt: 150, fish: 400 };
/** Citizens throw spears at deer from their range in the data; the rest are assumptions. Map units, and per second. */
export const HUNT_RANGE = 2;
/** What is gathered like berries but holds less. */
export const FORAGE: Record<string, number> = { mushroom: 80 };
/** Lives on the water and not on the meadow. */
export const SWIMMERS = ['duck'];
/** Animals one gets meat from; our own numbers. Deer flee, sheep stay, and a boar goes for whoever hurts it. */
export interface Species { health: number; food: number; graze: number; run: number; flees: boolean; /** Damage, every so many ticks, and how far from home it follows. */ bite?: { damage: number; every: number; far: number } }
export const SPECIES: Record<string, Species> = {
  deer: { health: 20, food: AMOUNTS.hunt, graze: 0.25, run: 1.1, flees: true },
  roe: { health: 14, food: 100, graze: 0.28, run: 1.25, flees: true },
  sheep: { health: 8, food: 100, graze: 0.16, run: 0.75, flees: false },
  boar: { health: 130, food: 400, graze: 0.2, run: 0.85, flees: false, bite: { damage: 32, every: 14, far: 9 } },
  wolf: { health: 110, food: 1, graze: 0.3, run: 1.05, flees: false, bite: { damage: 11, every: 14, far: 8 } },
};
/** Our own: one pack for each side in the woods, about `out` map units from its village. Wolves go for whoever comes as `near` as this, but leave `fear` or more soldiers alone. On their own nobody works within `shun` of them. Who is beaten runs away and is gone after `leaves` ticks. */
export const WOLVES = { pack: 3, out: 12, least: 10, most: 20, near: 2.6, fear: 5, shun: 4.5, leaves: 40 };
export const isWolf = (key: string): boolean => key.startsWith('wolf:');
export const speciesOf = (key: string): Species => SPECIES[key.split(':')[0]!] ?? SPECIES.deer!;
/** Here citizens drop their load. */
export const STORES: BuildingType[] = ['settlement', 'town_center'];
/** Our own: fields within `reach` map units of a mill of their side bring `more` percent; it stands at the water when that is within `shore` of its middle. */
export const MILL = { reach: 6, more: 25, shore: 2.5 };
/** Our own: makes `lot` pieces of one resource every `seconds`, as much as about six citizens; nobody may have more than `most`. */
export const FACTORY = { lot: 5, seconds: 3, most: 2 };
/**
 * Our own. Two stations make a line, so there are at most two of them. A train makes `pace` steps in a tick and stands for `stop` seconds;
 * it brings `gold` percent of the length of its way, and carries as many as `room`. The line has to be `least` long and keeps `wide` free.
 * People keep `clear` of a train that is `warn` or less away and step aside, `aside` in a tick; it stops `brake` before another one, or for up to `patience` ticks before somebody who cannot get away.
 * `front`: how far the rails are from the middle of a station, `lead`: how far they go straight on behind it, `train`: how long the train is.
 */
export const RAIL = { most: 4, pace: 4000, stop: 6, gold: 75, room: 20, least: 10 * SCALE, wide: 3500, front: 9800, lead: 2 * SCALE, train: 44000, clear: 5500, warn: 4 * SCALE, aside: 1500, brake: 2 * SCALE, patience: 80,
  // blown up: from how near, how much of the rails to either side, and how long one citizen needs to lay new ones, who stands within `hands`
  blast: 1.5 * SCALE, gap: 7000, platform: 45000, mend: 12, hands: 1.8 * SCALE };
/** How much farther buildings look with the telegraph, and how much sooner soldiers are ready, in percent. */
export const TELEGRAPH = { sight: 4, drill: 15 };
/** Our own, and no chain of goods: a round costs `food`, and the soldiers within `reach` map units are merry for `seconds`: they need only `reload` percent of the usual time between two blows and get `heal` back every `every` seconds. The next round takes `wait` seconds. */
export const BREWERY = { food: 100, reach: 8, seconds: 90, wait: 150, reload: 88, heal: 1, every: 2 };
/** All progress of a side takes less time as long as one of its schools stands; percent. */
export const SCHOOL = { study: 25 };
/** Our own: not farther than `shore` from the water; it looks `sight` map units far, and at night ships of its side within `light` see as by day. */
export const LIGHTHOUSE = { shore: 2.5, sight: 16, light: 11 };
/**
 * Our own: `lot` pieces at a time, for gold. In quiet times they are worth `price`; the merchants keep `fee` percent. Every lot bought
 * makes it `step` dearer, every lot sold cheaper, between `least` and `most`, and every `calm` seconds it comes back by one.
 */
export const MARKET = { lot: 100, price: 100, fee: 25, step: 5, least: 30, most: 300, calm: 4 };
/** Can this unit unload this here? */
export const takes = (kind: string, type: BuildingType, resource: Resource): boolean =>
  (isBoat(kind) ? type === 'dock' : STORES.includes(type) || (type === 'mill' && resource === 'food'));

export interface TrainingRule { building: BuildingType; cost: Partial<Stock>; seconds: number; age?: Age; /** Not any more after this age. */ until?: Age }
/** Our own: the two sides of the original have neither ram nor tower. */
const SIEGE: Record<string, TrainingRule> = {
  ram: { building: 'siege_workshop', cost: { wood: 120, gold: 40 }, seconds: 35 },
  catapult: { building: 'siege_workshop', cost: { wood: 150, gold: 90 }, seconds: 40 },
  siege_tower: { building: 'siege_workshop', cost: { wood: 200, gold: 50 }, seconds: 45 },
};
/** From the data. */
const fleet = (warship: TrainingRule['cost'], seconds: number, transport: number): Record<string, TrainingRule> => ({
  fishing_boat: { building: 'dock', cost: { wood: 50 }, seconds: 24 },
  transport: { building: 'dock', cost: { wood: transport, gold: 65 }, seconds: 40 },
  warship: { building: 'dock', cost: warship, seconds },
});
/** Our own: ships of the time of gunpowder. */
const GUNSHIPS: Record<string, TrainingRule> = {
  carrack: { building: 'dock', cost: { wood: 220, gold: 280 }, seconds: 65, age: 2 },
  fireship: { building: 'dock', cost: { wood: 90, gold: 60 }, seconds: 25, age: 2 },
};
/** Our own: what the age of revolutions brings to both. */
const MODERN: Record<string, TrainingRule> = {
  line: { building: 'barracks', cost: { food: 70, gold: 45 }, seconds: 26, age: 3 },
  hussar: { building: 'stable', cost: { food: 90, gold: 75 }, seconds: 38, age: 3 },
  horsegun: { building: 'siege_workshop', cost: { wood: 130, food: 60, gold: 180 }, seconds: 42, age: 3, until: 3 },
  fieldgun: { building: 'siege_workshop', cost: { wood: 170, gold: 210 }, seconds: 45, age: 3 },
  liner: { building: 'dock', cost: { wood: 380, gold: 360 }, seconds: 95, age: 3 },
  // and that of industry: magazine rifles, machine guns, guns that swallow their own recoil, and ships of steel
  fusilier: { building: 'barracks', cost: { food: 80, gold: 65 }, seconds: 26, age: 4 },
  cyclist: { building: 'barracks', cost: { food: 75, gold: 75 }, seconds: 28, age: 4 },
  maxim: { building: 'siege_workshop', cost: { wood: 90, gold: 230 }, seconds: 45, age: 4 },
  quickgun: { building: 'siege_workshop', cost: { wood: 150, gold: 330 }, seconds: 50, age: 4 },
  searchlight: { building: 'siege_workshop', cost: { wood: 60, gold: 140 }, seconds: 35, age: 4 },
  ambulance: { building: 'temple', cost: { wood: 100, gold: 120 }, seconds: 40, age: 4 },
  howitzer: { building: 'siege_workshop', cost: { wood: 180, gold: 420 }, seconds: 65, age: 4 },
  skygun: { building: 'siege_workshop', cost: { wood: 110, gold: 220 }, seconds: 42, age: 4 },
  armoured_car: { building: 'siege_workshop', cost: { wood: 120, gold: 340 }, seconds: 55, age: 4 },
  cruiser: { building: 'dock', cost: { wood: 200, gold: 620 }, seconds: 110, age: 4 },
  torpedo_boat: { building: 'dock', cost: { wood: 80, gold: 200 }, seconds: 40, age: 4 },
  submarine: { building: 'dock', cost: { wood: 120, gold: 300 }, seconds: 60, age: 4 },
  minelayer: { building: 'dock', cost: { wood: 130, gold: 160 }, seconds: 45, age: 4 },
  // eyes in the sky: none of them is armed
  balloon: { building: 'airfield', cost: { wood: 90, gold: 90 }, seconds: 30, age: 4 },
  monoplane: { building: 'airfield', cost: { wood: 110, gold: 170 }, seconds: 38, age: 4 },
  airship: { building: 'airfield', cost: { wood: 260, gold: 420 }, seconds: 75, age: 4 },
};
/** And to the Swiss, who have no riders. */
const { hussar: _, ...ON_FOOT } = MODERN;
/** Our own: a heavy crossbow behind a shield as tall as a man, a mounted musketeer, and who throws bombs. */
const PAVISE: TrainingRule = { building: 'barracks', cost: { wood: 80, gold: 70 }, seconds: 38, until: 2 };
const DRAGOON: TrainingRule = { building: 'stable', cost: { food: 85, gold: 85 }, seconds: 44, age: 2 };
const GRENADIER: TrainingRule = { building: 'barracks', cost: { food: 95, gold: 80 }, seconds: 38, age: 3 };
/** Our own: shepherds with a sling and a bag of pebbles. They cost no gold; mail does not help against the blow, but they wear nothing themselves. */
const SLINGER: TrainingRule = { building: 'barracks', cost: { food: 50, stone: 15 }, seconds: 20 };
/** Our own: a dozen thin barrels side by side that go off together. */
const ORGAN_GUN: TrainingRule = { building: 'siege_workshop', cost: { wood: 120, gold: 150 }, seconds: 38, age: 2, until: 2 };
/** Our own: throws bombs in a high arc, over walls and into the middle of a village. */
const MORTAR: TrainingRule = { building: 'siege_workshop', cost: { wood: 140, gold: 220 }, seconds: 55, age: 2 };
/** Henry V and Joan of Arc, all our own: dear, and only one of them per side at a time. */
const HERO: TrainingRule = { building: 'town_center', cost: { food: 200, gold: 250 }, seconds: 50 };
/** In the third age somebody else leads, and in the fourth once more. */
const LEADERS: Record<string, TrainingRule> = { hero: { ...HERO, until: 2 }, marshal: { ...HERO, age: 3, until: 3 }, general: { ...HERO, age: 4 } };
/**
 * Longbowman, long swordsman and knight; crossbow (human archer), man-at-arms and knight. That barracks train archers is an assumption.
 * With gunpowder: arquebusier, cavalier and field cannon; human gun, hussar and cannon.
 */
export const TRAINING: Record<Civ, Record<string, TrainingRule>> = {
  england: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 45 },
    infantry: { building: 'barracks', cost: { food: 80, gold: 40 }, seconds: 28 },
    archer: { building: 'barracks', cost: { wood: 65, gold: 55 }, seconds: 31 },
    crossbow: PAVISE,
    cavalry: { building: 'stable', cost: { food: 65, gold: 85 }, seconds: 41 },
    gunner: { building: 'barracks', cost: { food: 65, gold: 55 }, seconds: 37, age: 2 },
    cavalier: { building: 'stable', cost: { food: 85, gold: 105 }, seconds: 54, age: 2 },
    dragoon: DRAGOON,
    ...fleet({ wood: 110, gold: 220 }, 54, 100), ...GUNSHIPS,
    ...SIEGE,
    trebuchet: { building: 'siege_workshop', cost: { wood: 200, gold: 150 }, seconds: 50 },
    cannon: { building: 'siege_workshop', cost: { wood: 160, gold: 190 }, seconds: 35, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    ...MODERN,
    grenadier: GRENADIER,
    rifleman: { building: 'barracks', cost: { food: 65, gold: 85 }, seconds: 36, age: 3 },
    ...LEADERS,
  },
  france: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 25 },
    infantry: { building: 'barracks', cost: { food: 50, gold: 30 }, seconds: 24 },
    archer: { building: 'barracks', cost: { wood: 55, gold: 45 }, seconds: 31 },
    crossbow: PAVISE,
    cavalry: { building: 'stable', cost: { food: 110, gold: 140 }, seconds: 72 },
    gunner: { building: 'barracks', cost: { food: 55, gold: 45 }, seconds: 30, age: 2 },
    cavalier: { building: 'stable', cost: { food: 110, gold: 140 }, seconds: 75, age: 2 },
    dragoon: DRAGOON,
    ...fleet({ wood: 135, gold: 165 }, 42, 125), ...GUNSHIPS,
    ...SIEGE,
    ballista: { building: 'siege_workshop', cost: { wood: 150, gold: 110 }, seconds: 45 },
    cannon: { building: 'siege_workshop', cost: { wood: 200, gold: 250 }, seconds: 75, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    ...MODERN,
    grenadier: GRENADIER,
    guard: { building: 'barracks', cost: { food: 120, gold: 120 }, seconds: 48, age: 3 },
    ...LEADERS,
  },
  /** On foot, whoever had a horse got off it to fight. Fast ships, and the berserkers. */
  vikings: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 32 },
    infantry: { building: 'barracks', cost: { food: 65, gold: 30 }, seconds: 25 },
    shieldmaid: { building: 'barracks', cost: { food: 75, gold: 40 }, seconds: 27 },
    berserker: { building: 'barracks', cost: { food: 95, gold: 60 }, seconds: 34 },
    archer: { building: 'barracks', cost: { wood: 55, gold: 45 }, seconds: 30 },
    ...fleet({ wood: 140, gold: 90 }, 40, 90),
    ...SIEGE,
    hero: HERO,
  },
  /** The levy of the peasants with spears, and the housecarls with their long axes. */
  saxons: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 30 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 25 }, seconds: 21 },
    infantry: { building: 'barracks', cost: { food: 85, gold: 50 }, seconds: 30 },
    archer: { building: 'barracks', cost: { wood: 55, gold: 40 }, seconds: 30 },
    slinger: SLINGER,
    ...fleet({ wood: 150, gold: 130 }, 50, 100),
    ...SIEGE,
    hero: HERO,
  },
  /** Spears for everybody, men with axes from the highlands, and light riders; later great swords and one of the biggest guns of its time. */
  scots: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 31 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 20 }, seconds: 20 },
    infantry: { building: 'barracks', cost: { food: 65, gold: 30 }, seconds: 25 },
    archer: { building: 'barracks', cost: { wood: 60, gold: 45 }, seconds: 30 },
    /** They kept watch in the castles of the king. */
    crossbow: PAVISE,
    cavalry: { building: 'stable', cost: { food: 80, gold: 75 }, seconds: 40 },
    gunner: { building: 'barracks', cost: { food: 60, gold: 50 }, seconds: 33, age: 2 },
    guard: { building: 'barracks', cost: { food: 95, gold: 85 }, seconds: 38, age: 2 },
    ...fleet({ wood: 125, gold: 180 }, 48, 105), ...GUNSHIPS,
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 200, gold: 230 }, seconds: 60, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    hero: HERO,
    /** The other one to choose from: there is still only one hero per side. */
    wallace: HERO,
  },
  /** Riders above all: knights, Lithuanians with bows, and later the winged hussars; the foot soldiers are plain. */
  /** Free peasants with axes and pikes, light guns early, and the men of Charles XII. */
  sweden: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 31 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 25 }, seconds: 22 },
    infantry: { building: 'barracks', cost: { food: 60, gold: 20 }, seconds: 24 },
    archer: { building: 'barracks', cost: { wood: 60, gold: 45 }, seconds: 31 },
    cavalry: { building: 'stable', cost: { food: 85, gold: 95 }, seconds: 46 },
    gunner: { building: 'barracks', cost: { food: 60, gold: 50 }, seconds: 30, age: 2 },
    cavalier: { building: 'stable', cost: { food: 95, gold: 85 }, seconds: 45, age: 2 },
    dragoon: DRAGOON,
    ...fleet({ wood: 120, gold: 185 }, 48, 110), ...GUNSHIPS,
    vasa: { building: 'dock', cost: { wood: 420, gold: 380 }, seconds: 90, age: 2 },
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 130, gold: 140 }, seconds: 36, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    ...MODERN,
    grenadier: GRENADIER,
    ...LEADERS,
  },
  poland: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 31 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 25 }, seconds: 22 },
    infantry: { building: 'barracks', cost: { food: 60, gold: 25 }, seconds: 24 },
    archer: { building: 'barracks', cost: { wood: 60, gold: 50 }, seconds: 31 },
    crossbow: PAVISE,
    cavalry: { building: 'stable', cost: { food: 85, gold: 100 }, seconds: 46 },
    horsearcher: { building: 'stable', cost: { food: 75, wood: 40, gold: 50 }, seconds: 38 },
    gunner: { building: 'barracks', cost: { food: 60, gold: 50 }, seconds: 32, age: 2 },
    cavalier: { building: 'stable', cost: { food: 110, gold: 130 }, seconds: 58, age: 2 },
    dragoon: DRAGOON,
    ...fleet({ wood: 125, gold: 190 }, 50, 110), ...GUNSHIPS,
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 180, gold: 200 }, seconds: 50, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    hero: HERO,
  },
  /** Farmers with flails and spears, hand guns long before the others, and wagons to shoot from. No riders, no guard. */
  hussites: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 30 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 20 }, seconds: 20 },
    infantry: { building: 'barracks', cost: { food: 65, wood: 30 }, seconds: 23 },
    archer: { building: 'barracks', cost: { wood: 60, gold: 45 }, seconds: 30 },
    crossbow: PAVISE,
    gunner: { building: 'barracks', cost: { food: 65, gold: 65 }, seconds: 40 },
    wagon: { building: 'siege_workshop', cost: { wood: 160, gold: 60 }, seconds: 38 },
    ...fleet({ wood: 125, gold: 190 }, 50, 110), ...GUNSHIPS,
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 150, gold: 160 }, seconds: 40, age: 2 },
    organ_gun: ORGAN_GUN,
    hero: HERO,
  },
  /** Cheap foot soldiers and riders of two kinds, one with bows; the janissaries carry guns, and nobody casts bigger bombards. */
  ottomans: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 31 },
    infantry: { building: 'barracks', cost: { food: 55, gold: 20 }, seconds: 21 },
    archer: { building: 'barracks', cost: { wood: 55, gold: 45 }, seconds: 30 },
    cavalry: { building: 'stable', cost: { food: 85, gold: 95 }, seconds: 46 },
    horsearcher: { building: 'stable', cost: { food: 80, wood: 40, gold: 50 }, seconds: 40 },
    guard: { building: 'barracks', cost: { food: 80, gold: 85 }, seconds: 38, age: 2 },
    ...fleet({ wood: 125, gold: 180 }, 48, 100), ...GUNSHIPS,
    galley: { building: 'dock', cost: { wood: 170, gold: 190 }, seconds: 50, age: 2 },
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 220, gold: 270 }, seconds: 70, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    hero: HERO,
  },
  /** Spears, axes taken over from the vikings, javelins, and the guard of the high king. No riders. */
  irish: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 30 },
    druid: { building: 'town_center', cost: { food: 60, gold: 45 }, seconds: 30 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 20 }, seconds: 20 },
    infantry: { building: 'barracks', cost: { food: 65, gold: 30 }, seconds: 25 },
    archer: { building: 'barracks', cost: { food: 40, wood: 35 }, seconds: 25 },
    slinger: SLINGER,
    guard: { building: 'barracks', cost: { food: 85, gold: 60 }, seconds: 36 },
    ...fleet({ wood: 140, gold: 110 }, 45, 95),
    ...SIEGE,
    hero: HERO,
  },
  /** Light and fast, with riders on small horses; the crossbows are on their carved stones. */
  picts: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 30 },
    druid: { building: 'town_center', cost: { food: 60, gold: 45 }, seconds: 30 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 20 }, seconds: 20 },
    infantry: { building: 'barracks', cost: { food: 60, gold: 25 }, seconds: 24 },
    archer: { building: 'barracks', cost: { wood: 55, gold: 45 }, seconds: 31 },
    slinger: SLINGER,
    cavalry: { building: 'stable', cost: { food: 75, gold: 60 }, seconds: 34 },
    ...fleet({ wood: 140, gold: 110 }, 45, 95),
    ...SIEGE,
    hero: HERO,
  },
  /** Knights, who also fight on foot with their lances cut short; with gunpowder the lansquenets with their great swords. */
  habsburg: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 32 },
    infantry: { building: 'barracks', cost: { food: 60, gold: 30 }, seconds: 25 },
    footknight: { building: 'barracks', cost: { food: 85, gold: 75 }, seconds: 38 },
    archer: { building: 'barracks', cost: { wood: 60, gold: 50 }, seconds: 31 },
    crossbow: PAVISE,
    cavalry: { building: 'stable', cost: { food: 90, gold: 115 }, seconds: 52 },
    gunner: { building: 'barracks', cost: { food: 60, gold: 50 }, seconds: 33, age: 2 },
    guard: { building: 'barracks', cost: { food: 95, gold: 95 }, seconds: 42, age: 2 },
    cavalier: { building: 'stable', cost: { food: 100, gold: 125 }, seconds: 64, age: 2 },
    dragoon: DRAGOON,
    ...fleet({ wood: 125, gold: 190 }, 50, 110), ...GUNSHIPS,
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 180, gold: 210 }, seconds: 50, age: 2 },
    organ_gun: ORGAN_GUN,
    mortar: MORTAR,
    ...MODERN,
    grenadier: GRENADIER,
    rifleman: { building: 'barracks', cost: { food: 60, gold: 75 }, seconds: 34, age: 3 },
    ...LEADERS,
  },
  /** Peasants on foot: pikemen without gold, halberdiers, crossbows, and the guard once there is gunpowder. No riders. */
  swiss: {
    citizen: { building: 'town_center', cost: { food: 50 }, seconds: 32 },
    pikeman: { building: 'barracks', cost: { food: 50, wood: 25 }, seconds: 22 },
    infantry: { building: 'barracks', cost: { food: 70, gold: 40 }, seconds: 26 },
    archer: { building: 'barracks', cost: { wood: 60, gold: 50 }, seconds: 31 },
    crossbow: PAVISE,
    gunner: { building: 'barracks', cost: { food: 60, gold: 50 }, seconds: 33, age: 2 },
    guard: { building: 'barracks', cost: { food: 110, gold: 130 }, seconds: 50, age: 2 },
    ...fleet({ wood: 120, gold: 190 }, 48, 100), ...GUNSHIPS,
    ...SIEGE,
    cannon: { building: 'siege_workshop', cost: { wood: 180, gold: 200 }, seconds: 50, age: 2 },
    organ_gun: ORGAN_GUN,
    ...ON_FOOT,
    grenadier: GRENADIER,
    /** Many had learnt to shoot at the matches of their village. */
    rifleman: { building: 'barracks', cost: { food: 60, gold: 70 }, seconds: 30, age: 3 },
    ...LEADERS,
    /** Cheaper than the others, because he does not come back. */
    hero: { building: 'town_center', cost: { food: 150, gold: 150 }, seconds: 30, until: 2 },
    /** The others to choose from. */
    tell: { ...HERO, until: 2 },
    bubenberg: { ...HERO, until: 2 },
    royaume: { ...HERO, until: 2 },
  },
};

/** `age`: brings this age. `from`: only from this age on. `after`: only when that one is done. */
export interface ResearchRule { building: BuildingType; cost: Partial<Stock>; seconds: number; needs?: BuildingType; age?: Age; from?: Age; after?: string }
/** The original asks 1300 food, 1300 gold and 180 seconds for gunpowder. About half of it suits our short games; the barracks are our own condition. All the others are our own. */
export const RESEARCH: Record<string, ResearchRule> = {
  gunpowder: { building: 'town_center', cost: { food: 600, gold: 600 }, seconds: 90, needs: 'barracks', age: 2 },
  blades: { building: 'barracks', cost: { food: 120, gold: 100 }, seconds: 40 },
  steel: { building: 'barracks', cost: { food: 220, gold: 220 }, seconds: 60, after: 'blades' },
  fletching: { building: 'barracks', cost: { wood: 120, gold: 80 }, seconds: 40 },
  broadheads: { building: 'barracks', cost: { wood: 200, gold: 200 }, seconds: 60, after: 'fletching' },
  powder: { building: 'barracks', cost: { wood: 200, gold: 250 }, seconds: 60, from: 2, after: 'gunpowder' },
  revolution: { building: 'town_center', cost: { food: 1000, gold: 900 }, seconds: 110, needs: 'siege_workshop', age: 3, after: 'gunpowder' },
  industry: { building: 'town_center', cost: { food: 1400, gold: 1300 }, seconds: 130, needs: 'factory', age: 4, after: 'revolution' },
  smokeless: { building: 'barracks', cost: { wood: 250, gold: 450 }, seconds: 70, from: 4, after: 'percussion' },
  telegraph: { building: 'station', cost: { wood: 150, gold: 300 }, seconds: 50, from: 4 },
  percussion: { building: 'barracks', cost: { wood: 200, gold: 350 }, seconds: 60, from: 3, after: 'powder' },
  conscription: { building: 'town_center', cost: { food: 400, gold: 200 }, seconds: 60, from: 3, after: 'revolution' },
  padding: { building: 'barracks', cost: { food: 150, gold: 80 }, seconds: 40 },
  mail: { building: 'barracks', cost: { food: 250, gold: 220 }, seconds: 60, after: 'padding' },
  axes: { building: 'settlement', cost: { food: 100, wood: 60 }, seconds: 30 },
  plough: { building: 'settlement', cost: { wood: 120, gold: 40 }, seconds: 30 },
  mining: { building: 'settlement', cost: { food: 100, wood: 100 }, seconds: 35 },
  carts: { building: 'settlement', cost: { food: 120, wood: 180 }, seconds: 45, after: 'axes' },
  medicine: { building: 'school', cost: { food: 180, gold: 120 }, seconds: 45 },
  geometry: { building: 'school', cost: { wood: 150, gold: 100 }, seconds: 45 },
  printing: { building: 'school', cost: { wood: 200, gold: 220 }, seconds: 60, from: 2, after: 'gunpowder' },
  masonry: { building: 'town_center', cost: { wood: 150, stone: 100 }, seconds: 45 },
  loopholes: { building: 'town_center', cost: { gold: 120, stone: 150 }, seconds: 50, after: 'masonry' },
};
/** What they bring, in percent; `armour` in points, `range` in map units, `load` in pieces. */
export const GIVES = { medicine: 100, geometry: 25, printing: 5, conscription: 25, percussion: 10, smokeless: 10, melee: 10, arrows: 15, powder: 15, armour: 1, range: 0.5, gather: 15, load: 5, masonry: 20, loopholes: 25 };
/** What a finished wonder does for its side: percent, points of armour, or map units. */
export const BLESSINGS = { gold: 1, drill: 20, melee: 10, powder: 10, armour: 1, masonry: 20, loopholes: 25, sight: 4, study: 50, gather: 10 };
export type Blessing = keyof typeof BLESSINGS | 'healing';
/** The great building of each side; it can have only one. */
export const WONDERS: Record<Civ, { name: string; gives: Blessing; words: string }> = {
  england: { name: t('Kathedrale von Canterbury'), gives: 'gold', words: t('Pilger bringen jede Minute 60 Gold.') },
  france: { name: t('Notre-Dame de Paris'), gives: 'drill', words: t('Soldaten sind 20 % schneller ausgebildet.') },
  swiss: { name: t('Berner Münster'), gives: 'melee', words: t('Nahkämpfer schlagen 10 % härter zu.') },
  habsburg: { name: t('Stephansdom'), gives: 'masonry', words: t('Gebäude halten 20 % mehr aus.') },
  vikings: { name: t('Stabkirche'), gives: 'melee', words: t('Nahkämpfer schlagen 10 % härter zu.') },
  saxons: { name: t('Altes Münster von Winchester'), gives: 'gather', words: t('Bürger sammeln alles 10 % schneller.') },
  picts: { name: t('Hügel der Bildsteine'), gives: 'armour', words: t('Alle Soldaten sind besser gepanzert.') },
  scots: { name: t('Stirling Castle'), gives: 'loopholes', words: t('Türme schiessen 25 % stärker.') },
  irish: { name: t('Kloster Glendalough'), gives: 'study', words: t('Die Mönche forschen doppelt so schnell.') },
  ottomans: { name: t('Süleymaniye-Moschee'), gives: 'healing', words: t('Ihr Spital heilt alle Verwundeten langsam, wo sie auch sind.') },
  hussites: { name: t('Teynkirche'), gives: 'powder', words: t('Alles, was mit Pulver schiesst, trifft 10 % härter.') },
  sweden: { name: t('Dom zu Uppsala'), gives: 'powder', words: t('Alles, was mit Pulver schiesst, trifft 10 % härter.') },
  poland: { name: t('Marienkirche in Krakau'), gives: 'sight', words: t('Der Turmbläser wacht: Alle Gebäude sehen viel weiter.') },
};
/** So long it has to stand for a victory, where that was agreed. */
export const WONDER_SECONDS = 600;
/** Which progress makes which work faster. */
export const FASTER: Partial<Record<Source, string>> = { wood: 'axes', forage: 'plough', farm: 'plough', gold: 'mining', stone: 'mining' };
/** What stands in the queue of a building: a unit or a research. */
export const orderRule = (owner: Civ, kind: string): TrainingRule | ResearchRule | undefined => TRAINING[owner][kind] ?? RESEARCH[kind];
export const QUEUE_LIMIT = 10;
/** Our own: whatever is found out in the barracks can also be found out in the smithy, where it takes only `time` percent; and engines within `reach` map units are mended, `life` a second, once nobody has hit them for `wait` seconds. */
/** Guns cast of bronze: once in so many shots the barrel gives way. `hurt`: percent of their life that people beside it lose, `harm`: the same for the gun; nobody dies of it. Seconds and gold until citizens have mended it. */
export const BURST = { kinds: ['cannon', 'fieldgun', 'horsegun'], one: 200, near: 0.9, hurt: 12, harm: 20, gold: 40, seconds: 10, reach: 0.8 };
/** Looks like chance, but is the same on every computer. */
export const burstsAt = (gun: number, time: number): boolean => (Math.imul(Math.imul(time + 1, 2654435761) ^ Math.imul(gun, 1597334677), 3266489917) >>> 9) % BURST.one === 0;
export const SMITHY = { time: 60, reach: 3.5, life: 8, wait: 5 };
/** Is this progress found out in such a building? */
export const teaches = (type: BuildingType, kind: string): boolean => RESEARCH[kind] !== undefined && (RESEARCH[kind].building === type || (type === 'smithy' && RESEARCH[kind].building === 'barracks'));
/** How long it takes there, in seconds. */
export const secondsIn = (owner: Civ, kind: string, type: BuildingType): number => ((orderRule(owner, kind)?.seconds ?? 0) * (type === 'smithy' ? SMITHY.time : 100)) / 100;

/** Population limits. The numbers are assumptions; that the French need no houses is in the manual. */
export const POPULATION_MAX = 200;
/** Without a limit; more than this no browser draws smoothly. */
export const POPULATION_FREE = 1000;
export const POPULATION_START: Record<Civ, number> = { england: 20, france: POPULATION_MAX, swiss: 20, habsburg: 20, vikings: 20, saxons: 20, picts: 20, scots: 20, irish: 20, ottomans: 20, hussites: 20, poland: 20, sweden: 20 };
export const POPULATION_HOUSE = 5;
/** Buildings that have no use for this side. */
export const USELESS: Record<Civ, BuildingType[]> = { england: [], france: ['house'], swiss: ['stable'], habsburg: [], vikings: ['stable', 'temple', 'palisade', 'moat', 'drawbridge', 'wicket'], saxons: ['stable', 'temple', 'palisade', 'moat', 'drawbridge', 'wicket'], picts: ['temple', 'palisade', 'moat', 'drawbridge', 'wicket'], scots: [], irish: ['stable', 'temple', 'palisade', 'moat', 'drawbridge', 'wicket'], ottomans: [], hussites: ['stable'], poland: [], sweden: [] };

/** Assumption: enough for a few buildings and units. */
export const START_STOCK: Stock = { food: 400, wood: 300, gold: 100, stone: 200 };
/** Our own: who begins in a later age, where everything is dearer, has laid in more. */
const LAID_IN: Record<Age, Stock> = { 1: { ...START_STOCK }, 2: { food: 600, wood: 450, gold: 250, stone: 250 }, 3: { food: 900, wood: 700, gold: 500, stone: 300 }, 4: { food: 1200, wood: 900, gold: 800, stone: 400 } };
/** What somebody has chosen himself stays as it is. */
export function stockFor(age: Age): Stock {
  const stock = { ...START_STOCK };
  for (const r of Object.keys(stock) as Resource[]) if (stock[r] === LAID_IN[1][r]) stock[r] = LAID_IN[age][r];
  return stock;
}

export type Weapon = 'sword' | 'arrow' | 'lance' | 'pike' | 'tool' | 'gun' | 'cannon' | 'ram' | 'stone' | 'bolt' | 'grenade' | 'sling' | 'bomb' | 'torpedo';
export interface FighterRule {
  health: number;
  attack: number;
  weapon: Weapon;
  armour: Record<Weapon, number>;
  /** Map units between attacker and target. */
  range: number;
  /** An idle soldier attacks enemies this close on his own. */
  sight: number;
  /** Seconds between two strikes, where it is not RELOAD_SECONDS. */
  reload?: number;
  /** Cannot hit anybody closer than this. */
  blind?: number;
  /** Hurts all enemies this close to where it lands; it flies to where the target was. */
  area?: number;
  /** Strikes with this strength, like a pike, at whoever comes close. */
  bayonet?: number;
  /** On a horse: pikes hurt him more. */
  mounted?: true;
  /** A gun that can point up at what flies; bullets and arrows always do. */
  skyward?: true;
  /** Cannot attack anything else. */
  only?: 'buildings' | 'walls' | 'aircraft' | 'ships';
}
const armour = (sword = 0, arrow = 0, lance = 0, gun = 0) => ({ sword, arrow, lance, pike: 0, tool: 0, gun, cannon: 0, ram: 0, stone: 0, bolt: 0, grenade: 0, sling: 0, bomb: 0, torpedo: 0 });
const PAVISE_FIGHTS: FighterRule = { health: 430, attack: 22, weapon: 'arrow', armour: armour(0, 9, 3, 1), range: 5.4, sight: 6, reload: 3.6 };
const DRAGOON_FIGHTS: FighterRule = { health: 620, attack: 24, weapon: 'gun', armour: armour(1, 1, 0, 2), range: 3.8, sight: 6, reload: 2.8, mounted: true };
const GRENADIER_FIGHTS: FighterRule = { health: 640, attack: 38, weapon: 'grenade', armour: armour(1, 2, 7, 2), range: 2.6, sight: 6, reload: 3.6, area: 0.8, bayonet: 26 };
const SLINGER_FIGHTS: FighterRule = { health: 235, attack: 10, weapon: 'sling', armour: armour(0, 1), range: 4.5, sight: 6 };
/** Slow and helpless at close range (assumptions; health, attack and range are from the data). */
const CANNON = { weapon: 'cannon', reload: 4, blind: 1.5, sight: 8 } as const;
/** The bomb bursts: it hurts everybody nearby and in the end sets what burns on fire, see BOMB. */
/** Our own: a light gun whose crew rides along; quickly there, quickly gone. */
const HORSE_GUN: FighterRule = { ...CANNON, health: 620, attack: 84, armour: armour(0, 6, 0, 7), range: 7, sight: 9, reload: 3.4, area: 0.7 };
const ORGAN_GUN_FIGHTS: FighterRule = { health: 480, attack: 85, weapon: 'gun', armour: armour(0, 6, 0, 8), range: 5.5, sight: 7, reload: 9, area: 1.5 };
const MORTAR_FIGHTS: FighterRule = { health: 560, attack: 75, weapon: 'bomb', armour: armour(0, 7, 0, 9), range: 9, sight: 9, reload: 7, blind: 3.5, area: 1.4 };
/** Our own numbers, see SIEGE. Arrows do next to nothing to wood and hides. */
const MACHINES: Record<string, FighterRule> = {
  ram: { health: 900, attack: 150, weapon: 'ram', armour: armour(0, 40, 0, 12), range: 0.5, sight: 4, reload: 3, only: 'buildings' },
  catapult: { health: 450, attack: 45, weapon: 'stone', armour: armour(0, 8), range: 5.5, sight: 7, reload: 5, blind: 1.5, area: 1.2 },
  siege_tower: { health: 1200, attack: 0, weapon: 'ram', armour: armour(0, 40, 0, 12), range: 0.5, sight: 5, only: 'walls' },
};
/** Health from the data. It carries no weapon worth the name. */
const UNARMED: Record<string, FighterRule> = {
  fishing_boat: { health: 750, attack: 0, weapon: 'tool', armour: armour(), range: 0.5, sight: 6 },
  transport: { health: 850, attack: 0, weapon: 'tool', armour: armour(), range: 0.5, sight: 6 },
};
/** Health, attack and range from the data; what they shoot and how often is our own. */
const warship = (health: number, attack: number): FighterRule => ({ health, attack, weapon: 'bolt', armour: armour(0, 4), range: 6, sight: 8, reload: 6 });
/** Our own: guns along the sides, and an old boat full of pitch that is steered into the enemy. */
const GUNSHIPS_FIGHT: Record<string, FighterRule> = {
  carrack: { ...CANNON, health: 4200, attack: 210, armour: armour(0, 6, 0, 4), range: 7.5, sight: 9, reload: 5 },
  fireship: { health: 500, attack: 1400, weapon: 'ram', armour: armour(0, 4), range: 1.5, sight: 0 },
};
/** Our own: more than seventy guns on two decks. */
const LINER: FighterRule = { ...CANNON, health: 6800, attack: 330, armour: armour(0, 8, 0, 6), range: 8, sight: 10, reload: 5 };
/** Our own: what the age of industry brings, a little different for each side below. */
const FUSILIER: FighterRule = { health: 500, attack: 32, weapon: 'gun', armour: armour(0, 3, 6, 3), range: 6.2, sight: 8, reload: 1.7, bayonet: 26 };
const INDUSTRY_FIGHTS: Record<string, FighterRule> = {
  fusilier: FUSILIER,
  /** Riflemen on bicycles: as fast as light riders, but bogs stop their wheels; they carry no bayonet. */
  cyclist: { health: 460, attack: 30, weapon: 'gun', armour: armour(0, 3, 4, 3), range: 5.8, sight: 9, reload: 1.9 },
  /** Two men and a stream of bullets that sweeps along a line: each one is weak, armour helps against it, and shells even more. */
  maxim: { health: 520, attack: 20, weapon: 'gun', armour: armour(0, 6, 0, 7), range: 7.2, sight: 8.5, reload: 0.4, area: 0.7 },
  quickgun: { ...CANNON, health: 700, attack: 96, armour: armour(0, 9, 0, 12), range: 9.2, sight: 10, reload: 2.6, area: 0.85, skyward: true },
  /** Heavy shells high over walls and hills; close by it is helpless. */
  howitzer: { health: 760, attack: 230, weapon: 'bomb', armour: armour(0, 9, 0, 10), range: 13, sight: 10, reload: 7, blind: 4.5, area: 1.6 },
  searchlight: { health: 420, attack: 0, weapon: 'tool', armour: armour(0, 5, 0, 5), range: 0.5, sight: 6 },
  ambulance: { health: 620, attack: 0, weapon: 'tool', armour: armour(0, 6, 0, 4), range: 0.5, sight: 7 },
  /** Points straight up: it hits whatever flies or hangs on a balloon, and nothing else. */
  skygun: { ...CANNON, health: 640, attack: 190, armour: armour(0, 8, 0, 8), range: 12, sight: 13, reload: 1.3, area: 0.8, only: 'aircraft', skyward: true },
  /** Bullets and blades hardly scratch it, shells and gunpowder do. The gun in the turret is that of the maxim, with less room for the belt. */
  armoured_car: { health: 900, attack: 19, weapon: 'gun', armour: armour(22, 26, 18, 20), range: 6.2, sight: 9, reload: 0.5, area: 0.6 },
  /** Runs straight on under water, so that a ship can still get out of its way. */
  torpedo_boat: { health: 1500, attack: 1700, weapon: 'torpedo', armour: armour(0, 14, 0, 8), range: 5, sight: 9, reload: 11, area: 1, only: 'ships' },
  /** See SUBMARINE. */
  submarine: { health: 1900, attack: 1300, weapon: 'torpedo', armour: armour(0, 14, 0, 8), range: 4.6, sight: 6.5, reload: 12, area: 1, only: 'ships' },
  minelayer: { health: 2200, attack: 0, weapon: 'tool', armour: armour(0, 14, 0, 10), range: 0.5, sight: 9 },
  cruiser: { ...CANNON, health: 10500, attack: 420, armour: armour(0, 20, 0, 18), range: 10, sight: 11, reload: 4, area: 0.6 },
  balloon: { health: 320, attack: 0, weapon: 'tool', armour: armour(0, 2), range: 0.5, sight: 15 },
  /** The pilot drops small bombs by hand, as was first done in 1911; only when he is told to. */
  monoplane: { health: 260, attack: 45, weapon: 'bomb', armour: armour(0, 4, 0, 3), range: 1.1, sight: 11, reload: 5, area: 0.7 },
  airship: { health: 1100, attack: 0, weapon: 'tool', armour: armour(0, 6, 0, 4), range: 0.5, sight: 14 },
};
/** Can he hit what flies? */
export const hitsSky = (rule: Pick<FighterRule, 'weapon' | 'range' | 'only' | 'skyward'>): boolean => (!rule.only || rule.only === 'aircraft') && rule.range > 1 && (rule.skyward === true || ['gun', 'arrow', 'bolt'].includes(rule.weapon));
/** Which ships fire all guns of one side. */
export const BROADSIDES = ['carrack', 'liner', 'vasa'];
/** Half the length and half the width of each ship in map units, as it is drawn. */
const HULLS: Record<string, [long: number, wide: number]> = {
  galley: [1.8, 0.45], transport: [1.2, 0.42], warship: [1.5, 0.45], carrack: [1.6, 0.52], liner: [1.9, 0.55], vasa: [1.9, 0.55], cruiser: [2.1, 0.45], minelayer: [1.7, 0.42], torpedo_boat: [1.7, 0.36], submarine: [1.5, 0.32], fireship: [1.1, 0.42],
};
export const hullOf = (kind: string): [long: number, wide: number] => HULLS[kind] ?? [0.7, 0.34];
/** Between two hulls, in map units; and how far one ship makes way for another in one tick. */
export const BERTHS = { gap: 0.25, step: 450 };
/**
 * The Vasa, our own: top-heavy, so every broadside makes her heel by `shot`, in a downpour with its gusts by `gust`; she gets up again
 * by `back` in every tick. At `over` she turns over and sinks. Without an order her captain never lets it come to that. */
export const HEEL = { shot: 300, gust: 450, back: 4, over: 1000 };
/** Only one of them per side at a time. */
export const SINGLE = ['vasa'];
/** At this distance (map units) men with bayonets stab instead of shooting. */
export const BAYONET = 0.9;
/** A fire ship goes up: like BLAST; `ship` is what boats suffer. */
/** The gun wagon of a train, our own: `behind` the front of the train, in steps; it fires at what its side can see. */
export const RAILGUN = { cost: { wood: 150, gold: 350 }, behind: 39800, rule: { health: 1, attack: 480, weapon: 'cannon', armour: armour(), range: 13, sight: 13, reload: 6, blind: 2.5, area: 1.1 } satisfies FighterRule };
/** Galleys, our own: within `shore` map units of land they row in calm water, `pace` and `harm` are per cent. */
export const GALLEY = { shore: 4, pace: 130, harm: 130 };
/** Submarines, our own: under water nobody sees them. For `shown` seconds after a shot they are known, and when torpedo boats, minelayers or aircraft of the
 * other side come within `hunted` map units, or any other of its ships within `near`. */
export const SUBMARINE = { shown: 7, hunted: 4, near: 1.6, hunters: ['torpedo_boat', 'minelayer', 'monoplane', 'airship', 'balloon'] };
/** Sea mines, our own: what one costs, how close a hostile ship has to come (map units), how far apart they lie, how far another minelayer finds them and clears them. */
export const MINE = { gold: 40, touch: 1, gap: 1.5, finds: 5, clears: 1.6, reach: 2, ship: 2600, man: 120, wall: 500 };
export const FIRESHIP = { reach: 2.4, ship: 1400, man: 200, wall: 900 };
/** Ships near an own dock are mended, in life per second, once nobody has hit them for a while (seconds); our own. */
export const MEND = { reach: 3, life: 40, wait: 5 };
/** The same for people, but not machines, next to their own temple; our own. */
export const TEMPLE = { reach: 4, life: 10, wait: 5 };
/** Where the wounded of a side get well: who builds no temples has a healer in the town center. */
export const healerOf = (owner: Civ): BuildingType => (USELESS[owner].includes('temple') ? 'town_center' : 'temple');
/** Numbers from the original's data; that citizens only reach as far as a sword is an assumption. */
export const FIGHTERS: Record<Civ, Record<string, FighterRule>> = {
  england: {
    citizen: { health: 400, attack: 10, weapon: 'tool', armour: armour(), range: 0.6, sight: 5 },
    infantry: { health: 500, attack: 20, weapon: 'sword', armour: armour(0, 3), range: 0.6, sight: 4 },
    archer: { health: 275, attack: 18, weapon: 'arrow', armour: armour(0, 4, 3), range: 6, sight: 7 },
    crossbow: PAVISE_FIGHTS,
    cavalry: { health: 595, attack: 26, weapon: 'lance', armour: armour(4, 0, 0, 3), range: 0.8, sight: 4, mounted: true },
    gunner: { health: 470, attack: 19, weapon: 'gun', armour: armour(0, 0, 6), range: 5, sight: 6 },
    cavalier: { health: 1010, attack: 30, weapon: 'sword', armour: armour(0, 1, 0, 5), range: 0.7, sight: 4, mounted: true },
    dragoon: DRAGOON_FIGHTS,
    ...UNARMED,
    warship: warship(3500, 140),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    /** From the data, like the ballista of the French. */
    trebuchet: { health: 600, attack: 90, weapon: 'stone', armour: armour(0, 7, 0, 7), range: 7, sight: 8, reload: 8, blind: 2, area: 1 },
    cannon: { ...CANNON, health: 650, attack: 70, armour: armour(0, 7, 0, 9), range: 7 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    line: { health: 540, attack: 28, weapon: 'gun', armour: armour(0, 2, 8, 1), range: 4.8, sight: 6, reload: 2.4, bayonet: 24 },
    grenadier: GRENADIER_FIGHTS,
    rifleman: { health: 380, attack: 46, weapon: 'gun', armour: armour(0, 2, 4, 1), range: 7, sight: 8, reload: 4 },
    hussar: { health: 700, attack: 33, weapon: 'sword', armour: armour(2, 1, 0, 3), range: 0.7, sight: 7, mounted: true },
    fieldgun: { ...CANNON, health: 620, attack: 95, armour: armour(0, 8, 0, 9), range: 8.5, sight: 9, reload: 3.2, area: 0.8 },
    horsegun: HORSE_GUN,
    liner: LINER,
    hero: { health: 1000, attack: 34, weapon: 'sword', armour: armour(4, 4, 3, 3), range: 0.7, sight: 6 },
    ...INDUSTRY_FIGHTS,
    /** Ten rounds in the magazine. */
    fusilier: { ...FUSILIER, reload: 1.5 },
    cruiser: { ...INDUSTRY_FIGHTS.cruiser!, health: 11500 },
    marshal: { health: 1200, attack: 32, weapon: 'sword', armour: armour(4, 3, 3, 4), range: 0.7, sight: 7, mounted: true },
    general: { health: 1300, attack: 35, weapon: 'sword', armour: armour(4, 4, 3, 4), range: 0.7, sight: 8, mounted: true },
  },
  france: {
    citizen: { health: 325, attack: 5, weapon: 'tool', armour: armour(), range: 0.6, sight: 8 },
    infantry: { health: 350, attack: 14, weapon: 'sword', armour: armour(0, 3), range: 0.6, sight: 4 },
    archer: { health: 345, attack: 10, weapon: 'arrow', armour: armour(0, 4, 3), range: 5, sight: 6 },
    crossbow: PAVISE_FIGHTS,
    cavalry: { health: 875, attack: 35, weapon: 'lance', armour: armour(4, 0, 0, 3), range: 0.8, sight: 4, mounted: true },
    gunner: { health: 345, attack: 17, weapon: 'gun', armour: armour(0, 0, 6), range: 4, sight: 5 },
    cavalier: { health: 1250, attack: 36, weapon: 'sword', armour: armour(0, 1, 0, 5), range: 0.7, sight: 4, mounted: true },
    dragoon: DRAGOON_FIGHTS,
    ...UNARMED,
    warship: warship(1875, 105),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    ballista: { health: 400, attack: 75, weapon: 'bolt', armour: armour(0, 7, 0, 7), range: 7, sight: 8, reload: 10, blind: 2, area: 1 },
    cannon: { ...CANNON, health: 800, attack: 150, armour: armour(0, 8, 0, 11), range: 8 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    line: { health: 480, attack: 25, weapon: 'gun', armour: armour(0, 2, 8, 1), range: 4.5, sight: 6, reload: 2.4, bayonet: 28 },
    grenadier: GRENADIER_FIGHTS,
    guard: { health: 860, attack: 34, weapon: 'gun', armour: armour(3, 4, 10, 3), range: 4.5, sight: 6, reload: 2.4, bayonet: 36 },
    hussar: { health: 720, attack: 34, weapon: 'sword', armour: armour(2, 1, 0, 3), range: 0.7, sight: 7, mounted: true },
    fieldgun: { ...CANNON, health: 700, attack: 115, armour: armour(0, 8, 0, 11), range: 8.5, sight: 9, reload: 3.6, area: 0.8 },
    horsegun: HORSE_GUN,
    liner: { ...LINER, health: 6200, attack: 350 },
    hero: { health: 1100, attack: 28, weapon: 'lance', armour: armour(4, 3, 3, 3), range: 0.8, sight: 6, mounted: true },
    ...INDUSTRY_FIGHTS,
    /** Relies on the bayonet, and has the best gun of its time. */
    fusilier: { ...FUSILIER, health: 520, bayonet: 34 },
    quickgun: { ...INDUSTRY_FIGHTS.quickgun!, reload: 2.3 },
    marshal: { health: 1200, attack: 33, weapon: 'sword', armour: armour(4, 3, 3, 4), range: 0.7, sight: 7, mounted: true },
    general: { health: 1300, attack: 36, weapon: 'sword', armour: armour(4, 4, 3, 4), range: 0.7, sight: 8, mounted: true },
  },
  vikings: {
    citizen: { health: 390, attack: 10, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    infantry: { health: 490, attack: 20, weapon: 'sword', armour: armour(1, 4), range: 0.6, sight: 4 },
    /** Strikes less hard than the raider, but knows how to hold a shield; strong in the shield wall, see SQUARE. */
    shieldmaid: { health: 460, attack: 18, weapon: 'sword', armour: armour(2, 7), range: 0.6, sight: 5 },
    /** Without any armour. */
    berserker: { health: 400, attack: 31, weapon: 'sword', armour: armour(), range: 0.6, sight: 5 },
    archer: { health: 290, attack: 14, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    ...UNARMED,
    warship: { health: 1900, attack: 60, weapon: 'arrow', armour: armour(0, 4), range: 5.5, sight: 8, reload: 3 },
    ...MACHINES,
    hero: { health: 1150, attack: 34, weapon: 'sword', armour: armour(3, 4, 3), range: 0.7, sight: 6 },
  },
  saxons: {
    citizen: { health: 400, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    /** Spear and shield; strong in the shield wall, see SQUARE. */
    pikeman: { health: 415, attack: 13, weapon: 'pike', armour: armour(1, 3, 3), range: 0.9, sight: 4 },
    infantry: { health: 510, attack: 22, weapon: 'sword', armour: armour(1, 3), range: 0.8, sight: 4, reload: 2.2 },
    archer: { health: 280, attack: 12, weapon: 'arrow', armour: armour(0, 3, 3), range: 5, sight: 6 },
    slinger: SLINGER_FIGHTS,
    ...UNARMED,
    warship: { health: 2400, attack: 65, weapon: 'arrow', armour: armour(0, 4), range: 5, sight: 8, reload: 3 },
    ...MACHINES,
    hero: { health: 1100, attack: 28, weapon: 'sword', armour: armour(4, 4, 3), range: 0.7, sight: 6 },
  },
  scots: {
    citizen: { health: 390, attack: 10, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    /** Weak alone, see SQUARE and SCHILTRON. */
    pikeman: { health: 430, attack: 15, weapon: 'pike', armour: armour(1, 1, 4), range: 1, sight: 4 },
    infantry: { health: 440, attack: 21, weapon: 'sword', armour: armour(0, 2), range: 0.7, sight: 5 },
    archer: { health: 285, attack: 14, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    crossbow: PAVISE_FIGHTS,
    /** Light riders on small horses, no match for knights. */
    cavalry: { health: 600, attack: 25, weapon: 'lance', armour: armour(2, 0, 0, 2), range: 0.8, sight: 6, mounted: true },
    gunner: { health: 390, attack: 18, weapon: 'gun', armour: armour(0, 0, 6), range: 4.5, sight: 6 },
    guard: { health: 580, attack: 37, weapon: 'sword', armour: armour(2, 1, 3, 1), range: 0.9, sight: 5, reload: 2.2 },
    ...UNARMED,
    warship: warship(2400, 115),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    cannon: { ...CANNON, health: 760, attack: 135, armour: armour(0, 7, 0, 10), range: 7.5, reload: 4.6 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    hero: { health: 1150, attack: 33, weapon: 'sword', armour: armour(4, 3, 4, 3), range: 0.7, sight: 6 },
    /** Hits harder than Bruce with his long sword, and wears hardly any armour. */
    wallace: { health: 1050, attack: 40, weapon: 'sword', armour: armour(2, 2, 2, 1), range: 0.9, sight: 6 },
  },
  irish: {
    citizen: { health: 390, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    druid: { health: 340, attack: 0, weapon: 'tool', armour: armour(0, 1), range: 0.5, sight: 6 },
    pikeman: { health: 425, attack: 15, weapon: 'pike', armour: armour(1, 2, 3), range: 0.9, sight: 4 },
    infantry: { health: 460, attack: 22, weapon: 'sword', armour: armour(0, 2), range: 0.6, sight: 5 },
    /** Javelins: they have to come close, but hit twice as hard as an arrow, and he runs well. */
    archer: { health: 310, attack: 21, weapon: 'arrow', armour: armour(0, 2, 2), range: 3.5, sight: 6, reload: 2.6 },
    slinger: SLINGER_FIGHTS,
    guard: { health: 600, attack: 26, weapon: 'sword', armour: armour(2, 4, 3), range: 0.7, sight: 5 },
    ...UNARMED,
    warship: { health: 1900, attack: 55, weapon: 'arrow', armour: armour(0, 4), range: 5.5, sight: 8, reload: 3 },
    ...MACHINES,
    hero: { health: 1100, attack: 29, weapon: 'sword', armour: armour(4, 4, 3), range: 0.7, sight: 7 },
  },
  picts: {
    citizen: { health: 380, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    druid: { health: 340, attack: 0, weapon: 'tool', armour: armour(0, 1), range: 0.5, sight: 6 },
    pikeman: { health: 400, attack: 15, weapon: 'pike', armour: armour(1, 2, 3), range: 0.9, sight: 4 },
    infantry: { health: 420, attack: 19, weapon: 'sword', armour: armour(0, 3), range: 0.6, sight: 5 },
    archer: { health: 290, attack: 14, weapon: 'arrow', armour: armour(0, 3, 3), range: 5.5, sight: 6 },
    slinger: SLINGER_FIGHTS,
    /** No knights: fast, and soon out of breath against spears. */
    cavalry: { health: 520, attack: 22, weapon: 'lance', armour: armour(1, 0, 0, 1), range: 0.8, sight: 6, mounted: true },
    ...UNARMED,
    warship: { health: 1900, attack: 55, weapon: 'arrow', armour: armour(0, 4), range: 5.5, sight: 8, reload: 3 },
    ...MACHINES,
    hero: { health: 1100, attack: 30, weapon: 'sword', armour: armour(3, 4, 3), range: 0.7, sight: 7 },
  },
  sweden: {
    citizen: { health: 390, attack: 10, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    /** Weak alone, see SQUARE. */
    pikeman: { health: 425, attack: 15, weapon: 'pike', armour: armour(0, 1, 4), range: 1, sight: 4 },
    infantry: { health: 460, attack: 20, weapon: 'sword', armour: armour(0, 2), range: 0.6, sight: 4 },
    archer: { health: 300, attack: 13, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    cavalry: { health: 720, attack: 29, weapon: 'lance', armour: armour(4, 0, 0, 3), range: 0.8, sight: 4, mounted: true },
    gunner: { health: 410, attack: 19, weapon: 'gun', armour: armour(0, 0, 6), range: 4.8, sight: 6 },
    /** Finnish riders without much armour, straight at the enemy with the sword. */
    cavalier: { health: 800, attack: 34, weapon: 'sword', armour: armour(1, 1, 0, 3), range: 0.7, sight: 6, mounted: true },
    dragoon: DRAGOON_FIGHTS,
    ...UNARMED,
    warship: warship(2700, 115),
    ...GUNSHIPS_FIGHT,
    /** 64 guns, more than any other ship of her time; see HEEL. */
    vasa: { ...CANNON, health: 5200, attack: 380, armour: armour(0, 7, 0, 5), range: 8, sight: 10, reload: 5 },
    ...MACHINES,
    /** Light enough for three men or one horse. */
    cannon: { ...CANNON, health: 520, attack: 68, armour: armour(0, 6, 0, 8), range: 6.2, reload: 2.8 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    /** One salvo close by, then the bayonet. */
    line: { health: 560, attack: 25, weapon: 'gun', armour: armour(0, 2, 8, 1), range: 4.1, sight: 6, reload: 2.5, bayonet: 34 },
    grenadier: GRENADIER_FIGHTS,
    hussar: { health: 760, attack: 36, weapon: 'sword', armour: armour(2, 1, 0, 3), range: 0.7, sight: 7, mounted: true },
    fieldgun: { ...CANNON, health: 600, attack: 88, armour: armour(0, 8, 0, 9), range: 8, sight: 9, reload: 2.9, area: 0.8 },
    horsegun: HORSE_GUN,
    liner: { ...LINER, health: 6000, attack: 320 },
    hero: { health: 1150, attack: 31, weapon: 'sword', armour: armour(3, 3, 3, 3), range: 0.7, sight: 6, mounted: true },
    ...INDUSTRY_FIGHTS,
    fusilier: { ...FUSILIER, attack: 34, range: 6.5 },
    marshal: { health: 1250, attack: 36, weapon: 'sword', armour: armour(4, 3, 3, 4), range: 0.7, sight: 7, mounted: true },
    general: { health: 1350, attack: 39, weapon: 'sword', armour: armour(4, 4, 3, 4), range: 0.7, sight: 8, mounted: true },
  },
  poland: {
    citizen: { health: 380, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    /** Weak alone, see SQUARE. */
    pikeman: { health: 410, attack: 14, weapon: 'pike', armour: armour(0, 1, 4), range: 1, sight: 4 },
    infantry: { health: 420, attack: 18, weapon: 'sword', armour: armour(0, 2), range: 0.6, sight: 4 },
    archer: { health: 305, attack: 13, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    crossbow: PAVISE_FIGHTS,
    cavalry: { health: 760, attack: 31, weapon: 'lance', armour: armour(4, 0, 0, 3), range: 0.8, sight: 4, mounted: true },
    horsearcher: { health: 390, attack: 12, weapon: 'arrow', armour: armour(0, 2), range: 4.5, sight: 7, mounted: true },
    gunner: { health: 390, attack: 18, weapon: 'gun', armour: armour(0, 0, 6), range: 4.5, sight: 6 },
    /** Their lances were longer than pikes; that is why pikes hurt them less than other riders. */
    cavalier: { health: 1080, attack: 40, weapon: 'lance', armour: { ...armour(3, 1, 2, 4), pike: 10 }, range: 1, sight: 5, mounted: true },
    dragoon: DRAGOON_FIGHTS,
    ...UNARMED,
    warship: warship(2300, 105),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    cannon: { ...CANNON, health: 700, attack: 110, armour: armour(0, 7, 0, 10), range: 7 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    hero: { health: 1150, attack: 30, weapon: 'lance', armour: armour(4, 3, 3, 3), range: 0.8, sight: 6, mounted: true },
  },
  hussites: {
    citizen: { health: 390, attack: 10, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    /** Weak alone, see SQUARE. */
    pikeman: { health: 400, attack: 14, weapon: 'pike', armour: armour(0, 1, 4), range: 1, sight: 4 },
    /** The flail knows no armour, but its bearer has next to none either. */
    infantry: { health: 385, attack: 20, weapon: 'sword', armour: armour(0, 1), range: 0.8, sight: 4 },
    archer: { health: 305, attack: 13, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    crossbow: PAVISE_FIGHTS,
    /** Early hand guns: loud, short and slow to load. */
    gunner: { health: 350, attack: 21, weapon: 'gun', armour: armour(0, 0, 5), range: 4, sight: 6, reload: 3.2 },
    wagon: { health: 1000, attack: 21, weapon: 'gun', armour: armour(6, 20, 14, 4), range: 5, sight: 7, reload: 1.6 },
    ...UNARMED,
    warship: warship(2300, 100),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    /** The houfnice gave the howitzer its name: short, light and quick to load. */
    cannon: { ...CANNON, health: 650, attack: 85, armour: armour(0, 7, 0, 9), range: 6, reload: 3 },
    organ_gun: ORGAN_GUN_FIGHTS,
    hero: { health: 1100, attack: 32, weapon: 'sword', armour: armour(4, 4, 4, 3), range: 0.7, sight: 6 },
  },
  ottomans: {
    citizen: { health: 380, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    infantry: { health: 390, attack: 18, weapon: 'sword', armour: armour(0, 2), range: 0.6, sight: 4 },
    /** The short bow of horn and sinew shoots as far as a much longer one of wood. */
    archer: { health: 290, attack: 15, weapon: 'arrow', armour: armour(0, 4, 3), range: 6, sight: 7 },
    cavalry: { health: 690, attack: 30, weapon: 'lance', armour: armour(3, 1, 0, 2), range: 0.8, sight: 5, mounted: true },
    /** Fast and from afar, but not for long at close quarters. */
    horsearcher: { health: 400, attack: 12, weapon: 'arrow', armour: armour(0, 2), range: 4.5, sight: 6, mounted: true },
    guard: { health: 560, attack: 21, weapon: 'gun', armour: armour(2, 2, 6, 1), range: 4.5, sight: 6 },
    ...UNARMED,
    warship: warship(2400, 105),
    ...GUNSHIPS_FIGHT,
    /** Low and light: see GALLEY. */
    galley: { ...CANNON, health: 2900, attack: 165, armour: armour(0, 4, 0, 3), range: 6.5, sight: 9, reload: 4.4 },
    ...MACHINES,
    cannon: { ...CANNON, health: 850, attack: 185, armour: armour(0, 8, 0, 11), range: 8, reload: 6 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    hero: { health: 1050, attack: 30, weapon: 'sword', armour: armour(3, 4, 3, 2), range: 0.7, sight: 7 },
  },
  habsburg: {
    citizen: { health: 370, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    infantry: { health: 445, attack: 18, weapon: 'sword', armour: armour(1, 3), range: 0.6, sight: 4 },
    /** Slow and hard to hurt. With the short lance he fights like a pikeman. */
    footknight: { health: 620, attack: 27, weapon: 'pike', armour: { ...armour(5, 4, 4, 1), pike: 5 }, range: 0.9, sight: 4, reload: 2.4 },
    archer: { health: 315, attack: 13, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    crossbow: PAVISE_FIGHTS,
    cavalry: { health: 780, attack: 32, weapon: 'lance', armour: armour(4, 0, 0, 3), range: 0.8, sight: 4, mounted: true },
    gunner: { health: 390, attack: 18, weapon: 'gun', armour: armour(0, 0, 6), range: 4.5, sight: 6 },
    guard: { health: 640, attack: 34, weapon: 'sword', armour: armour(3, 2, 5, 2), range: 0.9, sight: 5, reload: 2.2 },
    cavalier: { health: 1130, attack: 34, weapon: 'sword', armour: armour(0, 1, 0, 5), range: 0.7, sight: 4, mounted: true },
    dragoon: DRAGOON_FIGHTS,
    ...UNARMED,
    warship: warship(2500, 118),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    cannon: { ...CANNON, health: 720, attack: 110, armour: armour(0, 7, 0, 10), range: 7 },
    organ_gun: ORGAN_GUN_FIGHTS,
    mortar: MORTAR_FIGHTS,
    /** Austria in the time of Napoleon: steady infantry, hunters from Tyrol, and the hussars all others took theirs from. */
    line: { health: 560, attack: 25, weapon: 'gun', armour: armour(0, 2, 8, 1), range: 4.6, sight: 6, reload: 2.5, bayonet: 26 },
    grenadier: GRENADIER_FIGHTS,
    rifleman: { health: 400, attack: 40, weapon: 'gun', armour: armour(0, 2, 4, 1), range: 6.6, sight: 8, reload: 3.6 },
    hussar: { health: 740, attack: 35, weapon: 'sword', armour: armour(2, 1, 0, 3), range: 0.7, sight: 7, mounted: true },
    fieldgun: { ...CANNON, health: 680, attack: 100, armour: armour(0, 8, 0, 10), range: 8.2, sight: 9, reload: 3.2, area: 0.8 },
    horsegun: HORSE_GUN,
    liner: { ...LINER, health: 6000, attack: 330 },
    hero: { health: 1150, attack: 31, weapon: 'sword', armour: armour(5, 4, 4, 3), range: 0.7, sight: 6 },
    ...INDUSTRY_FIGHTS,
    fusilier: { ...FUSILIER, attack: 33 },
    maxim: { ...INDUSTRY_FIGHTS.maxim!, health: 600 },
    marshal: { health: 1200, attack: 32, weapon: 'sword', armour: armour(4, 3, 3, 4), range: 0.7, sight: 7, mounted: true },
    general: { health: 1300, attack: 35, weapon: 'sword', armour: armour(4, 4, 3, 4), range: 0.7, sight: 8, mounted: true },
  },
  swiss: {
    citizen: { health: 380, attack: 9, weapon: 'tool', armour: armour(), range: 0.6, sight: 6 },
    /** Weak alone, see SQUARE. */
    pikeman: { health: 415, attack: 14, weapon: 'pike', armour: armour(1, 1, 4), range: 1, sight: 4 },
    infantry: { health: 435, attack: 19, weapon: 'sword', armour: armour(0, 2), range: 0.8, sight: 4 },
    archer: { health: 310, attack: 14, weapon: 'arrow', armour: armour(0, 4, 3), range: 5.5, sight: 6 },
    crossbow: PAVISE_FIGHTS,
    gunner: { health: 400, attack: 18, weapon: 'gun', armour: armour(0, 0, 6), range: 4.5, sight: 6 },
    guard: { health: 850, attack: 30, weapon: 'pike', armour: armour(4, 2, 5, 3), range: 0.8, sight: 5 },
    ...UNARMED,
    warship: warship(2600, 120),
    ...GUNSHIPS_FIGHT,
    ...MACHINES,
    cannon: { ...CANNON, health: 700, attack: 95, armour: armour(0, 7, 0, 9), range: 7 },
    organ_gun: ORGAN_GUN_FIGHTS,
    hero: { health: 1000, attack: 30, weapon: 'sword', armour: armour(3, 3, 5, 3), range: 0.7, sight: 6 },
    /** Shoots further than anybody else with a crossbow, but wears no armour. */
    tell: { health: 800, attack: 36, weapon: 'arrow', armour: armour(1, 3, 2, 1), range: 6.5, sight: 8 },
    bubenberg: { health: 1200, attack: 30, weapon: 'sword', armour: armour(5, 4, 5, 3), range: 0.8, sight: 6 },
    royaume: { health: 900, attack: 22, weapon: 'tool', armour: armour(1, 1, 1, 1), range: 0.7, sight: 6 },
    /** The militia of the Confederation: no guards and no riders, but the best shots of all. */
    line: { health: 530, attack: 25, weapon: 'gun', armour: armour(0, 2, 8, 1), range: 4.8, sight: 6, reload: 2.5, bayonet: 24 },
    grenadier: GRENADIER_FIGHTS,
    rifleman: { health: 390, attack: 45, weapon: 'gun', armour: armour(0, 2, 4, 1), range: 7.2, sight: 8.5, reload: 3.7 },
    fieldgun: { ...CANNON, health: 640, attack: 96, armour: armour(0, 8, 0, 9), range: 8.4, sight: 9, reload: 3.2, area: 0.8 },
    horsegun: HORSE_GUN,
    liner: { ...LINER, health: 5800, attack: 320 },
    ...INDUSTRY_FIGHTS,
    /** The rifle of 1889: twelve rounds in the magazine, and the bolt is pulled straight back. */
    fusilier: { ...FUSILIER, reload: 1.5 },
    marshal: { health: 1150, attack: 30, weapon: 'sword', armour: armour(4, 3, 3, 4), range: 0.7, sight: 9, mounted: true },
    general: { health: 1300, attack: 34, weapon: 'sword', armour: armour(4, 4, 3, 4), range: 0.7, sight: 8, mounted: true },
  },
};
/**
 * Who does more damage to whom, in percent. The original has such a table with
 * 150 in three places; which column means which target, and that armour is simply
 * taken off, are assumptions (the real formula is in the program, not in the data).
 */
export const BONUS = 150;
export const BEATS: Partial<Record<Weapon, Weapon>> = { sword: 'lance', lance: 'arrow', arrow: 'sword', pike: 'lance' };
/** Pikes against everybody on a horse, whatever he fights with, in percent (our own). */
export const MOUNTED = 200;
/** The square of pikemen, or later of men with bayonets: who has this many others of them within `reach` map units takes only so much damage from blows, in percent (our own). */
export const SQUARE = { friends: 4, reach: 1.5, damage: 70 };
/** Those who close their ranks besides whoever has a bayonet. */
export const CLOSE_RANKS = ['pikeman', 'shieldmaid'];
/** Damage to buildings in percent, where it is not 100 (assumption). */
export const ON_BUILDING: Partial<Record<Weapon, number>> = { arrow: 34, gun: 34, cannon: 200, stone: 300, bolt: 150, grenade: 160, sling: 20, bomb: 220 };
/** A bomb on a building: who is this close to its walls (map units) is hurt as well, and it burns once it has lost so much (percent). */
export const BOMB = { reach: 0.9, fire: 20 };
/** Who stands beside the place where a stone lands gets this much, in percent (assumption). */
export const NEARBY = 50;
export const RELOAD_SECONDS = 2;
/**
 * Who stands higher. That he does more damage is in the manual; how much, and that he
 * also sees and shoots further, are our own. `from`: this much higher at least, in map units;
 * range and sight: map units more per map unit of height. */
export const HIGH = { damage: 125, from: 0.5, range: 1, sight: 1.5 };
/** Differences in height under a building, in map units. */
export const STEEPEST = { building: 0.2, fortification: 0.8 };
/** What a tower shoots like. From the data, where towers have the same weapon class as tools: no kind of unit is better or worse off; French ones are weak there until soldiers go inside. */
/** Citizens at the windows of the town centre. */
export const WINDOWS: FighterRule = { health: 1, attack: SHELTER.attack, weapon: 'arrow', armour: armour(), range: SHELTER.range, sight: SHELTER.range, reload: SHELTER.reload };
export const TOWERS: Record<Civ, FighterRule> = {
  england: { health: 1250, attack: 60, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 4 },
  france: { health: 750, attack: 20, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 2 },
  habsburg: { health: 1100, attack: 45, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3.4 },
  swiss: { health: 1000, attack: 40, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3 },
  vikings: { health: 800, attack: 28, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 2.5 },
  sweden: { health: 1050, attack: 41, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3.1 },
  poland: { health: 1100, attack: 42, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3.2 },
  hussites: { health: 1050, attack: 40, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3 },
  ottomans: { health: 1100, attack: 42, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3.2 },
  scots: { health: 1150, attack: 38, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 3 },
  irish: { health: 1000, attack: 30, weapon: 'tool', armour: armour(), range: 6.5, sight: 8, reload: 2.7 },
  picts: { health: 1050, attack: 28, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 2.5 },
  saxons: { health: 950, attack: 30, weapon: 'tool', armour: armour(), range: 6, sight: 6, reload: 2.5 },
};
/** The whole game goes on without these. */
/** Archers behind the merlons of a castle. */
export const KEEP: FighterRule = { health: 1, attack: 48, weapon: 'arrow', armour: armour(), range: 6.5, sight: 8, reload: 1.1 };
/** Castle or star fort: they shoot, and soldiers find room in them. */
export const isFortress = (type: BuildingType): boolean => type === 'fort' || type === 'keep';
/** The guns of a star fort: from its bastions they reach further than any tower. */
export const FORT: FighterRule = { health: 1, attack: 75, weapon: 'cannon', armour: armour(), range: 7.5, sight: 9, reload: 1.8 };
/** Peoples whose towns had gate towers and posterns of stone. */
export const TOWN_GATES: Civ[] = ['england', 'france', 'swiss', 'habsburg', 'scots', 'sweden', 'poland', 'hussites', 'ottomans'];
/** The own people walk through it. */
export const isGate = (type: BuildingType): boolean => type === 'gate' || type === 'towngate' || type === 'postern' || type === 'drawbridge' || type === 'wicket';
/** Of what a gate takes the place, unless it is a wall. */
export const HOSTS: Partial<Record<BuildingType, BuildingType>> = { drawbridge: 'moat', wicket: 'palisade' };
/** It shoots by itself, and soldiers can go in. */
export const isTower = (type: BuildingType): boolean => type === 'tower' || type === 'towngate';
export const FORTIFICATIONS: BuildingType[] = ['wall', 'postern', 'gate', 'towngate', 'tower', 'trench', 'fireball', 'powder', 'petard', 'bridge', 'pit', 'sap', 'palisade', 'rampart', 'stakes', 'caltrops', 'wire', 'moat', 'drawbridge', 'wicket'];
/** Drawn in a line, each joining only with its like. */
export const BARRIERS: BuildingType[] = ['palisade', 'rampart', 'stakes', 'caltrops', 'wire', 'moat'];
/** So many pieces in one go, and so many that cost nothing may wait for their builders at a time. */
export const LINE_LIMIT = 80;
/** Sharpened stakes: hostile riders among them lose so much every half second and ride at so many per cent. Every hurt breaks some. */
export const STAKES = { hurt: 35, pace: 40, wear: 25 };
/** Caltrops, like WIRE: a horse steps right into them, people look where they tread; `wear` is what each of them carries away. Wheels of steel do not care. */
export const CALTROPS = { pace: { foot: 88, mounted: 45 }, hurt: { foot: 3, mounted: 30 }, wear: { foot: 2, mounted: 16 } };
/** Barbed wire: how fast enemies in it still are, in percent, what it costs men and horses every half second, and how it wears out by that. An armoured car flattens all of it that is `wide` map units from its middle. */
export const WIRE = { pace: { foot: 30, mounted: 20 }, hurt: { foot: 7, mounted: 18 }, wear: 6, wide: 0.35 };
/** Damage by stones and cannonballs that a bridge can take (our own). */
export const SPAN = 500;
/** Nobody has to go around these. */
/** What can be taken down and set up again somewhere else; walls and what belongs to them stay. */
export const isMovable = (type: BuildingType): boolean => !['wall', 'postern', 'gate', 'towngate', 'trench', 'bridge', 'fireball', 'powder', 'petard', 'wonder', 'pit', 'keep', 'fort', 'sap', 'drawbridge', 'wicket', ...BARRIERS].includes(type);
/** Buildings turn in steps of 15 degrees; a quarter turn is 1. */
export const TURN_STEPS = 6;
/** So many steps further. */
export const turnedBy = (turns: number, steps: number): number => ((Math.round(turns * TURN_STEPS) + steps + 4 * TURN_STEPS) % (4 * TURN_STEPS)) / TURN_STEPS;
export const isTurn = (turns: unknown): turns is number => typeof turns === 'number' && turns >= 0 && turns < 4 && turnedBy(turns, 0) === turns;
/** Per mille of the own and of the other side, a little less than the true shadow. Written down, so that every browser gets the same. */
const ASKEW = [[1000, 0], [940, 230], [820, 450], [650, 650], [450, 820], [230, 940]] as const;
/** May stand at any of these angles. Fields, docks, mills and towers go by their neighbours or the water. */
export const canStandAskew = (type: BuildingType): boolean => isMovable(type) && !['farm', 'dock', 'mill', 'tower'].includes(type);
/** Half the ground of a building of this size, in steps, after so many quarter turns. Askew the tips of its corners stick out of it a little. */
export function groundOf(size: readonly number[], turns: number): [number, number] {
  const [w, d] = size.map((n) => Math.round((n * SCALE) / 2)) as [number, number];
  const [a, b] = Math.floor(turns) % 2 ? [d, w] : [w, d];
  const [own, other] = ASKEW[Math.round((turns % 1) * TURN_STEPS)]!;
  return [Math.round((a * own + b * other) / 1000), Math.round((b * own + a * other) / 1000)];
}
export const WALKABLE: BuildingType[] = ['farm', 'trench', 'pit', 'stakes', 'caltrops', 'wire'];
/** A pit with spikes under branches, our own: the first enemy on it loses so much. Then it lies open until somebody covers it again. */
export const PIT = { foot: 260, rider: 420 };
/** Light troops hide in the woods: `trees` within `near`, after `still` seconds without a step or a blow, and nobody hostile within `close`. */
export const HIDING = { kinds: ['archer', 'slinger', 'scout', 'rifleman'], trees: 3, near: 1.6, still: 3, close: 1.5 };
/**
 * The way into a tunnel under enemy walls, our own: miners dig `pace` map units in a second, up to `reach` far; within `hear`
 * of the end those above notice it. Lit, it takes `wait` seconds until the props have burnt through, or the kegs go off,
 * which the age of gunpowder has instead.
 */
export const SAP = { reach: 10, pace: 0.4, hear: 2, wait: 6, burn: { reach: 1.8, ship: 0, man: 60, wall: 7000 }, powder: { reach: 2.6, ship: 0, man: 380, wall: 11000 } };
/** In a shaft of one's own stands a bowl of water: it trembles when somebody digs within `reach` map units. */
export const LISTEN = { reach: 9 };
/** A secret passage between two castles: up to `reach` far, dug at `pace` and walked at `walk` map units in a second. */
export const PASSAGE = { reach: 40, pace: 0.5, walk: 2, cost: { wood: 150, gold: 60 } };
/** So long (seconds) he stays found, once a dog has smelled him. */
export const SCENT = 10;
/**
 * Burning trenches and balls, all our own. A trench burns for `seconds`, lights the next one after `spread` ticks
 * and does `heat` damage in every `every` ticks to everybody inside. A ball does `ball` to who is within `reach`
 * (map units) and `wall` to the building that stops it. */
export const FIRE = { seconds: 20, spread: 4, heat: 40, every: 5, ball: 180, wall: 400, reach: 0.55 };
/** Boiling pitch from the top of a gate: it takes someone up there and `wood`, and is hot again after `wait` seconds.
 * Enemies within `reach` (map units) of the gate lose `man`, engines and siege towers `engine`. */
export const PITCH = { wood: 25, wait: 25, reach: 0.9, man: 90, engine: 220 };
/** Room that everybody needs around himself, half of it in map units; who stands too close moves `step` (of SCALE) per tick. */
export const ELBOW = { foot: 0.17, /** Shield to shield. */ wall: 0.11, mounted: 0.29, engine: 0.42, /** In the air, also from strangers. */ aeroplane: 1.2, airship: 2.1, step: 150 };
/** Buildings of wood and thatch that can catch fire. */
export const BURNS: BuildingType[] = ['house', 'settlement', 'barracks', 'stable', 'siege_workshop', 'temple', 'town_center', 'dock', 'farm', 'mill', 'market', 'lighthouse', 'school', 'factory', 'brewery', 'smithy', 'station', 'airfield'];
/** A field that has lost this share of its health to swords is set on fire, in percent; not in the snow. */
export const FIELD_FIRE = 15;
/**
 * A building on fire, all our own: burns for `seconds` (in winter `snow` percent of it) and loses `heat` every
 * `every` ticks; after `spread` seconds the fire leaps over to what is within `gap` map units. Every citizen at work
 * takes away `douse` ticks per tick. Up to `crew` idle ones within `near` come by themselves.
 */
export const BLAZE = { seconds: 40, snow: 60, every: 10, heat: 14, spread: 12, gap: 1, douse: 2, crew: 4, near: 7 };
/** Their raiders set fire to buildings that have lost this share of their health, in percent. */
export const TORCHES: Partial<Record<Civ, number>> = { vikings: 50 };
/** Gunpowder, our own: damage to people and buildings up to half of `reach` (map units), then less and less. */
export const BLAST = { powder: { reach: 3, man: 400, wall: 1500 }, petard: { reach: 1.4, man: 200, wall: 7000 } };
/** Who survives next to a blast flies up to `far` map units, riders half of it, and lies there for `ticks`. */
export const THROW = { far: 1.6, ticks: 22 };
export type Explosive = keyof typeof BLAST;
export const isExplosive = (type: BuildingType): type is Explosive => type in BLAST;
/** From the lighting to the blast. */
export const FUSE_SECONDS = 5;
/** Ticks until fire, a hit or another blast sets it off. */
export const CHAIN = 3;
/** Rolling, in steps per tick: speed at the push, least speed downhill, and what it loses in every tick. `wide`: half its size, in steps. */
export const ROLL = { start: 1000, least: 1500, most: 6000, drag: 90, wide: 2000 };
/** Traps that set themselves off. */
export const TRIPPED = ['fireball', 'powder', 'trench'] as const;
export type Tripped = (typeof TRIPPED)[number];
export const isTripped = (type: BuildingType): type is Tripped => (TRIPPED as readonly string[]).includes(type);
/** They go off from how many enemies on, how far the guard of a burning ball sees and that of a keg, how near to its way they count (map units), and how many ticks between two looks. */
export const TRIP = { choices: [3, 5, 10, 20], most: 100, sight: 10, keg: 4, near: 2.5, every: 5, foes: 6, ahead: 30 };
/** Assumptions: the blow lands this long after the arm goes up, and missiles fly this fast. */
export const SWING_TICKS = 4;
export type Missile = 'arrow' | 'gun' | 'cannon' | 'stone' | 'bolt' | 'grenade' | 'sling' | 'bomb' | 'torpedo';
/** How fast one still is in a swamp and in a brook, in percent (our own). In winter both are frozen and carry everybody. */
export const SOFT = { mire: { foot: 65, mounted: 45, heavy: 35 }, brook: { foot: 80, mounted: 85, heavy: 60 } };
export type Soft = keyof typeof SOFT;
export const MISSILE_SPEED: Record<Missile, number> = { arrow: 9, gun: 45, cannon: 14, stone: 6, bolt: 12, grenade: 4, sling: 9, bomb: 4, torpedo: 2.6 };

/** House and field are assumptions, the others are from the data. */
/** How far buildings look beyond their walls; in the data French ones see twice as far. */
export const BUILDING_SIGHT: Record<Civ, number> = { england: 4, france: 8, swiss: 5, habsburg: 5, vikings: 5, saxons: 5, picts: 6, scots: 5, irish: 7, ottomans: 5, hussites: 5, poland: 5, sweden: 5 };
const HEALTH: Record<Exclude<BuildingType, 'wall' | 'gate' | 'tower'>, number> = {
  trench: 200, pit: 200, sap: 500, palisade: 1100, rampart: 3200, stakes: 400, caltrops: 160, wire: 350, moat: 700, drawbridge: 2000, wicket: 1500, fireball: 300, powder: 200, petard: 200, dock: 1500, bridge: 1000, wonder: 9000,
  house: 1000, settlement: 1000, barracks: 1750, stable: 1750, siege_workshop: 3000, temple: 2000, town_center: 3000, farm: 400, mill: 1100, market: 1200, lighthouse: 1400, school: 1800, fort: 9500, keep: 7500, towngate: 8500, postern: 2400, factory: 2600, brewery: 1300, smithy: 1500, station: 2200, airfield: 1700,
};
/** From the data: the walls of the French are more than twice as strong. */
const FORTIFIED: Record<Civ, Record<string, number>> = {
  england: { wall: 2650, gate: 4000, tower: TOWERS.england.health },
  france: { wall: 6600, gate: 12000, tower: TOWERS.france.health },
  habsburg: { wall: 4800, gate: 8000, tower: TOWERS.habsburg.health },
  swiss: { wall: 4200, gate: 7000, tower: TOWERS.swiss.health },
  vikings: { wall: 1500, gate: 2400, tower: TOWERS.vikings.health },
  sweden: { wall: 4100, gate: 6900, tower: TOWERS.sweden.health },
  poland: { wall: 4400, gate: 7200, tower: TOWERS.poland.health },
  hussites: { wall: 4000, gate: 6800, tower: TOWERS.hussites.health },
  ottomans: { wall: 4500, gate: 7400, tower: TOWERS.ottomans.health },
  scots: { wall: 4000, gate: 6600, tower: TOWERS.scots.health },
  irish: { wall: 1700, gate: 2700, tower: TOWERS.irish.health },
  picts: { wall: 1700, gate: 2700, tower: TOWERS.picts.health },
  saxons: { wall: 2200, gate: 3500, tower: TOWERS.saxons.health },
};
/** Another health for this building of this side, see custom.ts. */
export const strengthen = (owner: Civ, type: BuildingType, health: number): void => { FORTIFIED[owner][type] = health; };
export const healthOfType = (owner: Civ, type: BuildingType): number => FORTIFIED[owner][type] ?? HEALTH[type as keyof typeof HEALTH];
/** How far a building looks beyond its walls. */
export const buildingSight = (owner: Civ, type: BuildingType): number =>
  (type === 'trench' || type === 'pit' || type === 'stakes' || type === 'wire' || type === 'caltrops' || type === 'moat' || type === 'fireball' || isExplosive(type) ? 1 : type === 'fort' ? FORT.sight : type === 'keep' ? KEEP.sight : isTower(type) ? Math.max(BUILDING_SIGHT[owner], TOWERS[owner].sight) : BUILDING_SIGHT[owner]);

/** Seconds until a side can train its hero again after a death, and until he can do his special action again. */
export const HERO_WAIT = 90;
export const HERO_REST = 60;
/** What soldiers near their hero gain: bowmen shoot faster, everybody does more damage, gets health back, or walks faster. */
export type Help = 'reload' | 'drill' | 'damage' | 'heal' | 'pace' | 'walls';
export const HELPS: Record<Civ, Help[]> = { england: ['reload'], france: ['damage', 'heal'], swiss: ['pace'], habsburg: ['damage'], vikings: ['damage'], saxons: ['heal'], picts: ['pace'], scots: ['damage'], irish: ['reload', 'pace'], ottomans: ['pace'], hussites: ['damage'], poland: ['damage'], sweden: ['pace'] };
/** Everybody with a gun around Gustavus Adolphus has loaded and shoots at once, our own: this lasts so many ticks at most, and the one shot does so much of its damage, in percent. */
export const VOLLEY = { ticks: 100, damage: 250 };
/** What the heroes can do now and then; Leopold lets his riders fight on as knights on foot. */
export const SPECIAL = { england: 'hail', france: 'banner', swiss: 'lunge', habsburg: 'dismount', vikings: 'rage', saxons: 'banner', picts: 'ambush', scots: 'schiltron', irish: 'horn', ottomans: 'band', hussites: 'fort', poland: 'gallop', sweden: 'volley' } as const satisfies Record<Civ, string>;
/** Who leads in the third age: Wellington, Napoleon, Archduke Charles, Charles XII and Dufour. */
const LATE_HELPS: Partial<Record<Civ, Help[]>> = { england: ['drill'], france: ['damage', 'pace'], habsburg: ['heal', 'pace'], sweden: ['damage'], swiss: ['heal'] };
const LATE_SPECIAL = { england: 'low', france: 'barrage', habsburg: 'banner', sweden: 'charge', swiss: 'survey' } as const;
/** And in the fourth: Wolseley, Denfert-Rochereau, Archduke Albrecht, Oscar II and Guisan. */
const LAST_HELPS: Partial<Record<Civ, Help[]>> = { england: ['drill', 'pace'], france: ['damage', 'heal'], habsburg: ['damage', 'pace'], sweden: ['heal', 'pace'], swiss: ['walls', 'drill'] };
const LAST_SPECIAL = { england: 'volley', france: 'banner', habsburg: 'charge', sweden: 'barrage', swiss: 'hold' } as const;
/** Heroes to choose instead of the usual one of their people; they stay who they are in every age. */
const CHOSEN = {
  wallace: { helps: ['pace'], special: 'charge' },
  tell: { helps: ['reload'], special: 'apple' },
  bubenberg: { helps: ['walls'], special: 'hold' },
  royaume: { helps: ['heal'], special: 'soup' },
} as const satisfies Record<string, { helps: Help[]; special: string }>;
export type Chosen = keyof typeof CHOSEN;
export const isChosen = (kind: string): kind is Chosen => kind in CHOSEN;
export const chosenOf = (civ: Civ): Chosen[] => (Object.keys(CHOSEN) as Chosen[]).filter((kind) => kind in TRAINING[civ]);
export type Special = (typeof SPECIAL)[Civ] | (typeof LATE_SPECIAL)[keyof typeof LATE_SPECIAL] | (typeof CHOSEN)[Chosen]['special'];
/** There are several kinds of hero, and never two at a time on one side. */
export const isHero = (kind: string): boolean => kind === 'hero' || kind === 'marshal' || kind === 'general' || isChosen(kind);
export const heroKind = (civ: Civ, age: number): 'hero' | 'marshal' | 'general' => (age >= 3 && civ in LATE_SPECIAL ? (age > 3 ? 'general' : 'marshal') : 'hero');
export const helpsOf = (civ: Civ, kind: string): Help[] => (isChosen(kind) && [...CHOSEN[kind].helps]) || (kind === 'marshal' && LATE_HELPS[civ]) || (kind === 'general' && LAST_HELPS[civ]) || HELPS[civ];
export const specialOf = (civ: Civ, kind: string): Special => (isChosen(kind) ? CHOSEN[kind].special : kind === 'marshal' && civ in LATE_SPECIAL ? LATE_SPECIAL[civ as keyof typeof LATE_SPECIAL] : kind === 'general' && civ in LAST_SPECIAL ? LAST_SPECIAL[civ as keyof typeof LAST_SPECIAL] : SPECIAL[civ]);
/** Whom the computer calls: Bruce and Winkelried need many spearmen, Wallace leads everybody else, and with the Swiss it depends on the army and the age. */
export const leaderFor = (civ: Civ, age: number, spears: number, army: number): string => {
  if (!chosenOf(civ).length || spears * 3 >= army || age > (TRAINING[civ][chosenOf(civ)[0]!]!.until ?? age)) return heroKind(civ, age);
  return civ === 'swiss' ? (age > 1 ? 'bubenberg' : army < 9 ? 'royaume' : 'tell') : chosenOf(civ)[0]!;
};
/** Tell's shot, our own: how far, how near to an enemy one has to point, and what it does, whatever he wears. */
export const APPLE = { range: 13, near: 0.9, damage: 650 };
/** What stands near Bubenberg takes only `near` percent; after his deed for so many ticks only `taken`, and so much is mended at once. */
export const HELD = { near: 75, taken: 30, ticks: 150, mends: 700 };
/** Walls and what belongs to them: what Bubenberg looks after. */
export const isRampart = (type: BuildingType): boolean => ['wall', 'gate', 'towngate', 'postern', 'palisade', 'wicket', 'rampart', 'drawbridge'].includes(type) || isTower(type) || isFortress(type);
/** The pot of Mère Royaume, our own: how wide it splashes, and what it does; whoever is hit runs. */
export const SOUP = { radius: 2.4, damage: 130 };
/** Men with guns near Wellington need this much of their usual time to load, in percent. */
export const DRILL = 80;
/** Wellington has everybody around him lie down, our own: for so many ticks whatever flies does only `taken` percent. */
export const LOW = { ticks: 120, taken: 35 };
/** Napoleon's great battery, our own: how far, how wide, ticks until the first ball and for how long, damage to everybody and to buildings, every `every` ticks. */
export const BARRAGE = { range: 11, radius: 2, delay: 12, ticks: 40, every: 8, attack: 60, walls: 110 };
/** Dufour spreads out his map, our own: how far, how wide, for how many ticks he sees everything there, and the damage his side does to whoever stands there, in percent. */
export const SURVEY = { range: 20, radius: 4.5, ticks: 200, damage: 125 };
/** The war horns of Brian Boru, our own: enemy soldiers around him run for so many ticks, `far` map units at most. */
export const HORN = { ticks: 35, far: 5 };
/**
 * The spearmen around Bruce close up, spears to all sides, for so many ticks: blows do only `taken` percent to them,
 * and whoever strikes gets `back` percent of the usual blow of a spear, riders more by MOUNTED. Arrows go right through. */
export const SCHILTRON = { ticks: 100, taken: 40, back: 80 };
/** The soldiers around Eóganán: ticks for which no enemy sees them, and percent of the damage the first blow does; it gives them away. */
export const AMBUSH = { ticks: 120, damage: 200 };
/** The soldiers around Harald: ticks, and percent of the damage they do and take. */
export const RAGE = { ticks: 80, damage: 160, taken: 125 };
/** Ticks between two signals of one side, and how long allies can answer one. */
export const SIGNAL = { pause: 50, lasts: 300 };
/** Riders trot off and gallop on a longer way, our own: ticks until then, map units before the goal where they slow down again, and percent of their pace. Not beside people on foot. */
export const CANTER = { after: 10, near: 1.5, pace: 165 };
/** The riders around Jagiełło break into a gallop, our own: ticks at most, percent of their pace, and percent of the damage the first blow does; it ends the gallop. */
export const GALLOP = { ticks: 70, pace: 150, /** On horseback, faster than the usual gallop. */ ridden: 200, damage: 280 };
/**
 * The wagons around Žižka are chained together, our own: for so many ticks they stay where they are and shoot in `reload` percent
 * of the usual time; they and who is on foot `near` them (map units) take only `taken` percent of the damage. */
export const WAGONS = { ticks: 150, reload: 60, near: 2.2, taken: 50, /** So far a chain reaches from wagon to wagon; no enemy gets past it. */ chain: 2.6, /** So many chains are a ring. */ ring: 4 };
/** The drums, shawms and horns of the janissaries around Süleyman, our own: ticks, and percent of the usual time between two strikes and of the usual pace. */
export const MEHTER = { ticks: 80, reload: 60, pace: 115 };
/** Who helps his soldiers within this many map units. */
export const HERO_REACH = 5;
/** Bowmen near Henry V need this much of their usual time between two shots, in percent. */
export const HERO_RELOAD = 65;
/** Soldiers near Joan of Arc do this much damage, in percent, and get back this much health in every second. */
export const HERO_DAMAGE = 125;
export const HERO_HEAL = 4;
/** Henry's hail of arrows: how far he can call it, how wide it is, ticks until it arrives and for how long it lasts, damage (as an arrow) every `every` ticks. */
export const HAIL = { range: 9, radius: 1.6, delay: 8, ticks: 30, every: 5, attack: 30 };
/** Joan's banner: ticks it protects her and the soldiers near her, and how much of the damage still gets through, in percent. */
export const BANNER = { ticks: 80, damage: 35 };
/** Soldiers near Winkelried walk this fast, in percent. */
export const HERO_PACE = 120;
/**
 * Winkelried's sacrifice: how far he can run (map units), how fast (steps per tick), how close he has to get, and in what circle
 * the enemies are defenceless afterwards, for `ticks`; meanwhile they take `damage` percent. The next hero can come after `wait` seconds. */
export const LUNGE = { range: 6, speed: 2500, touch: 0.7, radius: 2.2, ticks: 60, damage: 150, wait: 40 };
/** On foot or on a horse, but neither a citizen nor an engine nor a boat. */
export const isSoldier = (owner: Civ, kind: string): boolean => !isPeaceful(kind) && !isBoat(kind) && TRAINING[owner][kind] !== undefined && TRAINING[owner][kind].building !== 'siege_workshop';

/** How far the dog of a scout smells whoever lies in ambush, in map units; our own. */
export const NOSE = 6;
/** Monks, our own: how near they look after people and how many lives a second, how many at a church or school copy books and how much
 *  time each saves in percent, how much sooner a brewery is ready, and how they win somebody over: from how near, how many seconds a
 *  healthy man takes and the weakest at least, and how long they rest. */
export const MONK = { reach: 2.6, life: 4, copies: { most: 3, each: 6, near: 2 }, brews: 35, preach: { reach: 3, seconds: 14, least: 5, rest: 50 } };
/** A searchlight, our own: how far it sees at night, and how near it soldiers notice enemies as by day. */
export const SEARCHLIGHT = { sight: 11, near: 5 };
/** An ambulance, our own: how far around it the wounded get well, and how many lives a second. */
export const AMBULANCE = { reach: 4, life: 9 };
/** Pipers, drummers, trumpeters, our own: soldiers on foot within `reach` map units march at so many percent of their pace; two of them do no more than one. */
export const MUSIC = { reach: 3.5, pace: 110 };
for (const civ of ALL_CIVS) {
  TRAINING[civ].musician = { building: 'barracks', cost: { food: 50, gold: 30 }, seconds: 22 };
  // he keeps up with those he plays for
  SPEEDS[civ].musician = Math.ceil((SPEEDS[civ].infantry ?? 0.6) * MUSIC.pace) / 100;
  FIGHTERS[civ].musician = { health: 330, attack: 0, weapon: 'tool', armour: armour(1, 1), range: 0.5, sight: 6 };
}
/** Vikings are still pagans, Picts and Irish have their druids. */
for (const civ of ALL_CIVS) {
  if (['vikings', 'picts', 'irish'].includes(civ)) continue;
  TRAINING[civ].monk = { building: healerOf(civ), cost: { food: 50, gold: 60 }, seconds: 30 };
  SPEEDS[civ].monk = 0.58;
  FIGHTERS[civ].monk = { health: 330, attack: 0, weapon: 'tool', armour: armour(0, 1), range: 0.5, sight: 6 };
}
/**
 * Spies, all our own: nobody sees through the disguise until a soldier or tower of the other side is within `guards` map units, or a dog
 * smells him; then he is known for `found` seconds. A deed takes `seconds`, and `rest` before the next one.
 * An unlocked gate stays open for `gate` seconds. Poison: who is within `reach` loses `life` a second, down to `least` percent.
 * A burning tree lights others within `gap` after `leaps` seconds, `far` times, and is gone after `seconds`.
 */
export const SPY = { /** Map units in a second, on all fours through a tunnel. */ creep: 0.9, guards: 1.6, found: 10, seconds: 6, rest: 60, gate: 25, poison: { reach: 7, seconds: 30, life: 6, least: 35 }, wood: { gap: 1.45, leaps: 4, far: 3, seconds: 11 } };
for (const civ of ALL_CIVS) {
  TRAINING[civ].spy = { building: 'market', cost: { food: 40, gold: 90 }, seconds: 35 };
  SPEEDS[civ].spy = 0.66;
  FIGHTERS[civ].spy = { health: 260, attack: 0, weapon: 'tool', armour: armour(0, 1), range: 0.5, sight: 7 };
}
// Every people has scouts, our own: light, quick, and with better eyes than anybody else.
for (const civ of ALL_CIVS) {
  TRAINING[civ].scout = { building: 'town_center', cost: { food: 60 }, seconds: 20 };
  SPEEDS[civ].scout = 0.92;
  FIGHTERS[civ].scout = { health: 320, attack: 0, weapon: 'tool', armour: armour(0, 2), range: 0.5, sight: 9 };
}

/** Does this people ever train them? Units that the player has forbidden come in an age that never begins, see custom.ts. */
export const everTrains = (civ: Civ, kind: string): boolean => (TRAINING[civ][kind]?.age ?? 1) <= LAST_AGE[civ];
