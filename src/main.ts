import { chooseLanguage, t, translatePage } from './i18n';
import { COLOURS, countChanges, custom, writeCustom } from './custom'; // first: the rules have to be changed before anybody looks at them
import * as THREE from 'three';
import { AnimalViews, beastFigure, isBeast } from './animals';
import { type Tree, FREE, SUMMERY, birdHomes, CLIMB, isMined, fennecHomes, meerkatHomes, petHomes, savannaHomes, wildHomes, type PetKind } from './petLife';
import { Villagers } from './villagers';
import { Workshop, type Deed as Work, type Maker } from './workshop';
import { gearOf, kneelsFor } from './gear';
import { Beams, type Beam } from './beams';
import { SeaMines } from './seamines';
import { Chains } from './chains';
import { Glow, type Lamp } from './glow';
import { tellStory } from './ending';
import { EagleViews } from './eagles';
import { agesOf, isStocked, ERA_KEYS, firstAge, readEra, USUAL_START, type Era } from './era';
import { isLonglegged, Oasis } from './oasis';
import { SeaLife } from './seaLife';
import { animalFigure } from './animalFigure';
import { petFigure, PetViews } from './pets';
import { lampHour, litAt } from './dusk';
import { lookOf } from './looks';
import { windowLight, type Spot } from './windowLight';
import { WIND } from './wind';
import { PIECES } from './own/sculptor';
import { PathGrid } from './sim/paths';
import { gatherings, Town } from './townLife';
import { lightWindows, loadManifest, type Manifest } from './assets';
import { BuildingViews, LINE_LIMIT, WALL_TOP } from './buildings';
import { Effects, FLARE, stillFlames } from './effects';
import { FogView, lieBeyond, shade, UNKNOWN, withoutFog } from './fog';
import { edge, rememberEdge } from './oldMap';
import { bedHeight, groundHeight, hitGround, layDown, WATER_LEVEL } from './ground';
import { TECHS } from './techs';
import { cursorOf, signFor, type Sign } from './pointer';
import { rememberedOptions, rememberOptions } from './options';
import { isWoman } from './women';
import { heroVoice, speakerOf, voiceOf, voicesOf, type Occasion } from './speech';
import { shareOf } from './hearth';
import { BANNERS, keepBanner, readBanner, writeBanner } from './banner';
import { bannerOf, bannerTexture, pictureOfBanner, raise, raiseOwn } from './bannerCloth';
import { lordsOf, Standards, type Lord, type Soldier } from './standards';
import { musterOf } from './roster';
import { changeSpeed, Groups, nextIdle } from './groups';
import { adornVillage, creativeName, isPet, itemsOf, ornamentSpot, PAGES, shapeOfPlant, unitsOf, type Page } from './creative';
import { amount, type Ground, ageName, carried, drinkOf, priceOf, CASTLE, CIV_NAMES, heroName, Hud, type Order, type Practice, type PracticeAction } from './hud';
import { crewFor, Favourites, SLOTS } from './favourites';
import { Wheel, type Wheeled } from './wheel';
import { stretchOf } from './stretch';
import { Debris } from './debris';
import { type Asked, countAll, GoalCard, Goals } from './goals';
import { RANKS, rankOf, type SavedWishes, type Wish, Wishes } from './wishes';
import { LEVELS as QUALITIES, Quality, rememberedQuality, rememberQuality, type Wanted } from './quality';
import { hand, isTouch, listen } from './touch';
import { KeyBoard } from './keys';
import { canForm, depthOf, FORMS, places, type Place as Post, SHAPES as FORMATIONS, sheltered, type Shape } from './sim/forms';
import { LessonCard, Lessons, rememberedLessons, rememberLessons, type Course, type Doings } from './lessons';
import { Tracks } from './tracks';
import { OrnamentViews } from './ornaments';
import { brush, showPaving } from './paving';
import { Railway } from './railway';
import { longOf } from './sim/rails';
import { START, CIVS, contentOf, DECORATION, facing, ICE_FIELD, inWinter, MAP_SIZE, OLD_WOODS, ROCKS, snapToGrid, startUnits, terrainFor, VILLAGES, villagePlacements, SEA, WATER } from './layout';
import { inWords, Menu } from './menu';
import { TASKS, taskNow, taskState } from './tasks';
import { drawStars, missionOf, nameOf, nextOf, placeOf, rememberStars, rememberWon, starsFor, type Place } from './campaign';
import { Saves } from './saves';
import { browserVault, stayHere } from './vault';
import { carryOver } from './carry';
import { fileName, LARGEST_FILE, readBackup, resultOf, takeIn, writeBackup, type Shelf } from './backup';
import { Alarms, frameOf, Minimap, type Dot } from './minimap';
import { groupRoutes } from './routes';
import { formation, lineHeading, RING_FROM, turnTowards, wagonRing, type Point } from './movement';
import { seededRandom } from './random';
import { wildOf, pondIn, randomPlan, readPlan, writePlan, type Plan } from './plan';
import { Drawing, hand as handOver } from './drawing';
import { Templates } from './templates';
import { OwnMaps } from './ownMaps';
import { loadEngine } from './script/engine';
import { ScriptHost, type Knob, type SavedScript } from './script/host';
import { ScriptShop } from './script/shop';
import { OwnScripts, type OwnScript } from './script/store';
import { hasScript, packScript, unpackScript } from './script/pack';
import { KNOB_KEYS, MissionCard } from './script/missionCard';
import { Recorder } from './script/record';
import { Speech } from './script/speech';
import { subjectOf, takePortraits, takeShots, type Shot, type Subject } from './portraits';
import { RtsCamera } from './rtsCamera';
import { inRect, normaliseRect, pick, sameKind } from './selection';
import { APPLE, SURVEY, GRID, SOUP, ALL_CIVS, hullOf, SEARCHLIGHT, everTrains, isAir, isAircraft, isOffGround, teaches, RAIL, secondsIn, BARRIERS, HOSTS, canStandAskew, isMovable, isFortress, TURN_STEPS, turnedBy, isWolf, DRUID, SPY, BURST, BREWERY, isGate, isTower, PERIODS, roomOf, type Age, MARKET, periodOf, WONDERS, WONDER_SECONDS, BROADSIDES, speciesOf, ELBOW, FIRESHIP, MINE, THROW, BARRAGE, heroKind, isHero, specialOf, type Special, HEEL, SINGLE, LAST_AGE, BLAST, isExplosive, BUILDINGS, FIGHTERS, FOUNDATION_ONLY, POPULATION_FREE, ON_WALL, fitsInside, FORTIFICATIONS, HAIL, LUNGE, healthOfType, HERO_REACH, HIGH, isBoat, isPeaceful, isWorker, takes, RESEARCH, SCALE, SWING_TICKS, TICKS_PER_SECOND, TRAINING, USELESS, WALKABLE, type BuildingType, type Civ, type Resource, type Source, type Stock } from './sim/rules';
import { Rainfall } from './rain';
import { Besieger, WAVES } from './sim/besieger';
import { Opponent, type Level } from './sim/opponent';
import { Defender } from './sim/defender';
import { play, sieging, storming, type Play } from './siege';
import { carriesTorch, damageOf, healthOf, Sim, type Reason, type Refusal, type SavedSim, type SimBuilding, type SimEvent, type SimShot, type SimUnit, type Terrain } from './sim/sim';
import { buildCastle, castleFits, castleSpot, specials } from './practice';
import { isHost, keepAwake, Pair, ROOM, TROUBLES, VERSION } from './net/pair';
import { readRoom } from './net/relay';
import { askAddress, Guest, SIGNS, type Card as GuestCard, type Trouble } from './net/room';
import { birdsong, murmurOf, loudness, moodOf, marchOf, motorsOf, Sound, type Effect } from './sound';
import { Gale } from './gale';
import { SKY_PICTURES } from './skyPictures';
import { seek, type Find } from './seek';
import { Storm } from './storm';
import { UnitBatch, type Unit } from './unitBatch';
import { lengthOf, placesOf, SCENES, sceneOf, viewAt, type Cast } from './demo';
import { ballOf, PORTS, spreadOf } from './broadside';
import { BANDS, bandOf } from './fieldMusic';
import { hostOf, Stage } from './stage';
import { fountainsOf, type Fountain } from './sinking';
import { villageMusic } from './music';
import { chooseDaytime, chooseWeather, darkness, daytime, gales, hardAt, passTime, wetnessAt, isDark, isRainy, isWinter, LIGHT, lightAt, partOfDay, rememberDaytime, rememberSeason, rememberWeather, season, Snowfall, weather, DAYTIMES, type Daytime, type Season, type Weather } from './season';
import { HeroMarks, type Circle } from './heroes';
import { Reeds } from './reeds';
import { Lakes } from './lakes';
import { ShoalViews, fishFigure } from './shoals';
import { clock, dailyIn, dailyWins, rememberWin, streak, type Daily } from './daily';
import { FEAST, hop, launches, ROCKET } from './feast';
import { drawing, isDesert, isDry, isNumbered, isSavanna, mapSeed, mapSize, plan, rememberWater, waterMap, waterOf, type MapSize, type WaterMap } from './water';
import { allOf, rememberSides, sides, type Sides } from './sides';
import { Hounds } from './hounds';
import { Strays } from './strays';
import { TunnelViews } from './tunnels';
import { arrayed, BattleOrders, roleOf, widthFor, type Fighter } from './battleOrder';
import { OrderDesk } from './orderDesk';
import { StampDesk } from './stampDesk';
import { canStamp, layStamp, STAMP_LIMIT, stampOf, Stamps, turnStamp, type StampPart } from './stamps';
import { News, Sightings, techNews, type NewsKind } from './news';
import { earlier, firstNeeded, without, withNeeds } from './agenda';
import { TechTree, type Card } from './techtree';
import { Guide } from './guideView';
import { rulerOf, bondsOf, callTo, countOf, moodName, Players, TRIBUTE, type Call, type Deal, type Player } from './players';
import { TRADE } from './sim/pacts';
import { likeWalls, posternSpot, alignToWalls, gateSpot, wallCells } from './walls';
import { buildWorld, placeModel, PUDDLES, showBridge, TEAMS, type Scenery } from './world';

const params = new URLSearchParams(location.search);
const USUAL_NAMES = { ...CIV_NAMES };
Object.assign(CIV_NAMES, custom?.names);
/** The built game, not the one on the workbench. */
const PUBLIC = import.meta.env.PROD;
/** Original placeholders (local only), our own models, or the KayKit models. */
const LOOKS = ['own', 'cc0'];
const look = LOOKS.find((l) => l === params.get('look')) ?? LOOKS[0]!;
/** ?units=300 fills the map with marching units for the performance test. */
const stress = Number(params.get('units') ?? 0);
const element = (id: string) => document.getElementById(id)!;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = true; // buildings grow by being cut off at a height
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const OUTSIDE = LIGHT.outside;
scene.background = OUTSIDE;
const heaven = new THREE.HemisphereLight(LIGHT.sky, LIGHT.earth, LIGHT.skyLight);
scene.add(heaven);
const sun = new THREE.DirectionalLight(LIGHT.sun, LIGHT.sunLight);
sun.castShadow = true;
sun.shadow.normalBias = 0.03;
sun.shadow.camera.far = 90;
scene.add(sun, sun.target);
const SUN_OFFSET = LIGHT.from;

const view = new RtsCamera(MAP_SIZE / 2);
const batches: { civ: Civ; kind: string; batch: UnitBatch }[] = [];
const ring = new THREE.InstancedMesh(
  new THREE.RingGeometry(0.2, 0.235, 28).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: LIGHT.ring, transparent: true, opacity: 0.9, depthWrite: false }),
  1000,
);
ring.position.y = 0.02;
ring.frustumCulled = false;
scene.add(ring);
const slotMarks = new THREE.InstancedMesh(
  new THREE.ShapeGeometry(new THREE.Shape([[0, -0.3], [0.1, 0.12], [0, 0.07], [-0.1, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: LIGHT.ring, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }),
  1000,
);
slotMarks.position.y = 0.04;
slotMarks.frustumCulled = false;
slotMarks.count = 0;
scene.add(slotMarks);

const qualityAtFirst = rememberedQuality();
let wantedQuality = qualityAtFirst.wanted;
let quality: Quality | null = null;
/** The browser has the whole game, so that it also starts without internet. */
let isKept = false;
/** How finely everything is drawn from now on. */
function drawAt(level: number): void {
  const { pixels, shadows } = QUALITIES[level]!;
  renderer.setPixelRatio(Math.min(devicePixelRatio, pixels));
  sun.castShadow = shadows > 0;
  if (!shadows || sun.shadow.mapSize.x === shadows) return;
  sun.shadow.mapSize.set(shadows, shadows);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
}
function chooseQuality(wanted: Wanted, level = 0): void {
  wantedQuality = wanted;
  quality = wanted === 'auto' ? new Quality(level) : null;
  drawAt(wanted === 'fast' ? QUALITIES.length - 1 : level);
}
chooseQuality(qualityAtFirst.wanted, qualityAtFirst.level);
if (qualityAtFirst.settled) quality = null;
function watchQuality(seconds: number): void {
  if (!quality?.picture(seconds)) return;
  drawAt(quality.level);
  rememberQuality(quality.settled ? 'settled' : quality.level);
}

function resize(): void {
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

const sound = new Sound();
const heard = new THREE.Vector3();
/** An effect at a place on the map. */
function soundAt(effect: Effect, x: number, z: number, delay = 0): void {
  if (!sees(x, z)) return;
  heard.set(x, 0, z).applyMatrix4(view.camera.matrixWorldInverse);
  sound.play(effect, loudness(heard.x, heard.y, view.viewHeight), delay);
}
/** One of the selected people answers. */
function answer(occasion: Occasion): void {
  for (const u of selectedUnits()) {
    const who = commands(u.civ) ? speakerOf(u.civ, u.kind, u.id, isBoat(u.kind)) : null;
    if (!who) continue;
    const citizen = u.kind === 'citizen';
    const hero = occasion === 'attack' && heroVoice(u.civ, u.kind);
    if (hero) return sound.speak(u.civ, hero, 'cry');
    return sound.speak(voiceOf(u.civ, u.kind, u.id), who, occasion === 'attack' && citizen ? 'work' : occasion === 'work' && !citizen ? 'attack' : occasion);
  }
}
const effects = new Effects(scene, view.camera);
const debris = new Debris(scene);
const tracks = isWinter || isDry ? new Tracks(scene, isWinter ? 'snow' : 'sand') : null;
const heroMarks = new HeroMarks(scene);
const lakes = new Lakes(scene, SUN_OFFSET);
const reeds = new Reeds(scene);
const snowfall = isWinter ? new Snowfall(scene) : null;
const rainfall = isRainy ? new Rainfall(scene) : null;
const gale = gales ? new Gale(scene, gales) : null;
/** Short red ring around what was just attacked. */
const mark = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, depthWrite: false }));
mark.position.y = 0.05;
mark.visible = false;
let marked = { target: 0, size: 0, left: 0 };
scene.add(mark);

/** How big a unit is on the screen: selection ring, height of the health bar, distance to its neighbours. */
const SHAPES: Record<string, { ring: number; bar: number; gap: number }> = {
  hero_poland: { ring: 1.9, bar: 1.35, gap: 0.8 }, hero_sweden: { ring: 1.9, bar: 1.35, gap: 0.8 }, marshal: { ring: 1.9, bar: 1.35, gap: 0.8 }, general: { ring: 1.9, bar: 1.35, gap: 0.8 }, vasa: { ring: 6.9, bar: 3.3, gap: 3.4 },
  hero_hussites: { ring: 1.25, bar: 0.98, gap: 0.6 }, wallace: { ring: 1.25, bar: 0.98, gap: 0.6 }, tell: { ring: 1.25, bar: 0.98, gap: 0.6 }, bubenberg: { ring: 1.25, bar: 0.98, gap: 0.6 }, royaume: { ring: 1.25, bar: 0.98, gap: 0.6 }, wagon: { ring: 3.6, bar: 1.15, gap: 1.6 }, ambulance: { ring: 3.6, bar: 1.3, gap: 1.6 },
  hero_ottomans: { ring: 1.25, bar: 0.98, gap: 0.6 }, horsearcher: { ring: 1.7, bar: 1.1, gap: 0.75 }, dragoon: { ring: 1.7, bar: 1.15, gap: 0.75 },
  hero_scots: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_picts: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_irish: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_habsburg: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_vikings: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_saxons: { ring: 1.25, bar: 0.98, gap: 0.6 },
  hero_england: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_swiss: { ring: 1.25, bar: 0.98, gap: 0.6 }, hero_france: { ring: 1.9, bar: 1.35, gap: 0.8 },
  cavalry: { ring: 1.7, bar: 1.1, gap: 0.75 }, cavalier: { ring: 1.7, bar: 1.1, gap: 0.75 }, cannon: { ring: 2.4, bar: 0.86, gap: 1.1 }, maxim: { ring: 2.2, bar: 0.8, gap: 1.05 }, quickgun: { ring: 2.5, bar: 0.9, gap: 1.15 }, horsegun: { ring: 3, bar: 1.05, gap: 1.25 }, organ_gun: { ring: 2.2, bar: 0.86, gap: 1.05 }, cyclist: { ring: 1.6, bar: 0.8, gap: 0.72 }, searchlight: { ring: 2.3, bar: 0.9, gap: 1 }, howitzer: { ring: 2.7, bar: 1, gap: 1.2 }, skygun: { ring: 2.5, bar: 1.1, gap: 1.15 }, armoured_car: { ring: 2.9, bar: 1.25, gap: 1.5 }, cruiser: { ring: 7.2, bar: 2.6, gap: 3.6 }, submarine: { ring: 5, bar: 1.7, gap: 2.4 }, torpedo_boat: { ring: 5.4, bar: 1.9, gap: 2.4 }, minelayer: { ring: 5.8, bar: 2.4, gap: 2.9 }, balloon: { ring: 3.6, bar: 4.5, gap: 2.2 }, monoplane: { ring: 4, bar: 1.1, gap: 2.8 }, airship: { ring: 6.4, bar: 2, gap: 4.5 }, mortar: { ring: 2.4, bar: 0.86, gap: 1.1 }, fishing_boat: { ring: 2.9, bar: 1.1, gap: 1.4 }, transport: { ring: 4.6, bar: 2, gap: 2.4 }, warship: { ring: 5.6, bar: 2.4, gap: 2.8 }, carrack: { ring: 6, bar: 2.7, gap: 3 }, galley: { ring: 5.4, bar: 1.5, gap: 2.1 }, fireship: { ring: 4.2, bar: 1.7, gap: 2.2 }, liner: { ring: 6.8, bar: 3.2, gap: 3.4 }, hussar: { ring: 1.7, bar: 1.15, gap: 0.75 }, fieldgun: { ring: 2.4, bar: 0.86, gap: 1.1 },
  ram: { ring: 2.9, bar: 1, gap: 1.3 }, catapult: { ring: 2.6, bar: 1.05, gap: 1.2 }, trebuchet: { ring: 3, bar: 1.5, gap: 1.4 }, ballista: { ring: 2.6, bar: 0.86, gap: 1.2 }, siege_tower: { ring: 2.6, bar: 1.85, gap: 1.3 },
};
/** Middle and size of the pictures of siege engines. */
const PICTURES: Record<string, [height: number, radius: number]> = { hero_england: [0.42, 0.4], hero_vikings: [0.42, 0.42], hero_habsburg: [0.44, 0.42], footknight: [0.46, 0.44], hero_saxons: [0.42, 0.4], hero_picts: [0.42, 0.4], hero_irish: [0.42, 0.4], hero_scots: [0.42, 0.4], wallace: [0.46, 0.44], tell: [0.42, 0.4], bubenberg: [0.46, 0.44], royaume: [0.4, 0.4], hero_ottomans: [0.44, 0.42], hero_hussites: [0.44, 0.42], hero_poland: [0.56, 0.56], hero_sweden: [0.56, 0.56], marshal: [0.56, 0.56], general: [0.56, 0.56], vasa: [1.65, 2.15], wagon: [0.42, 0.78], hero_swiss: [0.46, 0.44], pikeman: [0.5, 0.48], guard: [0.42, 0.4], hero_france: [0.56, 0.56], cannon: [0.33, 0.5], fishing_boat: [0.42, 0.68], transport: [0.9, 1.25], warship: [1.1, 1.5], carrack: [1.3, 1.75], galley: [1.05, 1.85], liner: [1.6, 2.1], line: [0.44, 0.42], rifleman: [0.44, 0.42], maxim: [0.28, 0.46], quickgun: [0.34, 0.54], armoured_car: [0.42, 0.74], skygun: [0.42, 0.58], howitzer: [0.38, 0.6], searchlight: [0.34, 0.52], cyclist: [0.36, 0.42], organ_gun: [0.3, 0.5], horsegun: [0.38, 0.75], ambulance: [0.46, 0.8], cruiser: [1.15, 1.9], torpedo_boat: [1.05, 1.4], submarine: [0.85, 1.35], minelayer: [1.05, 1.5], balloon: [2.15, 2.35], monoplane: [0.45, 1.25], airship: [1.1, 2.5], fusilier: [0.44, 0.42], fieldgun: [0.33, 0.5], fireship: [0.75, 1.1], ram: [0.4, 0.62], catapult: [0.42, 0.56], trebuchet: [0.62, 0.8], ballista: [0.32, 0.5], siege_tower: [0.72, 0.82] };
const shapeOf = (kind: string, civ: string) => SHAPES[kind === 'hero' ? `hero_${civ}` : kind] ?? { ring: 1, bar: 0.82, gap: 0.5 };

const allUnits = (): Unit[] => batches.flatMap((b) => b.batch.units);
const batchOf = (unit: { civ: string; kind: string }) => batches.find((b) => b.civ === unit.civ && b.kind === unit.kind)!.batch;

/** Set in start(), once the look and with it the map are known. */
let sim: Sim;
let buildings: BuildingViews;
let hud: Hud;
let scenery: Scenery;
let animals: AnimalViews;
let pets: PetViews;
const hounds = new Hounds(scene);
let eagles: EagleViews;
/** Giraffes and camels, only in the desert. */
let oasis: Oasis | null = null;
/** Dolphins, a whale and seals, only in the sea. */
let seaLife: SeaLife | null = null;
/** Animals of the villages; in the creative mode they are in the simulation instead, to be saved. */
const villagePets = new Map<number | string, { kind: PetKind; x: number; z: number }>();
let shoals: ShoalViews;
/** Deposits that are still drawn. */
const standing = new Map<number, { key: string; x: number; z: number; source: Source }>();

/** The side whose stores and buildings the panel shows. In this test one player may command both sides. */
let active: Civ = ROOM && params.get('mode') !== 'creative' ? sides.rival : sides.own;
let chosenBuilding: number | null = null;
/** The chosen piece stands for the whole line it belongs to. */
let wholeLine = false;
let stretch = { key: '', line: [] as SimBuilding[] };
/** The line the chosen piece belongs to; of a house only itself. */
function chosenStretch(): SimBuilding[] {
  const from = sim.buildings.get(chosenBuilding ?? -1);
  const key = `${from?.id} ${sim.buildings.size} ${sim.time >> 3}`;
  if (stretch.key !== key) stretch = { key, line: from ? stretchOf(from, sim.buildings.values()) : [] };
  return stretch.line;
}
/** Also one that is only planned. */
const siteOf = (id: number | null | undefined) => sim.buildings.get(id ?? -1) ?? sim.plans.get(id ?? -1);
/** Against the computer the player has this side; without it he may command both, for testing. */
const HUMAN: Civ = ROOM && params.get('mode') !== 'creative' ? sides.rival : sides.own;
/** Everybody else. */
const OTHERS = CIVS.filter((civ) => civ !== HUMAN);
/** The one on the practice ground. */
const RIVAL: Civ = sides.rival;
/** The computer plays all the others, or nobody does. */
let rivals: Opponent[] = [];
/** The army in front of the walls, in a siege. */
const defender = (): Defender | null => (rivals[0] instanceof Defender ? rivals[0] : null);
const besieger = (): Besieger | null => (rivals[0] instanceof Besieger ? rivals[0] : null);
const rivalLevel = (): Level | 'off' => rivals[0]?.level ?? 'off';
/** Everything for nothing and both sides in one hand, to try out units and weapons. */
const practising = params.get('mode') === 'practice';
/** One village, no enemy, nothing costs anything: for building as one likes. */
const creating = params.get('mode') === 'creative';
const mission = stress || practising || creating ? null : placeOf(params.get('campaign'));
const era: Era = mission ? { year: missionOf(mission).year } : stress || practising || creating || params.has('daily') ? {} : readEra(location.search);
const ages = agesOf(era);
/** Two people play against each other, each in their own browser. */
const paired = (isHost || ROOM !== null) && !stress && !practising && !mission && play === 'battle' && !params.has('daily') && CIVS.length === 2;
/** The demonstration: scenes that run by themselves, one after the other. */
/** Where the paintings lie; the first message goes away with it. */
const loadingPictures = element('message').dataset.pictures ?? './app/';
const host = hostOf();
const showing = host || params.has('still') ? sceneOf(location.search) : null;
/** Somebody follows a link to a scene: it opens over the main menu. */
const wantedScene = showing === null ? sceneOf(location.search) : null;
/** In the creative mode the guest is the second one. */
const maker: Maker = ROOM ? 1 : 0;
let pair: Pair | null = null;
/** The other one has given up. */
let resigned = false;
/** Is there an opponent, a person or the computer? */
const contest = () => rivals.length > 0 || (paired && !creating);
let page: Practice['page'] = creating ? 'houses' : 'units';
/** Creative mode: the next click takes something away. */
let taking = false;
/** Quarter turns of the next ornament. */
let turned = 0;
let ornaments: OrnamentViews | null = null;
let railway: Railway | null = null;
/** What the next click puts on the practice ground, where it is not a building. */
let putting: string | null = null;
/** Whoever can be given orders: on the practice ground every people. */
const SIDES: readonly Civ[] = practising ? ALL_CIVS : CIVS;
let looks: Manifest;
const commands = (civ: string) => !contest() || civ === HUMAN;
/** The fog of war; without an opponent, and in tests with ?fog=off, everything is visible. */
const fog = new FogView(scene);
const sight = () => (contest() && params.get('fog') !== 'off' ? sim.sight[HUMAN] : null);
const sees = (x: number, z: number) => sight()?.sees(Math.round(x * SCALE), Math.round(z * SCALE)) ?? true;
const shown = (u: Unit) => commands(u.civ) || (sees(u.x, u.z) && !inAmbush(u.id));
const inAmbush = (id: number) => { const s = sim.units.get(id); return s !== undefined && sim.isUnseen(s); };
/** One corner is enough. */
const anywhere = (b: SimBuilding, test: (x: number, z: number) => boolean) =>
  [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([i, k]) => test(b.x + i! * b.halfX, b.z + k! * b.halfZ));
/** Of a covered pit of the enemy nobody knows, not even where the ground is known. */
const isSecret = (b: SimBuilding) => sim.isCoveredPit(b) && sim.hostile(HUMAN, b.owner);
const seesBuilding = (b: SimBuilding) => commands(b.owner) || !isSecret(b) && anywhere(b, (x, z) => sight()?.sees(x, z) ?? true);
const knowsBuilding = (b: SimBuilding) => commands(b.owner) || !isSecret(b) && anywhere(b, (x, z) => sight()?.knows(x, z) ?? true);

/** `from`: where a wall begins, while it is being drawn. */
let placing: { type: BuildingType; turns: number; from?: { x: number; z: number }; /** This building is only moved. */ moves?: number } | null = null;
const pointer = { x: innerWidth / 2, y: innerHeight / 2 };

/** Buildings stand at once, unless citizens are chosen to build them. */
const atOnce = () => practising || (creating && !builders().length);

/** The chosen citizens, or else the nearest ones; where people only lay the foundation, one is enough. */
function crewAt(at: { x: number; z: number }): number[] {
  const chosen = builders();
  return chosen.length ? chosen : crewFor([...sim.units.values()].filter((u) => u.owner === active && u.kind === 'citizen' && sim.sameShore(u, at)), at, FOUNDATION_ONLY[active] ? 1 : 2);
}

/** Docks need water, and a bridge is only built where one has fallen. */
const suits = (type: BuildingType) => ((type !== 'dock' && type !== 'lighthouse') || WATER.length > 0) && (type !== 'bridge' || sim.bridgeDown)
  && (type !== 'mill' || periodOf(active) === 'late' || WATER.some((c) => !isWinter || !ICE_FIELD.includes(c))); // the vikings know only water mills
/** Can this be put on the map at the moment? */
const isOffered = (item: string) => (item === CASTLE ? creating : creating && !(item in BUILDINGS[active]) ? pageOf(item) !== undefined
  : buildings.available(active).includes(item as BuildingType) && !USELESS[active].includes(item as BuildingType) && suits(item as BuildingType) && sim.knows(active, BUILDINGS[active][item as BuildingType]));
const pageOf = (item: string) => (Object.keys(PAGES) as Page[]).find((on) => itemsOnPage(on).includes(item));

const tunnels = new TunnelViews(scene);
const wheeled = (item: string): Wheeled => ({
  item, ...hud.looksOf(active, item, sim.age[active]), can: isOffered(item) && (atOnce() || !(item in BUILDINGS[active]) || sim.affordable(active, item as BuildingType)),
  price: item in BUILDINGS[active] && !sim.gifts && !creating ? priceOf(BUILDINGS[active][item as BuildingType].cost) : '',
});
const wheel = new Wheel(element('wheel'), {
  chosen: () => favourites.items.map(wheeled),
  all: () => (creating ? [...new Set((Object.keys(PAGES) as Page[]).flatMap(itemsOnPage))] : buildings.available(active).filter(isOffered)).map(wheeled),
  use: (item) => useFavourite(item),
  put: (item, place) => { const old = favourites.items[place]; if (old) favourites.remove(old); favourites.drop(item, place); },
  remove: (item) => favourites.remove(item),
});

function useFavourite(item: string, turns = 0): void {
  if (!isOffered(item)) return hud.say(t('Das geht hier oder in diesem Zeitalter nicht.'));
  if (!creating && !practising && !crewAt({ x: 0, z: 0 }).length) return hud.say(t('Kein Bürger da, der bauen könnte.'));
  taking = false;
  setAiming(false);
  putting = null;
  if (creating) {
    selectUnits([]);
    page = pageOf(item) ?? page;
    return put(item);
  }
  placing = { type: item as BuildingType, turns };
  sayTurning();
}

const canCopy = (building: SimBuilding | undefined) => building !== undefined && commands(building.owner) && building.type !== 'wonder' && isOffered(building.type);
/** The next click builds another one like the chosen building, turned the same way. */
const canMove = (building: SimBuilding | undefined) => building !== undefined && commands(building.owner) && building.owner === active && sim.canMove(building);
/** The chosen building goes along with the pointer, until it is set down. */
function moveChosen(): boolean {
  const building = chosenBuilding === null ? undefined : sim.buildings.get(chosenBuilding);
  if (!canMove(building)) return false;
  setAiming(false);
  [putting, taking] = [null, false];
  placing = { type: building!.type, turns: building!.turns, moves: building!.id };
  hud.say(t('Klicke auf den neuen Platz. R dreht, Umschalt+R dreht fein, Esc bricht ab.'), 4000);
  return true;
}

function copyChosen(): void {
  const building = chosenBuilding === null ? undefined : sim.buildings.get(chosenBuilding);
  if (building && canCopy(building)) {
    useFavourite(building.type, building.turns);
    if (placing) placing.turns = building.turns;
    return;
  }
  if ((practising || creating) && cloneChosen()) return;
  hud.say(building ? t('Das lässt sich nicht kopieren.') : practising || creating ? t('Wähle zuerst, was Du kopieren willst.') : t('Wähle zuerst das Gebäude, das Du kopieren willst.'));
}

/** Instead of a kind: the next click puts all `clones` there. */
const CLONES = 'clones';
/** Whom one copies, and where each stands, seen from the middle of them all. */
let clones: { civ: Civ; kind: string; dx: number; dz: number; heading: number }[] = [];
function cloneChosen(): boolean {
  const all = selectedUnits().filter((u) => commands(u.civ) && (practising || !(isHero(u.kind) || SINGLE.includes(u.kind))));
  if (!all.length) return false;
  const middle = { x: all.reduce((sum, u) => sum + u.x, 0) / all.length, z: all.reduce((sum, u) => sum + u.z, 0) / all.length };
  clones = all.map((u) => ({ civ: u.civ as Civ, kind: u.kind, dx: u.x - middle.x, dz: u.z - middle.z, heading: u.heading }));
  setAiming(false);
  [placing, taking] = [null, false];
  if (creating) page = 'people';
  putting = CLONES;
  hud.say(t('Klicke auf die Karte: Dort stehen dann die Kopien. Rechtsklick bricht ab.'), 4000);
  return true;
}
/** Puts the copies there, as far as there is room. */
function putClones(ground: Point): void {
  const free = clones.map((c) => ({ ...c, x: ground.x + c.dx, z: ground.z + c.dz })).filter((c) => sim.carries(c.kind, ...steps(c)));
  if (!free.length) return hud.refused('space');
  const had = new Set(sim.units.keys());
  if (creating) for (const kind of new Set(free.map((c) => c.kind))) deed({ do: 'people', kind, spots: free.filter((c) => c.kind === kind).map((c) => steps(c)) });
  else for (const { civ, kind, heading, ...at } of free) spawn(civ, kind, at, heading);
  soundAt('trained', ground.x, ground.z);
  donePutting(had);
}
/** One click puts something there, and that is it: whoever is new is chosen. */
function donePutting(had: Set<number>): void {
  putting = null;
  placed = [...sim.units.keys()].filter((id) => !had.has(id));
}

/** Instead of a kind: the next frame is saved as a stamp, or the next click builds one. */
const [FRAME, STAMP] = ['frame', 'stamp'];
let stamp: StampPart[] = [];
function hold(what: string): void {
  setAiming(false);
  [placing, taking] = [null, false];
  turned = 0;
  // there a click would plant or adorn
  if (creating && ['nature', 'animals', 'ornaments'].includes(page)) page = 'walls';
  putting = what;
}
function takeStamp(parts: StampPart[]): void {
  hold(STAMP);
  stamp = parts;
  hud.say(hand.on ? t('Tippe auf den Platz für den Stempel.') : t('Klicke auf den Platz für den Stempel. R dreht, Umschalt+Klick setzt mehrere, Esc bricht ab.'), 5000);
}
/** All of the own that stands in this frame, or is planned there. */
function frameStamp(x0: number, y0: number, x1: number, y1: number): void {
  const r = normaliseRect(x0, y0, x1, y1);
  if (r.right - r.left < 8 && r.bottom - r.top < 8) return hud.say(t('Ziehe einen Rahmen um das, was Du speichern willst.'), 4000);
  putting = null;
  const inside = [...sim.buildings.values(), ...sim.plans.values()].filter((b) => {
    if (b.owner !== active || !canStamp(b.type)) return false;
    projected.set(b.x / SCALE, groundHeight(b.x / SCALE, b.z / SCALE) + 0.3, b.z / SCALE).project(view.camera);
    return inRect(r, ((projected.x + 1) / 2) * innerWidth, ((1 - projected.y) / 2) * innerHeight);
  });
  const parts = stampOf(inside);
  if (!parts) { hud.say(t('Hier steht nichts von Dir, was sich speichern lässt.'), 4000); return stampDesk.toggle(true); }
  const name = stamps.add(parts);
  if (!name) return hud.say(t('Dafür ist kein Platz mehr. Lösche zuerst einen Stempel.'), 4000);
  hud.say(inside.length > STAMP_LIMIT ? t`Mehr als ${STAMP_LIMIT} Bauten gehen nicht auf einen Stempel. Der Rest fehlt darauf.` : t('Gespeichert. Gib dem Stempel einen Namen.'), 4000);
  stampDesk.showNew(name);
}
/** The stamp at the pointer, piece by piece; the walls keep in step with those that stand already. */
function stampAtPointer(): { building: BuildingType; x: number; z: number; turns: number; how: 'fits' | 'waits' | 'blocked' }[] {
  const ground = groundAt(pointer.x, pointer.y);
  if (!ground) return [];
  const parts = turnStamp(stamp, turned);
  const held = parts.find((p) => p.x === 0 && p.z === 0)!;
  const own = [...buildings.drawn(), ...sim.plans.values()].filter((b) => b.owner === active);
  const at = FORTIFICATIONS.includes(held.type) ? alignToWalls(ground, likeWalls(own, held.type)) : { x: snapToGrid(ground.x), z: snapToGrid(ground.z) };
  const pieces = layStamp(parts, at).filter((p) => isOffered(p.building));
  const left = { ...sim.stock[active] };
  const dug = new Set<string>();
  return pieces.map((p) => {
    const { building, x, z, turns } = p;
    // below a drawbridge there is only its moat, which comes with it
    const fits = building === 'drawbridge' ? [-1, 1].every((side) => dug.has(turns % 2 ? `${x + side * GRID}|${z}` : `${x}|${z + side * GRID}`)) : canBuildAt(building, x, z, turns);
    if (fits && building === 'moat') dug.add(`${x}|${z}`);
    if (!fits) return { ...p, how: 'blocked' as const };
    const cost = Object.entries(BUILDINGS[active][building].cost) as [Resource, number][];
    const pays = atOnce() || sim.gifts || cost.every(([r, n]) => left[r] >= n);
    if (pays) for (const [r, n] of cost) left[r] -= n;
    return { ...p, how: pays ? 'fits' as const : 'waits' as const };
  });
}
function putStamp(more: boolean): void {
  const all = stampAtPointer();
  const pieces = all.filter((p) => p.how !== 'blocked').map(({ building, x, z, turns }) => ({ building, x, z, turns }));
  const [first] = pieces;
  if (!first) return all.length ? hud.refused('space') : hud.say(t('Davon kann Dein Volk noch nichts bauen.'), 4000);
  if (creating && atOnce()) for (const p of pieces) deed({ do: 'build', building: p.building, cells: [[p.x, p.z]], turns: p.turns });
  else if (atOnce()) for (const p of pieces) { if (sim.canPlace(active, p.building, p.x, p.z, p.turns)) sim.put(active, p.building, p.x, p.z, p.turns); }
  else {
    const units = crewAt(first);
    if (!units.length) return hud.say(t('Dafür braucht es einen Bürger.'), 4000);
    sim.issue({ type: 'stamp', owner: active, units, pieces });
  }
  soundAt('place', first.x / SCALE, first.z / SCALE);
  if (!more) putting = null;
  const missing = layStamp(stamp, { x: 0, z: 0 }).length - all.length;
  const blocked = all.length - pieces.length;
  const news = [blocked ? t`Kein Platz für ${counted(blocked)}.` : '', missing ? t`Dein Volk kann ${counted(missing)} davon noch nicht bauen.` : '', all.some((p) => p.how === 'waits') ? PLANNED : ''].filter(Boolean).join(' ');
  if (news) hud.say(news, 5000);
}

function favour(item: string, place?: number): void {
  if (place !== undefined) favourites.drop(item, place);
  else if (!favourites.add(item)) hud.say(favourites.items.includes(item) ? t('Das ist schon in der Favoritenleiste.') : t('Die Favoritenleiste ist voll. Rechtsklick nimmt etwas heraus.'));
}

/** Pages of the practice ground that show the people of every side. */
const isAbroad = (on: Practice['page']): boolean => on === 'heroes' || on === 'special';
/** The next click puts this on the map. */
function put(item: string): void {
  if (sought.trim() && practising) {
    const [civ, kind] = item.split('|') as [Civ, string];
    return void visitGround(civ, () => { [placing, putting] = kind in BUILDINGS[civ] ? [{ type: kind as BuildingType, turns: 0 }, null] : [null, kind]; });
  }
  if (page === 'weather') return chooseSky(item);
  if (item.startsWith('side:')) return void visitGround(item.slice(5) as Civ, () => { page = 'units'; placing = putting = null; });
  if (isAbroad(page)) {
    const [civ, kind] = item.split('|') as [Civ, string];
    return void visitGround(civ, () => { [placing, putting] = [null, kind]; });
  }
  if (item === CASTLE || !(creating ? ['houses', 'walls'].includes(page) : item in BUILDINGS[active])) [placing, putting] = [null, item];
  else [placing, putting] = [{ type: item as BuildingType, turns: 0 }, null];
}

const steps = (p: Point): [number, number] => [Math.round(p.x * SCALE), Math.round(p.z * SCALE)];

/** Simulation ids that already have a figure. */
const figures = new Set<number>();

function addFigure({ id, owner: civ, kind, x, z, struck }: SimUnit, heading: number): void {
  const unit: Unit = { id, civ, kind, x: x / SCALE, y: groundHeight(x / SCALE, z / SCALE), z: z / SCALE, heading, action: 'idle', time: 0, selected: false, struck, beat: 0, woman: isWoman(kind, id) };
  batchOf(unit).play(unit, 'idle');
  batchOf(unit).units.push(unit);
  figures.add(id);
}

function spawn(civ: Civ, kind: string, at: Point, heading: number): number {
  const unit = sim.addUnit(civ, kind, ...steps(at));
  if (isBoat(kind)) unit.bow = [Math.sin(heading), Math.cos(heading)];
  addFigure(unit, heading);
  return unit.id;
}

/** Round pictures of the heroes, and how high their faces are where it is not the usual. */
const faces = new Map<string, string>();
const FACES: Record<string, number> = { poland: 0.92, sweden: 0.92, france: 0.93 };

/** Where to look at a unit for its picture. */
function poseOf(civ: Civ, kind: string): { centre: THREE.Vector3; radius: number } {
  const [height, radius] = PICTURES[kind === 'hero' ? `hero_${civ}` : kind] ?? (shapeOf(kind, civ).ring > 1 ? [0.46, 0.44] : [0.35, 0.34]);
  return { centre: new THREE.Vector3(0, height, 0), radius };
}

/** Pictures of buildings and units, each unit alone in its batch for a moment. */
/** `only`: of this people. */
function portraits(only?: Civ): Map<string, string> {
  const shots: Shot[] = [...buildings.examples()].filter(([key]) => !only || key.startsWith(`${only}|`)).map(([key, model]) => {
    const [civ, type] = key.split('|') as [Civ, string];
    if (type !== 'trench') return { key, subject: subjectOf(model) };
    const ditch = buildings.ditch(civ);
    ditch.add(stillFlames([[-0.72, 0.1], [-0.35, -0.2], [0, 0.15], [0.38, -0.12], [0.74, 0.12]]));
    return { key, subject: subjectOf(ditch) };
  });
  const close: Shot[] = [];
  for (const { civ, kind, batch } of batches) {
    if (only && civ !== only) continue;
    const pose = (heading: number, woman = false) => () => {
      batch.units.push({ id: 0, civ, kind, x: 0, y: 0, z: 0, heading, action: 'idle', time: 0, selected: false, struck: 0, beat: 0, woman });
      batch.update(0, 4, () => true);
      batch.units.length = 0;
    };
    const subject: Subject = { object: batch.group, ...poseOf(civ, kind) };
    shots.push({ key: `${civ}|${kind}`, subject, pose: pose(0.3) });
    if (kind === 'citizen') shots.push({ key: `${civ}|woman`, subject, pose: pose(0.3, true) });
    // head and shoulders, looking at us
    if (isHero(kind)) close.push({ key: `${civ}|${kind}`, pose: pose(Math.PI / 4), subject: { object: batch.group, centre: new THREE.Vector3(0, kind === 'marshal' || kind === 'general' ? 0.92 : FACES[civ] ?? 0.64, 0), radius: 0.17 } });
  }
  for (const [key, picture] of takeShots(renderer, close, [160, 160])) faces.set(key, picture);
  return takeShots(renderer, shots);
}

/** The village has laid in stores; the army lives on what it brought along. */
function prepareSiege(): void {
  if (storming) {
    Object.assign(sim.stock[HUMAN], { food: 2500, wood: 2500, gold: 2500, stone: 500 });
    Object.assign(sim.stock[RIVAL], { food: 1500, wood: 1500, gold: 1500, stone: 600 });
    return;
  }
  Object.assign(sim.stock[HUMAN], { food: 1300, wood: 1200, gold: 900, stone: 600 });
  Object.assign(sim.stock[RIVAL], { food: 0, wood: 0, gold: 0, stone: 0 });
}

let untilSiege = 0;
let sooner = Infinity;
const clockOf = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
/** How long until the relief army comes. */
function updateStorm(): void {
  const town = defender();
  if (!town) return;
  const left = town.left(sim.time);
  for (const { x, z, count, first } of town.takeNews()) {
    flares.push({ x: x / SCALE, z: z / SCALE, age: 0, civ: RIVAL });
    hud.say(first ? t`Das Entsatzheer ist da: ${count} Soldaten marschieren auf Dein Lager zu. Der Ring auf der Minikarte zeigt, woher.` : t`Noch ${count} Soldaten kommen der Stadt zu Hilfe, von der anderen Seite.`, 7000);
    sound.play('refused');
  }
  if (!town.isRelieved) for (const minutes of [5, 1]) if (left <= minutes * 60 && sooner > minutes * 60 && sooner !== Infinity) hud.say(minutes === 1 ? t('Noch eine Minute, bis der Entsatz da ist!') : t`Noch ${minutes} Minuten, bis der Entsatz da ist.`, 5000);
  sooner = left;
  const box = element('siege');
  box.hidden = decided;
  box.querySelector('b')!.textContent = t('Sturm');
  box.querySelector('span')!.textContent = t`Zerstöre das Stadtzentrum · ${town.isRelieved ? t('weitere Hilfe') : t('Entsatz')} in ${clockOf(left)}`;
  box.querySelector('button')!.hidden = true;
}
/** Everybody hears of a finished wonder, and of the time it has to stand. */
function tellWonder(owner: Civ, { x, z }: { x: number; z: number }): boolean {
  if (!contest()) return false;
  const until = !sim.wonderWins ? '' : t` Steht es noch ${WONDER_SECONDS / 60} Minuten, ${owner === HUMAN ? t('hast Du gewonnen') : t('gewinnt dieses Volk. Reiss es nieder')}!`;
  hud.say(`${owner === HUMAN ? t('Dein Wunder ist fertig') : t`${CIV_NAMES[owner]} hat ein Wunder vollendet`}: ${WONDERS[owner].name}.${until}`, 8000);
  sound.play('bell');
  if (sim.wonderWins) flares.push({ x: x / SCALE, z: z / SCALE, age: 0, civ: owner });
  return true;
}
/** The clock of the wonder that is nearest to a victory. */
function updateWonder(): void {
  if (!sim.wonderWins) return;
  const next = CIVS.map((civ) => ({ civ, left: sim.wonderLeft(civ) })).filter((w): w is { civ: Civ; left: number } => w.left !== null).sort((a, b) => a.left - b.left)[0];
  const box = element('siege');
  box.hidden = decided || !next;
  if (!next) return;
  box.querySelector('b')!.textContent = WONDERS[next.civ].name;
  box.querySelector('span')!.textContent = t`${next.civ === HUMAN ? t('Du gewinnst') : t`${CIV_NAMES[next.civ]} gewinnt`} in ${clockOf(Math.ceil(next.left / TICKS_PER_SECOND))}`;
  box.querySelector('button')!.hidden = true;
}
/** Which wave, how many are still there, and when the next one comes. */
function updateSiege(dt: number): void {
  updateStorm();
  updateWonder();
  const siege = besieger();
  if (!siege) return;
  for (const { type, wave } of siege.takeNews()) {
    if (type === 'wave') {
      hud.say(wave === WAVES ? t('Die letzte Welle kommt!') : t`Welle ${wave} rückt an!`, 5000);
      sound.play('refused');
    } else if (wave < WAVES) {
      hud.say(t`Welle ${wave} ist abgewehrt. Vorräte sind eingetroffen.`, 5000);
      sound.play('done');
    }
  }
  if ((untilSiege -= dt) > 0) return;
  untilSiege = 0.25;
  const box = element('siege');
  box.hidden = decided;
  const left = siege.attacking(sim);
  const clock = clockOf(Math.max(0, Math.ceil((siege.next - sim.time) / TICKS_PER_SECOND)));
  box.querySelector('b')!.textContent = siege.wave ? t`Welle ${siege.wave} von ${WAVES}` : t('Belagerung');
  box.querySelector('span')!.textContent = [left ? t`${left} Angreifer` : '', siege.wave < WAVES ? t`${siege.wave ? t('nächste') : t('erste Welle')} in ${clock}` : ''].filter(Boolean).join(' · ');
  box.querySelector('button')!.hidden = siege.wave >= WAVES;
}

function spawnArmies(): void {
  for (const civ of creating || sieging ? [HUMAN] : CIVS) {
    for (const { kind, heading, ...place } of startUnits(civ, play === 'battle' ? firstAge(civ, ages.from) : 1)) {
      if (creating && kind !== 'citizen') continue;
      // the CC0 look has no cavalry
      if (!batches.some((b) => b.civ === civ && b.kind === kind)) continue;
      spawn(civ, kind, place, heading);
      // both came prepared
      if (storming && kind !== 'citizen') for (let row = 1; row <= (civ === RIVAL && rivalLevel() !== 'easy' ? 3 : 1); row++) spawn(civ, kind, { x: place.x - Math.sin(heading) * 0.6 * row, z: place.z }, heading);
    }
  }
}

/** Whoever comes along for this battle stands between the village and the gate, in a siege inside the ring of walls. */
function bringHelp(help: Record<string, number>): void {
  const kinds = Object.entries(help).flatMap(([kind, n]) => Array<string>(n).fill(kind));
  const { x, z } = VILLAGES[HUMAN];
  kinds.forEach((kind, i) => { if (batches.some((b) => b.civ === HUMAN && b.kind === kind)) spawn(HUMAN, kind, { x: x + facing(HUMAN) * ((sieging ? 4 : 8) + Math.floor(i / 5) * 0.7), z: z + (i % 5) * 0.7 - 1.4 }, (facing(HUMAN) * Math.PI) / 2); });
}

const random = seededRandom(3);
function randomPoint(): Point {
  return { x: (random() - 0.5) * 24, z: (random() - 0.5) * 16 };
}
function spawnStress(count: number): void {
  const onLand = batches.filter((b) => !isBoat(b.kind));
  for (let i = 0; i < count; i++) {
    const { civ, kind } = onLand[i % onLand.length]!;
    spawn(civ, kind, randomPoint(), 0);
  }
}

/** Screen position (pixels) of a unit's middle. */
const projected = new THREE.Vector3();
function onScreen(unit: Unit): { x: number; y: number } {
  projected.set(unit.x, unit.y + 0.3, unit.z).project(view.camera);
  return { x: ((projected.x + 1) / 2) * innerWidth, y: ((1 - projected.y) / 2) * innerHeight };
}

const raycaster = new THREE.Raycaster();
function groundAt(x: number, y: number): Point | null {
  castPointer(x, y);
  return hitGround(raycaster.ray.origin, raycaster.ray.direction);
}

const selectedUnits = () => allUnits().filter((u) => u.selected);
const builders = () => selectedUnits().filter((u) => u.kind === 'citizen' && u.civ === active).map((u) => u.id);

/** Citizens and boats, who gather and bring home. */
const workers = () => selectedUnits().filter((u) => isWorker(u.kind) && u.civ === active).map((u) => u.id);

/** Own selected units that can fight. */
/** Have all selected soldiers put out their torches? */
const isDimmed = () => soldiers().every((u) => sim.units.get(u.id)?.dimmed);
const isAllScouts = () => selectedUnits().length > 0 && selectedUnits().every((u) => (u.kind === 'scout' || isAircraft(u.kind)) && commands(u.civ));
const isAllLayers = () => selectedUnits().length > 0 && selectedUnits().every((u) => u.kind === 'minelayer' && commands(u.civ));
const soldiers = () => selectedUnits().filter((u) => !isPeaceful(u.kind) && commands(u.civ));

function sendSelected(to: Point, how: { fight?: boolean; queue?: boolean; round?: boolean; together?: boolean } = {}): void {
  const chosen = selectedUnits().filter((u) => commands(u.civ));
  if (!chosen.length) return;
  sound.play('order');
  const cx = chosen.reduce((s, u) => s + u.x, 0) / chosen.length;
  const cz = chosen.reduce((s, u) => s + u.z, 0) / chosen.length;
  const wagons = chosen.filter((u) => u.kind === 'wagon');
  if (wagons.length >= RING_FROM) {
    const others = chosen.filter((u) => u.kind !== 'wagon');
    const ring = wagonRing(to, wagons, others.length, Math.atan2(to.x - cx, to.z - cz));
    wagons.forEach((unit, i) => { unit.facing = ring.wagons[i]!; });
    return sendTo([...wagons, ...others], [...ring.wagons, ...ring.others], how);
  }
  const shape = shapeNow(chosen);
  if (shape) return march(chosen, shape, to, { x: to.x - cx, z: to.z - cz }, how);
  if (battle.always && chosen.length > 2 && !chosen.some((u) => isBoat(u.kind)) && chosen.some((u) => !isPeaceful(u.kind))) {
    const { places: spots, heading } = inOrder(chosen, to, { x: to.x - cx, z: to.z - cz });
    chosen.forEach((unit, i) => { unit.facing = { ...spots[i]!, heading }; });
    return sendTo(chosen, spots, { ...how, together: true });
  }
  const spacing = Math.max(...chosen.map((u) => shapeOf(u.kind, u.civ).gap));
  sendTo(chosen, formation(to, chosen.length, spacing, Math.atan2(to.x - cx, to.z - cz)), how);
}

/** Who stands where when they line up. */
let battleStore: Storage | null = null;
try { battleStore = localStorage; } catch { /* forbidden: only for this visit */ }
const battle = new BattleOrders(battleStore);
const stamps = new Stamps(battleStore);
const counted = (n: number) => (n === 1 ? t('1 Bau') : t`${n} Bauten`);
/** What all of it costs this side, as far as it can build it. */
function stampPrice(parts: readonly StampPart[]): string {
  const sum: Partial<Record<Resource, number>> = {};
  for (const { type } of parts) for (const [r, n] of Object.entries(BUILDINGS[active][type].cost)) sum[r as Resource] = (sum[r as Resource] ?? 0) + n;
  return `${counted(parts.length)}${Object.entries(sum).map(([r, n]) => amount(r as Resource, n)).join('')}`;
}
const stampDesk = new StampDesk(stamps, { civ: () => active, price: stampPrice, frame: () => { hold(FRAME); hud.say(t('Ziehe einen Rahmen um das, was Du speichern willst.'), 5000); }, use: (parts) => takeStamp(parts), say: (text) => hud.say(text, 3500) });
element('stamps').addEventListener('click', () => { element('stamps').blur(); openStamps(); });
const orderDesk = new OrderDesk(battle, { arrange: () => arrangeHere(), say: (text) => hud.say(text, 3500) });

/** What they can do together; one alone makes no shape. */
const shapesFor = (chosen: Unit[]): Shape[] => FORMATIONS.filter((shape) => chosen.filter((u) => formable(u, shape)).length >= (shape === 'loose' ? 2 : FORMS[shape].friends + 1));
const formable = (u: Unit, shape: Shape) => canForm(u.civ as Civ, u.kind, shape);
/** The shape in which most of them stand together, if any. */
function shapeNow(chosen: Unit[]): Shape | null {
  const count = (shape: Shape) => chosen.filter((u) => sim.units.get(u.id)?.form?.shape === shape).length;
  const most = FORMATIONS.reduce((a, b) => (count(b) > count(a) ? b : a));
  return count(most) ? most : null;
}

/** Everybody to his place in the shape, looking `ahead`; who cannot stand in it walks behind, or inside the hedge. */
function march(chosen: Unit[], shape: Shape, centre: Point, ahead: Point, how: { fight?: boolean; queue?: boolean; round?: boolean } = {}, width?: number): void {
  const { men, others, spots, more } = arrange(chosen, shape, centre, ahead, width);
  for (const u of men) u.facing = undefined;
  form(men, shape, spots.map((p) => p.toward));
  sendTo([...men, ...others], [...spots, ...more], { ...how, together: true });
}
function arrange(chosen: Unit[], shape: Shape, centre: Point, ahead: Point, width?: number): { men: Unit[]; others: Unit[]; spots: Post[]; more: Point[] } {
  const men = chosen.filter((u) => formable(u, shape));
  const others = chosen.filter((u) => !men.includes(u));
  const isMounted = (u: Unit) => FIGHTERS[u.civ as Civ][u.kind]?.mounted === true;
  const spots = places(shape, men.map((u) => ({ x: u.x, z: u.z, mounted: isMounted(u), rank: isHero(u.kind) ? 1 : 0 })), centre, ahead, width);
  const heading = Math.atan2(ahead.x, ahead.z);
  const inside = shape === 'hedge' && others.every((u) => !isBoat(u.kind) && shapeOf(u.kind, u.civ).gap < 0.7) ? sheltered(men.length, others.length, centre) : [];
  const gap = others.length ? Math.max(...others.map((u) => shapeOf(u.kind, u.civ).gap)) : 0;
  const back = depthOf(shape, men.length, men.some(isMounted)) + 0.5 + gap * Math.sqrt(others.length) * 0.5;
  const behind = formation({ x: centre.x - Math.sin(heading) * back, z: centre.z - Math.cos(heading) * back }, others.length - inside.length, gap, heading);
  return { men, others, spots, more: [...inside, ...behind] };
}

function form(units: Unit[], shape: Shape | null, toward: [number, number][] = []): void {
  for (const owner of SIDES) {
    const own = units.flatMap((u, i) => (u.civ === owner ? [{ id: u.id, toward: toward[i] ?? [0, 1000] as [number, number] }] : []));
    if (own.length) sim.issue({ type: 'form', owner, units: own.map((u) => u.id), shape, toward: own.map((u) => u.toward) });
  }
}

/** Lines up where they stand, towards the nearest enemy in sight or as most of them look; the same shape again ends it. */
function formUp(shape: Shape | null): void {
  const chosen = soldiers().filter((u) => !isBoat(u.kind));
  if (!chosen.length) return;
  sound.play('order');
  if (!shape || shapeNow(chosen) === shape) return form(chosen, null);
  form(chosen.filter((u) => !formable(u, shape)), null);
  const centre = { x: chosen.reduce((s, u) => s + u.x, 0) / chosen.length, z: chosen.reduce((s, u) => s + u.z, 0) / chosen.length };
  const far = (u: Point) => Math.hypot(u.x - centre.x, u.z - centre.z);
  const foe = allUnits().filter((u) => u.action !== 'death' && shown(u) && sim.hostile(u.civ as Civ, chosen[0]!.civ as Civ) && far(u) < 14).sort((a, b) => far(a) - far(b))[0];
  const ahead = foe ? { x: foe.x - centre.x, z: foe.z - centre.z } : { x: chosen.reduce((s, u) => s + Math.sin(u.heading), 0), z: chosen.reduce((s, u) => s + Math.cos(u.heading), 0) };
  march(chosen, shape, centre, ahead, { fight: true });
}

function sendTo(chosen: Unit[], places: Point[], how: { fight?: boolean; queue?: boolean; round?: boolean; together?: boolean }): void {
  const slots = places.map(steps);
  for (const owner of SIDES) {
    const units = chosen.flatMap((u, i) => (u.civ === owner ? [{ id: u.id, target: slots[i]! }] : []));
    if (units.length) sim.issue({ type: 'move', owner, units: units.map((u) => u.id), targets: units.map((u) => u.target), ...how });
  }
}

/** Line that is being drawn with the right button, from the left to the right wing. */
let line: { x: number; y: number; left: Point; right: Point | null } | null = null;
const LINE_PIXELS = 14;
/** So far the mouse has to go until a right click becomes a push of the map. */
const PUSH_PIXELS = 6;

function fighter(u: Unit): Fighter {
  const rule = FIGHTERS[u.civ as Civ][u.kind];
  return { x: u.x, z: u.z, gap: shapeOf(u.kind, u.civ).gap, role: roleOf({ kind: u.kind, mounted: rule?.mounted === true, engine: TRAINING[u.civ as Civ][u.kind]?.building === 'siege_workshop', hero: isHero(u.kind), peaceful: isPeaceful(u.kind), range: rule?.range ?? 0, weapon: rule?.weapon ?? '' }) };
}

/** Their battle order with its middle at `to`, looking along `ahead`. */
function inOrder(chosen: Unit[], to: Point, ahead: Point): { places: Point[]; heading: number } {
  const men = chosen.map(fighter);
  const long = Math.hypot(ahead.x, ahead.z) || 1;
  const half = widthFor(men) / 2;
  const [dx, dz] = [(ahead.z / long) * half, (-ahead.x / long) * half];
  const [left, right] = [{ x: to.x + dx, z: to.z + dz }, { x: to.x - dx, z: to.z - dz }];
  return { places: arrayed(battle.now, men, left, right), heading: lineHeading(left, right) };
}

/** Where they are, looking to the enemy they see or else as most of them do. */
function arrangeHere(): void {
  const chosen = selectedUnits().filter((u) => commands(u.civ) && !isBoat(u.kind));
  if (!chosen.length) return hud.say(t('Wähle zuerst Truppen aus.'), 3000);
  const middle = { x: chosen.reduce((s, u) => s + u.x, 0) / chosen.length, z: chosen.reduce((s, u) => s + u.z, 0) / chosen.length };
  const foe = allUnits().filter((u) => sim.hostile(chosen[0]!.civ as Civ, u.civ as Civ) && shown(u) && Math.hypot(u.x - middle.x, u.z - middle.z) < 20)
    .sort((a, b) => Math.hypot(a.x - middle.x, a.z - middle.z) - Math.hypot(b.x - middle.x, b.z - middle.z))[0];
  const ahead = foe ? { x: foe.x - middle.x, z: foe.z - middle.z } : { x: chosen.reduce((s, u) => s + Math.sin(u.heading), 0), z: chosen.reduce((s, u) => s + Math.cos(u.heading), 0) };
  if (!ahead.x && !ahead.z) ahead.z = 1;
  sound.play('order');
  const { places: spots, heading } = inOrder(chosen, middle, ahead);
  chosen.forEach((unit, i) => { unit.facing = { ...spots[i]!, heading }; });
  sendTo(chosen, spots, {});
}

/** The selected troops and their places on the line, as the chosen battle order says. */
function lineOfTroops(left: Point, right: Point): { chosen: Unit[]; places: Point[] } {
  const chosen = selectedUnits().filter((u) => commands(u.civ) && !isBoat(u.kind));
  return { chosen, places: arrayed(battle.now, chosen.map(fighter), left, right) };
}

/** Its middle and where they look from there. */
function onLine(left: Point, right: Point): [Point, Point] {
  const heading = lineHeading(left, right);
  return [{ x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 }, { x: Math.sin(heading), z: Math.cos(heading) }];
}

function sendInLine(left: Point, right: Point, how: { fight: boolean; queue: boolean }): void {
  const { chosen, places } = lineOfTroops(left, right);
  const heading = lineHeading(left, right);
  sound.play('order');
  const shape = shapeNow(chosen);
  if (shape) return march(chosen, shape, ...onLine(left, right), how, Math.hypot(right.x - left.x, right.z - left.z));
  chosen.forEach((unit, i) => { unit.facing = { ...places[i]!, heading }; });
  sendTo(chosen, places, { ...how, together: true });
}

/** After every change of the selection. */
function selectionChanged(building: number | null): void {
  const units = selectedUnits();
  chosenBuilding = units.length ? null : building;
  wholeLine = false;
  const owner = (units.find((u) => u.kind === 'citizen') ?? units[0])?.civ ?? siteOf(chosenBuilding)?.owner;
  if (owner && commands(owner)) active = owner as Civ;
  if (!builders().length && !atOnce()) placing = null;
  if (units.length || chosenBuilding !== null) [placing, putting, placed] = [null, null, []];
  if (units.length) answer('select');
  if (!soldiers().length) shaping = false;
  if (!soldiers().length || (aiming === 'special' && !chosenHero())) setAiming(false);
}

/** The next click on the map or the small map is the goal of an attack-move. */
let aiming: 'fight' | 'patrol' | 'special' | `flag:${string}` | false = false;
/** The kind of troops whose flag is being set. */
const flagging = () => (aiming && aiming.startsWith('flag:') ? aiming.slice(5) : null);
function setAiming(on: typeof aiming): void {
  aiming = on;
  element('minimap').classList.toggle('aiming', on !== false);
  renderer.domElement.classList.toggle('aiming', on !== false);
}

/** The selected hero of the active side. */
function chosenHero(): SimUnit | undefined {
  const unit = selectedUnits().find((u) => isHero(u.kind) && u.civ === active && commands(u.civ));
  return unit && sim.units.get(unit.id);
}
/** Special actions that need a place: how far away and how wide. */
const AIMED: Partial<Record<Special, { range: number; radius: number }>> = { hail: HAIL, lunge: LUNGE, barrage: BARRAGE, survey: SURVEY, apple: { range: APPLE.range, radius: APPLE.near } };
const aimOf = (hero: SimUnit) => AIMED[specialOf(hero.owner, hero.kind)];
const restOf = (hero: SimUnit) => Math.max(0, Math.ceil(((hero.rested ?? 0) - sim.time) / TICKS_PER_SECOND));

function refuse(reason: Refusal): void {
  hud.refused(reason);
  sound.play('refused');
}

function doSpecial(at: Point): void {
  const hero = chosenHero();
  if (!hero) return setAiming(false);
  const [x, z] = steps(at);
  // too far: he may try again at once
  const special = specialOf(hero.owner, hero.kind);
  const goal = special === 'apple' ? sim.appleGoal(hero, x, z) : null;
  const trouble = special === 'lunge' ? sim.lungeHint(hero, x, z) : typeof goal === 'string' ? goal : aimOf(hero) && Math.hypot(x - hero.x, z - hero.z) > aimOf(hero)!.range * SCALE ? 'far' : null;
  if (trouble) return refuse(trouble);
  sim.issue({ type: 'special', owner: hero.owner, hero: hero.id, x, z });
  setAiming(false);
}

function aimAt(to: Point, more: boolean, screen?: { x: number; y: number }): void {
  const kind = flagging();
  if (kind) {
    let deposit: number | null = null;
    if (screen) {
      castPointer(screen.x, screen.y);
      deposit = depositAt(to, sim.buildings.get(buildings.pick(raycaster, to) ?? -1)) ?? null;
    }
    if (setRally(to, deposit, kind)) answer('work');
    return setAiming(false);
  }
  if (aiming === 'special') return doSpecial(to);
  sendSelected(to, { fight: true, queue: more, ...(aiming === 'patrol' ? { round: true, together: true } : {}) });
  if (!more) setAiming(false);
}

/** Own or allied people, or a building, at this place on the screen: the selected soldiers guard them. */
function guardAt(x: number, y: number): boolean {
  const friends = allUnits().filter((u) => !u.selected && u.action !== 'death' && shown(u) && (commands(u.civ) || sim.pacts.relation(u.civ as Civ, active) === 'alliance'));
  const friend = friends[pick(friends.map(onScreen), x, y, Math.max(14, (innerHeight / view.viewHeight) * 0.35))];
  castPointer(x, y);
  const building = friend ? undefined : sim.buildings.get(buildings.pick(raycaster, groundAt(x, y)) ?? -1);
  const ward = friend ?? (building && (commands(building.owner) || sim.pacts.relation(building.owner, active) === 'alliance') ? building : undefined);
  if (!ward) return false;
  sound.play('order');
  for (const owner of SIDES) {
    const units = soldiers().filter((u) => u.civ === owner).map((u) => u.id);
    if (units.length) sim.issue({ type: 'guard', owner, units, ward: ward.id });
  }
  hud.say(t`Bewachen: ${friend ? hud.unitName(friend.civ as Civ, friend.kind) : hud.buildingName(building!.type)}.`);
  setAiming(false);
  return true;
}

/** The buttons show the shapes instead of the orders. */
let shaping = false;
function giveOrder(order: Order): void {
  if (order === 'mine' || (order === 'special' && isAllLayers())) {
    const units = selectedUnits().filter((u) => u.kind === 'minelayer' && u.civ === active).map((u) => u.id);
    if (units.length) sim.issue({ type: 'mine', owner: active, units });
    return;
  }
  if (order === 'form') { shaping = !shaping; return; }
  if (order === 'array') { stampDesk.toggle(false); return orderDesk.toggle(); }
  if (order.startsWith('form:')) {
    shaping = false;
    return formUp(order === 'form:none' ? null : order.slice(5) as Shape);
  }
  // everybody can look around, also citizens
  const chosen = order === 'scout' || (order === 'stop' && !soldiers().length) ? selectedUnits().filter((u) => commands(u.civ) && !isBoat(u.kind)) : soldiers();
  if (!chosen.length) return;
  if (order === 'fight' || order === 'patrol') {
    placing = null;
    return setAiming(aiming === order ? false : order);
  }
  if (order === 'special') {
    const hero = chosenHero();
    if (!hero) return;
    if (restOf(hero)) return refuse('rest');
    if (aimOf(hero)) return setAiming(aiming === 'special' ? false : 'special');
    return doSpecial({ x: hero.x / SCALE, z: hero.z / SCALE });
  }
  if (order === 'torches' && !sim.isNight) return;
  sound.play('order');
  const out = !isDimmed();
  for (const owner of SIDES) {
    const units = chosen.filter((u) => u.civ === owner).map((u) => u.id);
    if (order === 'torches') {
      if (units.length) sim.issue({ type: 'torches', owner, units, out });
      continue;
    }
    if (units.length) sim.issue(order === 'stop' || order === 'scout' ? { type: order === 'stop' ? 'stop' : 'explore', owner, units } : { type: 'stance', owner, units, hold: order === 'hold', ...(order === 'wait' ? { waits: true } : {}) });
  }
}

/** Ways of the selected units: green when they just walk, red when they fight on the way. */
const routeLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthTest: false }));
routeLines.frustumCulled = false;
routeLines.renderOrder = 5;
scene.add(routeLines);
let routesShown = '';
/** Where the chosen fireball would roll to with a right click here. */
function rollWay(): { from: Point; to: Point; fight: boolean } | null {
  const ball = chosenBall();
  const ground = ball && hover.inside && !placing && !putting ? groundAt(pointer.x, pointer.y) : null;
  if (!ball || !ground) return null;
  const end = sim.rollsTo(ball, ...steps(ground));
  return end && { from: { x: ball.x / SCALE, z: ball.z / SCALE }, to: { x: end.x / SCALE, z: end.z / SCALE }, fight: true };
}
function chosenBall(): SimBuilding | null {
  const ball = sim.buildings.get(chosenBuilding ?? -1);
  return ball?.type === 'fireball' && ball.done && commands(ball.owner) ? ball : null;
}
function drawRoutes(): void {
  const lines = groupRoutes(selectedUnits().filter((u) => commands(u.civ)).flatMap((u) => {
    const s = sim.units.get(u.id);
    // a plain walk needs no line
    if (!s || (s.route.length < 2 && !s.route[0]?.fight)) return [];
    return [{ x: u.x, z: u.z, route: s.route.map((leg) => ({ x: leg.x / SCALE, z: leg.z / SCALE, fight: leg.fight })) }];
  }));
  const way = rollWay();
  const key = JSON.stringify([lines, way]);
  if (key === routesShown) return;
  routesShown = key;
  const places: number[] = [];
  const colours: number[] = [];
  const draw = (ax: number, az: number, bx: number, bz: number, fight: boolean) => {
    // in short pieces, so that they follow the hills
    const pieces = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) * 2));
    for (let i = 0; i < pieces * 2; i++) {
      const part = Math.ceil(i / 2) / pieces;
      const [x, z] = [ax + (bx - ax) * part, az + (bz - az) * part];
      places.push(x, groundHeight(x, z) + 0.06, z);
      colours.push(...(fight ? [1, 0.12, 0.05] : [0.5, 1, 0.25]));
    }
  };
  for (const { from: a, to: b, fight } of lines) {
    draw(a.x, a.z, b.x, b.z, fight);
    // a small diamond at the way point
    const corners = [[0.25, 0], [0, 0.25], [-0.25, 0], [0, -0.25]] as const;
    corners.forEach(([x, z], i) => { const [nx, nz] = corners[(i + 1) % 4]!; draw(b.x + x, b.z + z, b.x + nx, b.z + nz, fight); });
  }
  if (way) {
    // an arrow as wide as the ball: one line alone is hardly seen on the grass
    const { from: a, to: b } = way;
    const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
    const [neckX, neckZ] = [b.x - dx * Math.min(0.9, long), b.z - dz * Math.min(0.9, long)];
    for (let i = -8; i <= 8; i++) {
      const [sx, sz] = [-dz * i * 0.025, dx * i * 0.025];
      draw(a.x + sx, a.z + sz, neckX + sx, neckZ + sz, true);
      draw(neckX + sx * 2.6, neckZ + sz * 2.6, b.x, b.z, true);
    }
  }
  routeLines.geometry.dispose();
  routeLines.geometry = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  routeLines.visible = places.length > 0;
}

function castPointer(x: number, y: number): void {
  raycaster.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), view.camera);
}

/** Grid place under the pointer for the building that is being placed. */
function siteAtPointer({ type, turns }: { type: BuildingType; turns: number }): { x: number; z: number; turns: number } | null {
  const ground = groundAt(pointer.x, pointer.y);
  if (!ground) return null;
  // trenches keep in step with each other
  if (type !== 'wall' && isLine(type)) return { ...alignToWalls(ground, likeWalls([...buildings.drawn(), ...sim.plans.values()], type)), turns: 0 };
  if (type === 'bridge') {
    // the nearest that has fallen, or the nearest of all
    const [at] = sim.bridges.sort((a, b) => Number(b.down) - Number(a.down) || Math.hypot(a.x - ground.x * SCALE, a.z - ground.z * SCALE) - Math.hypot(b.x - ground.x * SCALE, b.z - ground.z * SCALE));
    return at ? { x: at.x, z: at.z, turns: at.turns } : null;
  }
  if (type === 'dock') {
    // turns to the water by itself; R only matters where there is more than one way
    const [x, z] = [snapToGrid(ground.x), snapToGrid(ground.z)];
    return { x, z, turns: [0, 1, 2, 3].map((i) => (turns + i) % 4).find((t) => sim.canPlace(active, type, x, z, t)) ?? turns };
  }
  if (!FORTIFICATIONS.includes(type) || type === 'fireball') return { x: snapToGrid(ground.x), z: snapToGrid(ground.z), turns };
  const own = [...buildings.drawn(), ...sim.plans.values()].filter((b) => b.owner === active);
  if (type === 'postern') return posternSpot(ground, own, turns);
  const host = HOSTS[type];
  if (host) return gateSpot(ground, likeWalls(own, host), turns);
  return isGate(type) ? gateSpot(ground, own, turns, type === 'towngate' ? 'gate' : undefined) : { ...alignToWalls(ground, own), turns: 0 };
}

/** Pieces of the wall being drawn, without those that stand already. */
function drawnWall(): { x: number; z: number; allowed: boolean; /** Not enough for this one yet. */ waits: boolean }[] {
  const site = placing && siteAtPointer(placing);
  if (!placing || !site) return [];
  // the end keeps in step with the beginning
  const ground = groundAt(pointer.x, pointer.y)!;
  const cells = placing.from ? wallCells(placing.from, { x: ground.x * SCALE, z: ground.z * SCALE }) : [[site.x, site.z] as [number, number]];
  const piece = placing.type;
  const joints = piece !== 'wall' ? [piece] : ['wall', 'tower', 'postern'];
  const standing = new Set([...sim.buildings.values(), ...sim.plans.values()].filter((b) => b.owner === active && joints.includes(b.type)).map((b) => `${b.x}|${b.z}`));
  const [resource, price] = (Object.entries(BUILDINGS[active][piece].cost)[0] ?? ['wood', 0]) as [Resource, number];
  let left = sim.gifts ? Infinity : sim.stock[active][resource];
  return cells.slice(0, LINE_LIMIT).filter(([x, z]) => !standing.has(`${x}|${z}`)).map(([x, z]) => {
    const free = canBuildAt(piece, x, z, 0);
    if (free) left -= price;
    return { x, z, allowed: free, waits: left < 0 };
  });
}

const PLANNED = t('Geplant: Gebaut wird, sobald genug Rohstoffe da sind.');

function buildWall(more: boolean): void {
  const wall = drawnWall();
  const piece = (placing?.type ?? 'wall') as 'wall' | 'trench' | 'palisade' | 'rampart' | 'stakes' | 'caltrops' | 'wire' | 'moat';
  const cells = wall.filter((c) => canBuildAt(piece, c.x, c.z, 0)).map((c): [number, number] => [c.x, c.z]);
  if (cells.length) {
    soundAt('place', cells[0]![0] / SCALE, cells[0]![1] / SCALE);
    if (creating) deed({ do: 'build', building: piece, cells, turns: 0 });
    else if (atOnce()) for (const [x, z] of cells) sim.put(active, piece, x, z, 0);
    else sim.issue({ type: 'wall', piece, owner: active, units: crewAt({ x: cells[0]![0], z: cells[0]![1] }), cells, queue: more, plan: true });
    if (!atOnce() && wall.some((c) => c.waits)) hud.say(PLANNED);
  } else if (wall.length) hud.refused('space');
  if (cells.length || !wall.length) placing = null;
  else delete placing!.from;
}

/** One cannot build where one has never been. */
const canBuildAt = (type: BuildingType, x: number, z: number, turns: number) => (sight()?.knows(x, z) ?? true) && sim.canPlace(active, type, x, z, turns, placing?.moves);

/** Drawn with the mouse instead of placed one by one. */
const isLine = (type: BuildingType | undefined) => type === 'wall' || type === 'trench' || (type !== undefined && BARRIERS.includes(type));

/** On the practice ground it is said once how to attack. */
let explained = false;
/** Whoever was put there with the last click; they are chosen as soon as they have their figures. */
let placed: number[] = [];
function choosePlaced(): void {
  const there = placed.filter((id) => sim.units.has(id));
  if (there.some((id) => !figures.has(id))) return;
  placed = [];
  if (!there.length) return;
  selectUnits(there);
  if (!explained) hud.say(active === HUMAN ? t('Ausgewählt. Rechtsklick auf einen Gegner greift an. Gegner stellst Du auf, wenn Du links das Volk wechselst.') : t('Ausgewählt. Rechtsklick auf jemanden von der anderen Seite greift an.'), 7000);
  explained = true;
}
/** Puts what was chosen on the practice ground. */
function putAt(ground: Point, more: boolean): void {
  const [x, z] = steps(ground);
  if (putting === CASTLE) {
    const [cx, cz] = [Math.round(x / SCALE) * SCALE, Math.round(z / SCALE) * SCALE];
    if (!castleFits(sim, active, cx, cz)) return hud.refused('space');
    if (creating) deed({ do: 'castle', x: cx, z: cz });
    else buildCastle(sim, active, cx, cz);
    putting = null;
    return soundAt('place', ground.x, ground.z);
  }
  if (!putting) return;
  if (putting === CLONES) return putClones(ground);
  if (putting === STAMP) return putStamp(more);
  if (putting === FRAME) return;
  const kind = putting;
  // on the practice ground there may be as many as one likes
  if (isHero(kind) && !practising && sim.heroMissing(active) === 'hero') return refuse('hero');
  if (SINGLE.includes(kind) && !practising && sim.has(active, kind)) return refuse('vasa');
  if (!sim.carries(kind, x, z)) return hud.refused('space');
  const heading = active === HUMAN ? Math.PI / 2 : -Math.PI / 2;
  const spots = formation(ground, more && !isHero(kind) && !SINGLE.includes(kind) ? 5 : 1, shapeOf(kind, active).gap, heading);
  const had = new Set(sim.units.keys());
  if (creating) deed({ do: 'people', kind, spots: spots.map((at) => steps(at)) });
  else for (const at of spots) spawn(active, kind, at, heading);
  soundAt('trained', ground.x, ground.z);
  donePutting(had);
}

/** Half as wide as a lane, and as a square. */
const [BRUSH, WIDE_BRUSH] = [1.05, 2.6];
let lastPaved: Point | null = null;
/** While he takes away paving, more of it goes along the way of the mouse. */
let scraping = false;
function scrape(ground: Point): boolean {
  const under = new Set(brush(ground, ground, BRUSH).map((c) => c.join()));
  const ids = [...sim.paving.values()].filter((p) => under.has(`${p.x},${p.z}`)).map((p) => p.id);
  return ids.length > 0 && deed({ do: 'remove', ids });
}

/** Creative mode: a tree, a deer, a well. While the mouse is drawn along, there are no complaints. */
function plantOrAdorn(ground: Point, drawing = false, wide = false): boolean {
  if (!putting || !['nature', 'animals', 'ornaments'].includes(page)) return false;
  if (putting === 'paving') {
    const cells = brush(drawing && lastPaved ? lastPaved : ground, ground, wide ? WIDE_BRUSH : BRUSH);
    lastPaved = ground;
    if (deed({ do: 'pave', cells })) { if (!drawing) soundAt('place', ground.x, ground.z); }
    else if (!drawing && !cells.some(([x, z]) => [...sim.paving.values()].some((p) => p.x === x && p.z === z))) hud.refused('space');
    return true;
  }
  // drawn along, a wood should grow, not a hedge
  const stray = () => (drawing ? (Math.random() - 0.5) * 2.4 : 0);
  const what = putting;
  const [x, z] = steps(page !== 'ornaments' ? { x: ground.x + stray(), z: ground.z + stray() } : ornamentSpot(ground));
  const made = deed(page !== 'ornaments' ? { do: 'plant', name: what, x, z } : { do: 'adorn', name: what, x, z, turns: turned });
  if (made) soundAt('place', ground.x, ground.z);
  else if (!drawing) hud.refused('space');
  if (made && page === 'ornaments') putting = null;
  return true;
}

/** Creative mode: whatever is under the pointer goes, people first. */
function takeAt(x: number, y: number): void {
  begin();
  const ground = groundAt(x, y);
  const unit = unitAt(x, y, allUnits().filter((u) => u.action !== 'death'));
  const pet = pets.pick(raycaster.ray);
  const id = unit?.id ?? (typeof pet === 'number' ? pet : null) ?? ornaments?.pick(raycaster) ?? buildings.pick(raycaster, ground) ?? depositAt(ground);
  scraping = (id === undefined || id === null) && creating && !!ground && scrape(ground);
  if (id === undefined || id === null) return;
  if (creating) deed({ do: 'remove', ids: [id] });
  else takeOut(id);
  if (ground) soundAt('place', ground.x, ground.z);
}

let workshop: Workshop | null = null;
/** What comes next is a new step for undoing. */
let fresh = true;
const begin = () => { fresh = true; };
/** Creative mode: does it, or if two build together, orders it, so that it happens in both browsers. */
function deed(what: Work): boolean {
  if (!workshop?.can(what)) return false;
  const whole = fresh ? { ...what, fresh } : what;
  if (pair?.state === 'sending') return false;
  if (pair?.state === 'playing') sim.issue({ type: 'deed', owner: HUMAN, by: maker, deed: whole });
  else if (!workshop.do(whole, maker)) return false;
  fresh = false;
  if (what.do === 'remove') done.taken++;
  return true;
}

function travel(back: boolean): void {
  if (!creating) return;
  const history = workshop!.history(maker);
  if ((back ? history.canUndo : history.canRedo) && deed({ do: back ? 'undo' : 'redo' })) { sound.play('place'); if (back) done.undone++; }
  else hud.say(back ? t('Es gibt nichts mehr zurückzunehmen.') : t('Es gibt nichts zu wiederholen.'));
  chosenBuilding = null;
}

/** Creative mode: whoever has nothing to do finds something. */
const villagers = creating ? new Villagers(HUMAN, Math.random) : null;

let lessons: Lessons | null = null;
let lessonCard: LessonCard;
let untilLesson = 0;
/** For somebody who plays for the first time; not in tests that say who the opponent is. */
const course: Course = creating ? 'creative' : play;
/** How often in the creative mode. */
const done = { undone: 0, taken: 0 };
/** What the lesson of the creative mode speaks of shines, and the wishes wait until it is their turn. */
function lightUp(): void {
  if (!creating) return;
  const now = lessons?.current;
  document.body.classList.toggle('learning', !!now && !lessons!.isLast && now.name !== t('Erfülle einen Wunsch'));
  const it = !now ? null : now.button ? (now.button === 'take' ? document.querySelector('[data-do="take"]') : element(now.button))
    : !now.page || (now.item && (putting ?? placing?.type) === now.item) ? null
    : page !== now.page || taking ? document.querySelector(`[data-do="page:${now.page}"]`)
    : now.item ? document.querySelector(`#commands [data-key="${now.item}"]`) : null;
  for (const old of document.querySelectorAll('.shines')) if (old !== it) old.classList.remove('shines');
  it?.classList.add('shines');
}
function setupLessons(fresh: boolean): void {
  lessonCard = new LessonCard(() => { lessons?.next(); keepLessons(); }, () => { lessons = null; keepLessons(); });
  const at = fresh && START !== 'nothing' && !paired && !stress && !practising && !params.has('opponent') && !(mission && play === 'battle') ? rememberedLessons(course) : null;
  if (at !== null) lessons = new Lessons(at, course);
  lightUp();
}
function keepLessons(): void {
  if (lessons?.isOver) lessons = null;
  rememberLessons(lessons?.at ?? null, course);
  lightUp();
  element('opentree').classList.toggle('look', lessons?.current?.name === t('Werde besser'));
  lessonCard.show(lessons);
}
function whatIsDone(): Doings {
  const mine = [...sim.units.values()].filter((u) => u.owner === HUMAN);
  const houses = [...sim.buildings.values()].filter((b) => b.owner === HUMAN);
  const learning = houses.flatMap((b) => b.queue);
  const at = (resource: Resource) => mine.filter((u) => u.kind === 'citizen' && u.gather !== null && sim.deposits.get(u.gather)?.resource === resource).length;
  const fights = (kind: string) => TRAINING[HUMAN][kind] !== undefined && !isPeaceful(kind) && !isBoat(kind);
  return {
    x: view.target.x, z: view.target.z, chosen: selectedUnits().filter((u) => u.civ === HUMAN && u.kind === 'citizen').length, wood: at('wood'), food: at('food'),
    houses: houses.filter((b) => b.type === 'house').length, barracks: houses.filter((b) => b.type === 'barracks').length, citizens: [...mine.map((u) => u.kind), ...learning].filter((k) => k === 'citizen').length,
    soldiers: [...mine.map((u) => u.kind), ...learning].filter(fights).length, scouts: mine.filter((u) => u.scout).length,
    progress: tree?.isOpen === true || learning.some((kind) => !TRAINING[HUMAN][kind]),
    posted: mine.filter((u) => u.post).length + houses.reduce((n, b) => n + (isTower(b.type) || isFortress(b.type) ? b.aboard?.length ?? 0 : 0), 0),
    sheltered: houses.reduce((n, b) => n + (b.aboard?.filter((u) => u.kind === 'citizen').length ?? 0), 0), poured: houses.filter((b) => b.pitch !== undefined).length,
    engines: [...mine.map((u) => u.kind), ...learning].filter((k) => TRAINING[HUMAN][k]?.building === 'siege_workshop').length,
    walls: [...sim.buildings.values()].filter((b) => b.owner === RIVAL && (b.type === 'wall' || b.type === 'gate')).length,
    trees: creating ? [...sim.deposits.values()].filter((d) => d.source === 'wood').length : 0, animals: sim.pets.size + (creating ? [...sim.deposits.values()].filter((d) => d.source === 'hunt' || d.source === 'fish').length : 0),
    paving: sim.paving.size, ...done, granted: wishes?.granted ?? 0,
  };
}
function updateLessons(dt: number): void {
  if ((untilLesson -= dt) > 0) return;
  untilLesson = 0.3;
  lightUp();
  if (lessons?.update(whatIsDone())) {
    sound.play('done');
    keepLessons();
  } else lessonCard.show(lessons);
}

let goals: Goals | null = null;
let goalCard: GoalCard;
let untilGoals = 0;
/** Stars for what has been built in creative mode. */
function watchGoals(dt: number): void {
  if (!goals) return;
  const history = workshop!.history(maker);
  for (const [id, can] of [['undo', history.canUndo], ['redo', history.canRedo]] as const) (element(id) as HTMLButtonElement).disabled = !can;
  if ((untilGoals -= dt) > 0) return;
  untilGoals = 0.4;
  const counts = countPeople();
  hearWishes(counts);
  const { open, reached } = goals.update(counts);
  goalCard.update(open, goals.won.length, goals.all.length, askedNow());
  if (!reached.length) return;
  goalCard.cheer();
  sound.play('done');
  hud.say(t`★ Geschafft: ${reached.map((g) => g.name).join(', ')}!`, 4000);
}
let wishes: Wishes | null = null;
/** Who is glad about a wish that came true, and for how long. */
let glad: { id: number; seconds: number } | null = null;
let pictureOf: Map<string, string> = new Map();
const itemOf = (wish: Wish) => (wish.item === 'tree' ? woods[0]! : wish.item);
const imageOf = (wish: Wish) => lookOf(pictureOf, `${HUMAN}|${itemOf(wish)}`, sim.age[HUMAN]) ?? '';
const takeWish = () => { if (wishes?.open) useFavourite(itemOf(wishes.open)); };
function hearWishes(counts: ReturnType<typeof countPeople>): void {
  if (!wishes || !town || paused) return;
  const news = wishes.update(0.4, counts, town.people.filter((p) => !p.inside));
  // whose house was taken away is gone, but the wish is still there
  if (wishes.open && !town.people.some((p) => p.id === wishes!.by)) wishes.by = town.people.find((p) => !p.inside && p.child === !!wishes!.open!.child)?.id ?? null;
  if (news) {
    glad = wishes.by === null ? null : { id: wishes.by, seconds: 0 };
    goalCard.cheer();
    sound.play('done');
    hud.say(news.rises ? t`♥ Aus Deinem Ort ist etwas geworden: ${RANKS[rankOf(wishes.granted)]![0]}!` : `♥ ${news.granted.thanks}`, 4500);
    if (news.rises) celebrate();
  }
  town.wisher = wishes.open ? wishes.by : null;
}
function askedNow(): Asked | null {
  if (!wishes) return null;
  const [rank, open] = [rankOf(wishes.granted), wishes.open];
  return {
    rank: RANKS[rank]![0], granted: wishes.granted, next: RANKS[rank + 1]?.[1] ?? null,
    wish: open && { says: open.says, words: open.what === 'wood' ? t('Bäume') : open.what === 'forage' ? t('Beeren') : creativeName(open.item) ?? hud.buildingName(open.item as BuildingType), have: wishes.have, need: open.many, image: imageOf(open) },
  };
}
/** The thing wished for over the head of the one who does. */
function showWish(dt: number): void {
  if (glad && (glad.seconds += dt) > CHEERS) glad = null;
  if (!wishes) return;
  const bubble = element('wish') as HTMLButtonElement;
  const one = wishes.open && town!.people.find((p) => p.id === wishes!.by && !p.inside);
  const unit = one && townsfolk.get(one.id);
  bubble.hidden = !unit || view.viewHeight > 14;
  if (!unit || bubble.hidden) return;
  const image = imageOf(wishes.open!);
  if (bubble.dataset.of !== wishes.open!.id) { bubble.dataset.of = wishes.open!.id; bubble.title = wishes.open!.says; bubble.querySelector('img')!.src = image; }
  projected.set(unit.x, unit.y + 0.62 * (unit.size ?? 1), unit.z).project(view.camera);
  bubble.style.transform = `translate(${((projected.x + 1) / 2) * innerWidth}px, ${((1 - projected.y) / 2) * innerHeight}px)`;
}
const countPeople = () => countAll(sim, HUMAN, (kind) => !isPeaceful(kind) && !isBoat(kind));

function takeOut(id: number): void {
  if (sim.takeOut(id)) dropFigure(id);
}
function dropFigure(id: number): void {
  for (const { batch } of batches) {
    const i = batch.units.findIndex((u) => u.id === id);
    if (i >= 0) batch.units.splice(i, 1);
  }
  figures.delete(id);
}

const creativeItems = () => itemsOnPage(page as Page);
function itemsOnPage(on: Page): string[] {
  const kinds = unitsOf(active).filter((kind) => sim.knows(active, TRAINING[active][kind]!) && batches.some((b) => b.civ === active && b.kind === kind));
  const types = buildings.available(active).filter((type) => !USELESS[active].includes(type) && suits(type) && sim.knows(active, BUILDINGS[active][type]));
  const items = itemsOf(on, { buildings: types, units: kinds, trees: woods, water: WATER.length > 0, winter: isWinter });
  return on === 'walls' ? [...items, CASTLE] : items;
}
/** Trees that this look has. */
let woods: string[] = [];

/** Pictures of what grows and of the ornaments. */
async function creativePortraits(): Promise<Map<string, string>> {
  const subjects = new Map<string, Subject>();
  for (const name of (['nature', 'animals', 'ornaments'] as const).flatMap((on) => itemsOf(on, { buildings: [], units: [], trees: woods, water: true, winter: isWinter }))) {
    const figure = isPet(name) ? petFigure(name) : isBeast(name) ? beastFigure(name) : name === 'fish' ? fishFigure() : name in DECORATION || name === 'paving' ? (await ornaments!.model(name)).clone(true) : await scenery.example(name);
    if (figure) subjects.set(`${HUMAN}|${name}`, subjectOf(figure));
  }
  return takePortraits(renderer, subjects);
}

function practice(action: PracticeAction): void {
  if (action === 'leave') return changeMode(null);
  placing = putting = null;
  const wasTaking = taking;
  taking = false;
  if (action.startsWith('seek:')) { sought = action.slice(5); return; }
  sought = '';
  if (action.startsWith('page:')) page = action.slice(5) as Page;
  else if (action === 'take') {
    taking = !wasTaking;
    if (taking) hud.say(t('Anklicken, was weg soll. Rechtsklick beendet.'));
  }
  else if (action === 'age' && creating) deed({ do: 'age' });
  else if (action === 'age' && LAST_AGE[active] > 1) sim.age[active] = (sim.age[active] % LAST_AGE[active] + 1) as Age;
  else if (action.startsWith('era:')) shownAge = Number(action.slice(4)) as Age;
  else {
    for (const civ of SIDES) sim.issue({ type: 'kill', owner: civ, units: [...sim.units.values()].filter((u) => u.owner === civ).map((u) => u.id) });
    for (const b of [...sim.buildings.values()]) sim.takeAway(b);
  }
}

/** The game is kept, and the main menu comes. */
function toTitle(): void {
  keepGame(true);
  leaving = true;
  try { sessionStorage.removeItem(VISIT); } catch { /* then the game begins at once */ }
  location.href = location.pathname;
}

/** To the practice ground or the creative mode; whoever leaves them comes to the main menu. */
function changeMode(mode: 'practice' | 'creative' | null): void {
  if (!mode) return toTitle();
  for (const old of ['campaign', 'woods', 'net']) params.delete(old);
  // the practice ground has its own map, and nothing else is played on it
  if (mode === 'practice' || waterMap === 'ground') for (const old of ['map', 'water', 'seed', 'plan']) params.delete(old);
  params.set('mode', mode);
  location.search = params.toString();
}

/** Peoples whose figures are there already. */
const present = new Map<Civ, Promise<void>>();
function bring(civ: Civ, capacity: number): Promise<void> {
  let coming = present.get(civ);
  if (!coming) present.set(civ, coming = Promise.all(Object.entries(looks.units[civ]!).map(async ([kind, entry]) => {
    const batch = await UnitBatch.create(entry, TEAMS[civ]!, capacity, bannerTexture(civ));
    batches.push({ civ, kind, batch });
    scene.add(batch.group);
  })).then(() => undefined));
  return coming;
}
/** Another people comes to the practice ground, and is the one that is put there next. */
async function visitGround(civ: Civ, then: () => void): Promise<void> {
  if (!CIVS.includes(civ)) {
    if (!present.has(civ)) hud.say(t`${CIV_NAMES[civ]} kommen auf den Übungsplatz …`);
    const known = present.has(civ);
    await Promise.all([bring(civ, GUESTS), known ? undefined : buildings.bring(looks, civ)]);
    if (!pictureOf.has(`${civ}|citizen`)) for (const [key, picture] of portraits(civ)) pictureOf.set(key, picture);
  }
  active = civ;
  then();
}
const GUESTS = 200;
let flags: Record<string, string> | null = null;
const flagsOfAll = () => (flags ??= Object.fromEntries(ALL_CIVS.map((civ) => [`side:${civ}`, pictureOfBanner(bannerOf(civ), 'flag', 156, 100)])));

/** Tells the rules what time of day and what weather it is. */
function setSky(): void {
  terrain.dark = daytime === 'night' || undefined;
  terrain.hours = daytime === 'turn' || undefined;
  if (practising) terrain.calm = true;
  if (practising) terrain.sky = weather === 'showers' ? 'bad' : 'good';
}
/** Practice ground: what the page about weather and time offers, and what of it is chosen. */
const SKIES = [...DAYTIMES.map((time) => `time:${time}`), 'sky:fair', `sky:${gales ?? 'rain'}`];
function chooseSky(item: string): void {
  const [what, value] = item.split(':') as [string, string];
  if (what === 'time') chooseDaytime(value as Daytime);
  else chooseWeather(value === 'fair' ? 'fair' : 'showers');
  setSky();
}
/** The practice ground shows what is new in this age. */
let shownAge: Age = 1;
const sinceAge = (item: string): Age => (isAbroad(page) ? TRAINING[item.split('|')[0] as Civ][item.split('|')[1]!]?.age : (TRAINING[active][item] ?? BUILDINGS[active][item as BuildingType])?.age) ?? 1;
/** Pictures of those who are not there yet are taken one after the other, once somebody looks at the page. */
let specialPictures: Record<string, string> | null = null;
function picturesOfSpecials(): Record<string, string> {
  if (!specialPictures) {
    const pictures: Record<string, string> = specialPictures = Object.fromEntries(specials(true).map((item) => [item, '']));
    void (async () => {
      for (const item of specials(WATER.length > 0)) {
        const [civ, key] = item.split('|') as [Civ, string];
        const picture = pictureOf.get(item) ?? await guidePicture(looks, { civ, key, age: 1 }).catch(() => null);
        if (picture) specialPictures = Object.assign(pictures, { [item]: picture });
        await new Promise((next) => requestAnimationFrame(next));
      }
    })();
  }
  return specialPictures!;
}
/** What is written in the search field of the practice ground. */
let sought = '';
let findable: Find[] | null = null;
let found: { key: string; items: string[] } = { key: '', items: [] };
/** Whatever fits, of all peoples, as `people|kind`. */
function findings(): string[] {
  const key = `${active}|${sought}`;
  if (found.key === key) return found.items;
  findable ??= ALL_CIVS.flatMap((civ) => [
    ...Object.keys(TRAINING[civ]).filter((kind) => (WATER.length > 0 || !isBoat(kind)) && looks.units[civ]?.[kind]),
    ...practiceBuildings(civ, (Object.keys(BUILDINGS[civ]) as BuildingType[]).filter((type) => looks.buildings[civ]?.[type] && (BUILDINGS[civ][type].age ?? 1) <= LAST_AGE[civ])),
  ].map((item) => ({ civ, item, name: hud.looksOf(civ, item, 1).name, people: CIV_NAMES[civ] })));
  return (found = { key, items: seek(sought, findable, active).map(({ civ, item }) => `${civ}|${item}`) }).items;
}
/** Their pictures, one after the other; those of the peoples who are there are known. */
const foundPictures: Record<string, string> = {};
let picturing = false;
function picturesOfFound(items: string[]): Record<string, string> {
  for (const item of items) foundPictures[item] ||= pictureOf.get(item === `${item.split('|')[0]}|${CASTLE}` ? `${item.split('|')[0]}|tower` : item) ?? '';
  const missing = items.find((item) => !foundPictures[item]);
  if (missing && !picturing) {
    picturing = true;
    const [civ, key] = missing.split('|') as [Civ, string];
    void guidePicture(looks, { civ, key: key === CASTLE ? 'tower' : key, age: 1 }).catch(() => null).then((picture) => {
      foundPictures[missing] = picture ?? NOTHING;
      requestAnimationFrame(() => { picturing = false; });
    });
  }
  return foundPictures;
}
/** An empty picture. */
const NOTHING = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E';
function practicePage(): Pick<Practice, 'items' | 'eras' | 'flags' | 'sought'> {
  if (sought.trim()) { const items = findings(); return { items, flags: picturesOfFound(items), sought }; }
  if (page === 'sides') return { items: Object.keys(flagsOfAll()), flags: flagsOfAll() };
  if (page === 'weather') return { items: SKIES, flags: SKY_PICTURES };
  const every = practiceItems();
  // two rows hold them all: no need to look through the ages
  if (!isAbroad(page) && every.length <= 16) return { items: every };
  const all = ([1, 2, 3, 4] as const).filter((age) => every.some((item) => sinceAge(item) === age));
  const now = all.includes(shownAge) ? shownAge : all[0]!;
  return { items: every.filter((item) => sinceAge(item) === now), eras: { all, now }, ...(isAbroad(page) ? { flags: picturesOfSpecials() } : {}) };
}

/** What can be put on the map for the chosen side. */
function practiceItems(): string[] {
  if (isAbroad(page)) return specials(WATER.length > 0).filter((item) => { const [civ, kind] = item.split('|') as [Civ, string]; return isHero(kind) === (page === 'heroes') && looks.units[civ]?.[kind]; });
  return groundItems(page as Ground);
}
/** Traps and whatever burns or blows up; the other fortifications stand in the way. */
const TRAPS: BuildingType[] = ['pit', 'stakes', 'caltrops', 'wire', 'trench', 'fireball', 'powder', 'petard', 'sap'];
function groundItems(on: Ground): string[] {
  const units = () => Object.keys(TRAINING[active]).filter((kind) => !isHero(kind) && (WATER.length > 0 || !isBoat(kind)) && batches.some((b) => b.civ === active && b.kind === kind));
  const built = () => practiceBuildings(active, buildings.available(active));
  const has = (type: BuildingType) => buildings.available(active).includes(type);
  if (on === 'units') return units().filter((kind) => !isBoat(kind) && !isAircraft(kind));
  if (on === 'water') return [...units().filter(isBoat), ...built().filter((type) => type === 'dock')];
  if (on === 'air') return [...units().filter(isAircraft), ...(has('airfield') ? ['airfield'] : [])];
  if (on === 'traps') return TRAPS.filter((type) => built().includes(type));
  const walls = (type: string) => FORTIFICATIONS.includes(type as BuildingType) || ['fort', 'keep', CASTLE].includes(type);
  return built().filter((type) => type !== 'dock' && !TRAPS.includes(type as BuildingType) && walls(type) === (on === 'defences'));
}
/** What this people does not have; asked whenever it changes. */
let bare: { civ: Civ | null; pages: Ground[] } = { civ: null, pages: [] };
function barePages(): Ground[] {
  if (bare.civ !== active) bare = { civ: active, pages: (['water', 'air', 'defences', 'traps'] as const).filter((on) => !groundItems(on).length) };
  if (bare.pages.includes(page as Ground)) page = 'units';
  return bare.pages;
}
function practiceBuildings(civ: Civ, all: BuildingType[]): string[] {
  const dull: BuildingType[] = ['house', 'settlement', 'farm', 'mill', 'market', 'lighthouse', 'school', 'factory', 'station', 'airfield', 'brewery', 'smithy', 'temple', ...USELESS[civ], ...(['dock', 'bridge'] as const).filter((type) => !suits(type))];
  return [CASTLE, ...all.filter((type) => !dull.includes(type)).sort((a, b) => Number(FORTIFICATIONS.includes(b)) - Number(FORTIFICATIONS.includes(a)))];
}

/** A castle of the opponent with a few defenders in the field, and everybody before it whom one needs to try it out. */
function setupPractice(): void {
  Object.assign(sim.age, LAST_AGE);
  const spot = castleSpot(sim, RIVAL, { x: 5 * SCALE, z: 0 });
  if (!spot) return;
  buildCastle(sim, RIVAL, spot.x, spot.z);
  const [x, z] = [spot.x / SCALE, spot.z / SCALE];
  const put = (civ: Civ, kind: string, dx: number, dz: number) => { if (practiceKinds(civ).includes(kind)) spawn(civ, kind, { x: x + dx, z: z + dz }, civ === HUMAN ? Math.PI / 2 : -Math.PI / 2); };
  // out of everybody's sight and reach: the fight begins when the player wants it
  const away = 19.5;
  const line = (civ: Civ) => (TRAINING[civ].pikeman ? 'pikeman' : 'infantry');
  for (let i = 0; i < 4; i++) put(RIVAL, i % 2 ? 'archer' : line(RIVAL), -2, -1.8 + i * 1.2);
  ['trebuchet', 'ballista', 'catapult', 'ram', 'siege_tower'].filter((kind) => practiceKinds(HUMAN).includes(kind)).forEach((kind, i) => put(HUMAN, kind, -away, -3 + i * 2));
  // ready to be rolled down to the west, where the way is free
  if (sim.canPlace(HUMAN, 'fireball', SCALE / 2, 6.5 * SCALE, 0)) sim.put(HUMAN, 'fireball', SCALE / 2, 6.5 * SCALE, 0);
  // kegs that set each other off, and a petard for the wall
  if (LAST_AGE[HUMAN] > 1) for (const [type, px, pz] of [['powder', x - 7.5, z + 6.5], ['powder', x - 9.5, z + 6.5], ['powder', x - 11.5, z + 6.5], ['petard', x - 9.5, z + 4.5]] as const) {
    const [kx, kz] = [Math.floor(px) * SCALE, Math.floor(pz) * SCALE];
    if (sim.canPlace(HUMAN, type, kx, kz, 0)) sim.put(HUMAN, type, kx, kz, 0);
  }
  for (let i = 0; i < 5; i++) put(HUMAN, i % 2 ? 'archer' : line(HUMAN), -away - 1.5, -2 + i);
  put(HUMAN, 'hero', -away - 2.5, 0);
  put(RIVAL, 'hero', -0.6, 0.6);
  view.jump(x - 9, z, 24);
}
const practiceKinds = (civ: Civ) => batches.filter((b) => b.civ === civ).map((b) => b.kind);

function placeBuilding(more: boolean): void {
  const site = placing && siteAtPointer(placing);
  if (!placing || !site) return;
  const { type } = placing;
  if (isLine(type)) {
    placing.from = site; // built when the button is let go
    return;
  }
  const { turns } = site;
  if (!canBuildAt(type, site.x, site.z, turns)) {
    if (type === 'fireball' && groundHeight(site.x / SCALE, site.z / SCALE) < HIGH.from) return hud.say(t('Die Brandkugel braucht einen Hügel: Von dort rollt sie hinunter.'));
    return hud.refused('space');
  }
  if (placing.moves !== undefined) {
    const id = placing.moves;
    placing = null;
    soundAt('place', site.x / SCALE, site.z / SCALE);
    if (creating) deed({ do: 'move', id, ...site });
    else sim.issue({ type: 'relocate', owner: active, building: id, ...site });
    return;
  }
  if (!atOnce() && !sim.affordable(active, type)) hud.say(PLANNED);
  soundAt('place', site.x / SCALE, site.z / SCALE);
  placing = null;
  if (atOnce()) {
    const had = new Set(sim.buildings.keys());
    if (creating) deed({ do: 'build', building: type, cells: [[site.x, site.z]], turns });
    else sim.put(active, type, site.x, site.z, turns);
    const made = [...sim.buildings.values()].find((b) => !had.has(b.id) && b.type === type);
    if (made) selectUnits([], false);
    if (made) selectionChanged(made.id);
    return;
  }
  sim.issue({ type: 'place', owner: active, building: type, ...site, units: crewAt(site), queue: more, plan: true });
}

const aim = new THREE.Vector3();
/** Deposit under the pointer (raycaster is set): the tree itself, or the ground around its foot. */
function depositAt(ground: Point | null, site?: SimBuilding): number | undefined {
  const key = scenery.pick(raycaster);
  for (const d of sim.deposits.values()) {
    if (site ? d.farm === site.id : d.key === key || (d.animal ? raycaster.ray.distanceToPoint(aim.set(d.x / SCALE, groundHeight(d.x / SCALE, d.z / SCALE) + 0.3, d.z / SCALE)) < 0.35 : ground && Math.hypot(ground.x * SCALE - d.x, ground.z * SCALE - d.z) < d.r)) return d.id;
  }
  return undefined;
}

/** Unit under a point of the screen, among those that `allowed` lets through. */
function unitAt(x: number, y: number, units: Unit[]): Unit | undefined {
  return units[pick(units.map(onScreen), x, y, Math.max(14, (innerHeight / view.viewHeight) * 0.35))];
}

/** What a right click does at some place, so that the pointer can show it beforehand. */
interface Deed { sign: Sign; act(): void }

function sabotage(units: number[], target: number, size: number): void {
  sound.play('order');
  sim.issue({ type: 'sabotage', owner: active, units, target });
  marked = { target, size, left: 0.7 };
}

/** Attack what is under the pointer, if it belongs to the other side. */
const namesOf = (ids: number[]): string => {
  const kinds = [...new Set(ids.map((id) => sim.units.get(id)!.kind))];
  return kinds.length === 1 ? hud.unitName(active, kinds[0]!) : t('Deine Auswahl');
};
const isArmed = (id: number): boolean => { const { owner, kind } = sim.units.get(id)!; return sim.fighter(owner, kind).attack > 0; };
/** Why nobody of these can attack this one. */
function whyNot(ids: number[], foe: SimUnit | SimBuilding): string {
  const name = namesOf(ids);
  if (ids.every((id) => sim.units.get(id)!.split)) return t`${name}: Das Rohr ist geplatzt, erst müssen Bürger es flicken.`;
  if (!ids.some(isArmed)) return t`${name}: unbewaffnet, kann niemanden angreifen.`;
  return 'kind' in foe ? t`${name}: kann dieses Ziel nicht angreifen (${hud.unitName(foe.owner, foe.kind)}).` : t`${name}: kann dieses Ziel nicht angreifen.`;
}
/** Nearly everything bounces off the armour of this one. */
function isHopeless(ids: number[], foe: SimUnit): boolean {
  const armed = ids.map((id) => sim.units.get(id)!).filter((u) => sim.canAttack(u, foe)).map((u) => sim.fighter(u.owner, u.kind)).filter((rule) => rule.attack > 0);
  return armed.length > 0 && armed.every((rule) => damageOf(rule, sim.fighter(foe.owner, foe.kind)) <= Math.max(1, rule.attack * 0.15));
}

function attackAt(x: number, y: number, site: SimBuilding | undefined): Deed | null {
  const mine = selectedUnits().filter((u) => u.civ === active).map((u) => u.id);
  if (!mine.length) return null;
  const enemy = unitAt(x, y, allUnits().filter((u) => u.civ !== active && u.action !== 'death' && shown(u)));
  const canLight = site !== undefined && (site.type === 'trench' || (isExplosive(site.type) && site.owner === active)) && site.done && !site.burning && !site.fuse && mine.some((id) => sim.units.get(id)?.kind === 'archer');
  const foe = enemy ? sim.units.get(enemy.id) : site?.type === 'trench' || canLight ? (canLight ? site : undefined) : site?.owner === active ? undefined : site;
  if (!foe) return null;
  const spies = mine.filter((id) => sim.units.get(id)!.kind === 'spy');
  if (spies.length === mine.length || (spies.length && 'halfX' in foe && !canLight && sim.plotFor(active, foe) && spies.some((id) => !sim.preachesIn(sim.units.get(id)!)))) {
    if ('kind' in foe) return { sign: 'no', act: () => { hud.say(t('Spione greifen niemanden an.')); sound.play('refused'); } };
    const others = mine.filter((id) => !spies.includes(id));
    return { sign: !sim.plotFor(active, foe) ? 'no' : others.length ? 'attack' : 'mask', act: () => {
      sabotage(spies, foe.id, (Math.max(foe.halfX, foe.halfZ) / SCALE) * 1.25);
      if (others.length) sim.issue({ type: 'attack', owner: active, units: others, target: foe.id });
    } };
  }
  const monks = 'kind' in foe ? mine.filter((id) => sim.units.get(id)!.kind === 'monk') : [];
  // monks do not hit anybody, they talk
  if (monks.length && 'kind' in foe) {
    const others = mine.filter((id) => !monks.includes(id));
    const listens = monks.some((id) => sim.canPreach(sim.units.get(id)!, foe) && !sim.preachesIn(sim.units.get(id)!));
    if (!others.length || listens) return {
      sign: !sim.hostile(foe.owner, active) || (!listens && !others.length) ? 'no' : others.length ? 'attack' : 'talk',
      act: () => {
        sound.play('order');
        sim.issue({ type: 'convert', owner: active, units: monks, target: foe.id });
        if (others.length) sim.issue({ type: 'attack', owner: active, units: others, target: foe.id });
        marked = { target: foe.id, size: 0.4, left: 0.7 };
      },
    };
  }
  const able = mine.some((id) => isArmed(id) && sim.canAttack(sim.units.get(id)!, foe));
  if (!able && !canLight && sim.hostile(foe.owner, active)) return { sign: 'no', act: () => { hud.say(whyNot(mine, foe), 5000); sound.play('refused'); } };
  return {
    sign: canLight && foe === site ? 'fire' : able && sim.hostile(foe.owner, active) ? 'attack' : 'no',
    act: () => {
      sound.play('order');
      if ('kind' in foe && isHopeless(mine, foe)) hud.say(t`${namesOf(mine)}: richtet hier kaum Schaden an. ${hud.unitName(foe.owner, foe.kind)}: besser mit Geschützen oder Pulver bekämpfen.`, 5000);
      sim.issue({ type: 'attack', owner: active, units: mine, target: foe.id });
      marked = { target: foe.id, size: 'halfX' in foe ? (Math.max(foe.halfX, foe.halfZ) / SCALE) * 1.25 : 0.4, left: 0.7 };
    },
  };
}

/** The chosen building, if it trains units that can be told where to go. */
function gatheringPoint(): SimBuilding | null {
  const chosen = sim.buildings.get(chosenBuilding ?? -1);
  return chosen && commands(chosen.owner) && trainable(chosen).length ? chosen : null;
}
function setRally(at: Point, deposit: number | null, kind?: string): boolean {
  const chosen = gatheringPoint();
  if (!chosen) return false;
  const [x, z] = steps(at);
  sim.issue({ type: 'rally', owner: active, building: chosen.id, x, z, deposit, ...(kind ? { kind } : {}) });
  return true;
}
/** The small flag on the button of a kind. */
function flagFor(kind: string, remove: boolean): void {
  const chosen = gatheringPoint();
  if (!chosen) return;
  if (remove) {
    if (chosen.rallies?.[kind]) sim.issue({ type: 'rally', owner: active, building: chosen.id, x: 0, z: 0, deposit: null, kind, off: true });
    return setAiming(false);
  }
  setAiming(flagging() === kind ? false : `flag:${kind}`);
  if (aiming) hud.say(t`${hud.troopName(active, kind)}: Klick auf die Karte setzt ihre Flagge.`);
}

function rightClick(x: number, y: number, how: { fight: boolean; queue: boolean }): void {
  // flags are set with the right button otherwise, so it works here too
  const spot = flagging() && groundAt(x, y);
  if (spot) return aimAt(spot, false, { x, y });
  if (placing || putting || aiming || taking) {
    placing = putting = null;
    taking = false;
    setAiming(false);
    return choosePlaced();
  }
  const deed = deedAt(x, y, how);
  if (!deed) {
    if (!selectedUnits().length && chosenBuilding === null && groundAt(x, y)) wheel.open(x, y);
    return;
  }
  deed.act();
  if (deed.sign !== 'no') answer(deed.sign === 'attack' || (deed.sign === 'move' && how.fight) ? 'attack' : ['move', 'enter', 'leave', 'talk', 'mask'].includes(deed.sign) ? 'go' : 'work');
}

/** Decides what the right mouse button does here for what is selected; null if nothing is. */
function deedAt(x: number, y: number, how: { fight: boolean; queue: boolean }): Deed | null {
  const ground = groundAt(x, y);
  const chosen = selectedUnits();
  if (ground && (how.fight || how.queue) && chosen.length) return { sign: how.fight ? 'attack' : 'move', act: () => sendSelected(ground, how) };
  const ball = sim.buildings.get(chosenBuilding ?? -1);
  if (ground && ball && ball === chosenBall()) {
    const [bx, bz] = steps(ground);
    return { sign: sim.rollsTo(ball, bx, bz) ? 'fire' : 'no', act: () => sim.issue({ type: 'roll', owner: ball.owner, building: ball.id, x: bx, z: bz }) };
  }
  if (ball?.type === 'sap' && ball.done && commands(ball.owner) && !ball.dig?.lit) {
    castPointer(x, y);
    const goal = siteOf(buildings.pick(raycaster, ground));
    if (goal?.dig?.by?.includes(ball.owner) && sim.hostile(ball.owner, goal.owner)) return { sign: 'attack', act: () => { sound.play('order'); sim.issue({ type: 'counter', owner: ball.owner, building: ball.id }); } };
    return goal && sim.hostile(ball.owner, goal.owner) ? { sign: 'attack', act: () => { sound.play('order'); sim.issue({ type: 'dig', owner: ball.owner, building: ball.id, target: goal.id }); } }
      : { sign: 'no', act: () => { hud.say(t('Zeige auf eine feindliche Mauer, einen Turm oder eine Burg.'), 3000); sound.play('refused'); } };
  }
  if (!chosen.length && !gatheringPoint()) return null;
  castPointer(x, y);
  const site = siteOf(buildings.pick(raycaster, ground));
  if (ground && gatheringPoint()) {
    const deposit = depositAt(ground, site) ?? null;
    return { sign: 'flag', act: () => setRally(ground, deposit) };
  }
  const creepers = site?.type === 'sap' && site.owner === active ? chosen.filter((u) => u.civ === active && u.kind === 'spy').map((u) => u.id) : [];
  if (creepers.length) return { sign: 'enter', act: () => sabotage(creepers, site!.id, 0.6) };
  const smiths = builders();
  const guns = smiths.length ? allUnits().filter((u) => u.split && u.civ === active && u.action !== 'death') : [];
  const gun = guns.length ? unitAt(x, y, guns) : undefined;
  if (gun) return { sign: 'repair', act: () => {
    sound.play('order');
    sim.issue({ type: 'fix', owner: active, units: smiths, target: gun.id });
    marked = { target: gun.id, size: 0.5, left: 0.7 };
  } };
  const first = attackAt(x, y, site) ?? boardAt(x, y) ?? (site ? manTower(site) : null);
  if (first) return first;
  const units = workers();
  const deposit = site && (!site.done || site.type !== 'farm' || site.owner !== active) ? undefined : depositAt(ground, site);
  const source = deposit === undefined ? undefined : sim.deposits.get(deposit);
  const party = chosen.filter((u) => u.civ === active);
  if (source && party.length && party.every((u) => u.kind === 'spy') && sim.plotFor(active, source)) return { sign: 'fire', act: () => sabotage(party.map((u) => u.id), source.id, 0.45) };
  const fighters = source?.animal && speciesOf(source.key).bite ? soldiers().map((u) => u.id) : [];
  const work = ((): Deed | null => {
    const ordered = (sign: Sign, act: () => void): Deed => ({ sign, act: () => { sound.play('order'); act(); } });
    if (source && isWolf(source.key)) return units.length && !fighters.length ? { sign: 'no', act: () => { hud.say(t('Mit Wölfen legen sich nur Soldaten an.')); sound.play('refused'); } } : null;
    if (deposit !== undefined && source && units.length) return ordered(signFor(source.source), () => sim.issue({ type: 'gather', owner: active, units, deposit }));
    if (site?.owner !== active) return null;
    if (site.done && units.some((id) => { const u = sim.units.get(id); return u?.load && takes(u.kind, site.type, u.load.resource); })) {
      return ordered('deliver', () => sim.issue({ type: 'deliver', owner: active, units, building: site.id }));
    }
    const hands = builders();
    if (!hands.length) return null;
    if (!site.done || site.damage > 0 || site.blaze) return ordered(site.blaze ? 'bucket' : site.done ? 'repair' : 'build', () => sim.issue({ type: 'construct', owner: active, units: hands, building: site.id, queue: false }));
    return site.type === 'town_center' ? ordered('enter', () => sim.issue({ type: 'board', owner: active, units: hands, ship: site.id })) : null;
  })();
  if (source?.animal && sim.spared && (units.length || fighters.length)) return { sign: 'no', act: () => { hud.refused('spared'); } };
  if (source && fighters.length) {
    return { sign: 'attack', act: () => {
      sim.issue({ type: 'stalk', owner: active, units: fighters, deposit: source.id });
      if (work) work.act();
      else sound.play('order');
    } };
  }
  if (work) return work;
  const healers = chosen.filter((u) => ['druid', 'monk', 'musician', 'ambulance', 'searchlight', 'scout', 'monoplane', 'airship'].includes(u.kind) && u.civ === active).map((u) => u.id);
  const patients = healers.length ? allUnits().filter((u) => !u.selected && u.civ === active && u.action !== 'death' && !isBoat(u.kind)) : [];
  const patient = patients[pick(patients.map(onScreen), x, y, Math.max(14, (innerHeight / view.viewHeight) * 0.3))];
  if (patient) {
    return { sign: 'move', act: () => {
      sound.play('order');
      sim.issue({ type: 'guard', owner: active, units: healers, ward: patient.id });
      hud.say(t`${hud.unitName(active, sim.units.get(healers[0]!)?.kind ?? 'druid')} begleitet: ${hud.unitName(patient.civ as Civ, patient.kind)}.`);
    } };
  }
  if (!ground) return null;
  const [gx, gz] = steps(ground);
  const goes = chosen.some((u) => commands(u.civ) && sim.carries(u.kind, gx, gz) && (isOffGround(u.kind) || sim.sameShore({ x: u.x * SCALE, z: u.z * SCALE }, { x: gx, z: gz })));
  return unloadAt(ground) ?? { sign: goes ? 'move' : 'no', act: () => sendSelected(ground) };
}

/** Right click on an own transport: the selected troops go on board. */
function boardAt(x: number, y: number): Deed | null {
  const ships = allUnits().filter((u) => u.kind === 'transport' && u.action !== 'death' && commands(u.civ));
  const ship = ships[pick(ships.map(onScreen), x, y, Math.max(20, (innerHeight / view.viewHeight) * 0.9))];
  const units = selectedUnits().filter((u) => ship && u.civ === ship.civ && !isBoat(u.kind)).map((u) => u.id);
  if (!ship || !units.length) return null;
  const vessel = sim.units.get(ship.id);
  return { sign: vessel && sim.seatsLeft(vessel) > 0 ? 'enter' : 'no', act: () => {
    sound.play('order');
    sim.issue({ type: 'board', owner: ship.civ as Civ, units, ship: ship.id });
  } };
}

/** Right click on an own tower: the selected ones on foot go inside; on a wall: archers and the like climb up. Citizens rather repair it, if it needs that. */
function manTower(tower: SimBuilding): Deed | null {
  const isOpen = isTower(tower.type) || isFortress(tower.type) || (tower.type === 'station' && sim.lineOf(tower) !== null);
  if ((!isOpen && !ON_WALL[tower.type]) || !tower.done || !commands(tower.owner)) return null;
  // whoever cannot climb wants to walk through
  if (tower.type === 'gate' && selectedUnits().some((u) => FIGHTERS[tower.owner][u.kind]!.range <= 1 || !fitsInside(tower.owner, u.kind))) return null;
  const units = selectedUnits().filter((u) => u.civ === tower.owner && fitsInside(tower.owner, u.kind) && !(isWorker(u.kind) && tower.damage > 0) && (isOpen || FIGHTERS[tower.owner][u.kind]!.range > 1)).map((u) => u.id);
  if (!units.length) return null;
  const isFull = isOpen && (tower.aboard?.filter((u) => !u.rides).length ?? 0) >= roomOf(tower.type);
  return { sign: isFull ? 'no' : 'enter', act: () => {
    sound.play('order');
    sim.issue({ type: 'board', owner: tower.owner, units, ship: tower.id });
    if (tower.damage > 0 && builders().length) sim.issue({ type: 'construct', owner: tower.owner, units: builders(), building: tower.id, queue: false });
  } };
}

/** Right click on land with a transport that has people on board: they get out there. */
function unloadAt(to: Point): Deed | null {
  const [x, z] = steps(to);
  const full = selectedUnits().filter((u) => commands(u.civ) && sim.units.get(u.id)?.aboard?.length);
  if (!full.length || !sim.carries('citizen', x, z)) return null;
  return { sign: 'leave', act: () => {
    sound.play('order');
    for (const u of full) sim.issue({ type: 'unload', owner: u.civ as Civ, units: [u.id], x, z });
  } };
}

/** Looks a few times a second what the pointer is on; Ctrl and Shift as they were when it last moved. */
const HOVER_MS = 90;
const hover = { inside: false, fight: false, queue: false, at: 0 };
function showDeed(now: number): void {
  if (now - hover.at < HOVER_MS) return;
  hover.at = now;
  const busy = placing || putting || aiming || taking || hand.on || !hover.inside || menu.isOpen || guide?.isOpen || keyBoard.isOpen;
  const ground = busy ? null : groundAt(pointer.x, pointer.y);
  // what nobody has seen yet must not show in the pointer either
  const known = !ground || (sight()?.knows(...steps(ground)) ?? true);
  const deed = busy || (!selectedUnits().length && chosenBuilding === null) ? null : known ? deedAt(pointer.x, pointer.y, hover) : selectedUnits().length ? ({ sign: 'move' } as const) : null;
  const cursor = deed ? cursorOf(deed.sign) : '';
  if (renderer.domElement.style.cursor !== cursor) renderer.domElement.style.cursor = cursor;
}

function setupSound(): void {
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sound.start(), { capture: true });
}

/** Bump this when saved games of the older version cannot be continued. */
const SAVE_FORMAT = 1;
interface SavedGame {
  format: number;
  look: string;
  sim: SavedSim;
  rival: ReturnType<Opponent['save']> | null;
  /** The computers of the third and the fourth side. */
  others?: ReturnType<Opponent['save']>[];
  view: ReturnType<RtsCamera['save']>;
  speed: number;
  active: Civ;
  groups: [number, number[]][];
  headings: [number, number][];
  /** Trees and deposits still drawn, also those that are gone without the player knowing. */
  standing: number[];
  practice?: boolean;
  play?: Play;
  /** The battle of a campaign, see campaign.ts. */
  mission?: string;
  /** In the first saved sieges. */
  siege?: boolean;
  creative?: boolean;
  /** The trees stand the same on both sides; missing in older games, see OLD_WOODS. */
  evenWoods?: boolean;
  /** There is a stone circle on the map. */
  stones?: boolean;
  goals?: ReturnType<Goals['save']>;
  wishes?: SavedWishes;
  season?: Season;
  daytime?: Daytime;
  weather?: Weather;
  /** Missing in games from before one could choose: England against France. */
  sides?: Sides;
  /** Missing in games from before there were lakes; first there were only these. */
  water?: WaterMap | boolean;
  /** Of a random map. */
  seed?: number;
  size?: MapSize;
  /** Other rules, see custom.ts. */
  rules?: string;
  /** What the script remembers, see script/host.ts. */
  script?: SavedScript;
  /** A map that somebody has drawn, see plan.ts. */
  plan?: string;
  daily?: string;
  /** A year or a first age, see era.ts. */
  era?: Era;
  remembered: SimBuilding[];
  decided: boolean;
}

let storage: Storage | null = null;
try { storage = localStorage; } catch { /* forbidden: then there is no saving */ }
const vault = browserVault();
const saves = new Saves<SavedGame>(storage, vault);
const favourites = new Favourites(storage, creating ? 'rts.favourites.creative' : 'rts.favourites', creating ? ['house', 'fence', 'cow'] : ['house', 'farm', 'settlement', 'barracks']);
/** B was pressed: the next number is a favourite, until this time. */
let asking = 0;
/** Survives the reload that starts a saved game. */
const LOAD_KEY = 'rts.load';

let terrain: Terrain;
let paused = false;
let menu: Menu;

function saveGame(): SavedGame {
  return {
    format: SAVE_FORMAT, look, sim: sim.save(), rival: rivals[0]?.save() ?? null, others: rivals.slice(1).map((r) => r.save()), play, view: view.save(), speed, active, groups: groups.entries(),
    headings: allUnits().filter((u) => u.action !== 'death').map((u) => [u.id, u.heading]),
    standing: [...standing.keys()], remembered: buildings.remembered(), decided, ...(mission ? { mission: nameOf(mission) } : {}), ...(custom ? { rules: writeCustom(custom) } : {}), ...(script ? { script: script.save() } : {}), practice: practising, creative: creating, evenWoods: !OLD_WOODS, ...(hengeDot ? { stones: true } : {}), ...(goals ? { goals: goals.save(), ...(wishes ? { wishes: wishes.save() } : {}) } : {}), season, daytime, weather, sides, water: waterMap, ...(isNumbered(waterMap) ? { seed: mapSeed, size: mapSize } : {}), ...(plan ? { plan: writePlan(plan) } : {}), ...(daily ? { daily: daily.day } : {}), ...(era.year || era.from ? { era } : {}),
  };
}

/** The game that had saved itself goes on, and keeps its place. */
let resumed = false;
/** The game that was chosen in the menu before the page was loaded again. */
async function gameToLoad(): Promise<SavedGame | null> {
  let id: string | null = null;
  try {
    id = sessionStorage.getItem(LOAD_KEY);
    sessionStorage.removeItem(LOAD_KEY);
  } catch { /* nothing to load */ }
  const game = id === null ? null : await saves.open(id);
  resumed = id === 'auto';
  return game?.format === SAVE_FORMAT && game.look === look ? game : null;
}

async function openSaved(id: string): Promise<void> {
  const game = await saves.open(id);
  if (game?.format !== SAVE_FORMAT || !LOOKS.includes(game.look)) {
    element('menu').querySelector('h1')!.textContent = t('Passt nicht mehr zu dieser Version');
    return;
  }
  if (!id.startsWith('auto')) keepGame(true); // or it would push away the one that is wanted
  leaving = true;
  sessionStorage.setItem(LOAD_KEY, id);
  // the map depends on the look, so everything starts from scratch
  params.set('look', game.look);
  for (const test of ['units', 'opponent', 'mode', 'net']) params.delete(test);
  const kind = game.play ?? (game.siege ? 'siege' : 'battle');
  if (kind !== 'battle') params.set('mode', kind);
  if (game.mission) params.set('campaign', game.mission);
  else params.delete('campaign');
  params.set('season', game.season ?? 'summer');
  params.set('time', game.daytime ?? 'day');
  params.set('weather', game.weather ?? 'fair');
  const { own, rival: against, more }: Sides = game.sides ?? { own: 'england', rival: 'france' };
  params.set('own', own);
  params.set('rival', against);
  if (more?.length) params.set('more', more.join(','));
  else params.delete('more');
  if (game.evenWoods) params.delete('woods');
  else params.set('woods', 'old');
  params.delete('water');
  params.set('map', waterOf(game.water));
  if (game.seed) params.set('seed', String(game.seed));
  else params.delete('seed');
  if (game.size && game.size !== 'small') params.set('size', game.size);
  else params.delete('size');
  params.delete('script');
  if (game.rules) params.set('rules', game.rules);
  else params.delete('rules');
  if (game.plan) params.set('plan', game.plan);
  else params.delete('plan');
  for (const key of ERA_KEYS) { if (game.era?.[key]) params.set(key, String(game.era[key])); else params.delete(key); }
  // games from before this could be chosen
  if (!game.era?.year && !game.era?.start) params.set('start', 'village');
  if (game.daily) params.set('daily', game.daily);
  else params.delete('daily');
  if (game.practice || game.creative) params.set('mode', game.creative ? 'creative' : 'practice');
  if (location.search === `?${params}`) location.reload();
  else location.search = params.toString();
}

/** Everything around the simulation as it was; the simulation itself is restored already. */
function continueGame(game: SavedGame): void {
  const headings = new Map(game.headings);
  for (const unit of sim.units.values()) addFigure(unit, headings.get(unit.id) ?? 0);
  const drawn = new Set(game.standing);
  for (const [id, { key }] of standing) {
    if (drawn.has(id)) continue;
    scenery.hide(key);
    standing.delete(id);
  }
  buildings.remember(game.remembered, sim);
  for (const [key, ids] of game.groups) groups.save(key, ids);
  view.restore(game.view);
  setSpeed(game.speed);
  ({ active, decided } = game);
  settled = decided;
  for (const civ of CIVS) if (sim.isBeaten(civ)) fallen.add(civ);
  hurt = ownDamage();
}

/** To a battle of a campaign. What it is about stands in the address, so what the player likes to play otherwise is kept. */
function fight(place: Place): void {
  const { sides: who, season: when, time, weather: sky, map, play: kind } = missionOf(place);
  for (const old of ['units', 'opponent', 'mode', 'more', 'water', 'woods', 'seed', 'size', 'plan', 'rules', 'script', 'daily', 'net', ...ERA_KEYS]) params.delete(old);
  for (const [key, value] of Object.entries({ campaign: nameOf(place), own: who.own, rival: who.rival, season: when, time: time ?? 'day', weather: sky ?? 'fair', map })) params.set(key, value);
  if (who.more?.length) params.set('more', who.more.join(','));
  if (kind && kind !== 'battle') params.set('mode', kind);
  if (location.search === `?${params}`) location.reload();
  else location.search = params.toString();
}

/** The game of the day; what the player likes to play otherwise is kept here as well. */
const daily = dailyIn(location.search, mapSeed, sides);
function playDaily({ day, seed, sides: who, season: when, time, weather: sky }: Daily): void {
  for (const old of ['units', 'opponent', 'mode', 'more', 'water', 'woods', 'size', 'plan', 'rules', 'script', 'campaign', 'net', ...ERA_KEYS]) params.delete(old);
  for (const [key, value] of Object.entries({ daily: day, map: 'random', seed, own: who.own, rival: who.rival, season: when, time, weather: sky })) params.set(key, String(value));
  if (who.more?.length) params.set('more', who.more.join(','));
  if (location.search === `?${params}`) location.reload();
  else location.search = params.toString();
}

/** The number of a random map goes into the address: whoever opens it again, or gets the link, has the same map. */
function numberMap(): void {
  if (!isNumbered(waterMap)) return;
  params.set('map', waterMap);
  params.set('seed', String(mapSeed));
  window.history.replaceState(null, '', `?${params}`);
}

/** The game as the other one needs it: seen with their eyes, and nothing of what this side remembers. */
function gameFor(civ: Civ): { terrain: Terrain; game: SavedGame } {
  return { terrain, game: { ...saveGame(), active: civ, speed: 1, groups: [], remembered: [], decided: false, standing: [...sim.deposits.keys()] } };
}

/** Everything that makes the map, also what was only remembered here. */
function pairAddress(): string {
  const all = { ...(creating ? { mode: 'creative' } : {}), own: sides.own, rival: sides.rival, map: waterMap, season, time: daytime, weather, size: mapSize, ...(isNumbered(waterMap) ? { seed: mapSeed } : {}), ...(plan ? { plan: writePlan(plan) } : {}), ...(custom ? { rules: writeCustom(custom) } : {}), ...era, ...(params.get('wonder') === 'on' ? { wonder: 'on' } : {}) };
  return new URLSearchParams(Object.entries(all).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)])).toString();
}

/** To the game of somebody else; what went wrong, if it did. */
async function joinRoom(typed: string): Promise<string> {
  const code = readRoom(typed);
  if (!code) return t('Ein Code sieht so aus: RTS-1234');
  try {
    const to = new URLSearchParams(await askAddress(code, VERSION));
    to.set('net', code);
    if (params.has('look')) to.set('look', params.get('look')!);
    keepGame(true);
    leaving = true;
    location.search = to.toString();
    return '';
  } catch (error) { return TROUBLES[(error as Error).message as Trouble] ?? TROUBLES.bad; }
}

/** Without the other one: the address of a game alone. */
function goAlone(): void {
  leaving = true;
  params.delete('net');
  params.delete('seed');
  location.search = params.toString();
}
function giveUp(): void {
  pair?.leave(true);
  setTimeout(goAlone, 350);
}
/** The computer takes over the other side, and the game goes on where it was. */
function againstComputer(): void {
  pair?.leave(false);
  pair = null;
  if (!creating) setRival('normal');
  menu.close();
  standStill(false);
  if (!creating) hud.say(t`Der Computer führt jetzt ${CIV_NAMES[OTHERS[0]!]}.`, 5000);
}

/** The sign of somebody who wants to come in. */
let knocking: number | null = null;
function roomPage(title: string, before: string): void {
  if (!pair) return;
  if (knocking !== null) {
    const answer = (yes: boolean) => { knocking = null; pair!.admit(yes); if (yes) menu.close(); else roomPage(title, before); };
    return menu.page(t('Jemand klopft an'), [Object.assign(document.createElement('p'), { textContent: SIGNS[knocking]!, className: 'code' }), t('Sieht Dein Mitspieler dasselbe Zeichen auf dem Bildschirm? Dann ist es die richtige Person.')],
      [[t('Hereinlassen'), () => answer(true)], [t('Nicht hereinlassen'), () => answer(false)]]);
  }
  const code = Object.assign(document.createElement('p'), { textContent: pair.code || t('Öffne den Raum …'), className: 'code' });
  const link = `${location.origin}${location.pathname}?${pairAddress()}&net=${pair.code}`;
  const copy = () => void navigator.clipboard.writeText(link).then(() => hud.say(t('Der Link ist kopiert.')), () => window.prompt(t('Link für Deinen Mitspieler:'), link));
  const link_: [string, () => void][] = pair.code ? [[t('Link kopieren'), copy]] : [];
  if (creating) menu.page(title, [before, code, t('Du kannst schon weiterbauen. Wer den Code eingibt, kommt in Dein Dorf und baut mit.')], [...link_, [t('Weiterbauen'), () => menu.close()], [t('Raum schliessen'), againstComputer]]);
  else menu.page(title, [before, code, t`${CIV_NAMES[OTHERS[0]!]} wartet auf jemanden. Sobald die andere Seite da ist, geht es von selbst los.`], [...link_, [t('Gegen den Computer spielen'), againstComputer], [t('Raum schliessen'), goAlone]]);
}

/** Connects the two, once the game stands. */
function setupPair(guest: Guest | null): void {
  const name = creating ? t('Dein Mitspieler') : CIV_NAMES[OTHERS[0]!];
  const alone: [string, () => void] = [creating ? t('Alleine weiterbauen') : t('Gegen den Computer weiterspielen'), againstComputer];
  pair = new Pair(sim, HUMAN, creating ? HUMAN : OTHERS[0]!, {
    room: () => roomPage(t('Zu zweit'), pair!.state === 'lost' ? t('Die Verbindung ist weg. Mit diesem Code kommt Dein Mitspieler zurück:') : t('Gib diesen Code Deinem Mitspieler:')),
    begin: () => {
      menu.close();
      [waiting, steppedAt] = [0, performance.now()];
      standStill(false);
      // who builds together has the banner of the host
      if (!creating || !guest) pair!.showBanner(writeBanner(bannerOf(HUMAN)));
      hud.say(guest && creating ? t('Du bist im Dorf. Baut zusammen!') : t`${name} ist da. ${creating ? t('Baut zusammen!') : t('Es geht los!')}`, 5000);
      sound.play('done');
    },
    lost: () => {
      standStill(true);
      if (decided) return;
      sound.play('refused');
      if (creating && !guest) return hud.say(t('Dein Mitspieler ist weg. Der Raum bleibt offen.'), 6000);
      if (guest) menu.page(t('Verbindung verloren'), [t`${name} ist nicht mehr erreichbar.`], [[t('Neu verbinden'), () => location.reload()], alone, [t('Beenden'), goAlone]]);
      else roomPage(t('Verbindung verloren'), t('Mit diesem Code kommt Dein Mitspieler zurück, und es geht weiter, wo Ihr wart:'));
    },
    trouble: (why) => menu.page(t('Zu zweit'), [TROUBLES[why]], [[t('Nochmals versuchen'), () => { pair!.code = ''; pair!.retry(); }], alone, [t('Beenden'), goAlone]]),
    paused: (on, byOther) => {
      standStill(on);
      if (byOther) hud.say(on ? t`${name} macht eine Pause.` : t('Es geht weiter.'), 4000);
    },
    knock: (sign) => {
      knocking = sign;
      if (sign !== null) sound.play('bell');
      if (sign !== null || pair!.state !== 'playing') roomPage(t('Zu zweit'), t('Gib diesen Code Deinem Mitspieler:'));
    },
    resigned: () => { resigned = !creating; },
    banner: (code) => {
      const theirs = readBanner(code);
      if (theirs) raise(creating ? HUMAN : OTHERS[0]!, theirs);
    },
    split: () => {
      console.warn('The two games are no longer the same, at', sim.time);
      hud.say(t('Die beiden Spiele waren nicht mehr gleich und werden abgeglichen.'), 6000);
      // comes back into the room and gets the game of the host
      if (guest) setTimeout(() => location.reload(), 1500);
    },
  }, creating);
  if (guest) {
    guests = pair;
    pair.join(guest);
  } else pair.host(pairAddress(), () => gameFor(creating ? HUMAN : OTHERS[0]!));
  if (awake) return;
  awake = true;
  keepAwake(() => { if (pair) frame(performance.now()); });
  element('pair').querySelector('button')!.addEventListener('click', () => {
    if (pair?.isPaused) pair.pause(false);
    else if (pair && pair.state !== 'playing') roomPage(t('Zu zweit'), t('Gib diesen Code Deinem Mitspieler:'));
  });
}
let awake = false;
/** Whatever the host says after the game was sent. */
let guests: Pair | null = null;

/** The same as long as this tab is open: whoever was let in once may come back. */
function ownCard(room: string): GuestCard {
  const key = `rts.card.${room}`;
  try {
    const old = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Partial<GuestCard> | null;
    if (old && Number.isInteger(old.sign) && SIGNS[old.sign!]) return { sign: old.sign!, pass: typeof old.pass === 'string' ? old.pass : undefined };
  } catch { /* a new one */ }
  return keepCard(room, { sign: crypto.getRandomValues(new Uint32Array(1))[0]! % SIGNS.length });
}
function keepCard(room: string, card: GuestCard): GuestCard {
  try { sessionStorage.setItem(`rts.card.${room}`, JSON.stringify(card)); } catch { /* then the host is asked again */ }
  return card;
}

/** The game of the host, and the connection to them. */
function visit(room: string): Promise<{ guest: Guest; terrain: Terrain; game: SavedGame }> {
  element('message').textContent = t`Verbinde mit ${room} …`;
  const card = ownCard(room);
  return new Promise((resolve, reject) => {
    const guest = new Guest(room, VERSION, {
      state: (raw) => {
        const { terrain, game } = (raw ?? {}) as { terrain?: Terrain; game?: SavedGame };
        if (!terrain || game?.format !== SAVE_FORMAT || game.look !== look) return reject(new Error(TROUBLES.version));
        resolve({ guest, terrain, game });
      },
      message: (raw) => guests?.hear(raw),
      lost: () => { if (guests) guests.lose(); else reject(new Error(TROUBLES.connect)); },
      trouble: (why) => reject(new Error(TROUBLES[why])),
      waits: () => { element('message').textContent = t`Dein Mitspieler wird gefragt, ob Du hereindarfst. Dein Zeichen: ${SIGNS[card.sign]}`; },
      pass: (pass) => keepCard(room, { ...card, pass }),
    }, undefined, undefined, card);
  });
}

/** One line at the top: the game stands still, and why. */
function updatePair(): void {
  const box = element('pair');
  const hangs = pair?.state === 'playing' && !pair.isPaused && performance.now() - steppedAt > 1500;
  const text = !pair || decided ? null : pair.state === 'sending' ? [t('Mitspieler kommt …'), '', ''] : knocking !== null ? [t('Jemand klopft an'), '', t('Ansehen')] : pair.state !== 'playing' ? [creating ? t('Raum offen') : t('Warte auf Mitspieler'), pair.code, t('Raum')] : pair.isPaused ? [t('Pause'), '', t('Weiter')] : hangs ? [t`Warte auf ${creating ? t('Mitspieler') : CIV_NAMES[OTHERS[0]!]} …`, '', ''] : null;
  box.hidden = !text || menu.isOpen;
  if (!text) return;
  box.querySelector('b')!.textContent = text[0]!;
  box.querySelector('span')!.textContent = text[1]!;
  box.querySelector('button')!.textContent = text[2]!;
  box.querySelector('button')!.hidden = !text[2];
}

/** What is being played and for how long, for the list of saved games. */
function inShort(): string {
  const minutes = Math.floor(sim.time / TICKS_PER_SECOND / 60);
  const time = minutes === 1 ? t('1 Minute') : t`${minutes} Minuten`;
  return creating ? t`${CIV_NAMES[HUMAN]} · Kreativmodus · ${time} gespielt` : t`${CIV_NAMES[HUMAN]} gegen ${inWords(OTHERS.map((civ) => CIV_NAMES[civ]))} · ${time} gespielt · Gegner ${RIVAL_NAMES[rivalLevel()]}`;
}

/** In ticks. Before the first minute there is nothing worth keeping. */
const [WORTH, KEEP_EVERY] = [60 * TICKS_PER_SECOND, 120 * TICKS_PER_SECOND];
let kept = { ever: false, at: 0 };
/** Another page is about to open, so what is saved must stay as it is. */
let leaving = false;
/** The game saves itself every two minutes, and at once when somebody goes away: a phone may close the page at any time. */
function keepGame(now = false): void {
  if (leaving || showing !== null || (paired && !creating) || practising || stress || (decided && !settled) || sim.time < WORTH || sim.time === kept.at || (!now && sim.time - kept.at < KEEP_EVERY)) return;
  const first = !kept.ever;
  // also when there is no room, or it would try again with every tick
  kept.at = sim.time;
  if (saves.keep(inShort(), saveGame(), Date.now(), first)) kept.ever = true;
}
/** Both are also read by app/loading.js. */
const [VISIT, BEGIN] = ['rts.visit', 'rts.begin'];
/** The same address once more, but for a new game, not for the main menu. */
function beginAgain(): void {
  try { sessionStorage.setItem(BEGIN, 'yes'); } catch { /* the main menu comes first */ }
  location.reload();
}
/** Somebody has just come here, or has loaded the page again. */
function isNewVisit(): boolean {
  try {
    const here = sessionStorage.getItem(VISIT);
    const begun = sessionStorage.getItem(BEGIN);
    sessionStorage.removeItem(BEGIN);
    sessionStorage.setItem(VISIT, 'yes');
    return !begun && (!here || performance.getEntriesByType('navigation').some((n) => (n as PerformanceNavigationTiming).type === 'reload'));
  } catch { return false; }
}
function setupKeeping(game: SavedGame | null, resumed: boolean): void {
  if (game) kept = { ever: resumed, at: sim.time };
  document.addEventListener('visibilitychange', () => { if (document.hidden) keepGame(true); });
  window.addEventListener('pagehide', () => keepGame(true));
  const last = saves.last();
  if (isNewVisit() && !isTitled && !offered && !paired && !game && !mission && !practising && !stress && showing === null && last && saves.get(last.id)?.format === SAVE_FORMAT) menu.welcome(last);
}

function standStill(on: boolean): void {
  // between two people a menu does not stop the clock
  paused = pair ? pair.waits : on;
  view.freeze(on);
}

let guide: Guide | null = null;
const guidePictures = new Map<string, string>();
/** Any building or unit of any people for the reference book, whoever plays; the models are only loaded now. */
async function guidePicture(manifest: Manifest, of: { civ: Civ; key: string; age: number } | { animal: string }): Promise<string | null> {
  const beast = 'animal' in of ? of.animal : null;
  // a horse is what is left of a rider
  const { civ, key, age } = 'animal' in of ? { civ: 'france' as Civ, key: 'hussar', age: 3 } : of;
  const name = beast ? `animal|${beast}` : `${civ}|${key}|${age}`;
  const known = guidePictures.get(name);
  if (known) return known;
  const house = manifest.buildings[civ]?.[key], figure = manifest.units[civ]?.[key];
  let subject: Subject;
  if (beast && beast !== 'horse') subject = subjectOf(animalFigure(beast));
  else if (house) subject = subjectOf(await placeModel(((age > 3 ? house.steam : undefined) ?? (age > 2 ? house.modern : undefined) ?? (age > 1 ? house.later : undefined) ?? house.files)[0]!, house.scale, civ));
  else if (figure) {
    const batch = await UnitBatch.create(figure, TEAMS[civ]!, 1, bannerTexture(civ));
    batch.units.push({ id: 0, civ, kind: key, x: 0, y: 0, z: 0, heading: 0.3, action: 'idle', time: 0, selected: false, struck: 0, beat: 0, ...(beast && { only: 'horse' as const }) });
    batch.update(0, 4, () => true);
    subject = { object: batch.group, ...poseOf(civ, key) };
  } else return null;
  const picture = withoutFog(() => takePortraits(renderer, new Map([[name, subject]]), [560, 340], true)).get(name)!;
  guidePictures.set(name, picture);
  return picture;
}
function setupGuide(manifest: Manifest): void {
  guide = new Guide(element('guide') as HTMLDialogElement, { own: HUMAN, paused: (on) => standStill(on || menu.isOpen), picture: (of) => guidePicture(manifest, of), speak: (voice, start, seconds) => void sound.recite(voice, start, seconds), song: (id) => sound.song(id), hush: (on) => sound.hush(on) });
  element('openguide').addEventListener('click', () => { element('openguide').blur(); guide!.open(); });
}

/** Where one was before drawing: the address and the saved game; and what the menu shows there. */
const [BACK_KEY, MAPS_KEY] = ['rts.back', 'rts.openMaps'];
/** The page for this drawing, always in a summer day, with somebody for each village. */
function drawOn(wanted: Plan): void {
  const mine = allOf(sides);
  const all = [...mine, ...PERIODS[periodOf(mine[0])].civs.filter((c) => !mine.includes(c))].slice(0, wanted.villages.length);
  location.search = new URLSearchParams({ mode: 'draw', map: 'drawn', own: all[0]!, rival: all[1]!, ...(all.length > 2 ? { more: all.slice(2).join(',') } : {}), season: 'summer', time: 'day', weather: 'fair', ...(PUBLIC || !params.has('look') ? {} : { look }), plan: writePlan(wanted) }).toString();
}
/** Back to the game, where the menu shows the maps, or the choices for a game on this one. */
function leaveDrawing(code: string | null): void {
  let back: { search: string; id: string | null } = { search: '', id: null };
  try {
    back = (JSON.parse(sessionStorage.getItem(BACK_KEY) ?? 'null') as typeof back | null) ?? back;
    sessionStorage.setItem(MAPS_KEY, code ?? '');
    if (back.id) sessionStorage.setItem(LOAD_KEY, back.id);
  } catch { /* a new game, without the menu */ }
  location.href = `${location.pathname}${back.search}`;
}
function openMaps(): void {
  try {
    const code = sessionStorage.getItem(MAPS_KEY);
    sessionStorage.removeItem(MAPS_KEY);
    if (code !== null) menu.openMaps(code && readPlan(code) ? code : null);
  } catch { /* nothing to show */ }
}

/** Nobody plays: the map is drawn. */
async function startDrawing(on: Plan): Promise<void> {
  document.body.classList.add('drawing');
  const manifest = await loadManifest(`./${look}/`);
  const [world, views] = await Promise.all([buildWorld(scene, manifest, []), BuildingViews.create(scene, manifest)]);
  const studio = new Drawing({
    scene, view, world, buildings: views, lakes, content: contentOf(manifest), maps: new OwnMaps(storage), canvas: renderer.domElement, colours: CIVS.map((civ) => SIDE_COLOURS[civ]), at: groundAt,
    script: async (name) => { const its = scripts.get(name ?? null); return its ? packScript(its) : ''; },
    open: drawOn, play: leaveDrawing, back: () => leaveDrawing(null),
    build: (code) => { location.search = new URLSearchParams({ map: 'drawn', plan: code, mode: 'creative', own: sides.own, rival: sides.rival }).toString(); },
  }, on, element('desk'));
  const draw = (now: number) => {
    const dt = Math.min(0.25, Math.max(0, now - last) / 1000);
    last = now;
    view.update(dt);
    fog.update(null, dt);
    studio.update(dt, now);
    lakes.update(dt, []);
    updateSun();
    renderer.render(scene, view.camera);
  };
  renderer.setAnimationLoop(draw);
  endLoading();
  document.body.classList.remove('loading');
  Object.assign(window, { poc: { studio, view, renderer, scene, onGround: groundAt, ready: true } });
}

const shelf = (): Shelf => ({ saves, maps: new OwnMaps(storage), scripts, storage });
function download(name: string, text: string): void {
  const link = Object.assign(document.createElement('a'), { download: name, href: URL.createObjectURL(new Blob([text], { type: 'application/json' })) });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

translatePage();
function setupMenu(): void {
  numberMap();
  menu = new Menu(element('menu') as HTMLDialogElement, {
    paused: (on) => standStill(on || !!guide?.isOpen || keyBoard.isOpen),
    saves: () => saves.list(),
    last: () => { const last = saves.last(); return last && saves.get(last.id)?.format === SAVE_FORMAT ? last : null; },
    speak: (wanted) => {
      chooseLanguage(wanted);
      keepGame(true);
      if (kept.ever) void openSaved(saves.last()!.id);
      else if (menu.isTitle) location.reload();
      else beginAgain();
    },
    toTitle,
    suggestion: () => t`Partie ${saves.named() + 1}`,
    save: async (name, replace) => {
      stayHere();
      return (await saves.save(name, inShort(), saveGame(), Date.now(), replace)) !== null;
    },
    load: (id) => void openSaved(id),
    backup: {
      write: async () => {
        keepGame(true);
        download(fileName(new Date()), await writeBackup(shelf(), Date.now()));
      },
      read: async (file) => (file.size > LARGEST_FILE ? null : readBackup(await file.text().catch(() => ''))),
      take: async (backup) => {
        stayHere();
        return resultOf(await takeIn(backup, shelf()));
      },
    },
    remove: (id) => saves.remove(id),
    season,
    daytime,
    weather,
    water: waterMap,
    size: mapSize,
    sides,
    civs: USUAL_NAMES,
    rules: custom && writeCustom(custom),
    play,
    mission,
    get pair() { return pair?.state === 'playing' && !decided ? { isPaused: () => pair!.isPaused, pause: (on: boolean) => pair!.pause(on), giveUp, together: creating } : null; },
    get invite() { return creating && pair?.state !== 'playing' ? () => (pair ? roomPage(t('Zusammen bauen'), t('Gib diesen Code Deinem Mitspieler:')) : setupPair(null)) : null; },
    buildTogether: () => { params.set('net', 'host'); for (const old of ['campaign', 'woods', 'daily']) params.delete(old); params.set('mode', 'creative'); leaving = true; location.search = params.toString(); },
    join: joinRoom,
    task: () => (mission && sim.time > 50 ? taskNow(TASKS[nameOf(mission)]!, sim.chronicle.of(HUMAN).deeds) : ''),
    fight,
    daily: playDaily,
    colour: (civ) => SIDE_COLOURS[civ],
    banner: {
      now: () => bannerOf(HUMAN), usual: BANNERS[HUMAN].banner, about: BANNERS[HUMAN].about,
      choose: (banner) => {
        raise(HUMAN, banner);
        keepBanner(HUMAN, writeBanner(banner));
        pair?.showBanner(writeBanner(banner));
      },
    },
    wonder: params.get('wonder') === 'on',
    start: era.start ?? USUAL_START,
    from: era.from ?? 1,
    maps: new OwnMaps(storage),
    templates: new Templates(storage),
    scripts: scripted ? () => shop?.open() : null,
    hasScript: (name) => scripts.get(name) !== null,
    plan: plan && writePlan(plan),
    build: (code, rules) => {
      for (const old of ['units', 'opponent', 'more', 'water', 'woods', 'seed', 'size', 'daily', 'campaign', 'net', ...ERA_KEYS]) params.delete(old);
      for (const [key, value] of Object.entries({ map: 'drawn', plan: code, mode: 'creative', ...(rules ? { rules } : {}) })) params.set(key, value);
      if (location.search === `?${params}`) location.reload();
      else location.search = params.toString();
    },
    draw: (code, name) => {
      keepGame(true);
      const id = kept.ever && kept.at === sim.time ? saves.last()?.id ?? null : null;
      try { sessionStorage.setItem(BACK_KEY, JSON.stringify({ search: location.search, id })); } catch { /* then a new game begins */ }
      const wanted = (code && readPlan(code)) || randomPlan(1 + Math.floor(Math.random() * 999_999), 2, 'small');
      handOver(writePlan(wanted), name);
      leaving = true;
      drawOn(wanted);
    },
    restart: (wanted, who, map, time, kind, sky, seed, wonder, when, size, two, drawn, rules, itsScript) => {
      rememberSeason(wanted);
      rememberDaytime(time);
      rememberWeather(sky);
      rememberWater(map);
      rememberSides(who);
      for (const chosen of ['season', 'time', 'weather', 'own', 'rival', 'more', 'water', 'woods', 'map', 'seed', 'size', 'plan', 'rules', 'script', 'daily', 'campaign', 'wonder', 'net', ...ERA_KEYS]) params.delete(chosen);
      if (two) for (const [key, value] of Object.entries({ net: 'host', own: who.own, rival: who.rival, season: wanted, time, weather: sky, map })) params.set(key, value);
      if (two) for (const test of ['units', 'opponent', 'mode']) params.delete(test);
      for (const key of ERA_KEYS) if (when?.[key]) params.set(key, String(when[key]));
      if (wonder) params.set('wonder', 'on');
      if (seed) params.set('seed', String(seed));
      if (size && size !== 'small') params.set('size', size);
      if (rules) params.set('rules', rules);
      if (itsScript) params.set('script', itsScript);
      if (map === 'drawn' && drawn) for (const [key, value] of Object.entries({ map, plan: drawn })) params.set(key, value);
      if (kind !== 'battle') params.set('mode', kind);
      else if (play !== 'battle') params.delete('mode');
      if (location.search === (params.size ? `?${params}` : '')) beginAgain();
      else location.search = params.toString();
    },
    sound,
    opponent: practising || creating || paired ? null : { names: RIVAL_NAMES, now: rivalLevel, choose: chooseRival },
    offline: () => isKept,
    edge: { now: edge, choose: (wanted) => { lieBeyond(wanted); rememberEdge(wanted); } },
    quality: { now: () => wantedQuality, choose: (wanted) => { chooseQuality(wanted); rememberQuality(wanted); } },
    options: { settled: () => pair !== null, now: () => options, choose: (chosen) => { options = chosen; rememberOptions(options); applyLimit(); } },
    keys: () => keyBoard.open(),
    guide: (page) => guide?.open(page),
    lessons: practising || paired ? null : () => { lessons = new Lessons(0, course); keepLessons(); },
    demo: () => openStage(0),
    practice: { name: practising ? t('Übungsplatz verlassen') : t('Übungsplatz'), go: () => changeMode(practising ? null : 'practice') },
    creative: { name: creating ? t('Kreativmodus verlassen') : t('Kreativmodus'), go: () => changeMode(creating ? null : 'creative') },
  });
  for (const [id, by] of [['slower', -1], ['faster', 1]] as const) element(id).addEventListener('click', () => { element(id).blur(); hud.say(setSpeed(changeSpeed(speed, by))); });
  element('north').addEventListener('click', () => { element('north').blur(); view.reset(); });
  element('openmenu').addEventListener('click', (e) => {
    (e.currentTarget as HTMLElement).blur();
    menu.open();
  });
}

const keyBoard = new KeyBoard(element('help') as HTMLDialogElement, { paused: (on) => standStill(on || menu.isOpen || !!guide?.isOpen), rules: () => guide?.open('rule:start') });

const DOUBLE_CLICK_MS = 400;

const groups = new Groups();
let speed = 1;
let lastIdle: number | null = null;
let lastCentre: number | null = null;

function setSpeed(to: number): string {
  if (pair?.state === 'playing') return t('Zu zweit läuft das Spiel für beide gleich schnell.');
  speed = to;
  const text = t`Tempo ${String(speed).replace('.', ',')}×`;
  element('pace').textContent = `${String(speed).replace('.', ',')}×`;
  element('speed').classList.toggle('other', speed !== 1);
  return text;
}

/** Select these units; `more` keeps what is selected already. */
function selectUnits(ids: number[], more = false): void {
  for (const unit of allUnits()) unit.selected = ids.includes(unit.id) || (more && unit.selected);
  selectionChanged(null);
}

function lookAt(ids: number[]): void {
  const units = allUnits().filter((u) => ids.includes(u.id));
  if (units.length) view.centre(units.reduce((s, u) => s + u.x, 0) / units.length, units.reduce((s, u) => s + u.z, 0) / units.length);
}

const nothingToDo = (citizens: boolean) =>
  [...sim.units.values()].filter((u) => u.owner === active && u.state === 'idle' && !u.fixes && (citizens ? isWorker(u.kind) : !isPeaceful(u.kind))).map((u) => u.id).sort((a, b) => a - b);

function selectIdle(citizens: boolean, all: boolean, more: boolean): void {
  const idle = nothingToDo(citizens);
  if (!idle.length) return hud.say(citizens ? t('Alle Bürger arbeiten.') : t('Kein Soldat ist frei.'));
  if (all) return selectUnits(idle);
  lastIdle = nextIdle(idle, lastIdle)!;
  selectUnits([lastIdle], more);
  lookAt([lastIdle]);
}

/** V: the own hero, pressed again also in the middle of the picture. */
function selectHero(): void {
  const hero = [...sim.units.values()].find((u) => u.owner === active && isHero(u.kind));
  if (!hero) return hud.say(t('Du hast keinen Helden. Das Stadtzentrum bildet ihn aus.'));
  const again = chosenHero() === hero;
  selectUnits([hero.id]);
  if (again) lookAt([hero.id]);
}

/** H: the town centre, the next one with every press. */
function selectTownCentre(): void {
  const centres = [...sim.buildings.values()].filter((b) => b.owner === active && b.type === 'town_center').map((b) => b.id);
  const id = nextIdle(centres, lastCentre);
  if (id === undefined) return hud.say(t('Kein Stadtzentrum vorhanden.'));
  lastCentre = id;
  const { x, z } = sim.buildings.get(id)!;
  for (const unit of allUnits()) unit.selected = false;
  selectionChanged(id);
  view.centre(x / SCALE, z / SCALE);
}

/** The groups as buttons: whom most of them are, and how they are. */
function groupButtons(): { key: number; civ: Civ; kind: string; count: number; health: number; active: boolean }[] {
  const chosen = new Set(selectedUnits().map((u) => u.id));
  return groups.living((id) => sim.units.has(id)).map(({ key, units: ids }) => {
    const units = ids.map((id) => sim.units.get(id)!);
    const kinds = new Map<string, number>();
    for (const u of units) kinds.set(u.kind, (kinds.get(u.kind) ?? 0) + 1);
    const kind = [...kinds].sort((a, b) => b[1] - a[1])[0]![0];
    const full = units.reduce((n, u) => n + (sim.fighter(u.owner, u.kind)?.health ?? 1), 0);
    return { key, civ: units[0]!.owner, kind, count: units.length, health: Math.round((100 * units.reduce((n, u) => n + u.health, 0)) / full), active: chosen.size === ids.length && ids.every((id) => chosen.has(id)) };
  });
}
function saveGroup(key: number, ids: number[]): void {
  groups.save(key, ids);
  hud.say(t`Gruppe ${key}: ${ids.length} ${ids.length === 1 ? t('Einheit') : t('Einheiten')}`);
}
function selectGroup(key: number, time: number, jump = false): void {
  const ids = groups.get(key, (id) => sim.units.has(id));
  const twice = groups.pressed(key, time);
  if (!ids.length) return;
  selectUnits(ids);
  if (twice || jump) lookAt(ids);
}

let lastRank = { kind: '', time: -1e9 };
/** All of a kind; a second click soon after shows where they are. */
function selectRank(kind: string, more: boolean, time: number): void {
  const ids = [...sim.units.values()].filter((u) => u.owner === active && u.kind === kind).map((u) => u.id);
  if (!ids.length) return;
  selectUnits(ids, more);
  if (lastRank.kind === kind && time - lastRank.time < 600) lookAt(ids);
  lastRank = { kind, time };
}

function groupKey(key: number, e: KeyboardEvent): void {
  const chosen = selectedUnits().map((u) => u.id);
  if (e.ctrlKey || e.metaKey) {
    if (chosen.length) saveGroup(key, chosen);
  } else if (e.shiftKey) {
    groups.add(key, chosen);
    hud.say(t`Gruppe ${key}: ${groups.get(key, (id) => sim.units.has(id)).length} Einheiten`);
  } else selectGroup(key, e.timeStamp, e.altKey);
}

/** A moves the camera only while no soldiers are selected. */
const ORDER_KEYS: Record<string, Order> = { KeyA: 'fight', KeyP: 'patrol', KeyT: 'hold', KeyJ: 'loose', KeyI: 'scout', KeyX: 'special', KeyN: 'torches', KeyM: 'form' };

let askTimer = 0;
function askForFavourite(until: number): void {
  asking = until;
  hud.asking(until > 0);
  clearTimeout(askTimer);
  if (until) askTimer = window.setTimeout(() => hud.asking(false), 3000);
}

/** All citizens go inside, or back to work. */
function ringBell(): void {
  if (practising || creating) return;
  const calm = sim.sheltered(active) > 0;
  sim.issue({ type: 'bell', owner: active, calm });
  sound.play('bell');
  hud.say(calm ? t('Entwarnung: Alle gehen zurück an die Arbeit.') : t('Die Glocke läutet: Alle Bürger in Sicherheit!'));
}

/** Signals in the sky, of the own side and its allies. */
const flares: { x: number; z: number; age: number; civ: Civ }[] = [];
function signal({ x, z }: Point): void {
  const [sx, sz] = steps({ x, z });
  sim.issue({ type: 'signal', owner: active, x: sx, z: sz });
}
function drawFlares(dt: number): void {
  for (const flare of [...flares]) {
    flare.age += dt;
    if (flare.age >= FLARE) flares.splice(flares.indexOf(flare), 1);
    else effects.flare(flare.x, groundHeight(flare.x, flare.z), flare.z, flare.age, new THREE.Color(SIDE_COLOURS[flare.civ]).getHex());
  }
}

/** The victory is celebrated: people jump, bells ring, and rockets go up if there is gunpowder. */
let feast: { seconds: number; powder: boolean; up: { x: number; z: number; age: number }[]; next: number } | null = null;
const rejoices = (u: SimUnit) => (u.owner === HUMAN || sim.pacts.relation(u.owner, HUMAN) === 'alliance') && !isBoat(u.kind) && !u.post && shapeOf(u.kind, u.owner).ring <= 1;
/** The story of the game is told when the first rockets have been seen. */
const BEFORE_STORY = 3500;
function celebrate(): boolean {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  feast = { seconds: 0, powder: sim.age[HUMAN] >= 2, up: [], next: 0 };
  for (let i = 0; i < 3; i++) window.setTimeout(() => sound.play('bell'), i * 1400);
  return true;
}
function drawFeast(dt: number): void {
  if (!feast) return;
  feast.seconds += dt;
  const plan = launches(feast.powder);
  while (feast.next < plan.length && plan[feast.next]!.at < feast.seconds) {
    const [x, z] = [view.target.x + plan[feast.next]!.x, view.target.z + plan[feast.next]!.z];
    feast.next++;
    if (feast.powder) feast.up.push({ x, z, age: 0 });
    else flares.push({ x, z, age: 0, civ: HUMAN });
  }
  for (const rocket of feast.up) {
    const before = rocket.age;
    rocket.age += dt;
    if (before < 1.1 && rocket.age >= 1.1) {
      heard.set(rocket.x, 0, rocket.z).applyMatrix4(view.camera.matrixWorldInverse);
      const { gain, pan } = loudness(heard.x, heard.y, view.viewHeight);
      sound.play('shot', { gain: gain * 0.5, pan });
    }
    if (rocket.age < ROCKET) effects.rocket(rocket.x, groundHeight(rocket.x, rocket.z), rocket.z, rocket.age);
  }
  feast.up = feast.up.filter((r) => r.age < ROCKET);
  if (feast.seconds > FEAST) feast = null;
}

/** Everybody leaves the chosen tower, or goes ashore from the chosen ships where they are. */
function getOut(): void {
  const building = chosenBuilding === null ? undefined : sim.buildings.get(chosenBuilding);
  if (building?.owner === active && building.aboard?.length) return sim.issue({ type: 'leave', owner: active, building: building.id });
  const ships = selectedUnits().map((u) => sim.units.get(u.id)!).filter((u) => u?.owner === active && u.aboard?.length);
  for (const u of ships) sim.issue({ type: 'unload', owner: active, units: [u.id], x: u.x, z: u.z });
  if (!ships.length) hud.say(t('Niemand da zum Aussteigen: Turm oder Schiff auswählen.'));
}

/** The two boards lie at the same place. */
function openStamps(): void {
  orderDesk.toggle(false);
  news.toggle(false);
  stampDesk.toggle();
}

/** The keys of the original, as far as we have what they do. */
function gameKey(e: KeyboardEvent): boolean {
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
  const combined = e.ctrlKey || e.metaKey || e.altKey;
  if (digit && !combined && e.timeStamp < asking) {
    const item = favourites.items[Number(digit[1]) - 1];
    askForFavourite(0);
    if (item) useFavourite(item);
    return true;
  }
  if (digit && !combined && shaping && soldiers().length) {
    const shape = shapesFor(soldiers())[Number(digit[1]) - 1];
    if (shape) giveOrder(`form:${shape}`);
    return true;
  }
  if (e.code === 'KeyB' && !combined) {
    askForFavourite(e.timeStamp + 3000);
    return true;
  }
  if (e.altKey && e.code === 'KeyF') {
    const ground = groundAt(pointer.x, pointer.y);
    if (ground && !e.repeat) signal(ground);
    return true;
  }
  if (e.code === 'KeyC' && e.shiftKey && !combined) {
    if (!e.repeat) openStamps();
    return true;
  }
  if (e.code === 'KeyC' && !e.altKey && !e.shiftKey) {
    if (!e.repeat) copyChosen();
    return true;
  }
  if (creating && (e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
    travel(e.key.toLowerCase() === 'z' && !e.shiftKey);
    return true;
  }
  // before the numbers: on a Swiss keyboard plus is Shift and 1
  if (!combined && (['+', '-'].includes(e.key) || e.code === 'KeyO' || e.code === 'KeyK')) hud.say(setSpeed(changeSpeed(speed, e.key === '+' || e.code === 'KeyO' ? 1 : -1)));
  else if (!combined && e.key.toLowerCase() === 'z') view.reset();
  else if (digit?.[1] === '0' && !combined) { if (!e.repeat) view.overview(); }
  else if (digit) groupKey(Number(digit[1]), e);
  else if (combined) return false;
  else if (e.code === 'KeyH') selectTownCentre();
  else if (e.code === 'KeyV') selectHero();
  else if (e.code === 'KeyU') getOut();
  else if (e.code === 'KeyG') { if (!e.repeat) ringBell(); }
  else if (e.code === 'Tab') selectIdle(true, false, e.shiftKey);
  else if (e.code === 'F1') keyBoard.open();
  else if (e.key.toLowerCase() === 'y') { if (!e.repeat) hud.muster(); }
  else if (e.code === 'KeyF' && tree) tree.toggle();
  else if (e.code === 'F4') element('info').hidden = !element('info').hidden;
  else if (e.code === 'F2') selectIdle(true, true, false);
  else if (e.code === 'Comma') selectIdle(false, false, e.shiftKey);
  else if (e.code === 'F3') selectIdle(false, true, false);
  else if (e.code in ORDER_KEYS && (soldiers().length || (e.code === 'KeyI' && builders().length))) {
    if (!e.repeat) giveOrder(ORDER_KEYS[e.code]!);
  } else return false;
  return true;
}

/** Who has turned a building once knows how. */
let knowsTurning = false;
/** Tells how the building at the pointer is turned; walls follow the pointer anyway, and fingers have a button for it. */
function sayTurning(): void {
  if (!placing || knowsTurning || hand.on) return;
  if (canStandAskew(placing.type)) hud.say(t('Mit R drehen, mit Umschalt+R fein drehen. Esc bricht ab.'), 4000);
  else if (isMovable(placing.type)) hud.say(t('Mit R drehen. Esc bricht ab.'), 4000);
}
/** R: by 45 degrees, with Shift by 15; walls and their like by a quarter. */
function turnIt(finely = false): void {
  if (placing) knowsTurning = true;
  if (putting) turned = (turned + 1) % 4;
  if (placing) placing.turns = turnedBy(placing.turns, !canStandAskew(placing.type) ? TURN_STEPS : finely ? 1 : 3);
}
/** The selected ones have something to do at this own building, rather than that one wants to see it. */
function wantsHands(site: SimBuilding): boolean {
  if (!site.done || site.damage > 0 || site.blaze) return builders().length > 0;
  if (site.type === 'farm') return workers().length > 0;
  if (site.type === 'dock') return selectedUnits().some((u) => isBoat(u.kind));
  if (site.type === 'trench' || site.type === 'powder') return selectedUnits().some((u) => u.kind === 'archer');
  if (isTower(site.type) || isFortress(site.type) || ON_WALL[site.type]) return selectedUnits().some((u) => !isWorker(u.kind));
  return workers().some((id) => { const u = sim.units.get(id); return u?.load && takes(u.kind, site.type, u.load.resource); });
}
/** With fingers: the next stroke is the line on which the troops line up, and whom one touches is added to the others. */
let lining = false;
let adding = false;
const canLineUp = () => selectedUnits().filter((u) => commands(u.civ) && !isBoat(u.kind)).length > 1;
/** The buttons that fingers need instead of Escape, R, Shift and the right mouse button. */
function updateFingers(): void {
  const busy = Boolean(placing || putting || aiming || taking || lining);
  const chosen = busy || chosenBuilding !== null || selectedUnits().length > 0;
  element('fingers').hidden = !hand.on || !chosen;
  element('turn').hidden = (!placing && !putting) || putting === FRAME;
  element('inline').hidden = busy || !canLineUp();
  element('more').hidden = busy || !selectedUnits().some((u) => commands(u.civ));
  if (element('more').hidden && !busy) adding = false;
  element('more').setAttribute('aria-pressed', String(adding));
  const label = busy ? t('Abbrechen') : t('Auswahl lösen');
  if (element('letgo').textContent !== label) element('letgo').textContent = label;
}

function setupInput(): void {
  view.taken = (code) => code in ORDER_KEYS && soldiers().length > 0;
  const canvas = renderer.domElement;
  const marquee = element('marquee');
  let start: { x: number; y: number } | null = null;
  let lastClick = { time: 0, unit: 0 };
  let lastSite: { time: number; id: number | null } = { time: 0, id: null };
  /** The right button is down, and the map goes along with the mouse as soon as it moves. */
  let drag: { x: number; y: number; moves: boolean } | null = null;
  const endDrag = () => {
    drag = null;
    view.held = false;
    canvas.classList.remove('pushing');
  };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointermove', (e) => {
    Object.assign(pointer, { x: e.clientX, y: e.clientY });
    Object.assign(hover, { inside: e.target === canvas, fight: e.ctrlKey, queue: e.shiftKey });
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (isTouch(e)) return; // see fingers()
    Object.assign(pointer, { x: e.clientX, y: e.clientY });
    if (e.button === 0) begin();
    if (e.button === 0 && placing) {
      placeBuilding(e.shiftKey);
      canvas.setPointerCapture(e.pointerId);
    }
    else if (e.button === 0 && taking) takeAt(e.clientX, e.clientY);
    else if (e.button === 0 && putting === FRAME) {
      start = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
    else if (e.button === 0 && putting) {
      const ground = groundAt(e.clientX, e.clientY);
      if (ground && !plantOrAdorn(ground, false, e.shiftKey)) putAt(ground, e.shiftKey);
      canvas.setPointerCapture(e.pointerId);
    }
    else if (e.button === 0 && aiming) {
      const ground = groundAt(e.clientX, e.clientY);
      if (ground && !(aiming === 'patrol' && !e.shiftKey && guardAt(e.clientX, e.clientY))) aimAt(ground, e.shiftKey, { x: e.clientX, y: e.clientY });
    }
    else if (e.button === 0) {
      start = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    } else if (e.button === 1) {
      e.preventDefault(); // or some browsers begin to scroll
      canvas.setPointerCapture(e.pointerId);
    } else if (e.button === 2) {
      const left = !placing && !putting && !aiming && !taking && selectedUnits().filter((u) => commands(u.civ) && !isBoat(u.kind)).length > 1 ? groundAt(e.clientX, e.clientY) : null;
      canvas.setPointerCapture(e.pointerId);
      if (!left) { drag = { x: e.clientX, y: e.clientY, moves: false }; return; } // a click or a push: see when he lets go
      line = { x: e.clientX, y: e.clientY, left: { x: left.x, z: left.z }, right: null }; // the same with a line
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (isTouch(e)) return;
    if (e.buttons & 1 && putting && (page === 'nature' || page === 'animals' || putting === 'paving')) {
      const ground = groundAt(e.clientX, e.clientY);
      if (ground) plantOrAdorn(ground, true, e.shiftKey);
    }
    if (e.buttons & 1 && taking && scraping) {
      const ground = groundAt(e.clientX, e.clientY);
      if (ground) scrape(ground);
    }
    if (line && Math.hypot(e.clientX - line.x, e.clientY - line.y) > LINE_PIXELS) {
      const right = groundAt(e.clientX, e.clientY);
      if (right) line.right = { x: right.x, z: right.z };
    }
    if (drag && !drag.moves && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > PUSH_PIXELS) {
      drag.moves = view.held = true;
      canvas.classList.add('pushing');
    }
    if (drag?.moves) {
      view.push(e.clientX - drag.x, e.clientY - drag.y);
      Object.assign(drag, { x: e.clientX, y: e.clientY });
    }
    if (start) drawFrame(start.x, start.y, e.clientX, e.clientY);
    if (e.buttons & 4) view.turn(-e.movementX * 0.006);
  });
  const drawFrame = (x0: number, y0: number, x1: number, y1: number) => {
    const r = normaliseRect(x0, y0, x1, y1);
    Object.assign(marquee.style, {
      display: 'block', left: `${r.left}px`, top: `${r.top}px`,
      width: `${r.right - r.left}px`, height: `${r.bottom - r.top}px`,
    });
  };
  const finish = (e: PointerEvent) => {
    if (isTouch(e)) return;
    if (e.button === 2 && drag) {
      const { x, y, moves } = drag;
      endDrag();
      if (!moves) rightClick(x, y, { fight: e.ctrlKey, queue: e.shiftKey });
      return;
    }
    if (e.button === 2 && line) {
      const { x, y, left, right } = line;
      line = null;
      const how = { fight: e.ctrlKey, queue: e.shiftKey };
      if (!right) rightClick(x, y, how);
      else if (selectedUnits().length) sendInLine(left, right, how);
      return;
    }
    if (e.button === 0 && placing?.from) return buildWall(e.shiftKey);
    if (!start || e.button !== 0) return;
    if (putting === FRAME) frameStamp(start.x, start.y, e.clientX, e.clientY);
    else choose(start.x, start.y, e.clientX, e.clientY, e.shiftKey, e.timeStamp);
    start = null;
    marquee.style.display = 'none';
  };
  /** A click, or a frame from one corner to the other. */
  const choose = (x0: number, y0: number, x1: number, y1: number, add: boolean, time: number) => {
    const units = allUnits().filter((u) => u.action !== 'death' && shown(u));
    const points = units.map(onScreen);
    const r = normaliseRect(x0, y0, x1, y1);
    const isClick = r.right - r.left < 5 && r.bottom - r.top < 5;
    const hit = isClick ? pick(points, x1, y1, Math.max(hand.on ? 24 : 14, (innerHeight / view.viewHeight) * 0.35)) : -1;
    const clicked = units[hit];
    const twice = clicked !== undefined && clicked.id === lastClick.unit && time - lastClick.time < DOUBLE_CLICK_MS;
    lastClick = { time: twice ? 0 : time, unit: clicked?.id ?? 0 };
    const same = twice ? sameKind(units, points, clicked, { left: 0, top: 0, right: innerWidth, bottom: innerHeight }) : null;
    if (!add) for (const unit of allUnits()) unit.selected = false; // also those out of sight
    units.forEach((unit, i) => {
      const inside = same ? same[i]! : isClick ? i === hit : inRect(r, points[i]!.x, points[i]!.y);
      unit.selected = inside || (add && unit.selected);
    });
    // a frame around both sides takes only the own units
    if (!isClick && units.some((u) => u.selected && commands(u.civ))) for (const u of units) u.selected &&= commands(u.civ);
    const ground = groundAt(x1, y1);
    castPointer(x1, y1);
    const site = isClick && hit < 0 ? buildings.pick(raycaster, ground) : null;
    const again = site !== null && site === lastSite.id && time - lastSite.time < DOUBLE_CLICK_MS;
    lastSite = { time, id: site };
    selectionChanged(site);
    wholeLine = again && chosenBuilding !== null;
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', (e) => {
    if (isTouch(e)) return;
    endDrag(); placing = null; start = line = null; marquee.style.display = 'none'; });
  const letGo = () => {
    placing = putting = null;
    taking = lining = false;
    line = null;
    setAiming(false);
    choosePlaced();
  };
  // out of a panel onto the map: it goes along with the pointer, and stands where one lets go
  let over = false;
  canvas.addEventListener('dragenter', () => {
    if (over || !carried.start) return;
    over = true;
    letGo();
    carried.start();
  });
  canvas.addEventListener('dragover', (e) => {
    if (!over || !(placing || putting)) return;
    e.preventDefault();
    Object.assign(pointer, { x: e.clientX, y: e.clientY });
    hover.inside = true;
  });
  const noDrag = () => {
    if (!over) return;
    over = false;
    letGo();
  };
  canvas.addEventListener('dragleave', noDrag);
  canvas.addEventListener('drop', (e) => {
    if (!over) return;
    e.preventDefault();
    Object.assign(pointer, { x: e.clientX, y: e.clientY });
    const ground = groundAt(e.clientX, e.clientY);
    if (placing) {
      placeBuilding(false);
      if (placing?.from) buildWall(false);
    } else if (ground && putting && !plantOrAdorn(ground)) putAt(ground, false);
    noDrag();
  });
  addEventListener('dragend', () => { noDrag(); carried.start = null; });
  const busy = () => Boolean(placing || putting || aiming || taking || lining);
  /** One tap does what the left and the right mouse button do: own people and buildings are chosen, everything else is an order. */
  const tap = (x: number, y: number, time: number) => {
    const mine = selectedUnits().some((u) => commands(u.civ));
    const units = allUnits().filter((u) => u.action !== 'death' && shown(u));
    const hit = units[pick(units.map(onScreen), x, y, Math.max(24, (innerHeight / view.viewHeight) * 0.35))];
    const onBoard = hit?.kind === 'transport' && mine;
    if (adding && hit && commands(hit.civ)) return choose(x, y, x, y, true, time);
    if (mine && (!hit || !commands(hit.civ) || onBoard)) {
      castPointer(x, y);
      const site = sim.buildings.get(buildings.pick(raycaster, groundAt(x, y)) ?? -1);
      if (onBoard || !site || !commands(site.owner) || wantsHands(site)) return rightClick(x, y, { fight: false, queue: false });
    }
    choose(x, y, x, y, false, time);
  };
  const lead = (x: number, y: number, phase: 'start' | 'move' | 'end' | 'stop') => {
    Object.assign(pointer, { x, y });
    const paints = putting && (page === 'nature' || page === 'animals');
    const ground = groundAt(x, y);
    if (lining) {
      if (phase === 'start') line = ground && { x, y, left: { x: ground.x, z: ground.z }, right: null };
      else if (line && ground && phase !== 'stop' && Math.hypot(x - line.x, y - line.y) > LINE_PIXELS) line.right = { x: ground.x, z: ground.z };
      if (phase === 'start' || phase === 'move') return;
      if (phase === 'end' && line?.right) sendInLine(line.left, line.right, { fight: false, queue: false });
      lining = false;
      line = null;
      return;
    }
    if (putting === FRAME) {
      if (phase === 'start') start = { x, y };
      else if (phase === 'move' && start) drawFrame(start.x, start.y, x, y);
      else {
        marquee.style.display = 'none';
        if (phase === 'end' && start) frameStamp(start.x, start.y, x, y);
        start = null;
      }
      return;
    }
    if (phase === 'stop') {
      if (placing) placing.from = undefined;
    } else if (phase === 'start') {
      begin();
      if (placing && isLine(placing.type)) placeBuilding(false);
      else if (paints && ground) plantOrAdorn(ground);
    } else if (phase === 'move') {
      if (paints && ground) plantOrAdorn(ground, true);
    } else if (placing?.from) buildWall(false);
    else if (placing) placeBuilding(false);
    else if (taking) takeAt(x, y);
    else if (putting) { if (ground && !paints) putAt(ground, false); }
    else if (aiming && ground && !(aiming === 'patrol' && guardAt(x, y))) aimAt(ground, false, { x, y });
  };
  listen(canvas, {
    tap, lead, leads: busy, push: (dx, dy) => view.push(dx, dy), pinch: (factor) => view.zoom(1 / factor), twist: (angle) => view.turn(angle),
    frame: (x0, y0, x1, y1, phase) => {
      if (phase === 'draw') return drawFrame(x0, y0, x1, y1);
      marquee.style.display = 'none';
      if (phase === 'stop') return;
      // held without drawing: the other mouse button
      if (Math.hypot(x1 - x0, y1 - y0) < 12) rightClick(x0, y0, { fight: false, queue: false });
      else choose(x0, y0, x1, y1, adding, 0);
    },
  });
  addEventListener('pointerdown', (e) => {
    hand.on = isTouch(e);
    document.body.classList.toggle('byhand', hand.on);
  }, true);
  element('letgo').addEventListener('click', () => {
    if (busy()) return letGo();
    for (const unit of allUnits()) unit.selected = false;
    selectionChanged(null);
  });
  element('turn').addEventListener('click', () => turnIt());
  element('more').addEventListener('click', () => { adding = !adding; });
  element('inline').addEventListener('click', () => {
    lining = true;
    hud.say(t('Ziehe jetzt eine Linie auf dem Boden.'), 2500);
  });
  addEventListener('keydown', (e) => {
    if (menu.isOpen || guide?.isOpen || keyBoard.isOpen || shop?.isOpen) return;
    // before the keys: on a Swiss keyboard the question mark is Shift and another one
    if (e.key === '?' && guide) { e.preventDefault(); return guide.open(hud.hint.about); }
    const knob = KNOB_KEYS.indexOf(e.code);
    if (knob >= 0 && script && scriptKnobs[knob]) { e.preventDefault(); if (!e.repeat) script.press(scriptKnobs[knob].id); return; }
    if (gameKey(e)) return e.preventDefault(); // otherwise the browser changes tab, focus or searches
    if (e.code === 'KeyL') {
      params.set('look', LOOKS[(LOOKS.indexOf(look) + 1) % LOOKS.length]!);
      location.search = params.toString();
    }
    if (e.code === 'Escape' && wheel.isOpen) { e.preventDefault(); return wheel.close(); }
    if (e.code === 'Escape' && orderDesk.isOpen) return orderDesk.toggle(false);
    if (e.code === 'Escape' && stampDesk.isOpen && !putting) return stampDesk.toggle(false);
    if (e.code === 'Escape' && news.isOpen) return news.toggle(false);
    if (e.code === 'Escape') {
      e.preventDefault(); // or the browser would close the menu again at once
      if (line) return void (line = null);
      if (tree?.isOpen && !placing && !putting && !aiming && !taking) tree.toggle(false);
      else if (!placing && !putting && !aiming && !taking) menu.open();
      letGo();
    }
    if (e.code === 'KeyM' && maySend(e) && !soldiers().length) moveChosen();
    if (e.code === 'KeyR') turnIt(e.shiftKey);
    // a Chromebook has only the one key
    if ((e.code !== 'Delete' && e.code !== 'Backspace') || !maySend(e)) return;
    if (creating) {
      begin();
      deed({ do: 'remove', ids: [...(chosenBuilding === null ? [] : wholeLine ? chosenStretch().map((b) => b.id) : [chosenBuilding]), ...selectedUnits().map((u) => u.id)] });
      return;
    }
    tearDown();
    for (const unit of selectedUnits()) if (commands(unit.civ)) sim.issue({ type: 'kill', owner: unit.civ as Civ, units: [unit.id] });
  });
}

function tearDown(): void {
  const chosen = siteOf(chosenBuilding);
  if (chosen?.owner !== active) return;
  if (chosen.crew) return sim.issue({ type: 'cancel', owner: active, building: chosen.id });
  if (wholeLine) {
    for (const piece of chosenStretch()) sim.issue({ type: piece.done ? 'demolish' : 'cancel', owner: active, building: piece.id });
    return;
  }
  if (sim.isLast(chosen)) hud.say(t('Das ist Dein letztes Gebäude. Ohne es hättest Du verloren.'));
  else sim.issue({ type: chosen.done ? 'demolish' : 'cancel', owner: active, building: chosen.id });
}

let options = rememberedOptions();
/** Only in a free battle: missions, sieges and the game of the day are made without them. */
const wolvesWanted = () => options.wolves && !options.spare && play === 'battle' && !pair && !creating && !practising && !mission && !stress && !isDry && !params.has('daily') && params.get('wolves') !== 'off';
/** The simulation follows what was chosen, also in a game that was saved with the other choice. */
function applyLimit(): void {
  if (pair) return; // it was settled by the host
  if (sim.crowd === options.limit) sim.issue({ type: 'limit', on: options.limit });
  if (sim.spared !== options.spare) sim.issue({ type: 'spare', on: options.spare });
  if (sim.wolves !== wolvesWanted()) sim.issue({ type: 'wolves', on: wolvesWanted() });
  if (sim.whole !== options.whole) sim.issue({ type: 'whole', on: options.whole });
}

let sureUntil = 0;
let growled = -Infinity;
/** Whoever wants to be asked before somebody is sent away or something is torn down presses the key twice. */
function maySend(e: KeyboardEvent): boolean {
  if (e.repeat) return false;
  const people = selectedUnits().filter((u) => creating || commands(u.civ)).length;
  const building = chosenBuilding === null ? undefined : sim.buildings.get(chosenBuilding);
  if (!options.sure || (!people && !building) || e.timeStamp < sureUntil) {
    sureUntil = 0;
    return true;
  }
  sureUntil = e.timeStamp + 3000;
  hud.say(t`${building ? t('Wirklich abreissen?') : t`Wirklich ${people === 1 ? t('eine Einheit') : t`${people} Einheiten`} entlassen?`} Dann nochmals drücken.`, 3000);
  return false;
}

const flat = new THREE.Object3D();
/** Arrowheads where they will stand, pointing to where they will look. */
function updateLine(): void {
  const { chosen, places: rows } = line?.right ? lineOfTroops(line.left, line.right) : { chosen: [], places: [] };
  const heading = line?.right ? lineHeading(line.left, line.right) : 0;
  const shape = shapeNow(chosen);
  const { spots, more } = shape && line?.right ? arrange(chosen, shape, ...onLine(line.left, line.right), Math.hypot(line.right.x - line.left.x, line.right.z - line.left.z)) : { spots: [], more: rows };
  const at = putting === CLONES && hover.inside ? groundAt(pointer.x, pointer.y) : null;
  const places = at ? clones.map((c) => ({ x: at.x + c.dx, z: at.z + c.dz })) : [...spots, ...more];
  places.slice(0, 1000).forEach((place, i) => {
    layDown(flat, place.x, place.z);
    flat.rotateY(spots[i] ? Math.atan2(...spots[i].toward) : heading);
    flat.scale.setScalar(1);
    flat.updateMatrix();
    slotMarks.setMatrixAt(i, flat.matrix);
  });
  slotMarks.count = Math.min(places.length, 1000);
  slotMarks.instanceMatrix.needsUpdate = true;
}

function updateRings(): number {
  let count = 0;
  for (const unit of allUnits()) {
    if (!unit.selected || count >= 1000 || !shown(unit)) continue;
    layDown(flat, unit.x, unit.z);
    flat.scale.setScalar(shapeOf(unit.kind, unit.civ).ring);
    flat.updateMatrix();
    ring.setMatrixAt(count++, flat.matrix);
  }
  ring.count = count;
  ring.instanceMatrix.needsUpdate = true;
  return count;
}

/** Light that falls on the ground: from windows, and from everything that burns. */
/** In the left hand. */
const torches = () => (sim.isNight ? allUnits().filter((u) => u.action !== 'death' && !u.flight && u.kind !== 'searchlight' && carriesTorch({ id: u.id, kind: u.kind, owner: u.civ as Civ, dimmed: sim.units.get(u.id)?.dimmed }) && shown(u)) : []);

/** Fire baskets in the villages and from the creative mode, as far as one sees them; they burn when it gets dark. */
const inVillages = CIVS.flatMap((civ) => villagePlacements(civ).filter((p) => p.name === 'brazier'));
function* baskets(): Iterable<Point & { lit: number }> {
  if (!isDark) return;
  const burns = (x: number, z: number) => sees(x, z) && litAt(x, z) > 0.05;
  for (const { x, z } of inVillages) if (burns(x, z)) yield { x, z, lit: litAt(x, z) };
  for (const o of sim.ornaments.values()) if (o.name === 'brazier' && burns(o.x / SCALE, o.z / SCALE)) yield { x: o.x / SCALE, z: o.z / SCALE, lit: litAt(o.x / SCALE, o.z / SCALE) };
}
const lights = new Map<number, Spot[]>();
/** Houses do not move, so their windows are looked for only once. */
function windowsOf(b: SimBuilding): Spot[] {
  let spots = lights.get(b.id);
  if (!spots) lights.set(b.id, (spots = windowLight({ id: b.id, type: b.type, x: b.x / SCALE, z: b.z / SCALE, halfX: b.halfX / SCALE, halfZ: b.halfZ / SCALE })));
  return spots;
}
const beams = new Beams(scene);
let shining: Beam[] = [];
/** Searchlights follow the nearest enemy one sees; without any they look around. */
function shineSearchlights(dt: number): void {
  shining = [];
  if (sim.isNight) for (const u of allUnits()) {
    if (u.kind !== 'searchlight' || u.action === 'death' || !shown(u) || sim.units.get(u.id)?.dimmed) continue;
    const [foe] = u.action === 'walk' ? [] : allUnits().filter((o) => o.action !== 'death' && sim.hostile(o.civ as Civ, u.civ as Civ) && shown(o) && Math.hypot(o.x - u.x, o.z - u.z) < SEARCHLIGHT.sight).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z));
    if (foe) u.heading = turnTowards(u.heading, foe.x - u.x, foe.z - u.z, dt * 0.4);
    const turn = u.heading + (foe || u.action === 'walk' ? 0 : 0.5 * Math.sin(performance.now() / 2600 + u.id));
    shining.push({ x: u.x + Math.sin(u.heading) * 0.27, y: u.y + 0.4, z: u.z + Math.cos(u.heading) * 0.27, turn, long: SEARCHLIGHT.sight });
  }
  beams.update(shining);
}
function* lamps(): Iterable<Lamp> {
  for (const { x, z, lit } of baskets()) yield { x, z, r: 2.4, strength: 0.7 * lit, seed: x, fire: true };
  if (LIGHT.glow >= 0.4) for (const { id, x, z, open } of buildings.lights()) {
    yield { x, z, r: open ? 6 : 4, strength: 0.65, seed: id, fire: open };
    // a lamp with mirrors goes round
    if (!open) for (const way of [0, Math.PI]) for (let far = 1.2; far < 9.5; far *= 1.28) {
      const turn = performance.now() / 2600 + id + way;
      yield { x: x + Math.cos(turn) * far, z: z + Math.sin(turn) * far, r: 0.6 + far * 0.28, strength: 0.5 - far * 0.03, seed: id, fire: false };
    }
  }
  for (const u of torches()) yield { x: u.x, z: u.z, r: 1.7, strength: 0.34 + 0.04 * Math.sin(performance.now() / 110 + u.id), seed: u.id, fire: false };
  for (const { x, z, turn, long } of shining) for (let far = 1.4; far < long; far *= 1.16) {
    yield { x: x + Math.sin(turn) * far, z: z + Math.cos(turn) * far, r: 0.35 + far * 0.13, strength: 0.42 - far * 0.022, seed: 0, fire: false, cold: true };
  }
  for (const b of buildings.drawn()) {
    if (!b.done) continue;
    const [x, z] = [b.x / SCALE, b.z / SCALE];
    const wide = Math.max(b.halfX, b.halfZ) / SCALE;
    if (b.blaze || b.burning) yield { x, z, r: wide + 3.2, strength: b.type === 'trench' ? 0.5 : 1.2, seed: b.id, fire: true };
    else {
      const lit = litAt(x, z);
      if (lit > 0.02) for (const [i, s] of windowsOf(b).entries()) yield { x: s.x, z: s.z, r: s.r, strength: s.strength * lit, seed: b.id + i * 1.9, fire: false, falls: s };
    }
  }
  for (const r of sim.rollers) if (sees(r.x / SCALE, r.z / SCALE)) yield { x: r.x / SCALE, z: r.z / SCALE, r: 2.2, strength: 1.2, seed: r.id, fire: true };
  for (const w of wrecks) if (sees(w.x, w.z)) yield { x: w.x, z: w.z, r: 3, strength: 1.2, seed: w.x, fire: true };
}
/** Seconds soldiers cheer when they got a drink. */
const CHEERS = 6;
const chains = new Chains(scene);
const seaMines = new SeaMines(scene);
/** The mines this player may see. */
const knownMines = () => sim.mines.filter((m) => sim.knowsMine(active, m) || commands(m.owner));
const glow = isDark ? new Glow(scene, LIGHT.glow) : null;

const CLOUDED = new THREE.Color(0x9fb0c8);
let night: boolean | null = null;
/** Evening comes, and morning. */
function updateDaylight(frame: number): void {
  if (practising) passTime(paused ? 0 : frame);
  else if (daytime !== 'turn') return;
  const now = darkness(sim.time);
  lightAt(now);
  shade(now.dark);
  lakes.turn(LIGHT.from);
  sun.color.copy(LIGHT.sun);
  sun.intensity = LIGHT.sunLight;
  heaven.color.copy(LIGHT.sky);
  heaven.groundColor.copy(LIGHT.earth);
  heaven.intensity = LIGHT.skyLight;
  for (const marks of [ring, slotMarks]) marks.material.color.copy(LIGHT.ring);
  glow!.set(LIGHT.glow);
  lightWindows(lampHour(now.dark));
  if (!practising && night !== null && night !== sim.isNight) hud.say(sim.isNight ? t('Es wird Nacht: Deine Leute sehen weniger weit, aber Fackeln und Brände von weitem.') : t('Ein neuer Tag bricht an: Deine Leute sehen wieder weiter.'), 6000);
  night = sim.isNight;
}
let raining = false;
/** Trees that lightning has struck, and for how long they have been burning, in seconds. */
const struck: { key: string; x: number; z: number; age: number }[] = [];
const TREE_BURNS = 9;
const CROWN = 1.1;
/** The tree closest to where lightning comes down, if there is one. It splinters, burns for a while in the rain and stays brown. */
function struckTree(x: number, z: number): { x: number; z: number; high: number } | null {
  const away = (t: Point) => Math.hypot(t.x - x, t.z - z);
  const tree = [...standing.values()].filter((t) => t.source === 'wood' && away(t) < 5 && sees(t.x, t.z) && !struck.some((s) => s.key === t.key)).sort((a, b) => away(a) - away(b))[0];
  if (!tree) return null;
  const y = groundHeight(tree.x, tree.z);
  struck.push({ key: tree.key, x: tree.x, z: tree.z, age: 0 });
  debris.scatter({ x: tree.x, y: y + CROWN * 0.6, z: tree.z, halfX: 0.3, halfZ: 0.3, high: 0.5 }, 12, 0, { x: tree.x, z: tree.z, power: 1.5 });
  return { x: tree.x, z: tree.z, high: y + CROWN };
}
/** They have burnt down, or are about to. */
const charred = new Set<number>();
function burnTrees(dt: number, seconds: number, burning: Point[]): void {
  // whole woods, which spies have set on fire; far too many flames at once would only cost time
  let flames = 0;
  for (const d of sim.deposits.values()) {
    if (!d.burns || flames > 60) continue;
    const [x, z] = [d.x / SCALE, d.z / SCALE];
    const part = (sim.time - d.burns.since) / (SPY.wood.seconds * TICKS_PER_SECOND);
    scenery.char(d.key, Math.min(1, part * 1.2));
    if (!sees(x, z)) continue;
    flames++;
    charred.add(d.id);
    const size = Math.min(1, part * 5) * (1.9 - 0.8 * part);
    const y = groundHeight(x, z);
    for (let i = 0; i < 4; i++) effects.fire(x + Math.sin(i * 2.4 + d.id) * 0.13 * i, y + CROWN * (0.95 - i * 0.24), z + Math.cos(i * 2.4 + d.id) * 0.13 * i, size, seconds, d.id + i * 1.7, i ? 0 : 5);
    burning.push({ x, z });
  }
  for (const tree of struck) {
    if (tree.age >= TREE_BURNS) continue;
    tree.age += dt;
    scenery.char(tree.key, Math.min(1, tree.age / (TREE_BURNS * 0.7)));
    if (!sees(tree.x, tree.z)) continue;
    const left = 1 - tree.age / TREE_BURNS;
    const y = groundHeight(tree.x, tree.z);
    for (let i = 0; i < 5; i++) effects.fire(tree.x + Math.sin(i * 2.4) * 0.09 * i, y + CROWN * (0.95 - i * 0.12), tree.z + Math.cos(i * 2.4) * 0.09 * i, 0.35 + 0.7 * left, seconds, tree.x + i * 1.7, i ? 0 : 5);
    burning.push(tree);
  }
}
const storm = rainfall ? new Storm(scene, (x, z, delay) => { heard.set(x, 0, z).applyMatrix4(view.camera.matrixWorldInverse); sound.play('thunder', { gain: Math.max(0.35, loudness(heard.x, heard.y, view.viewHeight).gain), pan: Math.max(-0.7, Math.min(0.7, heard.x / view.viewHeight)) }, delay); }, struckTree, era.year === 1859 ? 1 : undefined) : null; // the thunderstorm of Solferino belongs to the story
const FLASH = new THREE.Color(0xdfe8ff);
/** Clouds, drops, the noise, and a word when it begins. */
function updateRain(dt: number): void {
  if (!rainfall) return;
  const hard = hardAt(sim.time) / 100;
  // the clouds are there a little before the rain, and leave later
  const clouds = Math.max(hard, hardAt(sim.time + 6 * TICKS_PER_SECOND) / 100, hardAt(Math.max(0, sim.time - 6 * TICKS_PER_SECOND)) / 100);
  sun.intensity = LIGHT.sunLight * (1 - 0.62 * clouds);
  sun.color.copy(LIGHT.sun).lerp(CLOUDED, clouds);
  heaven.intensity = LIGHT.skyLight * (1 - 0.12 * clouds);
  heaven.color.copy(LIGHT.sky).lerp(CLOUDED, clouds * 0.8);
  const flash = storm?.update(hard, paused ? 0 : dt, view.target, view.viewHeight, view.camera) ?? 0;
  if (flash) {
    heaven.intensity += flash * 2.6;
    heaven.color.lerp(FLASH, flash);
  }
  rainfall.update(hard, view.target, view.viewHeight, paused ? 0 : dt);
  PUDDLES.wet.value = wetnessAt(sim.time);
  PUDDLES.time.value += paused ? 0 : dt;
  sound.rain(paused ? 0 : hard);
  if (sim.pours && !raining) hud.say(t('Es regnet: Feuer gehen aus, nasses Pulver lädt langsamer, und Pferde versinken im Schlamm.'), 6000);
  raining = sim.pours;
}

const DUSTY = new THREE.Color(gales === 'sand' ? 0xf0d3a2 : 0xc9d3e4);
let stormy = false;
/** Snowstorm or sandstorm: swathes, the wind, and a word when it begins. */
function updateGale(dt: number): void {
  if (!gale) return;
  const hard = hardAt(sim.time) / 100;
  const { dark } = darkness(sim.time);
  sun.intensity = LIGHT.sunLight * (1 - 0.7 * hard);
  sun.color.copy(LIGHT.sun).lerp(DUSTY, hard);
  heaven.intensity = LIGHT.skyLight * (1 - 0.08 * hard);
  heaven.color.copy(LIGHT.sky).lerp(DUSTY, hard * 0.7);
  gale.update(hard, view.target, view.viewHeight, paused ? 0 : dt, 1 - 0.0065 * dark);
  sound.wind(paused ? 0 : hard);
  if (sim.isStormy && !stormy) hud.say(gales === 'sand' ? t('Ein Sandsturm: Alle sehen weniger weit und kommen langsamer voran. Nur die Osmanen sind es gewohnt.') : t('Ein Schneesturm: Alle sehen weniger weit und kommen langsamer voran. Nur Schotten, Eidgenossen, Schweden und Wikinger sind es gewohnt.'), 7000);
  stormy = sim.isStormy;
}

let untilWord = 20;
/** Now and then one of the own people at work says something; with nobody selected, or the answers would get lost. */
function chatter(dt: number): void {
  if (dt) for (const civ of CIVS) if (commands(civ)) for (const voice of voicesOf(civ)) sound.prepare(voice);
  if (!dt || (untilWord -= dt) > 0) return;
  untilWord = 25 + Math.random() * 40;
  if (selectedUnits().length || view.viewHeight > 18) return;
  const near = allUnits().filter((u) => u.kind === 'citizen' && u.action !== 'death' && commands(u.civ) && shown(u) && Math.hypot(u.x - view.target.x, u.z - view.target.z) < view.viewHeight * 0.6);
  const one = near[Math.floor(Math.random() * near.length)];
  if (!one) return;
  heard.set(one.x, 0, one.z).applyMatrix4(view.camera.matrixWorldInverse);
  const { gain, pan } = loudness(heard.x, heard.y, view.viewHeight);
  sound.speak(voiceOf(one.civ, one.kind, one.id), one.woman ? 'woman' : 'man', 'work', { gain: gain * 0.6, pan });
}

/** The motors of those who are up in the air, and of cars that drive. */
function buzz(dt: number): void {
  for (const kind of ['monoplane', 'airship', 'armoured_car'] as const) {
    const up = dt ? allUnits().filter((u) => u.kind === kind && u.action !== 'death' && (kind === 'armoured_car' ? u.action === 'walk' : (flights.get(u.id)?.high ?? 0) > 0.05) && sees(u.x, u.z)) : [];
    sound.motor(kind, motorsOf(up.map(({ x, z }) => {
      heard.set(x, 0, z).applyMatrix4(view.camera.matrixWorldInverse);
      return { right: heard.x, up: heard.y };
    }), view.viewHeight));
  }
}

/** Pipers, drummers and trumpeters, for who is near enough. */
function marches(dt: number): void {
  const players = dt ? allUnits().filter((u) => u.kind === 'musician' && u.action !== 'death' && sees(u.x, u.z)) : [];
  for (const band of BANDS) sound.march(band, marchOf(players.filter((u) => bandOf(u.civ) === band).map(({ x, z }) => {
    heard.set(x, 0, z).applyMatrix4(view.camera.matrixWorldInverse);
    return { right: heard.x, up: heard.y };
  }), view.viewHeight));
}

let untilLaugh = 6;
/** People who stand or sit together talk; now and then somebody laughs, and children are heard where they play. */
function gossip(dt: number): void {
  if (!town) return;
  const groups = dt ? gatherings(town.people).filter((g) => sees(g.x, g.z)) : [];
  sound.murmur(HUMAN, murmurOf(groups.map(({ x, z, count }) => {
    heard.set(x, 0, z).applyMatrix4(view.camera.matrixWorldInverse);
    return { right: heard.x, up: heard.y, count };
  }), view.viewHeight));
  if (!dt || (untilLaugh -= dt) > 0) return;
  untilLaugh = 9 + Math.random() * 14;
  if (view.viewHeight > 16) return;
  const isNear = (p: Point) => Math.hypot(p.x - view.target.x, p.z - view.target.z) < view.viewHeight * 0.8;
  const merry: { effect: Effect; x: number; z: number }[] = [
    ...town.people.filter((p) => p.child && !p.inside).map(({ x, z }) => ({ effect: Math.random() < 0.7 ? 'children' as const : 'giggle' as const, x, z })),
    ...groups.filter((g) => g.count > 2).map(({ x, z }) => ({ effect: 'laugh' as const, x, z })),
  ].filter(isNear);
  const one = merry[Math.floor(Math.random() * merry.length)];
  if (one) soundAt(one.effect, one.x, one.z);
}

let untilBleat = 5;
let howled = 0;
const VOICE_OF: Partial<Record<PetKind, Effect>> = { dog: 'dog', elephant: 'elephant' };
/** Birds, crickets, and now and then one of the animals in sight. */
function updateVoices(dt: number): void {
  chatter(dt);
  gossip(dt);
  buzz(dt);
  marches(dt);
  sound.mood(moodOf(partOfDay(darkness(sim.time).dark), isWinter, rainfall ? hardAt(sim.time) / 100 : 0, dt ? view.viewHeight : Infinity, { desert: isDesert, song: birdsong(performance.now() / 1000) }));
  const inView = (p: { x: number; z: number }) => Math.hypot(p.x - view.target.x, p.z - view.target.z) < view.viewHeight;
  // the pack is heard from further away, when it lifts its heads
  howled -= dt;
  if (dt && howled <= 0) for (const wolf of pets.whereabouts()) {
    if (wolf.kind !== 'wolf' || !pets.howling || Math.hypot(wolf.x - view.target.x, wolf.z - view.target.z) > view.viewHeight * 2.5) continue;
    heard.set(wolf.x, 0, wolf.z).applyMatrix4(view.camera.matrixWorldInverse);
    const { gain, pan } = loudness(heard.x * 0.3, heard.y * 0.3, view.viewHeight);
    sound.play('howl', { gain, pan });
    howled = 20;
    break;
  }
  if ((untilBleat -= dt) > 0) return;
  untilBleat = 6 + Math.random() * 12;
  const near: { effect: Effect; x: number; z: number }[] = [...sim.deposits.values()].filter((d) => d.source === 'hunt' && d.key.startsWith('sheep') && d.animal?.health)
    .map((d) => ({ effect: 'sheep' as const, x: d.x / SCALE, z: d.z / SCALE })).filter(inView);
  for (const hound of hounds.whereabouts()) if (inView(hound)) near.push({ effect: 'dog', ...hound });
  for (const pet of pets.whereabouts()) if (VOICE_OF[pet.kind] && inView(pet)) near.push({ effect: VOICE_OF[pet.kind]!, x: pet.x, z: pet.z });
  for (const gull of seaLife?.cries() ?? []) if (inView(gull)) near.push({ effect: 'gull', x: gull.x, z: gull.z });
  const one = near[Math.floor(Math.random() * near.length)];
  if (one) soundAt(one.effect, one.x, one.z);
}

function updateSun(): void {
  const reach = view.viewHeight * Math.max(1, innerWidth / innerHeight) * 0.75 + 3;
  sun.target.position.copy(view.target);
  sun.position.copy(view.target).add(SUN_OFFSET);
  const camera = sun.shadow.camera;
  if (Math.abs(camera.right - reach) > 0.01) {
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach });
    camera.updateProjectionMatrix();
  }
}

/** The dead lie on the ground this long. */
const BODY_MS = 30_000;

/** Picking berries and cutting meat make no noise. */
const WORK_SOUND: Partial<Record<Source | 'site', Effect>> = { wood: 'chop', gold: 'pick', stone: 'pick', farm: 'pick', site: 'hammer' };

/** The deer a citizen is throwing spears at. */
const hunting = (s: SimUnit) => (s.state === 'attack' && s.foe === null ? sim.deposits.get(s.prey ?? s.gather ?? -1) : undefined);

/** Walls that a siege tower leads over, found anew for every picture. */
let bridges: { wall: SimBuilding; tower: SimUnit }[] = [];
/** Who goes over a wall climbs up on one side and down on the other. */
function onBridge(s: SimUnit, { x, z }: Point): number {
  let height = 0;
  for (const { wall, tower } of bridges) {
    if (tower === s || tower.owner !== s.owner) continue;
    const beside = Math.max(Math.abs(x - wall.x / SCALE) - wall.halfX / SCALE, Math.abs(z - wall.z / SCALE) - wall.halfZ / SCALE);
    height = Math.max(height, WALL_TOP * Math.max(0, Math.min(1, 1 - beside / 0.3)));
  }
  return height;
}

/** Boats lie a little in the water and rise and fall with it. */
const DRAUGHT: Record<string, number> = { galley: 0.27, transport: 0.25, warship: 0.3, carrack: 0.32, liner: 0.34, fireship: 0.22, vasa: 0.34, cruiser: 0.42, minelayer: 0.4, torpedo_boat: 0.72 };
/** How deep each submarine lies just now; it dives and comes up slowly. */
const dives = new Map<number, number>();
const divesTo = (id: number) => {
  const s = sim.units.get(id);
  const goal = !s || !sim.isUnseen(s) ? 0.32 : 1.02;
  const depth = dives.get(id) ?? goal;
  dives.set(id, depth + (goal - depth) * 0.03);
  return depth;
};
const afloat = (id: number, kind: string) => WATER_LEVEL - (kind === 'submarine' ? divesTo(id) : DRAUGHT[kind] ?? 0.1) + 0.014 * Math.sin(performance.now() / 700 + id);

/** How high they fly, in map units, not all of them equally high, so that they pass over each other; and how wide an aeroplane circles, which cannot stand still up there. */
const aloft = ({ id, kind }: { id: number; kind: string }): number => (kind === 'airship' ? 3.4 + (id % 3) * 0.6 : 2.4 + (id % 3) * 0.25);
const CIRCLE = 1.7;
/** From where each bomb was dropped. */
const drops = new Map<number, [number, number, number]>();
/** Where those who fly are drawn, and for each how high above which ground, and how far on its circle. */
const flights = new Map<number, { x: number; y: number; z: number; high: number; ground: number; part: number; angle: number }>();
const floorAt = (x: number, z: number) => Math.max(WATER_LEVEL, groundHeight(x, z));
const inWater = (x: number, z: number) => bedHeight(x, z) < WATER_LEVEL - 0.1;
/** Map units between a building and somebody beside it. */
const gapTo = (b: SimBuilding, u: SimUnit) => Math.hypot(Math.max(0, Math.abs(u.x - b.x) - b.halfX), Math.max(0, Math.abs(u.z - b.z) - b.halfZ)) / SCALE;
const towards = (value: number, goal: number, step: number) => value + THREE.MathUtils.clamp(goal - value, -step, step);

/** Takes off, circles above its goal, and lands beside its own airfield. */
function soar(unit: Unit, s: SimUnit, dt: number): void {
  let f = flights.get(s.id);
  if (!f) {
    // one that is there from the beginning is up already
    const fresh = [...sim.buildings.values()].some((b) => b.type === 'airfield' && b.owner === s.owner && gapTo(b, s) < 2);
    flights.set(s.id, f = { x: unit.x, y: 0, z: unit.z, high: fresh ? 0 : aloft(s), ground: floorAt(unit.x, unit.z), part: 0, angle: 0 });
  }
  const rests = s.state === 'idle';
  const lands = rests && !inWater(unit.x, unit.z) && [...sim.buildings.values()].some((b) => b.type === 'airfield' && b.done && b.owner === s.owner && gapTo(b, s) < 2);
  f.high = towards(f.high, lands ? 0 : aloft(s), dt * 0.9);
  f.ground += (floorAt(unit.x, unit.z) - f.ground) * Math.min(1, dt * 2);
  if (s.kind === 'monoplane') {
    const circles = (rests || s.state === 'attack') && !lands;
    if (circles && !f.part) f.angle = Math.atan2(-Math.cos(unit.heading), Math.sin(unit.heading));
    f.part = towards(f.part, circles ? 1 : 0, dt * 0.7);
    if (f.part) {
      f.angle += dt * 1.2;
      unit.x += Math.sin(f.angle) * CIRCLE * f.part;
      unit.z += Math.cos(f.angle) * CIRCLE * f.part;
      if (circles) unit.heading = turnTowards(unit.heading, Math.cos(f.angle), -Math.sin(f.angle), dt * 2);
    }
    unit.roll = -0.36 * f.part;
  }
  const bob = f.high > 0.5 ? 0.05 * Math.sin(performance.now() / (s.kind === 'airship' ? 1400 : 600) + s.id) : 0;
  unit.y = Math.max(f.ground, groundHeight(unit.x, unit.z)) + f.high + bob;
  Object.assign(f, { x: unit.x, y: unit.y, z: unit.z });
}

/** Goes down in a curve, bursts into flames and burns out. */
function crash(unit: Unit, dt: number): void {
  const f = flights.get(unit.id);
  const floor = floorAt(unit.x, unit.z);
  if (!f) { if (inWater(unit.x, unit.z)) unit.y -= dt * 0.12; return; }
  f.high += dt * 2.2; // from here on: how fast it falls
  if (f.part !== -1) [f.part, f.high] = [-1, 0.4];
  unit.y = Math.max(floor, unit.y - dt * f.high);
  if (unit.y > floor) {
    unit.x += Math.sin(unit.heading) * dt * (unit.kind === 'airship' ? 0.3 : 1.1);
    unit.z += Math.cos(unit.heading) * dt * (unit.kind === 'airship' ? 0.3 : 1.1);
    return;
  }
  flights.delete(unit.id);
  if (shown(unit)) crashes.push({ x: unit.x, y: floor, z: unit.z, age: 0, size: unit.kind === 'airship' ? 1.5 : 0.8, wet: inWater(unit.x, unit.z) });
}
const crashes: { x: number; y: number; z: number; age: number; size: number; wet: boolean }[] = [];

/** Climbing takes a moment; null on the ground. */
const upTo = (y: number, goal: number | null, dt: number): number | null => (goal === null ? null : y < goal ? Math.min(goal, y + dt * 3) : goal);

/** Seconds in the air, and until he stands again. */
const [IN_AIR, GETS_UP] = [0.55, THROW.ticks / TICKS_PER_SECOND];
/** Somebody thrown by a blast: in a high curve, flat on his back, and up again if he can. True as long as nothing else moves him. */
function fly(unit: Unit, dt: number): boolean {
  const flight = unit.flight!;
  if (!flight.age) {
    const [dx, dz] = [flight.to[0] - flight.from[0], flight.to[1] - flight.from[1]];
    // the dead fly on, they need no free place to stand
    if (flight.dead) flight.to = [flight.to[0] + dx * 0.4, flight.to[1] + dz * 0.4];
    if (dx || dz) unit.heading = Math.atan2(-dx, -dz);
    batches.find(({ batch }) => batch.units.includes(unit))!.batch.play(unit, flight.dead ? 'death' : 'idle');
    if (flight.dead) {
      unit.selected = false;
      letHorseGo(batches.find(({ batch }) => batch.units.includes(unit))!.batch, unit);
    }
  }
  flight.age += dt;
  const part = Math.min(1, flight.age / IN_AIR);
  [unit.x, unit.z] = [0, 1].map((i) => flight.from[i]! + (flight.to[i]! - flight.from[i]!) * part) as [number, number];
  const high = 4 * part * (1 - part) * (flight.dead ? 1.1 : 0.7);
  const rises = Math.max(0, (flight.age - GETS_UP + 0.4) / 0.4);
  // the dying lie down by themselves
  unit.lean = flight.dead ? -Math.sin(part * Math.PI) * 0.9 : -(Math.PI / 2) * Math.min(1, part * 1.3) * (1 - Math.min(1, rises));
  unit.y = groundHeight(unit.x, unit.z) + high + (flight.dead ? 0 : 0.06 * Math.min(1, part * 2) * (1 - Math.min(1, rises)));
  if (flight.age < (flight.dead ? IN_AIR : GETS_UP)) return true;
  unit.flight = null;
  unit.lean = 0;
  return false;
}

const strays = new Strays();
/** With the animals protected no horse dies: it runs to the nearest stable of its side, or away if there is no home left. */
function letHorseGo(batch: UnitBatch, unit: Unit): void {
  if (!sim.spared || !batch.horsed) return;
  unit.only = 'rider';
  const far = (b: SimBuilding) => Math.hypot(b.x / SCALE - unit.x, b.z / SCALE - unit.z);
  const houses = [...sim.buildings.values()].filter((b) => b.owner === unit.civ && b.done);
  const home = ['stable', 'town_center'].flatMap((type) => houses.filter((b) => b.type === type).sort((a, b) => far(a) - far(b)).slice(0, 1))[0];
  const goal = home ? { x: home.x / SCALE, z: home.z / SCALE } : { x: unit.x - Math.sin(unit.heading) * 14, z: unit.z - Math.cos(unit.heading) * 14 };
  strays.flee(unit, [...(town ? wayInTown(unit, goal) : []), goal], batch.strays);
}

/** Below the fallen bridge, where nothing carries. */
const overDeep = ({ x, z }: Point) => !(isWinter && ICE_FIELD.length) && WATER.length > 0 && bedHeight(x, z) < WATER_LEVEL - 0.1 && groundHeight(x, z) === WATER_LEVEL;
/** Move the drawn units to where the simulation has them, `alpha` of the way from the last tick to this one. */
function syncUnits(alpha: number, dt: number): void {
  const torn = [...sim.buildings.values()].some((b) => b.line?.broken);
  for (const s of sim.units.values()) if (!figures.has(s.id)) addFigure(s, creating ? Math.PI / 2 : 0);
  // a knight who got off his horse becomes another figure
  // so does somebody who has gone over to another side
  for (const { batch, civ, kind } of batches) {
    for (const unit of batch.units.filter((u) => { const s = u.action === 'death' ? undefined : sim.units.get(u.id); return s && (s.kind !== kind || s.owner !== civ); })) {
      batch.units.splice(batch.units.indexOf(unit), 1);
      const s = sim.units.get(unit.id)!;
      addFigure(s, unit.heading);
      allUnits().find((u) => u.id === unit.id)!.selected = unit.selected && s.owner === civ;
    }
  }
  // who is on board is not drawn, and not dead either
  const aboard = new Set([...sim.units.values(), ...sim.buildings.values()].flatMap((u) => (u.aboard ?? []).map((p) => p.id)));
  bridges = [...sim.units.values()].flatMap((tower) => {
    const wall = sim.buildings.get(tower.bridge ?? -1);
    return wall ? [{ wall, tower }] : [];
  });
  for (const { batch } of batches) {
    for (let i = batch.units.length - 1; aboard.size && i >= 0; i--) {
      const unit = batch.units[i]!;
      if (!aboard.has(unit.id)) continue;
      batch.units.splice(i, 1);
      figures.delete(unit.id);
    }
    const gone = batch.units.findIndex((u) => u.action === 'death' && u.time > BODY_MS);
    if (gone >= 0) batch.units.splice(gone, 1);
    for (const unit of batch.units) {
      if (unit.flight && fly(unit, dt)) continue;
      if (unit.action === 'death') {
        if (isAir(unit.kind)) { crash(unit, dt); continue; }
        if (unit.roll) unit.roll += Math.sign(unit.roll) * Math.min(dt * 0.45, Math.max(0, 1.42 - Math.abs(unit.roll))); // turns over first
        if (isBoat(unit.kind)) unit.y -= dt * (unit.roll ? 0.07 : 0.12); // goes down
        else if (overDeep(unit)) unit.y -= dt * 0.12;
        else if (sim.holes.some((h) => Math.hypot(h.x / SCALE - unit.x, h.z / SCALE - unit.z) < h.r / SCALE + 0.1)) unit.y -= dt * 0.3;
        continue;
      }
      const s = sim.units.get(unit.id);
      if (!s) {
        batch.play(unit, 'death');
        if (isBoat(unit.kind) && shown(unit)) sinking.push(...fountainsOf(unit.kind, unit.x, unit.z, unit.heading));
        if (isAir(unit.kind)) unit.roll = undefined;
        letHorseGo(batch, unit);
        unit.selected = false;
        continue;
      }
      unit.x = (s.lastX + (s.x - s.lastX) * alpha) / SCALE;
      unit.z = (s.lastZ + (s.z - s.lastZ) * alpha) / SCALE;
      if (unit.selected && !shown(unit)) unit.selected = false; // into the fog: nobody knows how it is there
      unit.y -= unit.hop ?? 0;
      if (isAir(s.kind)) unit.y = flights.get(s.id)?.y ?? unit.y;
      else unit.y = isBoat(s.kind) ? afloat(s.id, s.kind) : upTo(unit.y, s.post ? buildings.walkway(s.post.wall) : null, dt) ?? groundHeight(unit.x, unit.z) + onBridge(s, unit);
      const cheers = CHEERS - (BREWERY.seconds - ((s.merry ?? 0) - sim.time) / TICKS_PER_SECOND);
      unit.hop = s.state !== 'idle' ? 0 : feast && rejoices(s) ? hop(s.id, feast.seconds) : cheers > 0 && cheers <= CHEERS ? hop(s.id, FEAST - cheers) : 0;
      unit.y += unit.hop;
      const gap = torn ? sim.railsAt(s) : null;
      unit.split = s.split !== undefined;
      const gun = s.fixes ? sim.fixing(s) : undefined;
      const state = gap || gun ? 'work' : s.state;
      const site = gap ?? gun ?? (s.foe !== null && s.state === 'attack' ? sim.units.get(s.foe) ?? sim.buildings.get(s.foe) : hunting(s) ?? (s.state === 'work' ? (s.gather === null ? sim.buildings.get(s.jobs[0]!) : sim.deposits.get(s.gather)) : undefined));
      const [dx, dz] = site ? [site.x - s.x, site.z - s.z] : [s.x - s.lastX, s.z - s.lastZ];
      // ships lie as the game reckons with them, so that nobody seems to sail into another one; a carrack shows its side, that is where the guns are
      if (isBoat(s.kind) && s.bow) unit.heading = turnTowards(unit.heading, s.bow[0], s.bow[1], dt * 1.5);
      // so does a wagon, but always the left one, where the men with the guns look out
      else if (site && s.kind === 'wagon') { if (!sim.isChained(s)) unit.heading = turnTowards(unit.heading, -dz, dx, dt); }
      else if ((dx || dz) && (site || Math.hypot(dx, dz) > 2 * ELBOW.step)) unit.heading = turnTowards(unit.heading, dx, dz, dt); // not when he only makes room
      else if (s.sermon && s.state === 'idle' && sim.units.has(s.sermon.to)) { const to = sim.units.get(s.sermon.to)!; unit.heading = turnTowards(unit.heading, to.x - s.x, to.z - s.z, dt); }
      else if (s.form && s.state === 'idle') unit.heading = turnTowards(unit.heading, s.form.toward[0], s.form.toward[1], dt);
      else if (unit.facing && s.state === 'idle' && Math.hypot(unit.x - unit.facing.x, unit.z - unit.facing.z) < 0.6) unit.heading = turnTowards(unit.heading, Math.sin(unit.facing.heading), Math.cos(unit.facing.heading), dt);
      if (s.kind === 'vasa') {
        // away from the smoke of her guns, and gently to and fro
        const side = site ? Math.sign(dx * Math.cos(unit.heading) - dz * Math.sin(unit.heading)) || 1 : Math.sign(unit.roll ?? 1) || 1;
        const goal = side * (0.02 + ((s.heel ?? 0) / HEEL.over) * 0.5) + 0.012 * Math.sin(performance.now() / 900);
        unit.roll = (unit.roll ?? 0) + (goal - (unit.roll ?? 0)) * Math.min(1, dt * 1.6);
      }
      if (isAir(s.kind)) soar(unit, s, dt);
      unit.braced = s.form !== undefined && (s.form.shape === 'wall' || s.form.shape === 'hedge');
      unit.kneels = s.kind === 'citizen' && kneelsFor(sim.deposits.get(s.gather ?? -1)?.source ?? null);
      if (s.kind === 'citizen') unit.gear = gearOf(gap || gun ? { ...s, state, jobs: [-1] } : s, sim.deposits.get(s.gather ?? -1)?.source ?? null, !!sim.buildings.get(s.jobs[0] ?? -1)?.blaze);
      if (s.struck !== unit.struck && s.state === 'attack') {
        unit.struck = s.struck;
        batch.play(unit, 'attack');
        const weapon = hunting(s) ? 'arrow' : FIGHTERS[s.owner][s.kind]?.weapon;
        const onUnit = s.foe !== null && sim.units.has(s.foe);
        soundAt(s.kind === 'maxim' || s.kind === 'armoured_car' ? s.kind : isAir(s.kind) ? 'arrow' : weapon === 'gun' ? 'shot' : weapon === 'cannon' || weapon === 'bomb' ? 'cannon' : weapon === 'grenade' ? 'hit' : weapon === 'ram' ? 'impact' : weapon === 'stone' ? 'hammer' : weapon === 'arrow' || weapon === 'bolt' || weapon === 'sling' || weapon === 'torpedo' ? 'arrow' : weapon === 'tool' || !onUnit ? 'hit' : 'sword', unit.x, unit.z, SWING_TICKS / TICKS_PER_SECOND);
      }
      const beat = Math.floor(sim.time / 11 + s.id * 0.37);
      if (state === 'work' && beat !== unit.beat) {
        const source = s.gather === null ? 'site' : sim.deposits.get(s.gather)?.source;
        const effect = source && WORK_SOUND[source];
        if (effect) soundAt(effect, unit.x, unit.z);
      }
      unit.beat = beat;
      const { mounted } = FIGHTERS[s.owner][s.kind] ?? {};
      unit.gallops = mounted === true && (sim.canters(s) || sim.gallops(s));
      // the feet keep up with the ground; wheels and boats have their own way
      if (!isBoat(s.kind) && !isAircraft(s.kind) && TRAINING[s.owner][s.kind]?.building !== 'siege_workshop') {
        const way = (Math.hypot(s.x - s.lastX, s.z - s.lastZ) / SCALE) * TICKS_PER_SECOND;
        if (way > 0.05) unit.stride = THREE.MathUtils.clamp(way / (unit.gallops ? 1.45 : s.kind === 'cyclist' ? 1.3 : mounted ? 0.9 : 0.64), 0.6, 1.5);
      }
      // between two strikes, and until a strike is over, the figure rests by itself
      const rest = state === 'idle' || state === 'attack';
      if (rest ? unit.action === 'walk' || unit.action === 'work' : unit.action !== state) batch.play(unit, rest ? 'idle' : state as 'walk' | 'work');
    }
  }
}

const from = new THREE.Vector3();
const to = new THREE.Vector3();
/** Shots from guns that have been drawn and have not arrived yet. */
const fired: SimShot[] = [];
let lastShot = 0;
/** Somebody of its own side stands in front of this gate. */
const nearGate = (gate: SimBuilding) =>
  [...sim.units.values()].some((u) => (u.owner === gate.owner || sim.pacts.relation(u.owner, gate.owner) === 'alliance') && Math.abs(u.x - gate.x) < gate.halfX + SCALE && Math.abs(u.z - gate.z) < gate.halfZ + SCALE / 2);
/** An enemy one can see is on the way to this drawbridge. */
const BRIDGE_ALARM = 7 * SCALE;
const threatened = (gate: SimBuilding) =>
  gate.type === 'drawbridge' && [...sim.units.values()].some((u) => Math.abs(u.x - gate.x) < BRIDGE_ALARM && Math.abs(u.z - gate.z) < BRIDGE_ALARM && sim.hostile(u.owner, gate.owner) && !sim.isUnseen(u));

let lastTowerShot = 0;
/** Arrows come from the top of a tower. */
const TOWER_TOP = 1.6;
const KEEP_TOP = 2.3;
/** The guns of a star fort: how far from its middle, and how high. */
const [BASTION_OUT, BASTION_TOP] = [1.9, 0.72];
/** Everybody in sight who leaves tracks in the snow or in the sand. */
function* trackMakers() {
  for (const u of allUnits()) {
    if (u.action === 'death' || u.flight || isOffGround(u.kind) || !shown(u)) continue;
    const rule = FIGHTERS[u.civ as Civ][u.kind];
    yield { id: u.id, x: u.x, z: u.z, heading: u.heading, gait: rule?.mounted ? 'hoof' as const : ['balloon', 'ambulance', 'cyclist'].includes(u.kind) || TRAINING[u.civ as Civ][u.kind]?.building === 'siege_workshop' ? 'wheel' as const : 'foot' as const };
  }
}

function drawFight(alpha: number, dt: number, now: number): void {
  effects.begin(dt);
  const time = sim.time - 1 + alpha;
  const groundAtStep = (p: { x: number; z: number }) => groundHeight(p.x / SCALE, p.z / SCALE);
  /** Whoever stands on a wall shoots and is hit up there. */
  const footOf = (id: number, p: { x: number; z: number }) => {
    const post = sim.units.get(id)?.post;
    return (post && buildings.walkway(post.wall)) || groundAtStep(p);
  };
  for (const shot of sim.shots) {
    const target = shot.place ?? sim.units.get(shot.target) ?? sim.buildings.get(shot.target) ?? sim.deposits.get(shot.target);
    if (!shot.missile || !target || time < shot.start) continue;
    if (!sees(shot.x / SCALE, shot.z / SCALE) && !sees(target.x / SCALE, target.z / SCALE)) continue;
    if (shot.missile !== 'arrow' && shot.missile !== 'sling' && shot.id > lastShot) {
      fired.push(shot);
    }
    const dropped = isAir(sim.units.get(shot.from)?.kind ?? '');
    if (dropped && shot.id > lastShot) { const f = flights.get(shot.from); drops.set(shot.id, f ? [f.x, f.y, f.z] : [shot.x / SCALE, 3, shot.z / SCALE]); }
    if (!dropped && (shot.missile === 'gun' || shot.missile === 'cannon' || shot.missile === 'bomb') && shot.id > lastShot) {
      const [dx, dz] = [target.x - shot.x, target.z - shot.z];
      const heading = Math.atan2(dx, dz);
      const [fort, onRail] = [sim.buildings.get(shot.from)?.type === 'fort', sim.buildings.get(shot.from)?.type === 'station'];
      if (onRail) railway?.aims.set(shot.from, { x: target.x / SCALE, z: target.z / SCALE });
      const [out, height, size] = fort ? [BASTION_OUT, BASTION_TOP, 1.25] : onRail ? [0.7, 0.75, 1.3] : shot.missile === 'gun' ? [0.42, sim.units.get(shot.from)?.kind === 'dragoon' ? 0.72 : 0.47, 0.42] : shot.missile === 'bomb' ? [0.3, 0.55, 1.1] : [0.52, 0.3, 1.25];
      // smokeless powder leaves hardly more than a flash
      const by = sim.units.get(shot.from);
      const [from, up, puff] = by?.kind === 'cruiser' ? [0.85, 0.95, 0.9] : by?.kind === 'maxim' ? [0.44, 0.33, 0.13] : by?.kind === 'skygun' ? [0.36, 0.84, 0.6] : by?.kind === 'armoured_car' ? [0.34, 0.75, 0.13] : by?.kind === 'galley' ? [1.85, 0.55, 1] : by?.kind === 'organ_gun' ? [0.45, 0.33, 0.45] : by?.kind === 'fusilier' || by?.kind === 'cyclist' ? [out, height, 0.17] : by?.kind === 'quickgun' ? [0.66, 0.33, 0.6] : [out, height, size];
      // a carrack fires all guns of one side, see below
      if (BROADSIDES.includes(by?.kind ?? '')) broadsides.set(shot.id, { heading, guns: 0 });
      else for (const along of by?.kind === 'organ_gun' ? [-0.2, -0.1, 0, 0.1, 0.2] : [0]) {
        effects.shoot(shot.x / SCALE + Math.sin(heading) * from + Math.cos(heading) * along, footOf(shot.from, shot) + up, shot.z / SCALE + Math.cos(heading) * from - Math.sin(heading) * along, heading, puff);
      }
    }
    if (shot.missile === 'gun') continue; // too fast to see
    if (shot.missile === 'torpedo') {
      // all one sees of it is its trail of bubbles
      const part = Math.min(1, (time - shot.start) / Math.max(1, shot.end - shot.start));
      const goal = shot.place ?? target;
      for (let i = 0; i < 16; i++) {
        const back = part - i * 0.03;
        if (back < 0) break;
        const sway = Math.sin(i * 2.3 + shot.id) * 0.03;
        effects.puff((shot.x + (goal.x - shot.x) * back) / SCALE + sway, WATER_LEVEL + 0.1, (shot.z + (goal.z - shot.z) * back) / SCALE - sway, 0.34 + i * 0.03, 0xf4fafb, 0.95 * (1 - i / 16), i * 1.7);
      }
      continue;
    }
    const fromFort = sim.buildings.get(shot.from)?.type === 'fort';
    const fromRail = sim.buildings.get(shot.from)?.type === 'station';
    const fromTower = sim.buildings.has(shot.from) && !fromFort && !fromRail;
    if (fromTower && shot.id > lastTowerShot) {
      lastTowerShot = shot.id;
      soundAt('arrow', shot.x / SCALE, shot.z / SCALE);
    }
    from.set(shot.x / SCALE, footOf(shot.from, shot) + (fromTower ? (sim.buildings.get(shot.from)!.type === 'keep' ? KEEP_TOP : TOWER_TOP) : shot.missile === 'stone' ? 1.2 : fromRail ? 0.7 : 0.42), shot.z / SCALE);
    if (fromFort) {
      const heading = Math.atan2(target.x - shot.x, target.z - shot.z);
      from.set(shot.x / SCALE + Math.sin(heading) * BASTION_OUT, footOf(shot.from, shot) + BASTION_TOP, shot.z / SCALE + Math.cos(heading) * BASTION_OUT);
    }
    to.set(target.x / SCALE, footOf(shot.target, target) + ('halfX' in target ? 0.6 : 0.32), target.z / SCALE);
    const flying = sim.units.has(shot.target) && flights.get(shot.target);
    if (flying) to.set(flying.x, flying.y + 0.45, flying.z);
    const drop = drops.get(shot.id);
    if (drop) {
      const part = Math.min(1, (time - shot.start) / Math.max(1, shot.end - shot.start));
      // it keeps the pace of the aeroplane and falls faster and faster
      effects.ball(from.set(...drop).lerp(to, part).setY(drop[1] + (to.y - drop[1]) * part * part), to, 0, 1.15, 0);
      if (drops.size > 50) drops.clear();
      continue;
    }
    const side = broadsides.get(shot.id);
    if (side) {
      PORTS.forEach((along, gun) => {
        const way = ballOf(gun, time, shot);
        if (way === null) return;
        const [ax, az] = [Math.cos(side.heading), -Math.sin(side.heading)];
        const mouth = from.clone().add({ x: ax * along - az * 0.52, y: 0, z: az * along + ax * 0.52 });
        if (gun >= side.guns) {
          side.guns = gun + 1;
          effects.shoot(mouth.x, mouth.y, mouth.z, side.heading, 0.95);
          if (gun) soundAt('cannon', mouth.x, mouth.z);
        }
        effects.ball(mouth, to.clone().add({ x: ax * spreadOf(gun), y: 0, z: az * spreadOf(gun) }), way);
      });
      continue;
    }
    const part = Math.min(1, (time - shot.start) / Math.max(1, shot.end - shot.start));
    if (shot.missile === 'arrow' || shot.missile === 'bolt') effects.arrow(from, to, part);
    else if (shot.missile === 'stone') effects.ball(from, to, part, 1.5, 1.1);
    else if (shot.missile === 'sling') effects.ball(from.setY(from.y + 0.12), to, part, 0.3, 0.6);
    else if (shot.missile === 'bomb') effects.ball(from.setY(from.y + 0.15), to, part, 1, 2.2);
    else if (shot.missile === 'grenade') effects.ball(from, to, part, 0.55, 1.4);
    // a slim shell of steel instead of a ball
    else if (['quickgun', 'cruiser', 'skygun'].includes(sim.units.get(shot.from)?.kind ?? '')) effects.ball(from.setY(from.y + (sim.units.get(shot.from)!.kind === 'cruiser' ? 0.5 : 0)), to, part, 0.45, 0.45);
    else effects.ball(from, to, part);
  }
  for (const shot of fired) lastShot = Math.max(lastShot, shot.id);
  for (let i = fired.length - 1; i >= 0; i--) {
    const shot = fired[i]!;
    if (sim.shots.includes(shot)) continue;
    fired.splice(i, 1);
    const target = shot.place ?? sim.units.get(shot.target) ?? sim.buildings.get(shot.target);
    const side = broadsides.get(shot.id);
    broadsides.delete(shot.id);
    if (shot.missile === 'gun' || !target) continue;
    const [x, z] = [target.x / SCALE, target.z / SCALE];
    if (shot.missile === 'grenade') { effects.blast(x, groundHeight(x, z) + 0.2, z, 0.34); soundAt('impact', x, z); continue; }
    if (shot.missile === 'torpedo') {
      // it strikes the side that faces the boat, not the middle
      const [dx, dz] = [shot.x / SCALE - x, shot.z / SCALE - z];
      const far = Math.max(0.01, Math.hypot(dx, dz));
      const [hx, hz] = [x + (dx / far) * 0.6, z + (dz / far) * 0.6];
      splashes.push({ x: hx, z: hz, age: 0, size: 1, column: true });
      effects.blast(hx, WATER_LEVEL + 0.15, hz, 0.42);
      debris.scatter({ x: hx, y: WATER_LEVEL + 0.2, z: hz, halfX: 0.25, halfZ: 0.25, high: 0.3 }, 12, 0, { x: hx, z: hz, power: 3 });
      soundAt('cannon', x, z);
      soundAt('impact', x, z, 0.1);
      continue;
    }
    if (shot.missile === 'bomb') { effects.blast(x, groundHeight(x, z) + ('halfX' in target ? 0.7 : 0.2), z, 0.7); soundAt('impact', x, z); continue; }
    for (const beside of side ? PORTS.map((_, gun) => spreadOf(gun)) : [0]) {
      const [hx, hz] = [x + Math.cos(side?.heading ?? 0) * beside, z - Math.sin(side?.heading ?? 0) * beside];
      effects.strike(hx, groundHeight(x, z) + ('halfX' in target ? 0.6 : 0.15), hz);
    }
    soundAt('impact', x, z);
  }
  for (const unit of allUnits()) {
    const s = sim.units.get(unit.id);
    const full = FIGHTERS[unit.civ as Civ][unit.kind]?.health ?? 1;
    if (s && shown(unit) && (unit.selected || s.health < full)) effects.bar(unit.x, unit.y + shapeOf(unit.kind, unit.civ).bar, unit.z, 0.4, s.health / full);
    if (s?.sermon?.done && shown(unit)) {
      const man = sim.units.get(s.sermon.to);
      if (man) effects.sermon(unit.x, unit.y, unit.z, man.x / SCALE, groundHeight(man.x / SCALE, man.z / SCALE), man.z / SCALE, s.sermon.done / sim.sermonFor(man), now / 1000);
    }
    if (s?.split && shown(unit)) effects.chimney(unit.x + Math.sin(unit.heading) * 0.35, unit.y + 0.4, unit.z + Math.cos(unit.heading) * 0.35, now / 1000, unit.id, 0.35);
    // ill from bad water: a little green haze about the head
    if (s?.sick && shown(unit)) for (let i = 0; i < 2; i++) {
      const age = (now / 1600 + unit.id * 0.37 + i / 2) % 1;
      effects.puff(unit.x + Math.sin(age * 5 + i * 3) * 0.08, unit.y + 0.55 + 0.3 * age, unit.z + Math.cos(age * 5 + i * 3) * 0.08, 0.3 + 0.3 * age, 0x8fae4a, 0.55 * Math.sin(age * Math.PI), unit.id + i);
    }
    if (sim.mending.has(unit.id) && shown(unit) && !isBoat(unit.kind)) effects.heal(unit.x, unit.y, unit.z, now / 1000, unit.id);
  }
  buildings.showDamage(effects, chosenBuilding, now / 1000, dt, commands);
  drawBalls(alpha, dt, now / 1000);
  debris.update(dt * speed, () => buildings.solids());
  tracks?.update(dt * speed, trackMakers(), gales ? hardAt(sim.time) / 100 : 0);
  drawHeroes(time, now / 1000);
  effects.end();
  marked.left -= dt;
  const target = sim.units.get(marked.target) ?? sim.buildings.get(marked.target);
  mark.visible = marked.left > 0 && target !== undefined;
  if (!mark.visible || !target) return;
  layDown(mark, target.x / SCALE, target.z / SCALE);
  mark.position.y += 0.05;
  mark.scale.setScalar(marked.size * (1 + 0.25 * Math.sin(marked.left * 18)));
}

let whirr = 0;
/** Circles around heroes, the banner's protection and arrows that rain down. */
function drawHeroes(time: number, seconds: number): void {
  const circles: Circle[] = [];
  const shielded: Point[] = [];
  for (const unit of allUnits()) {
    const s = sim.units.get(unit.id);
    if (!s || !shown(unit)) continue;
    if ((s.shield ?? 0) > sim.time || sim.isBraced(s) || sim.hearsBand(s) || sim.isCovered(s) || sim.gallops(s) || sim.isLoaded(s) || sim.lies(s)) shielded.push(unit);
    if ((s.rage ?? 0) > sim.time) circles.push({ x: unit.x, z: unit.z, r: 0.3 + 0.07 * Math.sin(seconds * 13 + unit.id), colour: 0xff7a1e, opacity: 1 });
    if (sim.isUnseen(s) && s.kind !== 'submarine') circles.push({ x: unit.x, z: unit.z, r: 0.3 + 0.03 * Math.sin(seconds * 3 + unit.id), colour: 0x9be27a, opacity: 0.9 });
    if (sim.isScared(s)) circles.push({ x: unit.x, z: unit.z, r: 0.24 + 0.08 * Math.abs(Math.sin(seconds * 14 + unit.id)), colour: 0xfff3c4, opacity: 0.95 });
    if ((s.open ?? 0) > sim.time) circles.push({ x: unit.x, z: unit.z, r: 0.26 + 0.05 * Math.sin(seconds * 9), colour: 0xff4a2e, opacity: 0.95 });
    if (!isHero(s.kind)) continue;
    circles.push({ x: unit.x, z: unit.z, r: s.owner === 'france' || s.kind === 'marshal' || s.kind === 'general' ? 0.5 : 0.34, colour: 0xffd45c, opacity: 1 });
    if (unit.selected) circles.push({ x: unit.x, z: unit.z, r: HERO_REACH, colour: 0xffd45c, opacity: 0.55 });
    const aim = aimOf(s);
    if (aim && unit.selected && aiming === 'special' && s.owner === active) {
      circles.push({ x: unit.x, z: unit.z, r: aim.range, colour: 0xffffff, opacity: 0.45 });
      const goal = groundAt(pointer.x, pointer.y);
      if (goal) circles.push({ ...goal, r: aim.radius, colour: Math.hypot(goal.x - unit.x, goal.z - unit.z) > aim.range ? 0x888888 : 0xff4a2e, opacity: 1 });
    }
  }
  seaMines.update(knownMines().map((m) => ({ id: m.id, x: m.x / SCALE, z: m.z / SCALE })), WATER_LEVEL, time / TICKS_PER_SECOND);
  for (const mist of sim.mists) {
    const [x, z] = [mist.x / SCALE, mist.z / SCALE];
    if (sees(x, z)) effects.mist(x, groundHeight, z, DRUID.fog.radius, (time - mist.start) / TICKS_PER_SECOND, (mist.end - time) / TICKS_PER_SECOND, mist.id);
  }
  for (const map of sim.surveys) {
    const [x, z] = [map.x / SCALE, map.z / SCALE];
    if (sees(x, z)) circles.push({ x, z, r: SURVEY.radius + 0.04 * Math.sin(seconds * 3), colour: 0xffe08a, opacity: Math.min(1, (map.end - time) / 20) * 0.85 });
  }
  for (const hail of sim.hails) {
    const [x, z] = [hail.x / SCALE, hail.z / SCALE];
    if (!sees(x, z)) continue;
    circles.push({ x, z, r: hail.balls ? BARRAGE.radius : HAIL.radius, colour: 0xff4a2e, opacity: 0.8 });
    if (hail.balls) {
      drawBarrage(hail, x, z, time);
      continue;
    }
    const flight = 7;
    for (let i = 0; i < 240; i++) {
      // spread evenly over the circle and over the time, without any chance
      const lands = hail.start + (i / 240) * (hail.end - hail.start);
      const part = (time - lands + flight) / flight;
      if (part < 0 || part > 1.6) continue;
      const [turn, out] = [i * 2.39996, Math.sqrt(((i * 97) % 240) / 240) * HAIL.radius];
      const [gx, gz] = [x + Math.cos(turn) * out, z + Math.sin(turn) * out];
      to.set(gx, groundHeight(gx, gz) + 0.05, gz);
      from.set(gx - 2.2, to.y + 5.5, gz + 0.8);
      // those that have landed stick in the ground for a moment
      effects.falling(from, to, Math.min(1, part));
    }
    if (time >= hail.start - flight && seconds - whirr > 0.22) {
      whirr = seconds;
      soundAt('arrow', x, z);
    }
  }
  // the light is high up: rings show where on the ground it stands
  for (const f of flares) for (const k of [0, 0.5]) circles.push({ x: f.x, z: f.z, r: 0.2 + 1.5 * ((f.age * 0.7 + k) % 1), colour: new THREE.Color(SIDE_COLOURS[f.civ]).getHex(), opacity: 1 - ((f.age * 0.7 + k) % 1) });
  for (const b of sim.buildings.values()) if ((b.held ?? 0) > sim.time && (isTower(b.type) || isGate(b.type) || isFortress(b.type)) && sees(b.x / SCALE, b.z / SCALE)) circles.push({ x: b.x / SCALE, z: b.z / SCALE, r: Math.max(b.halfX, b.halfZ) / SCALE + 0.15 + 0.04 * Math.sin(seconds * 4), colour: 0xffd45c, opacity: 0.8 });
  for (const m of script?.marks ?? []) circles.push({ ...m, colour: 0xffd24a, opacity: 0.65 + 0.3 * Math.sin(seconds * 3) });
  heroMarks.update(circles, shielded, seconds);
}

/** Cannon balls of a great battery that have already struck. */
const burstBalls = new Set<string>();
/** Balls that come in one after the other, from behind Napoleon, wherever his guns may stand. */
function drawBarrage({ id, start, owner }: { id: number; start: number; owner: Civ }, x: number, z: number, time: number): void {
  const leader = allUnits().find((u) => u.civ === owner && isHero(u.kind));
  const heading = leader ? Math.atan2(x - leader.x, z - leader.z) : 0;
  const [flight, many] = [9, 4];
  const balls = (BARRAGE.ticks / BARRAGE.every) * many;
  for (let i = 0; i < balls; i++) {
    const lands = start + BARRAGE.every * (1 + Math.floor(i / many)) + (i % many) * 1.6 - 3;
    const part = (time - lands + flight) / flight;
    const key = `${id}|${i}`;
    if (part < 0 || burstBalls.has(key)) continue;
    const [turn, out] = [i * 2.39996, Math.sqrt(((i * 7) % balls) / balls) * BARRAGE.radius];
    const [gx, gz] = [x + Math.cos(turn) * out, z + Math.sin(turn) * out];
    to.set(gx, groundHeight(gx, gz) + 0.05, gz);
    if (part >= 1) {
      burstBalls.add(key);
      effects.blast(gx, to.y, gz, 0.42);
      soundAt('impact', gx, gz, 0.6);
      continue;
    }
    from.set(gx - Math.sin(heading) * 7, to.y + 5, gz - Math.cos(heading) * 7);
    effects.ball(from, to, part, 1.2, 0.1);
  }
}

/** Where a burning ball broke apart, for a moment. */
const ends: { x: number; z: number; age: number }[] = [];
/** What is left of fire ships burns on the water for a while (seconds). */
/** Water that shoots up where the ice breaks. */
/** Boiling pitch that comes down from a gate, `flat` if the wall runs along x. */
const SOUP_SECONDS = 3.2;
const soups: { x: number; z: number; age: number }[] = [];
const pitches: { x: number; z: number; flat: boolean; out: number; sides: number[]; age: number }[] = [];
const PITCH_SECONDS = 4;
/** The ships' salvos on their way: which side they left, and how many guns have fired. */
const broadsides = new Map<number, { heading: number; guns: number }>();
const splashes: { x: number; z: number; age: number; size: number; /** One narrow white column, as from a torpedo. */ column?: true }[] = [];
/** Water that will shoot up from ships that go down. */
const sinking: Fountain[] = [];
const wrecks: { x: number; z: number; age: number }[] = [];
const WRECK = 9;
let crackle = 0;
function drawBalls(alpha: number, dt: number, seconds: number): void {
  const burning: Point[] = [];
  for (const r of sim.rollers) {
    const [x, z] = [(r.lastX + (r.x - r.lastX) * alpha) / SCALE, (r.lastZ + (r.z - r.lastZ) * alpha) / SCALE];
    if (!sees(x, z)) continue;
    // round and round, as far as it has come; the start does not matter
    effects.burningBall(x, groundHeight(x, z), z, r.dx / 1000, r.dz / 1000, ((x * r.dx + z * r.dz) / 1000) / 0.34, seconds, r.id);
    burning.push({ x, z });
  }
  for (const end of [...ends]) {
    end.age += dt * speed;
    if (end.age > 2.5) ends.splice(ends.indexOf(end), 1);
    else effects.embers(end.x, groundHeight(end.x, end.z), end.z, end.age / 2.5, seconds);
  }
  for (const jet of [...sinking]) {
    if ((jet.at -= dt * speed) > 0) continue;
    sinking.splice(sinking.indexOf(jet), 1);
    if (!sees(jet.x, jet.z)) continue;
    splashes.push({ ...jet, age: 0, column: true });
    if (jet.size > 0.9) splashes.push({ x: jet.x, z: jet.z, age: 0, size: jet.size * 0.7 });
    soundAt('impact', jet.x, jet.z);
  }
  for (const splash of [...splashes]) {
    if ((splash.age += splash.column ? dt / Math.max(1, splash.size) : dt) > 1.1) { splashes.splice(splashes.indexOf(splash), 1); continue; }
    const t = splash.age / 1.1;
    if (splash.column) {
      for (let i = 0; i < 34; i++) {
        const high = (i + 0.5) / 34;
        const [turn, far] = [i * 2.4, (0.1 + 0.22 * ((i * 0.37) % 1)) * (1 + t * 1.6) * (1.3 - high * 0.6) * Math.sqrt(splash.size)];
        const y = splash.size * high * (2.3 * Math.min(1, t * 3.4) - Math.max(0, t - 0.35) * 2.6);
        effects.puff(splash.x + Math.sin(turn) * far, WATER_LEVEL + 0.1 + y, splash.z + Math.cos(turn) * far, 0.75 + 0.7 * t, 0xffffff, Math.min(1, 1.5 * (1 - t)), i * 3.1);
      }
      continue;
    }
    for (let i = 0; i < 14; i++) {
      const [turn, far] = [i * 2.4, splash.size * (0.25 + 0.75 * ((i * 0.37) % 1)) * (0.6 + t * 0.8)];
      const up = (0.7 + ((i * 0.61) % 1) * 1.1) * splash.size * 2.2;
      effects.puff(splash.x + Math.sin(turn) * far, WATER_LEVEL + up * (t * 2.4 - t * t * 2.6), splash.z + Math.cos(turn) * far, 0.3 + 0.5 * t, 0xdfeaf2, 0.85 * (1 - t), i * 3.1);
    }
  }
  for (const soup of [...soups]) {
    if ((soup.age += dt * speed) > SOUP_SECONDS) { soups.splice(soups.indexOf(soup), 1); continue; }
    for (let i = 0; i < 90; i++) { // out of the pot to all sides, with carrots and leek in it
      const [turn, far] = [i * 2.39996, SOUP.radius * Math.sqrt(((i * 37) % 90) / 90)];
      const k = soup.age / (0.4 + 0.12 * far);
      const [x, z] = [soup.x + Math.sin(turn) * far * Math.min(1, k), soup.z + Math.cos(turn) * far * Math.min(1, k)];
      const [y, colour] = [groundHeight(x, z), [0xe8a838, 0xd99a2e, 0xe07a2a, 0x7fae42][i % 4]!];
      const left = 1 - soup.age / SOUP_SECONDS;
      if (k < 1) effects.puff(x, y + 0.5 * (1 - k) + 2.2 * k * (1 - k), z, 0.62, colour, 1, i * 3.1);
      else effects.puff(x, y + 0.08, z, 0.8, colour, Math.min(1, left * 2), i * 3.1);
      if (k >= 1 && i % 3 === 0) effects.puff(x, y + 0.15 + 0.4 * (soup.age - 0.5), z, 0.4 + 0.25 * soup.age, 0xefeae0, 0.4 * left, i * 1.7);
    }
  }
  for (const flow of [...pitches]) {
    if ((flow.age += dt * speed) > PITCH_SECONDS) { pitches.splice(pitches.indexOf(flow), 1); continue; }
    const spot = (side: number, out: number, along: number): [number, number] => (flow.flat ? [flow.x + along, flow.z + side * out] : [flow.x + side * out, flow.z + along]);
    for (let i = 0; i < 60; i++) { // thick drops, one after the other
      const fall = flow.age - (i % 12) * 0.07;
      if (fall < 0 || fall > 0.62) continue;
      const [x, z] = spot(flow.sides[i % flow.sides.length]!, flow.out + 0.25 * fall, (((i * 0.37) % 1) - 0.5) * 2.2);
      effects.puff(x, groundHeight(x, z) + 1.4 - 3.6 * fall * fall, z, 0.42, 0x0d0906, 1, i * 3.1);
    }
    const [since, left] = [flow.age - 0.45, 1 - flow.age / PITCH_SECONDS];
    if (since > 0) for (let i = 0; i < 30; i++) { // it burns on the ground, and steams
      const [x, z] = spot(flow.sides[i % flow.sides.length]!, flow.out + 0.05 + 0.8 * ((i * 0.61) % 1), (((i * 0.37) % 1) - 0.5) * 2.6);
      const y = groundHeight(x, z);
      effects.puff(x, y + 0.2 + 0.55 * since, z, 0.6 + 0.5 * since, i % 3 ? 0xcfc8bd : 0x3d342c, 0.75 * left * Math.min(1, since * 3), i * 3.1);
      if (i % 3) effects.fire(x, y, z, 0.6 * Math.sqrt(left), seconds, i * 1.3 + flow.x, 0);
    }
  }
  drawFlares(dt * speed);
  drawFeast(dt);
  for (const wreck of [...wrecks]) {
    wreck.age += dt * speed;
    if (wreck.age > WRECK) { wrecks.splice(wrecks.indexOf(wreck), 1); continue; }
    if (!sees(wreck.x, wreck.z)) continue;
    const left = 1 - wreck.age / WRECK;
    for (let i = 0; i < 6; i++) effects.fire(wreck.x + Math.sin(i * 2.4) * 0.28 * i ** 0.6, WATER_LEVEL, wreck.z + Math.cos(i * 2.4) * 0.28 * i ** 0.6, (0.5 + 0.8 * left) * (1 - 0.08 * i), seconds, i * 1.3 + wreck.x, i % 3 ? 0 : 5);
    burning.push(wreck);
  }
  burnTrees(dt * speed, seconds, burning);
  for (const { x, z, lit } of baskets()) effects.fire(x, groundHeight(x, z) + 0.33, z, 0.12 + 0.3 * lit, seconds, x, 2);
  for (const { id, x, y, z, strength } of buildings.chimneys(seconds, shareOf(isWinter, LIGHT.glow))) effects.chimney(x, y, z, seconds, id, strength);
  for (let i = crashes.length - 1; i >= 0; i--) {
    const c = crashes[i]!;
    if (!c.age) { effects.blast(c.x, c.y + 0.2, c.z, c.size); soundAt('cannon', c.x, c.z); }
    c.age += dt * speed;
    const left = 1 - c.age / (c.wet ? 2.5 : 8);
    if (left <= 0) { crashes.splice(i, 1); continue; }
    for (let k = 0; k < 5; k++) effects.fire(c.x + Math.sin(k * 2.4) * 0.3 * c.size * k ** 0.6, c.y, c.z + Math.cos(k * 2.4) * 0.3 * c.size * k ** 0.6, (0.3 + 0.7 * left) * c.size, seconds, k * 1.3 + c.x, k % 3 ? 0 : 5);
  }
  // coal smoke from the funnels
  for (const u of allUnits()) if (['cruiser', 'minelayer', 'torpedo_boat'].includes(u.kind) && u.action !== 'death' && shown(u)) for (const along of u.kind === 'cruiser' ? [0.02, -0.34] : [-0.04, -0.34]) effects.chimney(u.x + Math.sin(u.heading) * along, u.y + (u.kind === 'torpedo_boat' ? 1.38 : 1.42), u.z + Math.cos(u.heading) * along, seconds, u.id + along, u.action === 'walk' ? 1.7 : 0.8);
  if (LIGHT.glow >= 0.4) for (const { id, x, y, z, open } of buildings.lights()) if (open) effects.fire(x, y, z, 0.85, seconds, id, 4);
  for (const u of torches()) {
    const mounted = FIGHTERS[u.civ as Civ][u.kind]?.mounted;
    const [side, ahead] = [mounted ? 0.2 : 0.15, mounted ? 0.05 : 0.07];
    effects.torch(u.x + Math.cos(u.heading) * side + Math.sin(u.heading) * ahead, u.y + (mounted ? 0.72 : 0.47), u.z - Math.sin(u.heading) * side + Math.cos(u.heading) * ahead, seconds, u.id);
  }
  // lit when it steers for the enemy
  for (const unit of allUnits()) {
    if (unit.kind !== 'fireship' || unit.action === 'death' || !shown(unit) || sim.units.get(unit.id)?.foe == null) continue;
    for (let i = 0; i < 4; i++) {
      const along = -0.45 + i * 0.3;
      effects.fire(unit.x + Math.sin(unit.heading) * along + Math.cos(unit.heading) * 0.12 * (i % 2 ? 1 : -1), unit.y + 0.42, unit.z + Math.cos(unit.heading) * along, 0.55 + 0.12 * (i % 3), seconds, unit.id + i, i === 1 ? 5 : 0);
    }
    burning.push(unit);
  }
  // one crackling at a time, from the fire closest to the middle of the view
  if ((crackle -= dt) > 0 || !speed) return;
  for (const b of buildings.drawn()) if (b.burning || (b.type === 'farm' && b.blaze) || (b.done && !WALKABLE.includes(b.type) && b.type !== 'wall' && !BARRIERS.includes(b.type) && !isGate(b.type) && (b.blaze || healthOf(b) < healthOfType(b.owner, b.type) * 0.25))) burning.push({ x: b.x / SCALE, z: b.z / SCALE });
  const away = (p: Point) => Math.hypot(p.x - view.target.x, p.z - view.target.z);
  const near = burning.filter((p) => sees(p.x, p.z)).sort((a, b) => away(a) - away(b))[0];
  if (!near) return;
  crackle = 1.8;
  soundAt('fire', near.x, near.z);
}

/** The tree nearest to this place, for the squirrels. */
function treeNear(x: number, z: number): Tree | null {
  let [best, nearest]: [Tree | null, number] = [null, CLIMB.reach];
  for (const d of sim.deposits.values()) {
    if (d.source !== 'wood') continue;
    const away = Math.hypot(d.x / SCALE - x, d.z / SCALE - z);
    if (away < nearest) [best, nearest] = [{ x: d.x / SCALE, z: d.z / SCALE, trunk: (height) => scenery.trunk(d.key, height) }, away];
  }
  return best;
}

/** The people of the town: everybody in the creative mode, in a battle only the guests of the breweries. */
const town = stress || practising ? null : new Town(seededRandom(11), !creating);
const streets = new PathGrid(Math.round((MAP_SIZE / 2) * SCALE));
const townsfolk = new Map<number, Unit>();
let townKnown = '';
let townChecked = Infinity;
/** What the town knows of the map; asked again now and then, as something may have been built. */
function surveyTown(): void {
  const standing = [...sim.buildings.values()].filter((b) => b.done && !b.blaze);
  const known = `${sim.buildings.size}|${sim.deposits.size}|${[...sim.ornaments.keys()].join()}|${standing.map((b) => b.id).join()}`;
  if (known === townKnown) return;
  townKnown = known;
  streets.clear();
  for (const c of [...(terrain.water ?? []), ...(terrain.rocks ?? []), ...terrain.circles]) streets.blockCircle(c.x, c.z, c.r);
  for (const d of sim.deposits.values()) if (d.source !== 'hunt' && d.source !== 'fish') streets.blockCircle(d.x, d.z, d.r);
  for (const b of sim.buildings.values()) if (!WALKABLE.includes(b.type) && !isGate(b.type)) streets.blockBox(b.x, b.z, b.halfX, b.halfZ);
  for (const o of sim.ornaments.values()) if (o.name !== 'paving') streets.blockBox(o.x, o.z, (o.turns % 2 ? o.d : o.w) / 2, (o.turns % 2 ? o.w : o.d) / 2);
  const place = (id: number, type: string, civ: Civ, x: number, z: number, halfX: number, halfZ: number, turns: number) => ({ id, type, civ, x: x / SCALE, z: z / SCALE, halfX: halfX / SCALE, halfZ: halfZ / SCALE, turns });
  town!.settle([
    ...standing.map((b) => place(b.id, b.type, b.owner, b.x, b.z, b.halfX, b.halfZ, b.turns)),
    ...[...sim.ornaments.values()].map((o) => place(-o.id, o.name, HUMAN, o.x, o.z, (o.turns % 2 ? o.d : o.w) / 2, (o.turns % 2 ? o.w : o.d) / 2, o.turns)),
  ]);
}
const wayInTown = (a: Point, b: Point): Point[] => streets.find(...steps(a), ...steps(b)).path.map(([x, z]) => ({ x: x / SCALE, z: z / SCALE }));
function liveTown(dt: number): void {
  if (!town) return;
  if ((townChecked += dt) > 1) { townChecked = 0; surveyTown(); }
  town.update(dt, lampHour(darkness(sim.time).dark), wayInTown, (x, z) => sim.isMeadow(x, z));
  for (const { civ, kind, batch } of batches) {
    if (kind !== 'citizen') continue;
    batch.extras = town.people.filter((p) => p.home.civ === civ && !p.inside && sees(p.x, p.z)).map((p) => {
      let unit = townsfolk.get(p.id);
      if (!unit) townsfolk.set(p.id, unit = { id: -p.id, civ, kind, x: 0, y: 0, z: 0, heading: 0, action: 'idle', time: p.id * 777, selected: false, struck: 0, beat: 0, woman: p.woman, size: p.size });
      const action = p.walks ? 'walk' : 'idle';
      if (unit.action !== action) { unit.action = action; unit.time = p.id * 777; }
      return Object.assign(unit, { x: p.x, y: groundHeight(p.x, p.z) + (p.walks || p.sits ? 0 : glad?.id === p.id ? hop(p.id, FEAST - CHEERS + glad.seconds) : feast ? hop(p.id, feast.seconds) : 0), z: p.z, heading: p.heading, sits: p.sits, gear: [PIECES.indexOf(p.tool), PIECES.indexOf(p.child ? 'young' : p.load)] });
    });
  }
}

const standards = new Standards(scene, TEAMS, (civ) => (civ === 'ottomans' ? 'east' : periodOf(civ) !== 'late' ? 'old' : sim.age[civ] > 3 ? civ : sim.age[civ] > 2 && LAST_AGE[civ] > 2 ? 'new' : 'late'));
/** Heroes and formations that one can see, and that stand on the ground. */
function lords(): Lord[] {
  const [heroes, formed]: [Lord[], (Soldier & { heading: number })[]] = [[], []];
  for (const u of allUnits()) {
    const [hero, form] = [isHero(u.kind), sim.units.get(u.id)?.form];
    if ((!hero && !form) || !shown(u) || Math.abs(u.y - groundHeight(u.x, u.z)) > 0.15 && u.action !== 'death') continue;
    const civ = u.civ as Civ;
    if (hero) heroes.push({ key: `hero${u.id}`, civ, x: u.x, z: u.z, heading: u.heading, falls: u.action === 'death' });
    else if (u.action !== 'death') formed.push({ id: u.id, civ, x: u.x, z: u.z, heading: u.heading, shape: form!.shape });
  }
  return [...heroes, ...lordsOf(formed).filter((l) => !heroes.some((h) => h.civ === l.civ && Math.hypot(h.x - l.x, h.z - l.z) < 2.5))];
}
/** On the grass, and nobody else is there. */
const roomFor = (x: number, z: number): boolean => sim.isMeadow(x, z) && !allUnits().some((u) => Math.abs(u.x - x) < 0.24 && Math.abs(u.z - z) < 0.24 && u.action !== 'death');

/** Where the animals drink on the meadow. */
const villageTroughs = creating || practising ? [] : CIVS.flatMap((civ) => villagePlacements(civ)).filter(({ name }) => name === 'trough').map(({ x, z, turns }) => ({ x, z, turns }));
const troughs = () => [...villageTroughs, ...[...sim.ornaments.values()].filter((o) => o.name === 'trough').map((o) => ({ x: o.x / SCALE, z: o.z / SCALE, turns: o.turns }))];

function livePets(dt: number): void {
  if (creating) pets.keep(new Map([...sim.pets.values()].map(({ id, kind, x, z }) => [id, { kind: kind as PetKind, x: x / SCALE, z: z / SCALE }])));
  const people = [...sim.units.values()].filter((u) => !isBoat(u.kind)).map((u) => ({ x: u.x / SCALE, z: u.z / SCALE }));
  // only those one knows of, or the ducks would give away the others
  const mines = knownMines();
  pets.update(dt, (x, z, swims) => !isMined(mines, x, z) && (swims ? sim.isLake(x, z) : sim.isMeadow(x, z)), people, sees, treeNear, troughs());
  eagles.update(dt, sees);
  tunnels.show([...sim.buildings.values()].filter((b) => b.dig && (commands(b.owner) || b.dig.by?.includes(HUMAN))));
  hounds.update(dt, allUnits().filter((u) => u.kind === 'scout' && u.action !== 'death' && sees(u.x, u.z)).map(({ id, x, z, heading, action }) => ({ id, x, z, heading, walks: action === 'walk' })));
  liveTown(dt);
  oasis?.update(dt, sees);
  seaLife?.update(dt, sees, [...sim.units.values()].filter((u) => isBoat(u.kind)).map((u) => ({ x: u.x / SCALE, z: u.z / SCALE })), people);
}

function syncDeposits(): void {
  if (creating) for (const { id, key, x, z, source } of sim.deposits.values()) {
    if (standing.has(id) || !key.includes(':+') || source === 'hunt') continue;
    const { size, turn } = shapeOfPlant(id);
    standing.set(id, { key, x: x / SCALE, z: z / SCALE, source });
    scenery.add(key, x / SCALE, z / SCALE, size, turn);
  }
  for (const [id, { key, x, z, source }] of standing) {
    if (sim.deposits.has(id) || !sees(x, z)) continue;
    if (charred.delete(id)) debris.scorch(x, z, 0.7);
    if (source === 'wood') soundAt('tree', x, z);
    else if (source === 'gold' || source === 'stone') soundAt('pick', x, z);
    scenery.hide(key);
    standing.delete(id);
  }
}

function updatePlacing(): void {
  if (placed.length) choosePlaced();
  if (ornaments) {
    const ground = putting && page === 'ornaments' ? groundAt(pointer.x, pointer.y) : null;
    ornaments.preview(ground && { name: putting!, ...(putting === 'paving' ? ground : ornamentSpot(ground)), turns: turned });
    showPaving(sim);
    ornaments.sync(sim);
  }
  buildings.showLine(isLine(placing?.type) ? drawnWall() : []);
  buildings.showStamp(active, putting === STAMP && (hover.inside || hand.on) ? stampAtPointer() : []);
  const site = placing && !isLine(placing.type) && siteAtPointer(placing);
  if (!placing || !site) return buildings.hideGhost();
  buildings.showGhost(active, placing.type, site.x, site.z, site.turns, canBuildAt(placing.type, site.x, site.z, site.turns), placing.moves === undefined && !atOnce() && !sim.affordable(active, placing.type));
}

/** Unit types of this building that the current look can draw. */
function trainable({ owner, type }: SimBuilding): string[] {
  return Object.entries(TRAINING[owner]).flatMap(([kind, rule]) =>
    (rule.building === type && sim.knows(owner, rule) && batches.some((b) => b.civ === owner && b.kind === kind) ? [kind] : []));
}

/** Also while it is being researched, so that it can be called off. */
const researchable = ({ owner, type }: SimBuilding): string[] =>
  Object.entries(RESEARCH).flatMap(([kind]) => (teaches(type, kind) && ['open', 'running'].includes(sim.progress(owner, kind)) ? [kind] : []));

/** Own finished buildings in which it is researched, those with the least to do first. */
const laboratories = (kind: string) => [...sim.buildings.values()].filter((b) => b.owner === active && b.done && teaches(b.type, kind)).sort((a, b) => a.queue.length - b.queue.length || Number(b.type === 'smithy') - Number(a.type === 'smithy'));
let tree: TechTree | null = null;
function treeCard(kind: string): Card {
  const { cost, needs } = RESEARCH[kind]!;
  const state = sim.progress(active, kind);
  const at = laboratories(kind).find((b) => b.queue.includes(kind));
  const builds = laboratories(kind).length && (!needs || [...sim.buildings.values()].some((b) => b.owner === active && b.done && b.type === needs));
  const lacks = state !== 'open' ? null : !builds ? 'building' : !Object.entries(cost).every(([r, n]) => sim.gifts || sim.stock[active][r as Resource] >= n) ? 'resources' : null;
  const secondsOf = (what: string) => secondsIn(active, what, at?.type ?? RESEARCH[kind]!.building);
  // everything up to this one, without what is done of the first
  const first = at?.queue.slice(0, at.queue.indexOf(kind)) ?? [];
  const left = at ? Math.max(0, Math.ceil([...first, kind].reduce((n, what) => n + secondsOf(what), 0) - at.trained / TICKS_PER_SECOND)) : 0;
  return { turn: sim.agenda[active].indexOf(kind) + 1, state, left, percent: at?.queue[0] === kind ? Math.round((100 * at.trained) / (secondsOf(kind) * TICKS_PER_SECOND)) : 0, waits: first.length ? (RESEARCH[first[0]!] ? TECHS[first[0]!]!.name : hud.unitName(active, first[0]!)) : '', lacks, cost: sim.gifts ? {} : cost, first: state === 'locked' ? firstNeeded(kind, (k) => sim.progress(active, k) === 'done') : null };
}
/** What a station says about its line. */
function railOf(station: SimBuilding): { gold: number; aboard: number; gun: boolean } | null {
  const found = sim.lineOf(station);
  return { gold: found ? Math.round((longOf(found.line.way) * RAIL.gold) / (100 * SCALE)) : 0, aboard: station.aboard?.length ?? 0, gun: found?.line.gun !== undefined };
}

/** How far the next age is. */
function ageProgress(): { last: Age; percent: number; left: number | null } {
  const last = sim.lastAge(active);
  const kind = sim.age[active] < last ? Object.keys(RESEARCH).find((k) => RESEARCH[k]!.age === sim.age[active] + 1) : undefined;
  const card = kind ? treeCard(kind) : null;
  // without the overview nothing is researched
  return { last: tree ? last : 1, percent: card?.percent ?? 0, left: card?.state === 'running' ? card.left : null };
}
function pickTech(kind: string): void {
  const state = sim.progress(active, kind);
  const list = sim.agenda[active];
  const plan = (kinds: string[]) => { sim.issue({ type: 'agenda', owner: active, kinds }); sound.play('order'); };
  if (list.includes(kind)) return plan(without(list, kind));
  if (state === 'running') {
    const at = laboratories(kind).find((b) => b.queue.includes(kind));
    if (at) sim.issue({ type: 'untrain', owner: active, building: at.id, kind });
  } else if (state === 'open' && !list.length && !treeCard(kind).lacks) {
    sim.issue({ type: 'train', owner: active, building: laboratories(kind)[0]!.id, kind, count: 1 });
    sound.play('order');
  } else if (state === 'open' || state === 'locked') plan(withNeeds(list, kind, (k) => ['done', 'running', 'never'].includes(sim.progress(active, k))));
}

/** What comes back when all these are torn down; for a site everything. */
function backFor(pieces: SimBuilding[]): Partial<Stock> {
  if (sim.gifts) return {};
  const sum: Partial<Stock> = {};
  for (const piece of pieces) for (const [r, n] of Object.entries(piece.done ? sim.salvage(piece) : piece.used ? {} : BUILDINGS[piece.owner][piece.type].cost) as [Resource, number][]) sum[r] = (sum[r] ?? 0) + n;
  return sum;
}

function updateHud(): void {
  const building = siteOf(chosenBuilding);
  if (!building) [chosenBuilding, wholeLine] = [null, false];
  buildings.select(building, (kind) => lookOf(pictureOf, `${building!.owner}|${kind}`, sim.age[building!.owner]) ?? '', wholeLine ? chosenStretch() : []);
  const units = selectedUnits();
  const carried: Partial<Stock> = {};
  const room: Partial<Stock> = {};
  for (const { id } of units) {
    const unit = sim.units.get(id);
    if (!unit?.load) continue;
    const { resource, amount } = unit.load;
    carried[resource] = (carried[resource] ?? 0) + amount;
    room[resource] = (room[resource] ?? 0) + sim.capacityOf(unit);
  }
  const hero = chosenHero();
  const lone = units.length === 1 ? units[0] : building && { x: building.x / SCALE, z: building.z / SCALE };
  const lonely = units.length === 1 ? sim.units.get(units[0]!.id) : undefined;
  hud.update({
    spy: lonely?.kind === 'spy' && lonely.owner === active ? { known: !sim.isUnseen(lonely), wait: sim.preachesIn(lonely), done: lonely.plot?.done ? Math.min(100, Math.floor((10 * lonely.plot.done) / SPY.seconds)) : null } : null,
    monk: lonely?.kind === 'monk' && lonely.owner === active ? { copies: sim.isCopying(lonely), wait: sim.preachesIn(lonely), done: lonely.sermon && sim.units.has(lonely.sermon.to) ? Math.min(100, Math.floor((100 * lonely.sermon.done) / sim.sermonFor(sim.units.get(lonely.sermon.to)!))) : null } : null,
    hears: building?.type === 'sap' && [...sim.buildings.values()].some((b) => b.dig?.by?.includes(building.owner) && sim.hostile(b.owner, building.owner)),
    digs: !!building && building.owner === active && !!sim.passageFrom(building),
    brewery: building?.type === 'brewery' && building.done && building.owner === active ? { wait: sim.brewsFor(building) } : null,
    merry: units.length === 1 ? Math.max(0, Math.ceil(((sim.units.get(units[0]!.id)?.merry ?? 0) - sim.time) / TICKS_PER_SECOND)) : 0,
    high: lone !== undefined && groundHeight(lone.x, lone.z) >= HIGH.from,
    civ: active, stock: sim.stock[active], units, building, carried, room,
    single: units.length === 1 ? sim.units.get(units[0]!.id) : undefined,
    rule: units.length === 1 ? sim.fighter(units[0]!.civ as Civ, units[0]!.kind) : undefined,
    tower: building ? sim.towerRule(building.owner) : undefined,
    practice: (practising || creating) && !units.length && !building
      ? { ...(creating ? { items: taking ? [] : creativeItems() } : { empty: barePages(), ...practicePage(), flag: flagsOfAll()[`side:${active}`]!, sky: weather === 'fair' ? 'sky:fair' : SKIES.at(-1)! }), page, chosen: sought.trim() ? `${active}|${putting ?? placing?.type}` : page === 'weather' ? `time:${daytime}` : putting && isAbroad(page) ? `${active}|${putting}` : putting ?? placing?.type ?? null, ...(creating ? { creative: { pages: PAGES, taking } } : {}) } : null,
    gate: gateOf(units, building),
    gifts: sim.gifts, copies: canCopy(building), clones: (practising || creating) && units.some((u) => commands(u.civ)), moves: canMove(building), salvage: building?.done && building.owner === active && commands(building.owner) && !creating && !sim.isLast(building) ? backFor(wholeLine ? chosenStretch() : [building]) : null, line: building && commands(building.owner) ? { pieces: chosenStretch().length, whole: wholeLine } : { pieces: 0, whole: false }, sheltered: sim.sheltered(active) > 0,
    healthOf: (id) => sim.units.get(id)?.health ?? 0,
    idle: nothingToDo(true).length,
    favourites: favourites.items.map((item) => ({ item, can: isOffered(item) && (atOnce() || !(item in BUILDINGS[active]) || sim.affordable(active, item as BuildingType)), active: (putting ?? placing?.type) === item })),
    muster: () => musterOf(sim, active, (kind) => sim.fighter(active, kind)?.health ?? 1), selected: new Set(units.filter((u) => u.civ === active).map((u) => u.kind)),
    groups: groupButtons(), newGroup: groups.freeFor(selectedUnits().filter((u) => commands(u.civ)).map((u) => u.id), (id) => sim.units.has(id)),
    roomForMore: favourites.items.length < SLOTS,
    buildable: builders().length ? buildings.available(active).filter((type) => !USELESS[active].includes(type) && suits(type) && sim.knows(active, BUILDINGS[active][type])) : [],
    hero: { missing: sim.heroMissing(active), wait: Math.max(0, Math.ceil((sim.heroAt[active] - sim.time) / TICKS_PER_SECOND)) },
    orders: isAllLayers() ? { layers: true, aiming: false, patrol: false, special: null, hold: false, forms: { open: false, can: [], now: null }, scout: false, torches: null } : isAllScouts() ? { scouts: true, aiming: false, patrol: false, special: null, hold: false, forms: { open: false, can: [], now: null }, scout: selectedUnits().every((u) => sim.units.get(u.id)?.scout), torches: null }
      : soldiers().length && !builders().length ? { aiming: aiming === 'fight', patrol: aiming === 'patrol', special: hero ? { rest: restOf(hero), aiming: aiming === 'special', kind: hero.kind } : null, hold: soldiers().every((u) => sim.units.get(u.id)?.hold), waits: soldiers().every((u) => sim.units.get(u.id)?.waits), forms: { open: shaping, can: shapesFor(soldiers()), now: shapeNow(soldiers()) }, scout: soldiers().every((u) => sim.units.get(u.id)?.scout), torches: sim.isNight ? isDimmed() : null } : null,
    rail: building?.type === 'station' && building.done && building.owner === active ? railOf(building) : null,
    makes: building?.type === 'factory' && building.done && building.owner === active ? building.makes ?? 'gold' : null,
    prices: building?.type === 'market' && building.done && building.owner === active ? Object.fromEntries((['food', 'wood', 'stone'] as const).map((r) => [r, sim.pricesOf(active, r)])) : null,
    age: sim.age[active], ages: ageProgress(), researchable: building?.done && commands(building.owner) ? researchable(building) : [],
    trainable: building?.done && commands(building.owner) ? trainable(building) : [], flagging: flagging(), population: sim.population(active), placing: placing?.type ?? null,
  });
}

/** The gate that is meant when pitch is to be poured. */
function gateOf(units: Unit[], building: SimBuilding | undefined): { id: number; wait: number } | null {
  const above = units.map((u) => sim.buildings.get(sim.units.get(u.id)?.post?.wall ?? -1)).find((b) => b?.type === 'gate');
  const gate = building ?? above;
  return gate?.type === 'gate' && gate.done && gate.owner === active ? { id: gate.id, wait: sim.pitchIn(gate) } : null;
}

let players: Players | null = null;
let untilPlayers = 0;

/** Of the other side only what is in sight or has been found. */
function updatePlayers(dt: number): void {
  if (!players || (untilPlayers -= dt) > 0) return;
  untilPlayers = 0.25;
  players.update(CIVS.map((civ): Player => {
    const own = civ === HUMAN;
    const { citizens, soldiers, hero } = countOf(sim.units.values(), civ, (u) => own || (sees(u.x / SCALE, u.z / SCALE) && !sim.isUnseen(u)));
    const known = buildings.drawn().filter((b) => b.owner === civ && !FORTIFICATIONS.includes(b.type)).length;
    const wait = Math.ceil((sim.heroAt[civ] - sim.time) / TICKS_PER_SECOND);
    const bonds = rivals.length && CIVS.length > 2 && !sim.isBeaten(civ) ? bondsOf(civ, CIVS.filter((c) => !sim.isBeaten(c)), (a, b) => sim.pacts.relation(a, b), (c) => CIV_NAMES[c]) : [];
    const facts: Player['facts'] = own
      ? [[t('Zeitalter'), ageName(civ, sim.age[civ])], [t('Bürger'), String(citizens)], [t('Soldaten'), String(soldiers)], [t('Gebäude'), String(known)], [t('Fortschritte'), String(sim.techs[civ].length + sim.age[civ] - 1)], [t('Held'), hero ? t('im Feld') : wait > 0 ? t`gefallen, noch ${wait} s` : t('nicht ausgebildet')]]
      : [[t('Zeitalter'), ageName(civ, sim.age[civ])], [t('Gesteuert von'), rivals.length ? t`Computer (${RIVAL_NAMES[rivalLevel()]})` : paired ? t('Deinem Mitspieler') : t('niemandem')], ...(rivals.length && play === 'battle' && !sim.isBeaten(civ) ? [[t('Stimmung'), moodName(rivals.find((r) => r.owner === civ)!.mood(sim, HUMAN).score, sim.pacts.relation(civ, HUMAN))] as [string, string]] : []), [t('Bürger in Sicht'), String(citizens)], [t('Soldaten in Sicht'), String(soldiers)], [t('Gebäude entdeckt'), String(known)], [t('Held'), hero ? t('in Sicht') : t('nicht in Sicht')]];
    // whoever is out of sight is not given away by the picture
    const leader = hero ? sim.leader(civ) : heroKind(civ, sim.age[civ]);
    return { civ, name: CIV_NAMES[civ], hero: heroName(civ, leader), ruler: rulerOf(civ, leader), picture: faces.get(`${civ}|${leader}`) ?? '', colour: SIDE_COLOURS[civ], arms: pictureOfBanner(bannerOf(civ), 'shield', 80, 96), own, beaten: sim.isBeaten(civ), facts: [...facts, ...bonds], dealings: own || paired || !rivals.length || play !== 'battle' ? null : dealingsWith(civ) };
  }));
}

function dealingsWith(civ: Civ): Player['dealings'] {
  const pact = sim.pacts.find(HUMAN, civ);
  return {
    relation: pact?.kind ?? 'war', left: pact?.until ? Math.max(0, Math.ceil((pact.until - sim.time) / TICKS_PER_SECOND)) : null,
    target: pact?.kind === 'alliance' && placeToCall('enemy', civ) !== null,
    offers: sim.pacts.offer(civ, HUMAN)?.kind ?? null, asked: sim.pacts.offer(HUMAN, civ)?.kind ?? null,
    rich: (Object.keys(sim.stock[HUMAN]) as Resource[]).filter((r) => sim.stock[HUMAN][r] >= TRIBUTE),
  };
}

/** Whether the allies were called to come home or to an attack. */
let calledTo: Call = 'home';
function placeToCall(where: Call, ally: Civ): Point | null {
  const foes = [...sim.units.values()].filter((u) => sim.hostile(HUMAN, u.owner) && !isPeaceful(u.kind) && !sim.isUnseen(u) && sees(u.x / SCALE, u.z / SCALE));
  return callTo(where, HUMAN, buildings.drawn().filter((b) => !FORTIFICATIONS.includes(b.type)), foes, (civ) => sim.hostile(HUMAN, civ) && sim.hostile(ally, civ) && !sim.isBeaten(civ), 10 * SCALE);
}

function makeDeal(civ: Civ, deal: Deal): void {
  sound.play('order');
  if (deal.do === 'call') {
    const to = placeToCall(deal.where, civ);
    if (to) signal({ x: to.x / SCALE, z: to.z / SCALE });
    calledTo = deal.where;
  } else if (deal.do === 'treaty') sim.issue({ type: 'treaty', owner: HUMAN, to: civ, kind: deal.kind });
  else if (deal.do === 'decline') sim.issue({ type: 'decline', owner: HUMAN, to: civ });
  else if (deal.do === 'trade') sim.issue({ type: 'trade', owner: HUMAN, to: civ, give: deal.give, take: deal.take });
  else sim.issue({ type: 'tribute', owner: HUMAN, to: civ, resource: deal.resource, amount: TRIBUTE });
  untilPlayers = 0;
}

const ANSWERS: Record<Reason, string> = {
  stronger: t('Warum Frieden? Wir sind stärker als Ihr.'), grudge: t('Ihr habt Euer Wort schon einmal gebrochen.'),
  cold: t('Zeigt erst guten Willen, zum Beispiel mit Geschenken.'), alone: t('Ohne einen gemeinsamen Feind brauchen wir kein Bündnis.'),
};
/** Offers, answers and treaties: what concerns the player, and also when two others agree. */
const GOODS: Record<Resource, string> = { food: t('Nahrung'), wood: t('Holz'), gold: t('Gold'), stone: t('Stein') };
function tellPact(event: Extract<SimEvent, { type: 'offered' | 'declined' | 'gift' | 'pact' | 'traded' | 'aid' }>): void {
  if (event.type === 'traded') {
    if (event.from !== HUMAN) return;
    hud.say(t`Getauscht: ${TRADE.give} ${GOODS[event.give]} gegen ${event.got} ${GOODS[event.take]}.`, 3000);
    return sound.play('done');
  }
  if (event.type === 'pact') {
    const { owner, with: other, kind, over } = event;
    if (owner !== HUMAN && other !== HUMAN) return hud.say(t`${CIV_NAMES[owner]} und ${CIV_NAMES[other]}: ${kind === 'war' ? t('wieder im Krieg') : kind === 'truce' ? t('Waffenruhe') : t('Bündnis')}.`, 4000);
    const name = CIV_NAMES[owner === HUMAN ? other : owner];
    hud.say(kind === 'truce' ? t`Waffenruhe mit ${name}: fünf Minuten kämpft niemand.` : kind === 'alliance' ? t`Bündnis mit ${name}: Ihr seht dasselbe, und die Tore stehen offen.` : over ? t`Die Waffenruhe mit ${name} ist vorbei!` : t`Krieg mit ${name}!`, 5000);
    return sound.play(kind === 'war' ? 'refused' : 'done');
  }
  if (event.owner !== HUMAN) return;
  const name = CIV_NAMES[event.from];
  if (event.type === 'offered') hud.say(t`${name}: „Wir bieten Euch ${event.kind === 'truce' ? t('eine Waffenruhe') : t('ein Bündnis')} an.“ Antworte oben rechts.`, 6000);
  else if (event.type === 'declined') hud.say(`${name}: „${event.reason ? ANSWERS[event.reason] : t('Nein.')}“`, 5000);
  else if (event.type === 'aid') hud.say(event.sorry ? t`${name}: „Wir haben selbst zu wenig Truppen.“` : `${name}: „${calledTo === 'enemy' ? t('Wir greifen mit Euch an!') : t('Haltet durch, wir kommen Euch zu Hilfe!')}“`, 5000);
  else hud.say(t`${name} schenkt Dir ${event.amount} ${GOODS[event.resource]}.`, 4000);
  sound.play(event.type === 'declined' ? 'refused' : 'done');
}

/** To the own village, or to what is known of the other one. */
function visitVillage(civ: Civ): void {
  const place = buildings.drawn().filter((b) => b.owner === civ).sort((a, b) => Number(b.type === 'town_center') - Number(a.type === 'town_center'))[0];
  if (place) view.centre(place.x / SCALE, place.z / SCALE);
  else hud.say(t('Dieses Dorf hast Du noch nicht gefunden.'));
}

const DEPOSIT_COLOURS: Record<Source, string> = { wood: '#2f5423', gold: '#c98f1c', stone: '#b9b9b4', forage: '#c2475a', hunt: '#8a6238', farm: '#d9b44a', fish: '#a9dcea' };
const SIDE_COLOURS: Record<Civ, string> = { england: '#ff4a34', france: '#4f86ff', swiss: '#ffea2e', habsburg: CIVS.includes('england') ? '#ffffff' : '#ff4a34', vikings: '#ff4a34', saxons: '#4f86ff', picts: '#c98aff', sweden: CIVS.includes('france') || CIVS.includes('scots') ? (CIVS.includes('swiss') ? '#5fd0e8' : '#ffd42e') : '#5aa0ff', irish: '#ffa52e', ottomans: '#2fe0d6', hussites: '#c98aff', poland: CIVS.includes('england') && CIVS.includes('habsburg') ? '#ff9a3c' : '#ffffff', scots: CIVS.includes('france') ? '#35d0a0' : '#4f86ff' };
for (const [civ, n] of Object.entries(custom?.colours ?? {})) SIDE_COLOURS[civ as Civ] = COLOURS[n]![2];
const alarms = new Alarms();
let minimap: Minimap;
let untilMap = 0;
/** Health of the own units and buildings at the last look. */
let wellBeing = new Map<number, number>();

const news = new News(({ x, z }) => view.jump(x, z, view.viewHeight));
/** Tells it, unless it is filtered out. `at`: in the numbers of the simulation. */
const tell = (kind: NewsKind, title: string, at: { x: number; z: number } | null = null, text = '') =>
  news.tell(kind, title, { text, at: at && { x: at.x / SCALE, z: at.z / SCALE }, when: sim.time / TICKS_PER_SECOND });
/** There was something on the list of what is to be found out; and so many citizens had nothing to do. */
let listed = false;
let lazy = 0;
const sightings = new Sightings();
/** What scouts, or soldiers sent out to explore, have come across. */
function watchScouts(): void {
  if (!contest() || decided) return;
  const scouts = [...sim.units.values()].filter((u) => u.owner === HUMAN && (u.kind === 'scout' || u.scout));
  if (!scouts.length) return;
  const near = (at: { x: number; z: number }) => scouts.some((s) => Math.hypot(s.x - at.x, s.z - at.z) <= FIGHTERS[HUMAN][s.kind]!.sight * SCALE);
  const people = [...sim.units.values()].filter((u) => sim.hostile(HUMAN, u.owner) && !sim.isUnseen(u) && near(u) && sees(u.x / SCALE, u.z / SCALE));
  const houses = [...sim.buildings.values()].filter((b) => sim.hostile(HUMAN, b.owner) && near(b) && seesBuilding(b));
  const fresh = new Set(sightings.fresh([...people, ...houses].map((it) => it.id), sim.time / TICKS_PER_SECOND));
  const [who, what] = [people.filter((u) => fresh.has(u.id)), houses.filter((b) => fresh.has(b.id))];
  const first = who[0] ?? what[0];
  if (!first) return;
  const armed = who.filter((u) => !isPeaceful(u.kind)).length;
  const parts = [armed && (armed === 1 ? t('ein Soldat') : t`${armed} Soldaten`), who.length - armed && (who.length - armed === 1 ? t('ein Bürger') : t`${who.length - armed} Bürger`), what.length && (what.length === 1 ? hud.buildingName(what[0]!.type) : t`${what.length} Gebäude`)].filter(Boolean) as string[];
  tell('scouts', t`Späher sehen ${CIV_NAMES[first.owner]}`, first, inWords(parts));
}

function watchWork(): void {
  watchScouts();
  if (sim.agenda[HUMAN].length) listed = true;
  else if (listed && ![...sim.buildings.values()].some((b) => b.owner === HUMAN && b.queue.some((k) => RESEARCH[k]))) {
    listed = false;
    tell('list', t('Forschungsliste abgearbeitet'), null, t('Wähle im Fenster „Fortschritt“, wie es weitergehen soll.'));
  }
  const idle = [...sim.units.values()].filter((u) => u.owner === HUMAN && u.state === 'idle' && !u.fixes && isWorker(u.kind));
  if (idle.length > lazy && contest()) tell('idle', idle.length === 1 ? t('Ein Bürger ist untätig') : t`${idle.length} Bürger sind untätig`, idle.at(-1)!);
  lazy = idle.length;
}

/** Who of the own side has been hurt since the last look? */
function watchHealth(now: number): void {
  const current = new Map<number, number>();
  const check = (id: number, health: number, x: number, z: number) => {
    current.set(id, health);
    if (health >= (wellBeing.get(id) ?? health) || !alarms.raise(x / SCALE, z / SCALE, now) || !contest()) return;
    const site = sim.buildings.get(id);
    tell('attack', site ? t`${hud.buildingName(site.type)} wird angegriffen` : isWorker(sim.units.get(id)?.kind ?? '') ? t('Deine Bürger werden angegriffen') : t('Deine Truppen kämpfen'), { x, z });
  };
  for (const u of sim.units.values()) if (u.owner === HUMAN) check(u.id, u.health, u.x, u.z);
  for (const b of sim.buildings.values()) if (b.owner === HUMAN) check(b.id, -b.damage, b.x, b.z);
  wellBeing = current;
  watchWork();
}

/** The stone circle until somebody of ours has seen it, and on the small map. */
let henge: Point | null = null;
let hengeDot: Dot | null = null;
function findStones(): void {
  if (!henge || sim.time < 20 || !sees(henge.x, henge.z)) return;
  // without the fog everything is in sight from the start: then somebody has to walk up to it first
  const { x, z } = henge;
  if (![...sim.units.values()].some((u) => u.owner === HUMAN && Math.hypot(u.x / SCALE - x, u.z / SCALE - z) < 8)) return;
  henge = null;
  hud.say(t('Stonehenge! Zwischen den alten Steinen werden Verwundete langsam gesund, auch die der anderen.'), 7000);
}

/** Ten times a second is enough for the small map. */
function updateMinimap(dt: number, now: number): void {
  if ((untilMap -= dt) > 0) return;
  untilMap = 0.1;
  if (contest()) watchHealth(now);
  else watchWork();
  findStones();
  const dots: Dot[] = [];
  for (const b of buildings.drawn()) dots.push({ x: b.x / SCALE, z: b.z / SCALE, colour: b.type === 'farm' ? DEPOSIT_COLOURS.farm : SIDE_COLOURS[b.owner], size: b.type === 'town_center' ? 7 : b.type === 'wall' || b.type === 'gate' || b.type === 'trench' ? 2.5 : 5 });
  for (const u of allUnits()) if (u.action !== 'death' && shown(u)) dots.push({ x: u.x, z: u.z, colour: u.selected ? '#ffffff' : isHero(u.kind) ? '#ffd45c' : SIDE_COLOURS[u.civ as Civ], size: isHero(u.kind) ? 4.5 : 2.5 });
  const deposits = () => [...standing.values()].filter((d) => d.source !== 'hunt')
    .map((d): Dot => ({ x: d.x, z: d.z, colour: DEPOSIT_COLOURS[d.source], size: d.source === 'wood' ? 2 : 3 })).concat(hengeDot ?? []);
  for (const d of sim.deposits.values()) if (d.source === 'hunt' && sees(d.x / SCALE, d.z / SCALE)) dots.push({ x: d.x / SCALE, z: d.z / SCALE, colour: DEPOSIT_COLOURS.hunt, size: 2 });
  const frame = frameOf(view.target, view.yaw, view.viewHeight, innerWidth, innerHeight);
  minimap.draw(deposits, standing.size, dots, frame, [...alarms.active(now), ...flares.filter((f) => f.age < 6).map((f) => ({ ...f, colour: SIDE_COLOURS[f.civ] })), ...(script?.marks ?? []).map((m) => ({ ...m, age: now % 1e3, colour: '#ffd24a' }))], sight());
}

function setupSiege(): void {
  const early = element('siege').querySelector('button')!;
  early.addEventListener('click', () => { early.blur(); besieger()?.hurry(sim); });
}

function setupMinimap(): void {
  minimap = new Minimap(element('minimap') as HTMLCanvasElement, MAP_SIZE, () => view.yaw, {
    look: ({ x, z }, first, e) => {
      if (e.altKey) { if (first) signal({ x, z }); }
      else if (aiming && first) aimAt({ x, z }, e.shiftKey);
      else view.centre(x, z);
    },
    order: (at, e) => {
      if (flagging()) aimAt(at, false);
      else if (aiming) setAiming(false);
      else if (!setRally(at, null)) sendSelected(at, { fight: e.ctrlKey, queue: e.shiftKey });
    },
  });
}

const RIVAL_NAMES: Record<Level | 'off', string> = { off: t('aus'), easy: t('leicht'), normal: t('normal'), hard: t('schwer') };
const RIVAL_LEVELS = ['normal', 'easy', 'hard', 'off'] as const;

function setRival(level: Level | 'off', saved: NonNullable<SavedGame['rival']>[] = []): void {
  rivals = level === 'off' ? [] : OTHERS.map((civ, i) => makeRival(civ, level, saved[i]));
  if (rivals.length) active = HUMAN;
}

/** `since`: the tick at which it begins to play. */
function makeRival(civ: Civ, level: Level, saved?: NonNullable<SavedGame['rival']>, since = sim.time): Opponent {
  const can = (what: string) => (batches.some((b) => b.civ === civ && b.kind === what) && everTrains(civ, what)) || (buildings.available(civ) as string[]).includes(what);
  if (storming) return saved ? Defender.bring(civ, saved, can) : new Defender(civ, level, can, since);
  if (sieging) return saved ? Besieger.bring(civ, saved, can) : new Besieger(civ, level, can, since);
  return saved ? Opponent.restore(civ, saved, can) : new Opponent(civ, level, can, since);
}

function chooseRival(wanted: string): void {
  const level = RIVAL_LEVELS.find((l) => l === wanted) ?? 'normal';
  if (level === rivalLevel()) return;
  const siege = besieger() ?? defender();
  // it goes on with the same wave
  if (siege && level !== 'off') setRival(level, [{ ...siege.save(), level }]);
  else setRival(level);
  selectUnits([]);
  try { localStorage.setItem('rts.opponent', level); } catch { /* only for this visit */ }
}

/** ?opponent=off for tests, otherwise what was chosen last time. */
function setupRival(game: SavedGame | null): void {
  let stored: string | null = null;
  try { stored = localStorage.getItem('rts.opponent'); } catch { /* private mode */ }
  const wanted = stress || practising || creating || paired ? 'off' : params.get('opponent') ?? stored;
  let level: Level | 'off' = RIVAL_LEVELS.find((l) => l === wanted) ?? (rememberedLessons() === 0 && !params.has('opponent') ? 'easy' : 'normal'); // gentle on the first visit
  if (mission && !params.has('opponent')) level = missionOf(mission).level;
  if (game) level = game.rival?.level ?? 'off';
  else if (play !== 'battle' && level === 'off') level = 'normal';
  setRival(level, game?.rival ? [game.rival, ...(game.others ?? [])] : []);
  if (daytime === 'night' && !game && level !== 'off') hud.say(t('Nacht: Deine Leute sehen weniger weit, aber Fackeln und Brände von weitem.'), 7000);
  else if (isWinter && !game && level !== 'off') hud.say(ICE_FIELD.length ? t('Der Fluss ist zugefroren: Das Eis trägt Leute und Pferde, aber kein Belagerungsgerät. Kugeln und Steine brechen Löcher hinein.') : t('Winter: Felder und Beeren geben weniger, und im Schnee kommt man langsamer voran.'), 8000);
  element('again').addEventListener('click', () => {
    if (upNext) return fight(upNext);
    params.delete('woods');
    params.delete('net');
    if (!daily) params.delete('seed'); // another map, if it is a random one
    if (location.search === `?${params}`) location.reload();
    else location.search = params.toString();
  });
  element('stay').addEventListener('click', () => {
    element('end').hidden = true;
    if (!goesOn) return;
    // from here on it is kept like any other game
    settled = true;
    kept = { ever: false, at: sim.time };
    hud.say(t('Das Land gehört Dir. Baue weiter, solange Du magst.'), 4000);
  });
}

let decided = false;
/** Won, so the village may be built on, and whether that was chosen. */
let [goesOn, settled] = [false, false];
/** What the script says about the end. */
let verdict: { won: boolean; text: string } | null = null;
/** The battle after this one, once it is won. */
let upNext: Place | null = null;
/** Who is beaten already, so that it is said only once. */
const fallen = new Set<Civ>();
let hurt = 0;
let warned = -Infinity;
function ownDamage(): number {
  let damage = 0;
  for (const b of sim.buildings.values()) if (b.owner === HUMAN) damage += b.damage;
  return damage;
}

/** Whether the task of this battle was met when it was last looked at. */
let taskMet: boolean | null = null;
function watchTask(): void {
  if (!mission || decided) return;
  const task = TASKS[nameOf(mission)]!;
  const { met } = taskState(task, sim.chronicle.of(HUMAN).deeds);
  if (taskMet !== null && met !== taskMet) {
    hud.say(`${met ? t('★ Sonderziel geschafft') : t('Sonderziel verfehlt')}: ${task.words}`, 5000);
    if (met) sound.play('done');
  }
  taskMet = met;
}

/** Victory, defeat, and a warning when the own village is attacked. */
function watchGame(): void {
  watchTask();
  if (!contest() && !verdict) return;
  const damage = ownDamage();
  if (damage > hurt && sim.time - warned > 30 * TICKS_PER_SECOND) {
    warned = sim.time;
    hud.say(t('Dein Dorf wird angegriffen! G läutet die Glocke.'));
    sound.play('refused');
  }
  hurt = damage;
  const standing = OTHERS.filter((civ) => !sim.isBeaten(civ));
  const allies = standing.filter((civ) => sim.pacts.relation(HUMAN, civ) === 'alliance');
  const held = resigned || (besieger()?.isOver ?? (storming && ![...sim.buildings.values()].some((b) => b.owner === RIVAL && b.type === 'town_center')));
  // a wonder has stood long enough: its side has won, together with its allies
  const crowned = sim.wonderWinner;
  const lost = verdict ? !verdict.won : crowned !== null && crowned !== HUMAN && !allies.includes(crowned);
  const left = verdict?.won || held || (crowned && !lost) ? [] : standing.filter((civ) => !allies.includes(civ));
  if (!decided && left.length && CIVS.length > 2) {
    for (const civ of OTHERS) {
      if (standing.includes(civ) || fallen.has(civ)) continue;
      fallen.add(civ);
      hud.say(t`${CIV_NAMES[civ]}: ${sim.gaveUp.includes(civ) ? t('niemand mehr da, sie ergeben sich') : t('besiegt')}. Noch im Spiel: ${inWords(left.map((c) => CIV_NAMES[c]))}.`);
    }
  }
  if (decided || (!sim.isBeaten(HUMAN) && !lost && left.length)) return;
  decided = true;
  if (kept.ever) saves.forget();
  const won = verdict ? verdict.won : !left.length;
  goesOn = won && !pair && !practising;
  element('stay').textContent = goesOn ? t('Weiterbauen') : t('Weiter anschauen');
  Object.assign(element('arms'), { src: pictureOfBanner(bannerOf(HUMAN), 'flag', 360, 240) }).classList.toggle('lost', !won);
  element('end').querySelector('h1')!.textContent = won ? t('Sieg!') : t('Niederlage');
  element('end').querySelector('p')!.textContent = `${verdict ? verdict.text || (won ? t('Du hast es geschafft') : t('Diesmal nicht geschafft')) : crowned ? t`${WONDERS[crowned].name} steht seit ${WONDER_SECONDS / 60} Minuten${won ? '' : t`, ${CIV_NAMES[crowned]} hat gewonnen`}` : resigned ? t('Dein Mitspieler hat aufgegeben') : won ? allies.length ? t`Zusammen mit ${inWords(allies.map((civ) => CIV_NAMES[civ]))} hast Du alle Gegner besiegt` : CIVS.length > 2 ? t('Alle Deine Gegner sind besiegt') : storming ? t('Das Stadtzentrum ist gefallen, die Stadt ergibt sich') : held ? t`Du hast alle ${WAVES} Wellen abgewehrt, die Belagerung ist vorbei` : sieging ? t('Das Lager ist zerstört, die Belagerung ist gebrochen') : sim.gaveUp.length ? t('Der Gegner hat niemanden mehr und ergibt sich') : t('Alle Gebäude des Gegners sind zerstört') : sim.gaveUp.includes(HUMAN) ? t('Du hast niemanden mehr und kannst niemanden ausbilden') : storming ? t('Dein Lager ist zerstört') : t('Alle Deine Gebäude sind zerstört')} (${(Math.round(sim.time / TICKS_PER_SECOND / 60) || 1) === 1 ? t('eine Minute') : t`${Math.round(sim.time / TICKS_PER_SECOND / 60)} Minuten`}).`;
  if (mission) {
    if (won) {
      rememberWon(mission);
      const earned = starsFor(mission, sim.time / TICKS_PER_SECOND, sim.chronicle.of(HUMAN));
      rememberStars(mission, earned);
      element('end').querySelector('h1')!.textContent = t`Sieg! ${drawStars(earned)}`;
      upNext = nextOf(mission);
      element('end').querySelector('p')!.textContent += ` ${missionOf(mission).after}${upNext ? '' : t(' Damit hast Du den ganzen Feldzug gewonnen!')}`;
    }
    element('again').textContent = upNext ? t`Weiter: ${missionOf(upNext).name}` : won ? t('Noch einmal') : t('Nochmals versuchen');
  }
  if (daily) element('again').textContent = t('Noch einmal');
  if (daily && won) {
    const seconds = Math.max(1, Math.floor(sim.time / TICKS_PER_SECOND));
    const before = dailyWins()[daily.day];
    const best = rememberWin(daily.day, seconds);
    const days = streak(dailyWins(), daily.day);
    element('end').querySelector('h1')!.textContent = t('Karte des Tages geschafft!');
    element('end').querySelector('p')!.textContent += t` Deine Zeit: ${clock(seconds)}${before ? best ? t`, schneller als ${clock(before)}` : t`, Deine beste ist ${clock(before)}` : ''}.${days > 1 ? t` ${days} Tage in Folge!` : ''}`;
  }
  sim.chronicle.sample(sim.time, sim.standings());
  tellStory(element('story'), sim.chronicle, CIVS, SIDE_COLOURS, HUMAN);
  const open = () => { element('end').hidden = false; };
  if (won && celebrate()) window.setTimeout(open, BEFORE_STORY);
  else open();
}

const TICK = 1 / TICKS_PER_SECOND;
let waiting = 0;
/** Two people: when the last tick was, to notice that the other side hangs. */
let steppedAt = 0;
/** The simulation always runs in equal ticks, no matter how fast the pictures come. */
function simulate(dt: number): void {
  waiting += dt * speed;
  while (waiting >= TICK) {
    // of the villagers only one of the two takes care
    if (!pair || pair.state !== 'playing' || !ROOM) villagers?.live(sim, new Set(selectedUnits().map((u) => u.id)));
    if (pair?.state === 'playing') {
      // the other side is not as far yet
      if (!pair.step()) { waiting = TICK * 0.99; break; }
      steppedAt = performance.now();
      waiting -= TICK;
      continue;
    }
    waiting -= TICK;
    if (stress) {
      for (const unit of sim.units.values()) {
        if (unit.state === 'idle') sim.issue({ type: 'move', owner: unit.owner, units: [unit.id], targets: [steps(randomPoint())] });
      }
    }
    for (const rival of rivals) rival.think(sim);
    const before = sim.waitingEvents.length;
    sim.tick();
    if (script) { deaf = true; script.step(sim.waitingEvents.slice(before)); deaf = false; }
  }
  keepGame();
  const events = sim.takeEvents();
  const blasts = events.filter((e) => e.type === 'blast');
  if (events.some((e) => e.type === 'destroyed')) buildings.sync(sim, seesBuilding, knowsBuilding); // what falls now
  for (const event of events) {
    if (event.type === 'blast') {
      const [x, z, big] = [event.x / SCALE, event.z / SCALE, event.what !== 'petard'];
      pets.startle({ x, z });
      town?.startle({ x, z });
      if (!sees(x, z)) continue;
      const y = groundHeight(x, z);
      effects.blast(x, y, z, big ? 1.5 : 0.9);
      if (event.what !== 'fireship') { if (bedHeight(x, z) > WATER_LEVEL) debris.scorch(x, z, big ? 1.3 : 0.8); }
      else { wrecks.push({ x, z, age: 0 }); soundAt('fire', x, z, 0.1); }
      if (event.what === 'seamine') splashes.push({ x, z, age: 0, size: 2.2 });
      debris.scatter({ x, y, z, halfX: 0.35, halfZ: 0.35, high: 0.5 }, big ? 34 : 14, 0.15, { x, z, power: big ? 4.5 : 3.5 });
      soundAt('cannon', x, z);
      soundAt('collapse', x, z, 0.12);
      continue;
    }
    if (event.type === 'bridge') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      showBridge({ x, z }, event.down);
      if (event.down) {
        debris.scatter({ x, y: 0.2, z, halfX: 2, halfZ: 1.1, high: 0.3 }, 60, 0, { x, z, power: 3.5 });
        soundAt('collapse', x, z);
      } else soundAt('done', x, z);
      hud.say(event.down ? t('Die Brücke ist zerstört. Bürger können sie wieder aufbauen.') : t('Die Brücke steht wieder.'), 5000);
      continue;
    }
    if (event.type === 'rails') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (event.down && sees(x, z)) debris.scatter({ x, y: groundHeight(x, z) + 0.05, z, halfX: 0.5, halfZ: 0.4, high: 0.1 }, 16, 0, { x, z, power: 3 });
      if (event.owner === HUMAN || !contest()) {
        tell(event.down ? 'lost' : 'built', event.down ? t('Gleise gesprengt') : t('Gleise geflickt'), event, event.down ? t('Kein Zug kommt durch. Schicke Bürger mit Rechtsklick dorthin, sie legen neue Schienen.') : '');
        sound.play(event.down ? 'refused' : 'done');
      }
      continue;
    }
    if (event.type === 'crack') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (!sees(x, z)) continue;
      splashes.push({ x, z, age: 0, size: event.r / SCALE });
      soundAt('collapse', x, z);
      soundAt('impact', x, z, 0.05);
      continue;
    }
    if (event.type === 'thrown') {
      const unit = allUnits().find((u) => u.id === event.unit);
      if (unit) unit.flight = { from: [event.x / SCALE, event.z / SCALE], to: [event.toX / SCALE, event.toZ / SCALE], age: 0, dead: !sim.units.has(event.unit) };
      continue;
    }
    if (event.type === 'sacrifice') {
      soundAt('collapse', event.x / SCALE, event.z / SCALE);
      continue;
    }
    if (event.type === 'split' || event.type === 'fixed') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (event.type === 'split' && sees(x, z)) { effects.blast(x, groundHeight(x, z) + 0.35, z, 0.55); soundAt('cannon', x, z); soundAt('impact', x, z); }
      if (event.type === 'fixed' && sees(x, z)) soundAt('done', x, z);
      if (!commands(event.owner)) continue;
      if (event.type === 'split') tell('attack', t('Ein Kanonenrohr ist geplatzt'), event, t`Das kam früher oft vor: ein Riss im Guss oder zu viel Pulver, und das Rohr reisst auf wie eine Blume. Bürger flicken es für ${BURST.gold} Gold.`);
      else hud.say(t('Die Kanone ist geflickt und schiesst wieder.'), 3000);
      continue;
    }
    if (event.type === 'served') {
      const house = sim.buildings.get(event.building);
      if (!house || !sees(house.x / SCALE, house.z / SCALE)) continue;
      soundAt('done', house.x / SCALE, house.z / SCALE);
      if (commands(event.owner)) hud.say(t`${drinkOf(event.owner).cheers} ${event.guests === 1 ? t('Ein Soldat zieht') : t`${event.guests} Soldaten ziehen`} frohen Mutes los.`, 4000);
      continue;
    }
    if (event.type === 'poured') {
      const [x, z, gate] = [event.x / SCALE, event.z / SCALE, sim.buildings.get(event.building)];
      if (!gate || !sees(x, z)) continue;
      const flat = gate.halfX > gate.halfZ;
      const foes = [...sim.units.values()].filter((u) => sim.hostile(u.owner, event.owner) && Math.hypot(u.x - gate.x, u.z - gate.z) < 3 * SCALE);
      const sides = [1, -1].filter((side) => foes.some((u) => (flat ? u.z - gate.z : u.x - gate.x) * side > 0));
      pitches.push({ x, z, flat, sides: sides.length ? sides : [1, -1], out: Math.min(gate.halfX, gate.halfZ) / SCALE + 0.05, age: 0 });
      soundAt('fire', x, z, 0.4);
      continue;
    }
    if (event.type === 'tripped') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (commands(event.owner)) tell('attack', { fireball: t('Eine Brandkugel ist losgerollt'), powder: t('Ein Pulverfass hat gezündet'), trench: t('Ein Feuergraben hat gezündet') }[event.what], { x: event.x, z: event.z });
      if (sees(x, z)) soundAt('fire', x, z);
      continue;
    }
    if (event.type === 'burst') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (sees(x, z)) ends.push({ x, z, age: 0 });
      soundAt('impact', x, z);
      continue;
    }
    if (event.type === 'special') {
      // on the practice ground there may be several: whoever stands where it happened
      const leader = [...sim.units.values()].filter((u) => u.owner === event.owner && isHero(u.kind)).sort((a, b) => Math.hypot(a.x - event.x, a.z - event.z) - Math.hypot(b.x - event.x, b.z - event.z))[0];
      const special = specialOf(event.owner, leader?.kind ?? 'hero');
      if (special === 'apple') soundAt('arrow', event.x / SCALE, event.z / SCALE);
      if (special === 'soup' && sees(event.x / SCALE, event.z / SCALE)) {
        soups.push({ x: event.x / SCALE, z: event.z / SCALE, age: 0 });
        soundAt('fire', event.x / SCALE, event.z / SCALE, 0.4);
      }
      if (leader?.kind === 'wallace' && sees(event.x / SCALE, event.z / SCALE)) sound.speak(event.owner, 'soldier', 'cry');
      if (special === 'soup' && sees(event.x / SCALE, event.z / SCALE)) sound.speak(voiceOf(event.owner, 'royaume', 0), 'maid', 'cry');
      const word = leader && heroVoice(event.owner, leader.kind);
      if (word && sees(event.x / SCALE, event.z / SCALE)) sound.speak(event.owner, word, 'cry');
      if (!['hail', 'lunge', 'barrage', 'ambush', 'apple', 'soup'].includes(special) || (special === 'ambush' && commands(event.owner))) soundAt('done', event.x / SCALE, event.z / SCALE);
      continue;
    }
    if (event.type === 'capsized') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (event.owner === active || sees(x, z)) hud.say(event.owner === active ? t('Die Vasa ist gekentert! Zu viele Breitseiten hintereinander.') : t('Die Vasa ist gekentert!'), 6000);
      if (sees(x, z)) soundAt('collapse', x, z);
      continue;
    }
    if (event.type === 'fallen') {
      const wait = Math.ceil((sim.heroAt[event.owner] - sim.time) / TICKS_PER_SECOND);
      hud.heroFell(event.owner, commands(event.owner), wait, events.some((e) => e.type === 'sacrifice' && e.owner === event.owner), event.kind);
      sound.play(commands(event.owner) ? 'refused' : 'done');
      continue;
    }
    if (event.type === 'surrender') continue; // told in watchGame
    if (event.type === 'offered' || event.type === 'declined' || event.type === 'gift' || event.type === 'pact' || event.type === 'traded' || event.type === 'aid') {
      if (contest()) tellPact(event);
      continue;
    }
    if (event.type === 'aflame') {
      const building = sim.buildings.get(event.building);
      if (!building || !sees(building.x / SCALE, building.z / SCALE)) continue;
      soundAt('fire', building.x / SCALE, building.z / SCALE);
      if (event.owner === active) tell('attack', t`Feuer! ${hud.buildingName(building.type)} brennt`, building);
      continue;
    }
    if (event.type === 'signal') {
      const friends = sim.pacts.friends(active);
      if (!friends.includes(event.owner)) continue;
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      flares.push({ x, z, age: 0, civ: event.owner });
      sound.play('fire');
      if (event.owner !== active) hud.say(t`${CIV_NAMES[event.owner]} gibt ein Signal.`, 4000);
      else if (friends.length < 2) hud.say(t('Signal gegeben. Verbündete kämen Dir dorthin zu Hilfe – ein Bündnis schliesst Du oben rechts.'), 5000);
      continue;
    }
    if (event.type === 'finished' && sim.buildings.get(event.building)?.type === 'wonder' && tellWonder(event.owner, sim.buildings.get(event.building)!)) continue;
    if (event.type === 'wolvesGone') {
      if (sees(event.x / SCALE, event.z / SCALE)) hud.say(t('Das Rudel ist vertrieben. Der Wald ist wieder sicher.'));
      continue;
    }
    if (event.type !== 'destroyed' && event.type !== 'advanced' && !commands(event.owner)) continue;
    if (event.type === 'refused') {
      hud.refused(event.reason);
      sound.play('refused');
    } else if (event.type === 'destroyed') {
      if (event.owner === active) tell('lost', t`${hud.buildingName(event.building)} zerstört`, event);
      else hud.lost(event.owner, event.building);
      if (event.building === 'farm' && sees(event.x / SCALE, event.z / SCALE)) debris.scorch(event.x / SCALE, event.z / SCALE, 1.25);
      const was = buildings.fallen(event.x, event.z);
      if (was && event.building !== 'farm') {
        const [x, z] = [event.x / SCALE, event.z / SCALE];
        const near = blasts.find((b) => Math.hypot(b.x - event.x, b.z - event.z) < ((b.what === 'fireship' ? FIRESHIP : b.what === 'seamine' ? MINE : BLAST[b.what]).reach + 1.5) * SCALE);
        if (near) buildings.shatter(event.x, event.z);
        const stony = event.building === 'wall' || isGate(event.building) || event.building === 'tower' || isFortress(event.building);
        debris.scatter({ x, y: was.base, z, halfX: was.halfX * 0.9, halfZ: was.halfZ * 0.9, high: was.high }, Math.round(was.halfX * was.halfZ * 4 * (near ? 22 : 9)) + 6, stony ? 0.88 : 0.25,
          near ? { x: near.x / SCALE, z: near.z / SCALE, power: near.what === 'powder' ? 5 : 4 } : null);
      }
      if (event.building !== 'farm') soundAt('collapse', event.x / SCALE, event.z / SCALE);
    } else if (event.type === 'wolves') {
      soundAt('howl', event.x / SCALE, event.z / SCALE);
      if (performance.now() > growled + 12000) {
        growled = performance.now();
        tell('scouts', t('Wölfe!'), event, t('Ihr seid ihrem Wald zu nahe. Soldaten vertreiben sie.'));
      }
    } else if (event.type === 'converted') {
      const seen = sees(event.x / SCALE, event.z / SCALE);
      if (seen) soundAt('bell', event.x / SCALE, event.z / SCALE);
      const who = sim.units.get(event.unit);
      if (event.owner === HUMAN) hud.say(t`${who ? hud.unitName(HUMAN, who.kind) : t('Jemand')}: Ich gehöre jetzt zu Euch!`, 3500);
      else if (event.from === HUMAN) tell('attack', t('Ein Mönch hat jemanden von Euch bekehrt'), event, t('Soldaten vertreiben ihn, bevor er zu Ende gesprochen hat.'));
    } else if (event.type === 'exposed') {
      if (event.owner === HUMAN) tell('attack', t('Dein Spion wurde erkannt'), event, t('Bring ihn weg von den Wachen, dann vergessen sie ihn wieder.'));
      else if (event.by === HUMAN) tell('attack', t('Ein Spion in Deinem Dorf!'), event, t('Für kurze Zeit ist er zu sehen. Fangt ihn!'));
    } else if (event.type === 'sabotaged') {
      const [x, z] = [event.x / SCALE, event.z / SCALE];
      if (event.owner === HUMAN) hud.say({ poison: t('Der Brunnen ist vergiftet.'), burn: t('Es brennt. Nichts wie weg!'), unlock: t`Das Tor steht ${SPY.gate} Sekunden lang für alle offen!`, wood: t('Der Wald brennt.') }[event.deed], 3500);
      else if (event.victim === HUMAN && event.deed === 'poison') tell('attack', t('Ein Brunnen wurde vergiftet'), event, t('Deine Leute dort sind eine Weile krank. Soldaten und Hunde halten Spione fern.'));
      else if (event.victim === HUMAN && event.deed === 'unlock') tell('attack', t('Jemand hat Dein Tor aufgeschlossen!'), event, t`Es bleibt ${SPY.gate} Sekunden offen.`);
      else if (event.deed === 'wood' && sees(x, z)) tell('attack', t('Der Wald brennt!'), event, t('Starker Regen würde ihn löschen.'));
      if (sees(x, z)) soundAt(event.deed === 'unlock' ? 'place' : event.deed === 'poison' ? 'refused' : 'fire', x, z);
    } else if (event.type === 'heard') {
      if (event.owner === HUMAN) tell('attack', t('Unter Deinen Mauern wird gegraben!'), event, t('Suche den Eingang des Tunnels und reisse ihn ein.'));
    } else if (event.type === 'listened') {
      if (event.owner === HUMAN) tell('attack', t('Dein Horchposten hört Graben!'), sim.buildings.get(event.building) ?? event, t('Wähle ihn an und lass einen Gegentunnel graben.'));
    } else if (event.type === 'countered') {
      if (event.owner === HUMAN) tell('attack', t('Fremder Tunnel eingestürzt'), event, t('Deine Mineure haben ihn rechtzeitig erreicht.'));
      else if (event.victim === HUMAN) tell('lost', t('Dein Tunnel ist eingestürzt'), event, t('Die Verteidiger haben einen Gegentunnel gegraben.'));
      if (event.owner === HUMAN || event.victim === HUMAN || sees(event.x / SCALE, event.z / SCALE)) soundAt('collapse', event.x / SCALE, event.z / SCALE);
    } else if (event.type === 'passage') {
      if (event.owner !== HUMAN) continue;
      if (event.came) hud.say(t('Die Besatzung ist in der anderen Burg.'), 3000);
      else tell('built', t('Geheimgang fertig'), event, t('Die Besatzung kann jetzt von einer Burg in die andere.'));
    } else if (event.type === 'cavein') {
      if (sees(event.x / SCALE, event.z / SCALE)) soundAt('collapse', event.x / SCALE, event.z / SCALE);
    } else if (event.type === 'trapped') {
      if (event.victim === HUMAN) tell('attack', t('In eine Fallgrube geraten'), event, t('Späher mit Hund finden sie rechtzeitig.'));
      else if (event.owner === HUMAN) tell('attack', t('Deine Fallgrube hat zugeschnappt'), event, t('Bürger können sie wieder zudecken.'));
      if (sees(event.x / SCALE, event.z / SCALE)) soundAt('tree', event.x / SCALE, event.z / SCALE);
    } else if (event.type === 'swept') {
      if (sees(event.x / SCALE, event.z / SCALE)) splashes.push({ x: event.x / SCALE, z: event.z / SCALE, age: 0, size: 0.5 });
      if (event.owner === HUMAN) tell('scouts', t('Seemine geräumt'), event, t('Hier ist der Weg wieder frei.'));
    } else if (event.type === 'scented') {
      if (event.owner !== HUMAN) continue;
      if (event.pit) tell('scouts', t('Der Hund hat eine Fallgrube gefunden'), event, t('Sie ist jetzt sichtbar, und niemand fällt mehr hinein.'));
      else tell('scouts', t('Der Hund wittert jemanden'), event, t('Hier liegt ein Gegner im Hinterhalt.'));
      soundAt('dog', event.x / SCALE, event.z / SCALE);
    } else if (event.type === 'mist') {
      // one sees it, but hears nothing
    } else if (event.type === 'explored') {
      tell('scouts', event.hurt ? t('Kundschafter verletzt, er kehrt um') : t('Erkundung beendet'));
      sound.play(event.hurt ? 'refused' : 'done');
    } else if (event.type === 'advanced') {
      const own = !contest() || event.owner === HUMAN;
      const age = RESEARCH[event.kind]?.age;
      const [title, text] = own && !age ? techNews(event.kind) : [hud.ageNews(event.owner, sim.age[event.owner]), ''];
      if (own && age) hud.advanced(event.owner, sim.age[event.owner], own, event.kind);
      else if (own || age) tell(own ? 'research' : 'rivals', title, own ? sim.buildings.get(event.building) ?? null : null, text);
      if (RESEARCH[event.kind]?.age || commands(event.owner)) sound.play('done');
    } else {
      const building = sim.buildings.get(event.building);
      if (!building) continue;
      if (event.type === 'finished' && isLine(building.type)) continue; // there are many of them
      if (event.type === 'finished') tell('built', t`${hud.buildingName(building.type)} fertig`, building);
      else if (!building.queue.length) tell('trained', t`${hud.buildingName(building.type)}: Ausbildung fertig`, building);
      soundAt(event.type === 'finished' ? 'done' : 'trained', building.x / SCALE, building.z / SCALE);
      // a new soldier reports; citizens come too often for that
      const who = event.type === 'trained' && event.kind !== 'citizen' ? speakerOf(event.owner, event.kind, 0, isBoat(event.kind)) : null;
      if (!who) continue;
      heard.set(building.x / SCALE, 0, building.z / SCALE).applyMatrix4(view.camera.matrixWorldInverse);
      sound.speak(voiceOf(event.owner, event.type === 'trained' ? event.kind : '', sim.time), who, 'select', loudness(heard.x, heard.y, view.viewHeight));
    }
  }
}

/** Measurements for the automated performance test. */
const stats = { frames: 0, cpuMs: 0, since: performance.now(), fps: 0, drawn: 0 };
let last = performance.now();

/** Everybody who waits for the moment to go. */
let cues: { at: number; go: () => void }[] = [];
let shownFor = 0;
let resting = false;
let stage: Stage | null = null;
/** The demonstration over the main menu, whose music makes room for it. */
function openStage(at: number): void {
  stage ??= new Stage(element('stage') as HTMLDialogElement, loadingPictures, () => {
    sound.fade(1, 1.2);
    if (wantedScene === null) return;
    try { sessionStorage.removeItem(VISIT); } catch { /* then the village comes at once */ }
    location.href = location.pathname;
  });
  sound.fade(0, 0.8);
  stage.open(at);
}
async function setupDemo(at: number): Promise<void> {
  const scene = SCENES[at]!;
  document.body.classList.add('showing');
  const { cast = [], puts = [], skip = 0 } = scene;
  sim.surrenders = false;
  await Promise.all([...new Set(cast.map((c) => c.civ))].filter((civ) => !present.has(civ)).map((civ) => bring(civ, GUESTS)));
  const all = [...new Set([...CIVS, ...cast.map((c) => c.civ)])];
  if (scene.peace) sim.pacts.restore({ ...sim.pacts.save(), pacts: all.flatMap((a, i) => all.slice(i + 1).map((b) => ({ between: [a, b] as [Civ, Civ], kind: 'truce' as const, until: null }))) });
  for (let i = 0; i < skip * TICKS_PER_SECOND; i++) sim.tick();
  sim.takeEvents();
  // those who are at home have something to do
  for (const civ of CIVS) {
    const [home, idle] = [VILLAGES[civ], [...sim.units.values()].filter((u) => u.owner === civ && u.kind === 'citizen' && u.state === 'idle')];
    const near = [...sim.deposits.values()].filter((d) => d.source !== 'hunt' && d.source !== 'fish').map((d) => ({ d, away: Math.hypot(d.x / SCALE - home.x, d.z / SCALE - home.z) })).sort((a, b) => a.away - b.away);
    const sorts = [...new Set(near.map(({ d }) => d.source))].map((source) => near.find(({ d }) => d.source === source)!.d);
    idle.forEach((u, i) => { const d = sorts[i % sorts.length]; if (d) sim.issue({ type: 'gather', owner: civ, units: [u.id], deposit: d.id }); });
  }
  for (const { civ, type, at: [x, z], turns = 0 } of puts) {
    const spot = Array.from({ length: 200 }, (_, i) => ({ x: Math.round(x + Math.cos(i * 2.4) * Math.sqrt(i) * 0.5), z: Math.round(z + Math.sin(i * 2.4) * Math.sqrt(i) * 0.5) })).find((p) => sim.canPlace(civ, type, ...steps(p), turns));
    if (spot) sim.addBuilding(civ, type, ...steps(spot), turns);
  }
  for (const group of cast) comeOn(group);
  // it begins once the painting before it fades
  resting = !!host;
  standStill(resting);
  view.freeze(true);
  leadCamera(0);
}
/** Tells the page around it that everything is there. */
function presentScene(at: number): void {
  const rest = (on: boolean) => { resting = on; standStill(on); view.freeze(true); };
  host!.ready({
    at, rest,
    begin: () => { rest(false); sound.start(0, villageMusic({ civ: active, age: sim.age[active], time: partOfDay(darkness(sim.time).dark) })[0]); sound.fade(1, 1.6); },
    hush: () => sound.fade(0, 0.8),
    wake: () => sound.start(1),
  });
}
function comeOn(group: Cast): void {
  const { civ, kind, go, after = 0, fights, form } = group;
  const [x, z] = group.at;
  const open = (p: Point) => isAir(kind) || (isBoat(kind) ? sim.isLake(p.x, p.z) : sim.isMeadow(p.x, p.z));
  const near = (p: Point) => Array.from({ length: 120 }, (_, i) => ({ x: p.x + Math.cos(i * 2.4) * Math.sqrt(i) * 0.3, z: p.z + Math.sin(i * 2.4) * Math.sqrt(i) * 0.3 })).find(open);
  const heading = go ? Math.atan2(go[0] - x, go[1] - z) : (-Math.sign(x || 1) * Math.PI) / 2;
  const men = placesOf(group).flatMap((p) => { const at = near(p); return at ? [{ id: spawn(civ, kind, at, heading), ...at }] : []; });
  if (!men.length) return;
  const units = men.map((m) => m.id);
  if (form) sim.issue({ type: 'form', owner: civ, units, shape: form, toward: units.map(() => steps({ x: Math.sin(heading), z: Math.cos(heading) })) });
  if (go) cues.push({ at: after, go: () => sim.issue({ type: 'move', owner: civ, units, targets: men.map((m) => steps({ x: m.x + go[0] - x, z: m.z + go[1] - z })), ...(fights ? { fight: true } : {}) }) });
}
let followed: { kind: PetKind; key: number | string; x: number; z: number } | null = null;
/** The animal of this kind that is seen best and nearest to the own village; the camera goes along with it softly. */
function follow(kind: PetKind, dt: number): Point | null {
  const all = pets.where(kind);
  if (followed?.kind !== kind) {
    const hidden = (p: Point) => [0.8, 1.8, 2.8].some((k) => treeNear(p.x + k, p.z + k)) ? 100 : 0;
    const worth = (p: Point) => hidden(p) + Math.hypot(p.x - VILLAGES[HUMAN].x, p.z - VILLAGES[HUMAN].z);
    const best = all.sort((a, b) => worth(a) - worth(b))[0];
    followed = best ? { kind, ...best } : null;
  }
  const now = all.find(({ key }) => key === followed?.key);
  if (followed && now) {
    const ease = 1 - Math.exp(-2.5 * dt);
    followed.x += (now.x - followed.x) * ease;
    followed.z += (now.z - followed.z) * ease;
  }
  return followed;
}
function leadCamera(dt: number): void {
  const scene = SCENES[showing!]!;
  if (!resting) shownFor += dt;
  for (const cue of cues.filter((c) => c.at <= shownFor)) cue.go();
  cues = cues.filter((c) => c.at > shownFor);
  const { x, z, height } = viewAt(scene, shownFor, (kind) => follow(kind, dt));
  view.jump(x, z, height);
  if (shownFor < lengthOf(scene) || leaving || !host) return;
  leaving = true;
  host.over(showing!);
}

function frame(now: number): void {
  if (pair) paused = pair.waits;
  // paused: everything is still drawn, but no time goes by
  const dt = paused ? 0 : Math.min(0.25, (now - last) / 1000);
  if (!paused && !document.hidden) watchQuality((now - last) / 1000);
  last = now;
  const begin = performance.now();
  view.update(dt);
  if (showing !== null) leadCamera(dt);
  element('north').hidden = !view.isTurned;
  showDeed(performance.now());
  simulate(dt);
  syncUnits(waiting / TICK, dt * speed);
  strays.update(dt * speed, groundHeight, (horse) => batches.find(({ batch }) => batch.strays.includes(horse))!.batch.strays);
  scene.background = sight() ? UNKNOWN : OUTSIDE;
  fog.update(sight(), dt);
  buildings.sync(sim, seesBuilding, knowsBuilding);
  buildings.showPlans([...sim.plans.values()].filter((p) => commands(p.owner)));
  buildings.moveGates(nearGate, threatened, dt * speed);
  buildings.turnMills(dt * speed);
  drawFight(waiting / TICK, dt, now);
  (railway ??= new Railway(scene)).update(sim, waiting / TICK, now / 1000, effects, sees, (x, z) => soundAt('whistle', x, z));
  watchGame();
  let fighters = 0;
  for (const u of sim.units.values()) if (u.state === 'attack' && u.foe !== null) fighters++;
  sound.update(fighters, dt, { civ: active, age: sim.age[active], time: partOfDay(darkness(sim.time).dark) });
  updateVoices(paused ? 0 : dt);
  syncDeposits();
  const linked = sim.chains();
  const carts = linked.length ? new Map(allUnits().filter((u) => u.kind === 'wagon' && shown(u)).map((u) => [u.id, u])) : new Map<number, Unit>();
  chains.update(linked.flatMap(([a, b]) => { const [one, other] = [carts.get(a.id), carts.get(b.id)]; return one && other ? [[one, other] as [Unit, Unit]] : []; }));
  animals.update(sim, waiting / TICK, dt * speed, (x, z) => sees(x / SCALE, z / SCALE));
  livePets(dt * speed);
  shoals.update(sim, dt * speed, (x, z) => sight()?.knows(x, z) ?? true);
  reeds.clear([...sim.buildings.values()]);
  if (!paused) WIND.value = (WIND.value + dt) % 3600;
  lakes.update(dt * speed, allUnits().filter((u) => isBoat(u.kind) && shown(u)).map((u) => ({ id: u.id, x: u.x, z: u.z, heading: u.heading, length: hullOf(u.kind)[0] * 2, moves: u.action === 'walk' })), sim.holes.map((h) => ({ x: h.x / SCALE, z: h.z / SCALE, r: h.r / SCALE, left: (h.until - sim.time) / TICKS_PER_SECOND })));
  updatePlacing();
  updateHud();
  news.update(performance.now());
  updatePlayers(dt);
  updateSiege(dt);
  updatePair();
  updateLessons(dt);
  updateFingers();
  watchGoals(dt);
  showWish(dt);
  if (!paused) speech?.update(dt);
  tree?.update(treeCard);
  updateMinimap(dt, now / 1000);
  let drawn = 0;
  const margin = 1;
  const halfWidth = view.camera.right + margin;
  const halfHeight = view.camera.top + margin;
  const visible = (unit: Unit) => {
    if ((unit.id >= 0 || unit.only) && !shown(unit)) return false;
    if (unit.kind === 'spy' && unit.id >= 0) { const s = sim.units.get(unit.id); if (s && sim.isBelow(s)) return false; }
    projected.set(unit.x, unit.y + 0.3, unit.z).applyMatrix4(view.camera.matrixWorldInverse);
    return Math.abs(projected.x) < halfWidth && Math.abs(projected.y) < halfHeight;
  };
  for (const { batch } of batches) {
    drawn += batch.update(dt * 1000 * speed, view.viewHeight, visible);
  }
  if (!stress) {
    standards.update(dt * speed, lords(), roomFor);
    drawn += standards.draw(dt * 1000 * speed, view.viewHeight, Math.atan2(-view.camera.matrixWorld.elements[2]!, view.camera.matrixWorld.elements[0]!), visible);
  }
  const selected = updateRings();
  if (isDark) {
    shineSearchlights(dt);
    glow!.update(lamps(), now / 1000);
  }
  updateLine();
  drawRoutes();
  updateSun();
  snowfall?.update(view.target, view.viewHeight, dt * (gale ? 1 + hardAt(sim.time) / 60 : 1), renderer.getPixelRatio());
  updateDaylight(dt);
  updateRain(dt);
  updateGale(dt);
  renderer.render(scene, view.camera);
  stats.frames++;
  stats.cpuMs += performance.now() - begin;
  stats.drawn = drawn;
  if (now - stats.since > 500) {
    stats.fps = (stats.frames * 1000) / (now - stats.since);
    element('info').textContent =
      t`${stats.fps.toFixed(0)} Bilder/s · ${(stats.cpuMs / stats.frames).toFixed(1)} ms CPU · ` +
      t`${allUnits().length} Einheiten (${drawn} sichtbar) · ${renderer.info.render.calls} Zeichenaufrufe · ` +
      t`${(renderer.info.render.triangles / 1000).toFixed(0)}k Dreiecke${selected ? t` · ${selected} ausgewählt` : ''}`;
    Object.assign(stats, { frames: 0, cpuMs: 0, since: now });
  }
}

/** Only a game for one on a map of his own choice has scripts. */
const scripted = !stress && !practising && !creating && !mission && !daily && !paired && !drawing;
const scripts = new OwnScripts(storage);
let script: ScriptHost | null = null;
let shop: ScriptShop | null = null;
let speech: Speech | null = null;
let recorder: Recorder | null = null;
/** What the script orders is not written down. */
let deaf = false;
let scriptKnobs: readonly Knob[] = [];
/** Set up with the scripts: writes down what the player does from now on. */
let record: (() => void) | null = null;

const forgetHash = () => window.history.replaceState(null, '', location.pathname + location.search);
/** A link has brought a script along; nothing of it runs before the player wants it. */
let offered = false;
async function offerScript(brought: OwnScript, begin: (script: OwnScript) => Promise<void>): Promise<void> {
  const accept = (): string | null => {
    const name = scripts.adopt(brought);
    if (name) {
      params.set('script', name);
      window.history.replaceState(null, '', `?${params}`);
    }
    return name;
  };
  if (scripts.list().some((s) => s.text === brought.text)) return void await begin({ ...brought, name: accept()! });
  offered = true;
  element('menu').addEventListener('close', forgetHash, { once: true });
  const lines = brought.text.split('\n').length;
  menu.page(t('Diese Partie bringt ein Skript mit'), [
    t`„${brought.name}“, ${lines} ${lines === 1 ? t('Zeile') : t('Zeilen')}. Es bestimmt mit, was in der Partie geschieht: Nachrichten, Truppen, Vorräte, Sieg und Niederlage.`,
    t('An Deine Spielstände und Dateien oder ins Internet kommt es nicht.'),
  ], [
    [t('Mit dem Skript spielen'), () => { void begin({ ...brought, name: accept() ?? brought.name }).then(() => menu.close()); }],
    [t('Zuerst ansehen'), () => { const name = accept(); menu.close(); if (name) shop!.open(name); else hud.say(t('Kein Platz mehr im Browser.')); }],
    [t('Ohne das Skript spielen'), () => menu.close()],
  ]);
}

async function setupScript(game: SavedGame | null): Promise<void> {
  if (!scripted) return;
  const maps = new OwnMaps(storage);
  const map = maps.list().find((m) => plan && m.code === writePlan(plan));
  const stage = { own: HUMAN, sides: CIVS, home: (side: Civ) => VILLAGES[side], can: (side: Civ, kind: string) => batches.some((b) => b.civ === side && b.kind === kind), areas: plan?.zones ?? [] };
  const [begun, fresh] = [sim.time, JSON.stringify(sim.save())];
  shop = new ScriptShop(element('shop') as HTMLDialogElement, {
    paused: (on) => standStill(on || menu.isOpen),
    scripts,
    get current() { return script?.name ?? null; },
    fresh: () => Sim.restore(terrain, JSON.parse(fresh) as ReturnType<Sim['save']>),
    players: (ownToo) => [...rivals.map((r) => makeRival(r.owner, r.level, undefined, begun)), ...(ownToo ? [new Opponent(HUMAN, 'normal', (what) => stage.can(HUMAN, what) || (buildings.available(HUMAN) as string[]).includes(what), begun)] : [])],
    stage,
    colour: (civ) => SIDE_COLOURS[civ],
    land: { half: MAP_SIZE / 2, water: WATER.map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE })), rocks: ROCKS.map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE })) },
    map: map ? { name: map.name, script: () => maps.list().find((m) => m.name === map.name)?.script ?? null, bind: (name) => void maps.bind(map.name, name) } : null,
    renamed: (from, to) => maps.scriptRenamed(from, to),
    link: async (name, text) => `${location.origin}${location.pathname}?${pairAddress()}${play === 'battle' ? '' : `&mode=${play}`}${await packScript({ name, text })}`,
    record: () => record!(),
    join: (name) => {
      const wanted = scripts.get(name);
      if (!wanted) return;
      params.set('script', name);
      window.history.replaceState(null, '', `?${params}`);
      void begin(wanted);
    },
    play: (name) => {
      if (name === null) params.delete('script');
      else params.set('script', name);
      leaving = true;
      if (location.search === (params.size ? `?${params}` : '')) beginAgain();
      else location.search = params.toString();
    },
  });
  const card = new MissionCard((id) => script?.press(id));
  const begin = async (wanted: OwnScript & Partial<SavedScript>) => {
    const quick = await loadEngine().catch(() => null);
    if (!quick) return hud.say(t('Das Skript konnte nicht geladen werden.'), 6000);
    if (!game) hud.say(t`Skript „${wanted.name}“ läuft mit.`, 4000);
    let last = '';
    script?.dispose();
    script = null;
    card.update([]);
    card.knobs(scriptKnobs = []);
    speech ??= new Speech();
    script = new ScriptHost(quick, wanted.name, wanted.text, sim, {
      ...stage,
      say: (text) => hud.say(text, 6000),
      talk: (side, text) => {
        const kind = sim.leader(side);
        speech!.say({ name: heroName(side, kind), picture: faces.get(`${side}|${kind}`) ?? '', colour: SIDE_COLOURS[side], text });
      },
      goals: (all, news) => {
        card.update(all);
        if (!news) return;
        sound.play(news.state === 'done' ? 'done' : 'refused');
        if (news.state === 'done') card.cheer();
      },
      knobs: (all) => card.knobs(scriptKnobs = all),
      end: (won, text) => { verdict = { won, text }; },
      trouble: ({ message, line }) => {
        if (last !== (last = `${line}${message}`)) hud.say(t`Skript${line ? t`, Zeile ${line}` : ''}: ${message}`, 9000);
      },
    }, wanted.memory ? { ...wanted, memory: wanted.memory } : undefined);
    if (script.lost) hud.say(t`Skript: ${script.lost === 1 ? t('Ein Zeitgeber') : t`${script.lost} Zeitgeber`} aus einer Funktion heraus ${script.lost === 1 ? t('ging') : t('gingen')} mit dem Speichern verloren.`, 7000);
  };
  const pill = element('record');
  record = () => {
    if (recorder || decided) return;
    const mine = recorder = new Recorder(sim, stage);
    const straight = sim.issue.bind(sim);
    sim.issue = (command) => { if (!deaf) mine.hear(command); straight(command); };
    const tell = () => { pill.querySelector('b')!.textContent = t`Aufnahme ${Math.floor(mine.seconds / 60)}:${String(Math.floor(mine.seconds % 60)).padStart(2, '0')} · ${mine.steps} ${mine.steps === 1 ? t('Befehl') : t('Befehle')}`; if (mine.isFull) over(); };
    const timer = window.setInterval(tell, 250);
    const over = () => {
      window.clearInterval(timer);
      sim.issue = straight;
      recorder = null;
      pill.hidden = true;
      if (!mine.steps) return hud.say(t('Es wurde kein Befehl aufgenommen.'), 4000);
      const name = scripts.freeName(t('Ablauf'));
      if (!scripts.put(name, mine.text(name))) return hud.say(t('Kein Platz mehr im Browser.'), 5000);
      shop!.open(name);
    };
    tell();
    pill.hidden = false;
    pill.querySelector('button')!.onclick = over;
  };
  const wanted = game ? game.script : scripts.get(params.get('script'));
  // a link to the same map only changes what is behind the #, which loads nothing
  window.addEventListener('hashchange', () => { if (hasScript(location.hash)) location.reload(); });
  if (hasScript(location.hash)) {
    const brought = game ? null : await unpackScript(location.hash);
    if (brought) return offerScript(brought, begin);
    forgetHash();
    if (!game) hud.say(t('Der Link ist unvollständig: Das Skript darin lässt sich nicht lesen.'), 7000);
  }
  if (wanted) await begin(wanted);
}

/** The picture goes slowly, the game is already there behind it. */
function endLoading(): void {
  const message = element('message');
  message.classList.add('gone');
  setTimeout(() => message.remove(), 600);
}
/** Is the main menu to come before the game? See app/loading.js. */
const isTitled = element('message').hasAttribute('data-titled');

async function start(): Promise<void> {
  if (await carryOver(storage, vault)) return location.reload();
  if (drawing) return startDrawing(plan!);
  raiseOwn(HUMAN);
  const manifest = await loadManifest(`./${look}/`);
  looks = manifest;
  const capacity = Math.max(POPULATION_FREE + 100, stress); // more than one side may ever have, plus the dead
  const [world, views] = await Promise.all([
    buildWorld(scene, manifest, creating ? [] : CIVS),
    BuildingViews.create(scene, manifest),
    ...CIVS.map((civ) => bring(civ, capacity)),
  ]);
  buildings = views;
  scenery = world;
  animals = new AnimalViews(scene);
  pets = new PetViews(scene, isWinter);
  eagles = new EagleViews(scene, ROCKS.map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE })));
  if (SEA.length) seaLife = new SeaLife(scene, SEA, (x, z) => !sim || sim.isMeadow(x, z), isWinter);
  shoals = new ShoalViews(scene);
  const pond = plan ? pondIn(plan) : WATER.map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE }));
  // whoever has put animals on their map gets these, and no others
  const wild = plan ? wildOf(plan) : [];
  if (isDry && (wild.length || pond.length)) oasis = new Oasis(scene, isSavanna ? 'savanna' : 'oasis', pond, (x, z) => !sim || sim.isMeadow(x, z), wild.length ? wild.filter((w) => isLonglegged(w.kind)) : null);
  const content = contentOf(manifest);
  const ground = terrainFor(content, creating ? [] : CIVS);
  terrain = { ...(isWinter ? inWinter(ground) : ground), ...(isRainy ? { showers: true } : {}), ...(gales ? { gales } : {}) };
  if (params.get('wonder') === 'on' && play === 'battle' && !mission && !daily) terrain.wonderWins = true;
  setSky();
  if (play === 'battle') Object.assign(terrain, ages, isStocked(location.search) ? { stocked: true } : {});
  else if (ages.until) terrain.until = ages.until;
  if (creating) [ornaments, woods] = [new OrnamentViews(scene, manifest, HUMAN), content.trees];
  const visited = paired && ROOM ? await visit(ROOM) : null;
  const game = visited?.game ?? await gameToLoad();
  // whoever stood on the saved practice ground comes back
  const guests = practising && game ? ALL_CIVS.filter((civ) => !CIVS.includes(civ) && [...game.sim.units, ...game.sim.buildings].some((o) => o.owner === civ)) : [];
  await Promise.all(guests.flatMap((civ) => [bring(civ, GUESTS), views.bring(manifest, civ)]));
  // saved before there was a stone circle: somebody may have built there
  if (game && !game.stones) delete terrain.stones;
  if (terrain.stones) {
    const [x, z] = [terrain.stones.x / SCALE, terrain.stones.z / SCALE];
    const stones = await placeModel('own:stonehenge', 1, HUMAN);
    stones.position.set(x, groundHeight(x, z), z);
    scene.add(stones);
    if (!game) henge = { x, z };
    hengeDot = { x, z, colour: '#d9d9d2', size: 5 };
  }
  if (visited) terrain = visited.terrain; // the rules of the host count
  sim = new Sim(terrain);
  buildings.waterside = (x, z) => (sim.byWater(x, z) ? sim.shoreTurns(x, z) : null);
  for (const d of sim.deposits.values()) standing.set(d.id, { key: d.key, x: d.x / SCALE, z: d.z / SCALE, source: d.source });
  if (game) {
    sim = Sim.restore(terrain, game.sim);
    for (const b of sim.bridges) showBridge({ x: b.x / SCALE, z: b.z / SCALE }, b.down);
  }
  else if (!practising) for (const civ of creating ? [HUMAN] : CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) {
      if (type && buildings.available(civ).includes(type) && sim.knows(civ, BUILDINGS[civ][type])) sim.addBuilding(civ, type, ...steps({ x, z }), turns);
    }
  }
  // the host has settled it, and it may not have been carried out yet
  const packs = visited ? sim.wolves || sim.awaits('wolves') : wolvesWanted();
  if (!game && !creating && !practising && START === 'nothing') sim.founding.push(...CIVS);
  const homes = stress || practising ? [] : (creating ? [HUMAN] : CIVS).flatMap((civ) => petHomes(civ, (x, z) => sim.isMeadow(x, z), { winter: isWinter, hot: isDry, trees: treeNear }).filter(({ kind }) => (kind !== 'wolf' || !packs) && (START === 'village' || creating || FREE.includes(kind) || (START === 'centre' && kind === 'dog'))).map((home, i) => ({ key: `${civ}${i}`, ...home })))
    .concat(stress || practising ? [] : [...birdHomes(WATER, (x, z) => sim.isMeadow(x, z), (x, z) => sim.isLake(x, z), isWinter), ...(isSavanna && !wild.length ? savannaHomes((x, z) => sim.isMeadow(x, z)) : []), ...(isDry && !wild.length ? meerkatHomes((x, z) => sim.isMeadow(x, z)) : []), ...(isDry && !isSavanna && !wild.length ? fennecHomes((x, z) => sim.isMeadow(x, z)) : []), ...wildHomes(wild, (x, z) => sim.isMeadow(x, z), (x, z) => sim.isLake(x, z)).filter(({ kind }) => !isWinter || !SUMMERY.includes(kind))].map((home, i) => ({ key: `bird${i}`, ...home })));
  if (!creating) {
    for (const { key, ...home } of homes) villagePets.set(key, home);
    pets.keep(villagePets);
  }
  if (!visited) applyLimit(); // with other settings than the host the two games would go apart
  if (play !== 'battle' && !game) prepareSiege();
  if (practising) sim.gifts = true; // also what was saved before it was like that
  if (creating && !game) {
    sim.gifts = true;
    for (const { kind, x, z } of homes) sim.keep(kind, Math.round(x * SCALE), Math.round(z * SCALE));
    adornVillage(sim, HUMAN, content.decoration ?? []);
  }
  sim.surrenders = play === 'battle' && !creating && !practising && !stress;
  // nobody sees buttons in the demonstration, and it begins sooner without their pictures
  pictureOf = showing !== null ? new Map() : new Map([...portraits(), ...(creating ? await creativePortraits() : [])]);
  hud = new Hud(pictureOf, {
    train: (kind, count) => { if (chosenBuilding !== null) sim.issue({ type: 'train', owner: active, building: chosenBuilding, kind, count }); },
    railgun: () => { if (chosenBuilding !== null) sim.issue({ type: 'railgun', owner: active, building: chosenBuilding }); },
    make: (resource) => { if (chosenBuilding !== null) sim.issue({ type: 'make', owner: active, building: chosenBuilding, resource }); },
    barter: (deal, resource) => { sim.issue({ type: 'market', owner: active, deal, resource }); if (sim.gifts || sim.stock[active][deal === 'buy' ? 'gold' : resource] >= (deal === 'buy' ? sim.pricesOf(active, resource).buy : MARKET.lot)) sound.play('done'); },
    flag: flagFor,
    untrain: (kind) => { if (chosenBuilding !== null) sim.issue({ type: 'untrain', owner: active, building: chosenBuilding, kind }); },
    build: (type) => {
      placing = { type, turns: 0 };
      sayTurning();
    },
    order: giveOrder,
    lookUp: (page) => guide?.open(page),
    practice,
    put,
    favour,
    unfavour: (item) => favourites.remove(item),
    useFavourite,
    only: (civ, kind) => selectUnits(selectedUnits().filter((u) => u.civ === civ && u.kind === kind).map((u) => u.id)),
    rank: selectRank,
    idle: (all) => selectIdle(true, all, false),
    group: (key, what, time) => (what === 'select' ? selectGroup(key, time) : what === 'remove' ? groups.remove(key) : saveGroup(key, selectedUnits().filter((u) => commands(u.civ)).map((u) => u.id))),
    tearDown,
    flagOf: (civ) => flagsOfAll()[`side:${civ}`]!,
    wholeLine: () => { wholeLine = !wholeLine; },
    cancel: (building) => sim.issue({ type: 'cancel', owner: active, building }),
    serve: (building) => sim.issue({ type: 'serve', owner: active, building }),
    hoist: (building, up) => { sim.issue({ type: 'hoist', owner: active, building, up }); soundAt('place', sim.buildings.get(building)!.x / SCALE, sim.buildings.get(building)!.z / SCALE); },
    trip: (building, many) => { sound.play('order'); sim.issue({ type: 'trip', owner: active, building, many }); },
    counter: (building) => { sound.play('order'); sim.issue({ type: 'counter', owner: active, building }); },
    passage: (building, go) => { sound.play('order'); sim.issue({ type: go ? 'through' : 'passage', owner: active, building }); },
    pour: (building) => sim.issue({ type: 'pour', owner: active, building }),
    light: (building) => { sim.issue({ type: 'light', owner: active, building }); soundAt('fire', view.target.x, view.target.z); },
    bell: ringBell,
    copy: copyChosen, move: moveChosen,
    leave: (from, kind, all) => {
      const some = { ...(kind ? { kind } : {}), ...(all ? { all } : {}) };
      const ship = sim.units.get(from);
      if (ship) sim.issue({ type: 'unload', owner: active, units: [from], x: ship.x, z: ship.z, ...some });
      else sim.issue({ type: 'leave', owner: active, building: from, ...some });
    },
  });
  batches.sort((a, b) => `${a.civ}${a.kind}`.localeCompare(`${b.civ}${b.kind}`));
  element('info').hidden = !stress;
  if (!stress && !practising && !creating) players = new Players(CIVS, visitVillage, makeDeal, () => menu.openBanner());
  if (creating) {
    workshop = new Workshop(sim, HUMAN, dropFigure);
    sim.workshop = workshop;
    for (const [id, back] of [['undo', true], ['redo', false]] as const) {
      element(id).hidden = false;
      element(id).addEventListener('click', () => { element(id).blur(); travel(back); });
    }
  }
  setupGuide(manifest);
  if (creating || stress) element('opentree').hidden = true;
  else {
    tree = new TechTree({ building: (type) => hud.buildingName(type), price: priceOf }, pickTech, (kind) => sim.issue({ type: 'agenda', owner: active, kinds: earlier(sim.agenda[active], kind) }));
    // what is up there is made anew all the time, so a press counts and not a click
    element('stock').addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('.age')) tree?.toggle(); });
    element('stock').addEventListener('click', (e) => { if (!e.detail && (e.target as HTMLElement).closest('.age')) tree?.toggle(); });
  }
  setupRival(game);
  if (stress) spawnStress(stress);
  else if (!game && !practising) spawnArmies();
  if (mission && !game) bringHelp(missionOf(mission).help ?? {});
  if (creating) {
    goals = new Goals(countPeople(), { water: WATER.length > 0, winter: isWinter }, game?.goals);
    goalCard = new GoalCard({ take: takeWish, skip: () => { wishes!.skip(); untilGoals = 0; } });
    wishes = new Wishes(Math.random, isOffered, game?.wishes);
    element('wish').addEventListener('click', () => { element('wish').blur(); takeWish(); });
  }
  view.jump(0, 0, stress ? 16 : 22);
  setupInput();
  setupSound();
  setupMinimap();
  setupMenu();
  setupSiege();
  setupLessons(!game);
  if (mission && !game) {
    for (let i = 0; i < 3; i++) sim.tick(); // so that the village can be seen behind the story
    menu.tell(mission);
  }
  await setupScript(game);
  setupKeeping(game, resumed);
  void saves.settle();
  if (custom && !game) hud.say(t`Angepasste Regeln: ${countChanges(writeCustom(custom))} ${countChanges(writeCustom(custom)) === 1 ? t('Änderung') : t('Änderungen')}.`, 6000);
  openMaps();
  if (game) continueGame(game);
  if (visited) view.jump(VILLAGES[HUMAN].x, VILLAGES[HUMAN].z, 16);
  else if (practising && !game) setupPractice();
  else if (!game && (contest() || creating)) view.jump(VILLAGES[HUMAN].x, VILLAGES[HUMAN].z, 16);
  if (showing !== null) await setupDemo(showing);
  if (isTitled) {
    menu.openTitle();
    element('message').classList.add('title');
    if (wantedScene !== null) openStage(wantedScene);
    await new Promise((begin) => element('menu').addEventListener('close', begin, { once: true }));
  }
  endLoading();
  if (paired) setupPair(visited?.guest ?? null);
  // the bars appear once there is something in them
  if (params.has('still')) document.body.classList.remove('loading');
  else {
    renderer.setAnimationLoop(frame);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.body.classList.remove('loading');
      if (host && showing !== null) presentScene(showing);
    }));
  }
  /** For automated screenshots: stop the live loop and advance by hand. */
  const advance = (seconds: number, frames = 1) => {
    renderer.setAnimationLoop(null);
    for (let i = 0; i < frames; i++) frame(last + (seconds * 1000) / frames);
    return renderer.domElement.toDataURL('image/png');
  };
  Object.assign(window, { poc: { view, town, pets, animals, eagles, oasis, seaLife, batches, stats, renderer, scene, sim, storm, spawn, sendSelected, onScreen, allUnits, advance, sound, ready: true, advanceSim: (ticks: number) => { for (let i = 0; i < ticks; i++) { for (const rival of rivals) rival.think(sim); sim.tick(); } } } });
}

start().catch((error: unknown) => {
  console.error(error);
  const message = element('message');
  message.textContent = error instanceof Error ? error.message : String(error);
  if (!paired) return;
  const ways = document.createElement('div');
  for (const [text, go] of [[t('Nochmals versuchen'), () => location.reload()], [t('Alleine spielen'), goAlone]] as const) ways.append(Object.assign(document.createElement('button'), { textContent: text, onclick: go }));
  message.append(ways);
});

/** The browser keeps the whole game, so that it starts without internet next time; not when data is expensive. */
const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
if (PUBLIC && 'serviceWorker' in navigator && !connection?.saveData) navigator.serviceWorker.register('./offline.js').then(() => navigator.serviceWorker.ready).then(() => { isKept = true; }).catch((error) => console.warn('Offline:', error));
