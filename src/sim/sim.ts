import { aheadOf, bodyOf, layRails, longOf, onRails, run, spotOn, type Line, meetsGap, nearestOn } from './rails';
import { canForm, FORMS, SHAPES, type Shape } from './forms';
import { Pacts, type Relation, type Treaty, TRADE } from './pacts';
import { Chronicle, type Sample } from './chronicle';
import { blocksOf, HENGE, HENGE_LIFE, isInHenge } from './stones';
import { APPLE, SURVEY, HELD, SOUP, isChosen, isRampart, type Chosen, SCHOOL, FORT, FACTORY, RAIL, TELEGRAPH, FIELD_FIRE, ELBOW, BLAZE, BURNS, TORCHES, SIGNAL, ICE, SPAN, SPECIES, speciesOf, type Species, WINTER, roomOf, SHELTER, WINDOWS, WADING, HORN, MEHTER, MUSIC, WAGONS, GALLOP, VOLLEY, HEEL, SINGLE, FIRESHIP, MEND, THROW, SCHILTRON, FASTER, GIVES, type ResearchRule, USELESS, AMBUSH,
  ALL_CIVS, BERTHS, BROADSIDES, hullOf, hitsSky, isAir, isAircraft, isOffGround, MINE, RAILGUN, looksDown, canStandAskew, groundOf, isFortress, isMovable, KEEP, NOSE, HIDING, PIT, SAP, LISTEN, PASSAGE, SCENT, CLOSE_RANKS, CANTER, BARRAGE, DRILL, LOW, helpsOf, heroKind, isHero, specialOf, LAST_AGE, RAGE, type Help, BLAST, BOAT_CAPACITY, CHAIN, FUSE_SECONDS, isExplosive, isBoat, isPeaceful, isWorker, SEATS, seatsOf, takes, MILL, MARKET, LIGHTHOUSE, periodOf, forAll, HERO_PACE, LUNGE, MOUNTED, SQUARE,
  isGate, isTower, BAYONET, BLESSINGS, WONDERS, WONDER_SECONDS, type Blessing, FORAGE, SWIMMERS, AMBULANCE, MONK, SPY, HOSTS, healerOf, TEMPLE, BURST, burstsAt, SMITHY, secondsIn, teaches, BANNER, BEATS, BONUS, BREWERY, DRUID, STORES, WOLVES, isWolf, BUILDINGS, buildingSight, CAPACITY, FIGHTERS, FIRE, FORTIFICATIONS, FOUNDATION_ONLY, FOUNDATION_SECONDS, GATHER_MS, GATHERERS, GRID, HAIL, healthOfType, HERO_DAMAGE, HERO_HEAL, HERO_REACH, HERO_RELOAD, HERO_REST, HERO_WAIT, HUNT_RANGE, isSoldier, MISSILE_SPEED, ON_BUILDING, orderRule, POPULATION_HOUSE, PITCH, POPULATION_FREE, POPULATION_MAX,
  POPULATION_START, QUEUE_LIMIT, HIGH, NEARBY, BOMB, RELOAD_SECONDS, REPAIR, RESEARCH, AMOUNTS, COVER, ON_WALL, BARRIERS, LINE_LIMIT, CALTROPS, GALLEY, SEARCHLIGHT, STAKES, SUBMARINE, WIRE, UPSTAIRS, fitsInside, ROLL, TRIP, isTripped, type Tripped, SCALE, SPEEDS, WALKABLE,
  SOFT, START_STOCK, stockFor, STEEPEST, SWING_TICKS, TICKS_PER_SECOND, TOWERS, TRAINING, type Age, type BuildingType, type Civ, type FighterRule, type Soft, type Missile, type Resource, type Source, type Stock, type Explosive,
} from './rules';

import { PathGrid } from './paths';
import { heightAt, type Hill } from './heights';
import { isBetween, Sight } from './sight';
import { DARK_FROM, darknessAt, GALE, NIGHT, RAIN, rainAt } from './weather';
import type { Deed, Maker } from '../workshop';

/**
 * The game itself, without any graphics. It only changes in tick(), only through
 * commands, and only uses whole numbers, so that in multiplayer every browser
 * that gets the same commands ends up in the same state. Do not use Math.random,
 * Math.sin or the clock in here.
 */
export interface SimUnit {
  id: number;
  owner: Civ;
  kind: string;
  x: number;
  z: number;
  /** Position one tick ago, for smooth drawing. */
  lastX: number;
  lastZ: number;
  target: [number, number] | null;
  /** Corners on the way to the target; null while the way is still being looked for. */
  path: [number, number][] | null;
  state: 'idle' | 'walk' | 'work' | 'attack';
  /** Goes without a torch in this night. */
  dimmed?: boolean;
  /** A soldier: the animal he goes for. */
  prey?: number;
  /** Building sites, the first one is the current job. */
  jobs: number[];
  /** Deposit this citizen works at, also while bringing the load home. */
  gather: number | null;
  load: { resource: Resource; amount: number } | null;
  /** Where and what was gathered last, to find the next deposit nearby. */
  lastDeposit: { id: number; source: Source; x: number; z: number } | null;
  /** Milliseconds spent on the next piece. */
  progress: number;
  /** On the way to this store with the load. */
  store: number | null;
  health: number;
  /** Unit or building this one attacks, and whether the player asked for it. */
  foe: number | null;
  ordered: boolean;
  /** Tick of the latest strike. */
  struck: number;
  /** Places to go to one after the other, the first one is the current; `fight` takes on enemies on the way. */
  route: { x: number; z: number; fight: boolean; pace?: number; /** Some of them are on foot. */ afoot?: true; /** Comes again at the end: a patrol. */ round?: true }[];
  /** Unit or building he stays with and defends. */
  ward?: number | undefined;
  /** Stand ground: without an order only strike who is within reach. */
  hold: boolean;
  /** Does not begin a fight by himself, even beside an enemy; whoever is struck strikes back. */
  waits?: true;
  /** The wall a siege tower leads over at the moment. */
  bridge?: number | null;
  /** Stands on this piece of a wall, on the first or second place, and climbed up from there. */
  post?: { wall: number; place: number; from: [number, number] } | null;
  /** Sits in the train at the moment. */
  rides?: true;
  /** On the way to this transport, tower or wall. */
  boards?: number | null;
  /** What a citizen did before he went inside, to go on with it afterwards. */
  after?: { gather: { id: number; source: Source; x: number; z: number } | null; jobs: number[] };
  /** A ship: when it was hit last. */
  sore?: number;
  /** A transport: who is inside, and where they want to get out. */
  aboard?: SimUnit[];
  landing?: [number, number] | null;
  /** Which way a ship lies, as a vector of length 1. */
  bow?: [number, number];
  /** Only these get out there; without it everybody. */
  outs?: { kind: string; left: number };
  /** A hero: tick from which on he can do his special action again. */
  rested?: number;
  /** Harald's rage lasts until this tick. */
  rage?: number;
  /** Until then the band plays for him. */
  drums?: number;
  /** Until then he rides at a gallop, or until his first blow. */
  gallop?: number;
  /** Where to go on gathering when the job is done. */
  back?: { id: number; source: Source; x: number; z: number } | undefined;
  /** Mounted: ticks on the way without a halt. */
  trot?: number;
  /** Has loaded and waits for the word to shoot, until then or until he does. */
  volley?: number;
  /** Lies on the ground until then, where balls and bullets fly over him. */
  low?: number;
  /** The Vasa: how far she heels, see HEEL. */
  heel?: number;
  /** A wagon in the ring: until then it stays there. */
  chained?: number;
  /** Thrown to the ground by a blast, until this tick. */
  down?: number;
  /** Runs from the war horns until this tick, and hears no orders. */
  scared?: number;
  /** Had a drink, and is merry until this tick, see BREWERY. */
  merry?: number;
  /** In the schiltron until this tick. */
  braced?: number;
  /** In ambush until this tick, or until he strikes. */
  unseen?: number;
  /** Since this tick he stands still among trees. */
  lurks?: number;
  /** Smelled by a dog: until this tick he cannot hide. */
  found?: number;
  /** A spy: what he is after, and for how many ticks he has been at it. */
  /** A spy on his way through this tunnel of his own side; `until`: he is below the ground. */
  creep?: { at: number; until?: number };
  plot?: { at: number; done: number } | undefined;
  /** A gun whose barrel has burst: so many ticks of work until it is mended. */
  split?: number | undefined;
  /** A citizen on the way to a burst gun, or at work on it. */
  fixes?: number | undefined;
  /** Has drunk from a poisoned well, until this tick. */
  sick?: number | undefined;
  /** A monk: whom he is winning over, and for how many ticks already. */
  sermon?: { to: number; done: number } | undefined;
  /** A druid: from this tick on he can call a fog again. */
  calls?: number;
  /** Tick in which something that was shot hit him last. */
  shot?: number;
  /** Under Joan's banner until this tick. */
  shield?: number;
  /** Winkelried on his last run: where to. */
  charge?: [number, number] | undefined;
  /** Defenceless until this tick, because Winkelried pulled the pikes away. */
  open?: number;
  /** Stands with others in this shape and looks there, in per mille; `run`: still has the swing for his first blow. */
  form?: { shape: Shape; toward: [number, number]; run?: true } | undefined;
  /** Exploring on his own: where he started, where he is heading and where he was attacked. */
  scout: { home: [number, number]; goal: [number, number] | null; danger: [number, number][]; /** Where one that flies chose this goal. */ turned?: [number, number] } | null;
}

/** A tree, gold, stone, a berry bush, a deer (alive or as meat) or the work place of a field. */
export interface SimDeposit {
  id: number;
  /** Name for the graphics. */
  key: string;
  resource: Resource;
  source: Source;
  x: number;
  z: number;
  r: number;
  left: number;
  /** While the deer lives. */
  animal: { health: number; home: [number, number]; target: [number, number] | null; fleeing: boolean; /** A beaten wolf is gone in this tick. */ leaves?: number; /** Until this tick it goes for nobody. */ rests?: number; /** Goes for this unit, and bit it then. */ angry?: number; bitten?: number } | null;
  lastX: number;
  lastZ: number;
  /** Building id of the field. */
  farm: number | null;
  /** A tree on fire since this tick, and how many times the flames still leap on from it. */
  burns?: { since: number; far: number } | undefined;
}

/** Where somebody new goes; at a deposit, citizens start to gather. */
export interface Rally { x: number; z: number; deposit: number | null; /** What was there, to find more of it once it is used up. */ source?: Source }

export interface SimBuilding {
  /** Only planned: nothing is paid yet and nothing stands there. These citizens will build it. */
  crew?: number[];
  /** Tick in which a wonder was finished. */
  since?: number;
  id: number;
  owner: Civ;
  type: BuildingType;
  x: number;
  z: number;
  turns: number;
  /** A gate tower that takes the place of a gate: one can go through while it is built. */
  through?: true;
  /** The tunnel that starts here: where it leads to, how long it is and how far they are; and when it falls in. */
  dig?: { x: number; z: number; long: number; gone: number; owner: Civ; heard?: true; lit?: number; /** Who has heard the digging. */ by?: Civ[]; /** Dug against the tunnel that starts there. */ meets?: number };
  /** The secret passage to another castle; `due`: then the garrison comes out there. */
  passage?: { to: number; long: number; gone: number; due?: number };
  /** A pit somebody hostile knows of. */
  spotted?: true;
  /** It stood elsewhere before. */
  moved?: true;
  /** Half the ground it takes, after turning. */
  halfX: number;
  halfZ: number;
  work: number;
  needed: number;
  done: boolean;
  /** Kinds of units being trained and research, the first one is in progress. */
  queue: string[];
  /** Ticks spent on the first one. */
  trained: number;
  damage: number;
  /** Tick of the latest shot of a tower. */
  struck: number;
  /** Where new units go; at a deposit, citizens start to gather. */
  rally: Rally | null;
  /** The same for single kinds; whoever is not named here goes to the common one. */
  rallies?: Record<string, Rally>;
  /** A trap: goes off by itself from so many enemies on. */
  trip?: number | undefined;
  /** A trench: burns until this tick. */
  burning?: number | undefined;
  /** Tick at which it caught fire. */
  lit?: number;
  /** On fire until this tick. */
  blaze?: number | undefined;
  /** It has burnt, and is not mended yet: it does not catch fire again. */
  charred?: boolean | undefined;
  /** Bubenberg holds it until this tick. */
  held?: number;
  /** A gate: the pitch is hot again at this tick. */
  pitch?: number;
  /** A gate somebody has unlocked: open for all until this tick. */
  unlocked?: number | undefined;
  /** A drawbridge that is held up, even for the own people. */
  raised?: true | undefined;
  /** A brewery: the next round is ready at this tick. */
  brews?: number;
  /** Gunpowder: goes off at this tick. */
  fuse?: number | undefined;
  /** A tower: who is inside. */
  aboard?: SimUnit[];
  /** A factory: what it makes, gold unless told otherwise. */
  makes?: Resource;
  /** A station: the line that begins here. */
  line?: Line;
  /** It has burnt before, so its cost is gone. */
  used?: boolean;
}

/** A burning ball on its way down. */
export interface SimRoller {
  id: number;
  x: number;
  z: number;
  lastX: number;
  lastZ: number;
  /** Direction in thousandths, and steps per tick. */
  dx: number;
  dz: number;
  speed: number;
  /** Who has been hit already. */
  hit: number[];
}

/** Arrows that rain down on a place, from tick `start` to `end`. */
export interface SimHail { id: number; owner: Civ; from: number; x: number; z: number; start: number; end: number; /** Cannon balls instead, see BARRAGE. */ balls?: true }

/** Fog that a druid has called, from tick `start` to `end`, see DRUID. */
/** A mine at anchor in the water; `known`: other sides whose minelayers have found it. */
export interface SimMine { id: number; owner: Civ; x: number; z: number; known: Civ[] }
export interface SimMist { id: number; owner: Civ; x: number; z: number; start: number; end: number }

/** A blow, an arrow or a ball on its way. */
export interface SimShot {
  id: number;
  from: number;
  target: number;
  /** What flies; null for a blow. */
  missile: Missile | null;
  x: number;
  z: number;
  /** Ticks at which it leaves and arrives. */
  start: number;
  end: number;
  damage: number;
  /** The first blow of a wedge: goes through a wall of shields. */
  breaks?: true;
  /** Stones land here, whoever stands there by then. */
  place?: { x: number; z: number; r: number; owner: Civ; /** Bursts in the air. */ high?: true };
}

export type Command =
  /** `queue` adds a way point, `fight` attacks enemies on the way. */
  | { type: 'move'; owner: Civ; units: number[]; targets: [number, number][]; fight?: boolean; queue?: boolean; /** Nobody runs ahead of the slowest. */ together?: boolean; /** Back and forth between here and there, or around all points. */ round?: boolean }
  | { type: 'guard'; owner: Civ; units: number[]; ward: number }
  /** Spies do harm to a building of the other side, or light a wood. */
  | { type: 'sabotage'; owner: Civ; units: number[]; target: number }
  /** Monks win over a man of the other side. */
  | { type: 'convert'; owner: Civ; units: number[]; target: number }
  | { type: 'stance'; owner: Civ; units: number[]; hold: boolean; waits?: boolean }
  /** Stand together in this shape from now on, everybody looking in his own direction; null: as usual again. */
  | { type: 'form'; owner: Civ; units: number[]; shape: Shape | null; toward: [number, number][] }
  /** Put the torches out for the rest of the night, or light them again. */
  /** Puts a gun on the last wagon of the train that stops here. */
  | { type: 'railgun'; owner: Civ; building: number }
  /** Minelayers drop a mine where they are. */
  | { type: 'mine'; owner: Civ; units: number[] }
  | { type: 'torches'; owner: Civ; units: number[]; out: boolean }
  | { type: 'stop'; owner: Civ; units: number[] }
  | { type: 'explore'; owner: Civ; units: number[] }
  /** `plan`: what cannot be paid yet waits until it can, instead of being refused. */
  | { type: 'place'; owner: Civ; building: BuildingType; x: number; z: number; turns: number; units: number[]; queue: boolean; plan?: true }
  /** Pieces of a wall, built one after the other. */
  /** Many buildings at once, planned together; what does not fit is left out. */
  | { type: 'stamp'; owner: Civ; units: number[]; pieces: { building: BuildingType; x: number; z: number; turns: number }[] }
  | { type: 'wall'; owner: Civ; units: number[]; cells: [number, number][]; queue: boolean; piece?: 'wall' | 'trench' | 'palisade' | 'rampart' | 'stakes' | 'caltrops' | 'wire' | 'moat'; plan?: true }
  /** Push a burning ball in this direction. */
  /** Light the fuse of a keg or a petard. */
  | { type: 'light'; owner: Civ; building: number }
  /** Miners dig from the entrance towards this building. */
  | { type: 'dig'; owner: Civ; building: number; target: number }
  /** Miners dig from the entrance towards the nearest enemy tunnel that has been heard. */
  | { type: 'counter'; owner: Civ; building: number }
  /** Dig a secret passage from this castle to the nearest other one, or send the garrison through it. */
  | { type: 'passage' | 'through'; owner: Civ; building: number }
  /** A round for the soldiers near this brewery. */
  | { type: 'serve'; owner: Civ; building: number }
  /** Holds a drawbridge up, or lets it down again. */
  | { type: 'hoist'; owner: Civ; building: number; up: boolean }
  /** Pours boiling pitch from a gate. */
  | { type: 'pour'; owner: Civ; building: number }
  | { type: 'roll'; owner: Civ; building: number; x: number; z: number }
  /** The trap goes off by itself from so many enemies on, a trench in its whole length; 0: only on command. */
  | { type: 'trip'; owner: Civ; building: number; many: number }
  /** What only a hero can do; Henry V needs a place for his arrows, Winkelried one to run to. */
  | { type: 'special'; owner: Civ; hero: number; x: number; z: number }
  /** Tear down a wall, gate or tower. */
  | { type: 'demolish'; owner: Civ; building: number }
  /** Is there a limit to the population? The same for all sides. */
  | { type: 'limit'; on: boolean }
  | { type: 'wolves'; on: boolean }
  /** Is all of the cost given back for a building that is torn down? Settled before the game as well. */
  | { type: 'whole'; on: boolean }
  /** Are the animals protected? */
  | { type: 'spare'; on: boolean }
  | { type: 'construct'; owner: Civ; units: number[]; building: number; queue: boolean }
  | { type: 'attack'; owner: Civ; units: number[]; target: number }
  /** Citizens mend a gun whose barrel has burst. */
  | { type: 'fix'; owner: Civ; units: number[]; target: number }
  /** Go on board of a transport, which comes to the shore for it. */
  | { type: 'board'; owner: Civ; units: number[]; ship: number }
  /** Sail to the shore near this place and let everybody out. */
  | { type: 'unload'; owner: Civ; units: number[]; x: number; z: number; kind?: string; all?: true }
  | { type: 'gather'; owner: Civ; units: number[]; deposit: number }
  /** Everybody gets out of a tower. */
  /** `kind`: only one of these, or with `all` every one of them. */
  | { type: 'leave'; owner: Civ; building: number; kind?: string; all?: true }
  /** All citizens on land take shelter, or go back to work. */
  /** Soldiers go for an animal that is dangerous; the meat is for the citizens. */
  | { type: 'stalk'; owner: Civ; units: number[]; deposit: number }
  | { type: 'bell'; owner: Civ; calm?: boolean }
  | { type: 'deliver'; owner: Civ; units: number[]; building: number }
  | { type: 'train'; owner: Civ; building: number; kind: string; count: number }
  /** The whole list of what is to be researched next. */
  | { type: 'agenda'; owner: Civ; kinds: string[] }
  | { type: 'untrain'; owner: Civ; building: number; kind: string }
  /** `kind`: only for these, `off`: they go with the others again. */
  | { type: 'rally'; owner: Civ; building: number; x: number; z: number; deposit: number | null; kind?: string; off?: true }
  | { type: 'cancel'; owner: Civ; building: number }
  /** Takes a finished building down and sets it up again there, or only turns it. */
  | { type: 'relocate'; owner: Civ; building: number; x: number; z: number; turns: number }
  /** Offers a truce or an alliance, agrees to the same offer of the other side, or goes to war at once. */
  | { type: 'treaty'; owner: Civ; to: Civ; kind: Relation }
  | { type: 'decline'; owner: Civ; to: Civ; reason?: Reason }
  | { type: 'tribute'; owner: Civ; to: Civ; resource: Resource; amount: number }
  /** One lot against gold, at the own market. */
  /** What a factory makes from now on. */
  | { type: 'make'; owner: Civ; building: number; resource: Resource }
  | { type: 'market'; owner: Civ; deal: 'buy' | 'sell'; resource: Resource }
  /** A hundred of one thing for some of another, see TRADE. */
  | { type: 'trade'; owner: Civ; to: Civ; give: Resource; take: Resource }
  /** Lets an ally know that help is on its way, or that there is none. */
  | { type: 'aid'; owner: Civ; to: Civ; sorry?: true }
  /** A fire arrow into the sky: come here. */
  | { type: 'signal'; owner: Civ; x: number; z: number }
  /** The creative mode for two, see workshop.ts. */
  | { type: 'deed'; owner: Civ; by: Maker; deed: Deed }
  /** Dismiss own units. */
  | { type: 'kill'; owner: Civ; units: number[] };

/** Why somebody does not want a treaty. */
export type Reason = 'stronger' | 'grudge' | 'cold' | 'alone';

export type Mischief = 'poison' | 'burn' | 'unlock' | 'wood';
export type Refusal = 'nobody' | 'norail' | 'minefield' | 'hush' | 'apart' | 'undug' | 'spared' | 'unready' | 'lielow' | 'harmless' | 'flooded' | 'silence' | 'deaf' | 'works' | 'market' | 'vasa' | 'shelter' | 'resources' | 'space' | 'store' | 'full' | 'population' | 'queue' | 'way' | 'barracks' | 'workshop' | 'factory' | 'uphill' | 'hero' | 'mourning' | 'rest' | 'far' | 'seats' | 'shore' | 'room' | 'rampart' | 'pact' | 'trade' | 'short' | 'pitch' | 'pourer' | 'brewing' | 'sober';

export type SimEvent =
  | { type: 'surrender'; owner: Civ }
  | { type: 'refused'; owner: Civ; reason: Refusal }
  | { type: 'finished'; owner: Civ; building: number }
  | { type: 'trained'; owner: Civ; building: number; kind: string }
  /** A scout has seen all he can get to, or is hurt; he comes back. */
  | { type: 'explored'; owner: Civ; hurt: boolean }
  /** A new age has begun for this side. */
  | { type: 'advanced'; owner: Civ; building: number; kind: string }
  | { type: 'wolves'; owner: Civ; x: number; z: number }
  | { type: 'wolvesGone'; x: number; z: number }
  /** The dog of a scout has found somebody. */
  | { type: 'scented'; owner: Civ; x: number; z: number; pit?: true }
  | { type: 'heard'; owner: Civ; x: number; z: number }
  | { type: 'cavein'; owner: Civ; x: number; z: number }
  /** Somebody digs near a shaft of this side. */
  | { type: 'listened'; owner: Civ; x: number; z: number; building: number }
  | { type: 'countered'; owner: Civ; victim: Civ; x: number; z: number }
  /** A secret passage is ready, or a garrison has come through it. */
  | { type: 'passage'; owner: Civ; came: number; x: number; z: number }
  | { type: 'trapped'; owner: Civ; victim: Civ; x: number; z: number }
  | { type: 'mist'; owner: Civ; x: number; z: number }
  /** A spy was at work; a wood belongs to nobody. */
  | { type: 'sabotaged'; owner: Civ; victim: Civ | null; deed: Mischief; x: number; z: number; building?: BuildingType }
  /** Somebody has seen through his disguise. */
  | { type: 'exposed'; owner: Civ; by: Civ; x: number; z: number }
  /** Has gone over from `from`; the unit keeps its number. */
  | { type: 'converted'; owner: Civ; from: Civ; unit: number; x: number; z: number }
  | { type: 'fallen'; owner: Civ; /** Unless it was the usual one. */ kind?: 'marshal' | 'general' | Chosen }
  /** The Vasa has turned over. */
  | { type: 'split'; owner: Civ; unit: number; x: number; z: number }
  | { type: 'fixed'; owner: Civ; unit: number; x: number; z: number }
  | { type: 'capsized'; owner: Civ; unit: number; x: number; z: number }
  /** From `from`, for `owner`. */
  | { type: 'offered'; owner: Civ; from: Civ; kind: Treaty }
  | { type: 'declined'; owner: Civ; from: Civ; kind: Treaty; reason: Reason | null }
  | { type: 'gift'; owner: Civ; from: Civ; resource: Resource; amount: number }
  /** `from` has given a hundred of one thing and got `got` of another. */
  | { type: 'traded'; owner: Civ; from: Civ; give: Resource; take: Resource; got: number }
  | { type: 'aid'; owner: Civ; from: Civ; sorry?: true }
  | { type: 'signal'; owner: Civ; x: number; z: number }
  /** How the two stand to each other from now on; `owner` has brought it about, or it ran out. */
  | { type: 'pact'; owner: Civ; with: Civ; kind: Relation; over: boolean }
  /** A hero has done his special action. */
  | { type: 'special'; owner: Civ; x: number; z: number }
  /** Winkelried has opened a gap here. */
  | { type: 'sacrifice'; owner: Civ; x: number; z: number }
  /** So many soldiers had a drink here. */
  | { type: 'served'; owner: Civ; building: number; guests: number }
  /** Boiling pitch from this gate. */
  /** A trap has set itself off. */
  | { type: 'tripped'; owner: Civ; what: Tripped; x: number; z: number }
  | { type: 'poured'; owner: Civ; building: number; x: number; z: number }
  /** Gunpowder has gone off. */
  /** A minelayer has cleared a hostile mine. */
  | { type: 'swept'; owner: Civ; x: number; z: number }
  | { type: 'blast'; what: Explosive | 'fireship' | 'seamine'; x: number; z: number }
  /** Somebody flies from here to there, alive or dead. */
  | { type: 'thrown'; unit: number; x: number; z: number; toX: number; toZ: number }
  /** The bridge has fallen, or stands again. */
  | { type: 'bridge'; down: boolean; x: number; z: number }
  | { type: 'rails'; down: boolean; owner: Civ; x: number; z: number }
  /** The ice has broken here. */
  | { type: 'crack'; x: number; z: number; r: number }
  /** A burning ball has broken apart. */
  | { type: 'burst'; x: number; z: number }
  | { type: 'aflame'; owner: Civ; building: number }
  | { type: 'destroyed'; owner: Civ; building: BuildingType; x: number; z: number };

export interface Terrain {
  /** A wonder that stands long enough wins the game. */
  wonderWins?: boolean;
  halfSize: number;
  circles: { x: number; z: number; r: number }[];
  deposits: { key: string; resource: Resource; source?: Source; x: number; z: number; r: number; amount: number }[];
  /** Centre and full size. */
  boxes: { x: number; z: number; w: number; d: number }[];
  hills?: Hill[];
  /** Mountains that nobody gets over, also made of circles. */
  rocks?: { x: number; z: number; r: number }[];
  /** Ways through the mountains; `width` runs along z. */
  passes?: { x: number; z: number; width: number }[];
  /** Bridges and fords, centre and full size; nobody builds there, and it is `slow` to wade. */
  /** Bridges and fords; `cut`: the water below is drawn without a gap for them. */
  crossings?: { x: number; z: number; w: number; d: number; slow: boolean; cut?: boolean }[];
  /** Snow on the ground: see WINTER. */
  winter?: boolean;
  /** It is night: see NIGHT. */
  dark?: boolean;
  /** Nobody gets beyond this age: a battle of long ago. */
  until?: Age;
  /** Everybody starts in this age, or in the last one they have. */
  from?: Age;
  /** Who begins in a later age has more in store. */
  stocked?: boolean;
  /** Day and night in turn: see HOURS. */
  hours?: boolean;
  /** It rains now and then: see RAIN. */
  showers?: boolean;
  /** Snowstorms or sandstorms come now and then: see GALE. */
  gales?: 'snow' | 'sand';
  /** Practice ground: it rains or storms all the time, or never, instead of now and then. */
  sky?: 'bad' | 'good';
  /** Practice ground: everybody waits until he is told to fight, and towers shoot only at those who do. */
  calm?: true;
  /** A frozen river, made of circles like the lakes: carries people and horses, but no engines and no houses. */
  ice?: { x: number; z: number; r: number }[];
  /** The middle of a stone circle, see stones.ts. */
  stones?: { x: number; z: number };
  /** Swamps and brooks, also made of circles: everybody gets through, but slowly, and nobody builds there. */
  soft?: { x: number; z: number; r: number; kind: Soft }[];
  /** Lakes, made of circles that overlap. */
  water?: { x: number; z: number; r: number }[];
}

/** One builder adds 10 per tick, every further one 5 (assumption). */
const WORK = 10;
const MORE_WORK = 5;
/** Distance between builder and wall. */
const REACH = Math.round(SCALE * 0.22);

/** How far citizens look for the next deposit when one is used up or full. */
const SEARCH = 16 * SCALE;
/** Room around a small animal. */
const FOOTING = Math.round(SCALE * 0.12);
/** Trees that the player plants stand at least this far apart. */
const CLOSE = Math.round(SCALE * 0.45);
/** Directions around a deposit in thousandths, written out because Math.sin may differ between browsers. */
const AROUND = [[1000, 0], [707, 707], [0, 1000], [-707, 707], [-1000, 0], [-707, -707], [0, -1000], [707, -707]] as const;

/** Cells the path search may look at per tick; who comes too late waits for the next tick. */
const SEARCH_EFFORT = 20000;
/** Work is possible up to this far beyond the usual place, when that one is blocked. */
const STRETCH = Math.round(SCALE * 0.4);
/** Flies over mountains. */
const THROWN: FighterRule['weapon'][] = ['stone'];
/** Boats are long, and next to some docks the water ends early. */
const BERTH = Math.round(SCALE * 0.5);

/** Everybody looks at the map this often. */
const SIGHT_TICKS = 2;
/** Scouts keep this far from places where they were attacked, and leave the area around the goal of others to them. */
const DANGER = 9 * SCALE;
const APART = 10 * SCALE;

/** Boats keep this far from the shore, and buildings stay this far away from it on land. */
const SHALLOWS = Math.round(SCALE * 0.3);
const BANK = Math.round(SCALE * 0.3);
/** So far the middle of a wall may be inside a mountain. */
const LEAN = SCALE / 2;
/** From the ship to the land and back, and ticks between two who jump out. */
const GANGWAY = Math.round(SCALE * 1.7);
const JUMP_TICKS = 3;
/** Directions of the front of a building for each quarter turn. */
const FRONTS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;

/** Half the width of the way through a gate. */
const GATEWAY = SCALE / 4;

/** Idle soldiers look for enemies only every few ticks, not all in the same one. */
const LOOK_TICKS = 5;
/** Who attacks without an order gives up at this multiple of his sight. */
const LEASH = 2;
/** A chaser takes a new way when the enemy has moved this far. */
const MOVED = SCALE / 2;

/** Deer this close to a wounded one run too, and they run this far. */
/** At night every third soldier on foot or horse has a torch. */
export const carriesTorch = ({ id, kind, owner, dimmed }: Pick<SimUnit, 'id' | 'kind' | 'owner' | 'dimmed'>): boolean => (kind === 'searchlight' && !dimmed) || id % 3 === 0 && !dimmed && !isBoat(kind) && !isPeaceful(kind) && TRAINING[owner][kind]?.building !== 'siege_workshop';
/** Idle soldiers this near (map units) help against a boar. */
const COMRADES = 6;
/** So near to a pack nobody works on his own. */
export const nearDen = (den: { x: number; z: number }, d: { x: number; z: number }): boolean => distance(den.x - d.x, den.z - d.z) < WOLVES.shun * SCALE;
/** A boar bites from here. */
const SNOUT = Math.round(0.42 * SCALE);
const HERD = 4 * SCALE;
const FLIGHT = 5 * SCALE;
/** Wild animals this near run from a blast. */
const FRIGHT = 9 * SCALE;
const GRAZE_TICKS = 70;

const distance = (dx: number, dz: number) => Math.floor(Math.sqrt(dx * dx + dz * dz)); // sqrt is exact by standard

/** From the wall of a building to a unit. */
const gap = (b: SimBuilding, unit: { x: number; z: number }) => distance(Math.max(0, Math.abs(b.x - unit.x) - b.halfX), Math.max(0, Math.abs(b.z - unit.z) - b.halfZ));

/** Does the straight way from here to there lead closer to the danger than one is already? */
function passes(from: { x: number; z: number }, [tx, tz]: [number, number], [dx, dz]: [number, number]): boolean {
  const [wx, wz] = [tx - from.x, tz - from.z];
  const part = Math.max(0, Math.min(1, ((dx - from.x) * wx + (dz - from.z) * wz) / Math.max(1, wx * wx + wz * wz)));
  const closest = distance(from.x + wx * part - dx, from.z + wz * part - dz);
  return closest < DANGER && closest < distance(from.x - dx, from.z - dz) - SCALE / 2;
}

const isInside = (b: SimBuilding, { x, z }: { x: number; z: number }, more = 0) => Math.abs(b.x - x) < b.halfX + more && Math.abs(b.z - z) < b.halfZ + more;
/** Something flammable that does not burn yet. */
const isReady = (b: SimBuilding) => (b.type === 'trench' || isExplosive(b.type)) && b.done && !b.burning && !b.fuse;

/** Damage of one strike. */
export function damageOf(attacker: FighterRule, target: FighterRule | 'building'): number {
  if (target === 'building') return Math.max(1, Math.floor((attacker.attack * (ON_BUILDING[attacker.weapon] ?? 100)) / 100));
  if (attacker.weapon === 'pike' && target.mounted) return Math.max(1, Math.floor((attacker.attack * MOUNTED) / 100) - target.armour.pike);
  const strength = BEATS[attacker.weapon] === target.weapon ? Math.floor((attacker.attack * BONUS) / 100) : attacker.attack;
  return Math.max(1, strength - target.armour[attacker.weapon]);
}

const isEngine = (unit: SimUnit) => TRAINING[unit.owner][unit.kind]?.building === 'siege_workshop';

/** From an aeroplane down to the ground. */
const FALL_TICKS = 7;
const missileOf = (rule: FighterRule): Missile | null => (rule.weapon in MISSILE_SPEED ? (rule.weapon as Missile) : null);

const resting = (u: SimUnit) => ({ ...u, struck: Number.isFinite(u.struck) ? u.struck : null });
const woken = (u: ReturnType<typeof resting>): SimUnit => ({ ...u, struck: u.struck ?? -Infinity });

/** What a building can still take. A site starts with a tenth and gets stronger while it grows. */
export function healthOf(b: SimBuilding): number {
  return Math.floor((healthOfType(b.owner, b.type) * (b.needed + 9 * b.work)) / (10 * b.needed)) - b.damage;
}

/** A well, a fence: only stands there. Centre and full size, already turned. */
/** One square of paved ground; one walks and builds on it as before. */
export interface Paving { id: number; x: number; z: number }
/** More is not needed even for a big town. */
export const PAVING_LIMIT = 1500;
export interface Ornament { id: number; name: string; x: number; z: number; w: number; d: number; turns: number }

export type SavedSim = ReturnType<Sim['save']>;

export class Sim {
  readonly units = new Map<number, SimUnit>();
  readonly buildings = new Map<number, SimBuilding>();
  readonly deposits = new Map<number, SimDeposit>();
  readonly ornaments = new Map<number, Ornament>();
  readonly paving = new Map<number, Paving>();
  /** Creative mode: homes of cows, hens and the like. They only live in the graphics. */
  readonly pets = new Map<number, { id: number; kind: string; x: number; z: number }>();
  /** Creative mode: nothing costs anything, and there is room for everybody. */
  gifts = false;
  /** No houses needed, and as many people as one likes. */
  crowd = false;
  /** Have there ever been packs in the woods? */
  wolves = false;
  /** Torn down buildings give everything back, not only half. */
  whole = false;
  /** Nobody hunts, and nothing kills an animal; only fish are still caught. */
  spared = false;
  /** They have come without a house and are looking for a place; whoever is one of them is not beaten as long as there are citizens. */
  readonly founding: Civ[] = [];
  /** Whoever has nobody left and cannot train anybody gives up, instead of waiting until the last house is down. Not for sieges, where help comes from outside. */
  surrenders = false;
  /** They have, and are out of the game: nobody fights with them any more. */
  gaveUp: Civ[] = [];
  /** What each side has found out, besides the ages. */
  readonly techs = forAll((): string[] => []);
  /** What each side wants to find out next, in this order. */
  readonly agenda: Record<Civ, string[]> = forAll(() => []);
  private readonly improved = new Map<string, FighterRule>();
  /** Living deer, so that not every tree is asked in every tick. */
  private readonly herd = new Set<SimDeposit>();
  readonly stock: Record<Civ, Stock> = forAll(() => ({ ...START_STOCK }));
  readonly age: Record<Civ, Age> = forAll(() => 1);
  readonly pacts = new Pacts();
  readonly sight: Record<Civ, Sight>;
  readonly shots: SimShot[] = [];
  readonly rollers: SimRoller[] = [];
  readonly hails: SimHail[] = [];
  readonly mists: SimMist[] = [];
  readonly surveys: SimMist[] = [];
  readonly mines: SimMine[] = [];
  /** Tick from which on a side can train its hero again. */
  readonly heroAt: Record<Civ, number> = forAll(() => 0);
  /** Heroes alive in this tick. */
  private heroes: SimUnit[] = [];
  /** Pipers, drummers and trumpeters, found anew in every tick. */
  private players: SimUnit[] = [];
  time = 0;
  private nextId = 1;
  private commands: Command[] = [];
  /** Has something been ordered that the next tick will carry out? */
  /** Has somebody just told this unit something, which it hears in the next tick? */
  isCalled(unit: number): boolean { return this.commands.some((c) => 'units' in c && c.units?.includes(unit)); }
  awaits(type: Command['type']): boolean { return this.commands.some((c) => c.type === type); }
  /** Carries out what is done in the creative mode for two. */
  workshop: { do(deed: Deed, by: Maker): unknown } | null = null;
  private events: SimEvent[] = [];

  /** One per side: gates only open for their owner. */
  private readonly grids: Record<Civ, PathGrid>;
  private readonly sea: PathGrid;
  /** Nothing in the way up there. */
  private readonly sky: PathGrid;
  /** The same without the docks: there may be hundreds of circles in it, and they never change. */
  private openSea: PathGrid | null = null;
  /** Land without anything on it. */
  private readonly shores: PathGrid;
  /** The sides whose grid is up to date; asked for only when somebody needs a way. */
  private readonly current = new Set<Civ | 'sea' | `${'heavy' | 'spy'} ${Civ}`>();
  /** Trees on fire. */
  private readonly flames = new Set<SimDeposit>();
  /** Where engines can go, when there is ice that does not carry them. */
  private readonly otherGrids = new Map<string, PathGrid>();
  /** What the bridges have suffered, in the order of the terrain; from SPAN on one is down. */
  private readonly spanDamage: number[] = [];
  private readonly spans: NonNullable<Terrain['crossings']>;
  /** Open water in the ice until this tick. */
  readonly holes: { x: number; z: number; r: number; until: number }[] = [];
  /** Units that need a way, first come first served. */
  private searching: number[] = [];

  readonly chronicle = new Chronicle();

  constructor(private readonly terrain: Terrain) {
    if (terrain.from) for (const civ of ALL_CIVS) this.age[civ] = Math.min(terrain.from, this.lastAge(civ)) as Age;
    if (terrain.stocked) for (const civ of ALL_CIVS) Object.assign(this.stock[civ], stockFor(this.age[civ]));
    this.grids = forAll(() => new PathGrid(terrain.halfSize));
    this.sea = new PathGrid(terrain.halfSize);
    this.sky = new PathGrid(terrain.halfSize);
    this.shores = new PathGrid(terrain.halfSize);
    for (const c of [...(terrain.water ?? []), ...(terrain.rocks ?? [])]) this.shores.blockCircle(c.x, c.z, c.r);
    for (const c of terrain.crossings ?? []) if (c.cut) this.shores.open(c.x, c.z, c.w / 2, c.d / 2);
    this.spans = (terrain.crossings ?? []).filter((c) => !c.slow);
    this.sight = forAll(() => new Sight(terrain.halfSize, terrain.rocks));
    for (const { amount, ...place } of terrain.deposits) {
      const id = this.nextId++;
      const source = place.source ?? (place.resource as Source);
      const animal = source === 'hunt' ? { health: speciesOf(place.key).health, home: [place.x, place.z] as [number, number], target: null, fleeing: false } : null;
      const deposit: SimDeposit = { id, ...place, source, left: amount, animal, lastX: place.x, lastZ: place.z, farm: null };
      this.deposits.set(id, deposit);
      if (animal) this.herd.add(deposit);
    }
  }

  /** Everything that is needed to go on later, ready for JSON. Turn it into text at once: it shares its objects with the game. */
  save() {
    // whoever loads this has to work out the ways afresh; do the same here, so that both go on alike
    this.current.clear();
    const { time, nextId, stock, age, techs, shots, rollers, hails, heroAt, commands, searching } = this;
    return {
      time, nextId, stock, age, techs, shots, rollers, hails, heroAt, commands, searching,
      units: [...this.units.values()].map((u) => ({ ...resting(u), ...(u.aboard ? { aboard: u.aboard.map(resting) as SimUnit[] } : {}) })),
      buildings: [...this.buildings.values()].map((b) => (b.aboard ? { ...b, aboard: b.aboard.map(resting) as SimUnit[] } : b)), deposits: [...this.deposits.values()], ...(this.plans.size ? { plans: [...this.plans.values()] } : {}), ...(ALL_CIVS.some((c) => this.agenda[c].length) ? { agenda: this.agenda } : {}),
      sight: forAll((civ) => this.sight[civ].save()), chronicle: this.chronicle.save(),
      ...(this.pacts.isEmpty ? {} : { pacts: this.pacts.save() }),
      ...(this.spanDamage.some(Boolean) ? { spanDamage: this.spans.length === 1 ? this.spanDamage[0]! : this.spans.map((_, i) => this.spanDamage[i] ?? 0) } : {}), ...(this.signals.length ? { signals: this.signals } : {}), ...(this.surveys.length ? { surveys: this.surveys } : {}), ...(this.mists.length ? { mists: this.mists } : {}), ...(this.mines.length ? { mines: this.mines } : {}), ...(this.wolves ? { wolves: true } : {}), ...(this.whole ? { whole: true } : {}), ...(this.spared ? { spared: true } : {}), ...(this.founding.length ? { founding: this.founding } : {}), ...(this.holes.length ? { holes: this.holes } : {}), ...(this.gifts ? { gifts: true } : {}), ...(this.crowd ? { crowd: true } : {}), ...(Object.keys(this.prices).length ? { prices: this.prices } : {}), ...(this.gaveUp.length ? { gaveUp: this.gaveUp } : {}), ...(this.ornaments.size ? { ornaments: [...this.ornaments.values()] } : {}), ...(this.paving.size ? { paving: [...this.paving.values()] } : {}), ...(this.pets.size ? { pets: [...this.pets.values()] } : {}),
    };
  }

  /** `terrain` must be the one the game was started with. */
  static restore(terrain: Terrain, saved: SavedSim): Sim {
    const sim = new Sim(terrain);
    const { units, buildings, deposits, sight, stock, age, techs, shots, rollers, hails, heroAt, ornaments, paving, pets, pacts, holes, mists, surveys, mines, chronicle, spanDamage, plans, agenda, ...rest } = structuredClone(saved);
    Object.assign(sim.chronicle, chronicle);
    Object.assign(sim, rest);
    Object.assign(sim.stock, stock);
    Object.assign(sim.age, age);
    Object.assign(sim.techs, techs);
    if (pacts) sim.pacts.restore(pacts);
    if (spanDamage) sim.spanDamage.push(...[spanDamage].flat());
    sim.shots.push(...shots);
    // games from before there were any
    sim.rollers.push(...(rollers ?? []));
    sim.hails.push(...(hails ?? []));
    sim.holes.push(...(holes ?? []));
    sim.mists.push(...(mists ?? []));
    sim.surveys.push(...(surveys ?? []));
    sim.mines.push(...(mines ?? []));
    Object.assign(sim.heroAt, heroAt);
    for (const u of units) sim.units.set(u.id, { ...woken(u), ...(u.aboard ? { aboard: u.aboard.map(woken) } : {}) });
    for (const b of buildings) sim.buildings.set(b.id, b.aboard ? { ...b, aboard: b.aboard.map(woken) } : b);
    Object.assign(sim.agenda, agenda);
    for (const p of plans ?? []) sim.plans.set(p.id, p);
    for (const p of paving ?? []) sim.paving.set(p.id, p);
    for (const o of ornaments ?? []) sim.ornaments.set(o.id, o);
    for (const p of pets ?? []) sim.pets.set(p.id, p);
    sim.deposits.clear();
    sim.herd.clear();
    for (const d of deposits) {
      sim.deposits.set(d.id, d);
      if (d.animal) sim.herd.add(d);
      if (d.burns) sim.flames.add(d);
    }
    // older games know only two sides
    for (const civ of ALL_CIVS) if (sight[civ]) sim.sight[civ].restore(sight[civ]);
    return sim;
  }

  addUnit(owner: Civ, kind: string, x: number, z: number): SimUnit {
    const [px, pz] = [Math.round(x), Math.round(z)];
    const unit: SimUnit = { id: this.nextId++, owner, kind, x: px, z: pz, lastX: px, lastZ: pz, target: null, path: null, state: 'idle', jobs: [], gather: null, load: null, lastDeposit: null, progress: 0, store: null,
      health: this.fighter(owner, kind).health, foe: null, ordered: false, struck: -Infinity, route: [], hold: false, scout: null, bridge: null, ...(this.terrain.calm && !isPeaceful(kind) ? { waits: true as const } : {}) };
    this.units.set(unit.id, unit);
    return unit;
  }

  /** Somebody from outside, as near to this place as there is room; null when there is none. */
  bring(owner: Civ, kind: string, x: number, z: number): SimUnit | null {
    const gap = isBoat(kind) ? 3 * GRID : Math.round(GRID * 1.2);
    const room = Math.round(gap * 0.9);
    const isGood = (px: number, pz: number) => Math.max(Math.abs(px), Math.abs(pz)) <= this.edge && this.carries(kind, px, pz)
      && ![...this.buildings.values()].some((b) => Math.abs(b.x - px) < b.halfX + GRID / 2 && Math.abs(b.z - pz) < b.halfZ + GRID / 2)
      && ![...this.deposits.values()].some((d) => !d.animal && Math.abs(d.x - px) < d.r && Math.abs(d.z - pz) < d.r)
      && ![...this.units.values()].some((u) => Math.abs(u.x - px) < room && Math.abs(u.z - pz) < room);
    for (let ring = 0; ring <= 14; ring++) for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) === ring && isGood(x + i * gap, z + j * gap)) return this.addUnit(owner, kind, x + i * gap, z + j * gap);
    }
    return null;
  }

  /** A finished building, for the start of the game. */
  addBuilding(owner: Civ, type: BuildingType, x: number, z: number, turns: number): SimBuilding {
    const building = this.createBuilding(owner, type, Math.round(x), Math.round(z), turns);
    building.work = building.needed;
    building.done = true;
    if (type === 'farm') this.openField(building);
    return building;
  }

  /** Whose wonder is finished and stands. */
  private readonly blessed = new Set<Civ>();

  private isBlessed(owner: Civ, gift: Blessing): boolean {
    return this.blessed.has(owner) && WONDERS[owner].gives === gift;
  }

  private bless(): void {
    this.blessed.clear();
    for (const b of this.buildings.values()) {
      if (b.type !== 'wonder' || !b.done) continue;
      this.blessed.add(b.owner);
      b.since ??= this.time;
    }
    if (this.time % TICKS_PER_SECOND === 0) for (const civ of this.blessed) if (this.isBlessed(civ, 'gold')) this.stock[civ].gold += BLESSINGS.gold;
  }

  /** Ticks until this side wins with its wonder; null without one, or where that does not count. */
  wonderLeft(owner: Civ): number | null {
    if (!this.terrain.wonderWins) return null;
    for (const b of this.buildings.values()) if (b.owner === owner && b.type === 'wonder' && b.since !== undefined) return Math.max(0, b.since + WONDER_SECONDS * TICKS_PER_SECOND - this.time);
    return null;
  }

  get wonderWins(): boolean {
    return this.terrain.wonderWins ?? false;
  }

  get wonderWinner(): Civ | null {
    return this.terrain.wonderWins ? ALL_CIVS.find((civ) => this.wonderLeft(civ) === 0) ?? null : null;
  }

  /** With all the progress this side has made. */
  fighter(owner: Civ, kind: string): FighterRule {
    const rule = FIGHTERS[owner][kind] ?? FIGHTERS[owner].citizen!;
    if (!this.techs[owner].length && !this.blessed.has(owner)) return rule;
    const key = `${owner}|${kind}|${this.techs[owner].length}|${this.blessed.has(owner)}`;
    const known = this.improved.get(key);
    if (known) return known;
    const has = (tech: string) => Number(this.techs[owner].includes(tech));
    const soldier = isSoldier(owner, kind);
    const gift = (what: Exclude<Blessing, 'healing'>) => (this.isBlessed(owner, what) ? BLESSINGS[what] : 0);
    const more = rule.weapon === 'gun' || rule.weapon === 'cannon' || rule.weapon === 'grenade' || rule.weapon === 'bomb' ? has('powder') * GIVES.powder + has('percussion') * GIVES.percussion + has('smokeless') * GIVES.smokeless + gift('powder')
      : !soldier ? 0 : rule.weapon === 'arrow' ? has('broadheads') * GIVES.arrows : (has('blades') + has('steel')) * GIVES.melee + gift('melee');
    const thicker = soldier ? (has('padding') + has('mail')) * GIVES.armour + gift('armour') : 0;
    const better: FighterRule = {
      ...rule, attack: Math.round((rule.attack * (100 + more)) / 100),
      range: rule.range + (soldier && rule.weapon === 'arrow' ? has('fletching') * GIVES.range : 0),
      armour: Object.fromEntries(Object.entries(rule.armour).map(([weapon, n]) => [weapon, n + thicker])) as FighterRule['armour'],
    };
    this.improved.set(key, better);
    return better;
  }

  /** Milliseconds for one piece. */
  private gatherMs(owner: Civ, source: Source, field?: SimBuilding): number {
    const usual = this.terrain.winter ? Math.round((GATHER_MS[owner][source] * WINTER.gather[source]) / 100) : GATHER_MS[owner][source];
    const faster = (this.techs[owner].includes(FASTER[source] ?? '') ? GIVES.gather : 0) + (this.isBlessed(owner, 'gather') ? BLESSINGS.gather : 0) + (field && this.isMilled(field) ? MILL.more : 0) + (this.techs[owner].includes('printing') ? GIVES.printing : 0);
    return faster ? Math.round((usual * 100) / (100 + faster)) : usual;
  }

  /** Has this side a school that is not on fire? */
  studies(owner: Civ): boolean {
    for (const b of this.buildings.values()) if (b.type === 'school' && b.done && !b.blaze && b.owner === owner) return true;
    return false;
  }

  /** How much less time research takes in percent, because monks stand at a church or school and copy books. */
  copies(owner: Civ): number {
    let desks = 0;
    for (const u of this.units.values()) if (u.kind === 'monk' && u.owner === owner && desks < MONK.copies.most && this.isCopying(u)) desks++;
    return desks * MONK.copies.each;
  }
  isCopying(monk: SimUnit): boolean {
    if (monk.kind !== 'monk' || monk.state !== 'idle' || monk.sermon || monk.target) return false;
    for (const b of this.buildings.values()) if (b.owner === monk.owner && b.done && !b.blaze && (b.type === 'school' || b.type === healerOf(b.owner)) && gap(b, monk) <= MONK.copies.near * SCALE) return true;
    return false;
  }

  /** Is there a mill of the same side close to this field? */
  isMilled(field: SimBuilding): boolean {
    for (const b of this.buildings.values()) if (b.type === 'mill' && b.done && !b.blaze && b.owner === field.owner && distance(b.x - field.x, b.z - field.z) <= MILL.reach * SCALE) return true;
    return false;
  }

  /** Would a mill here have a wheel instead of sails? Ice does not turn any wheels. */
  byWater(x: number, z: number): boolean {
    return this.depth(x, z) > -MILL.shore * SCALE;
  }

  /** Turns of a mill here that bring its wheel to the side of the water. */
  shoreTurns(x: number, z: number): number {
    const wet = [[1, 0], [0, -1], [-1, 0], [0, 1]].map(([dx, dz]) => this.depth(x + dx! * 2 * SCALE, z + dz! * 2 * SCALE));
    return wet.indexOf(Math.max(...wet));
  }

  issue(command: Command): void {
    this.commands.push(command);
  }

  /** What has happened, until somebody takes it. */
  get waitingEvents(): readonly SimEvent[] { return this.events; }

  takeEvents(): SimEvent[] {
    return this.events.splice(0);
  }

  /** The chains of this tick. */
  private linked: [SimUnit, SimUnit][] = [];

  tick(): void {
    this.searchlights = this.isNight ? [...this.units.values()].filter((u) => u.kind === 'searchlight' && !u.dimmed) : [];
    this.wires = [...this.buildings.values()].filter((b) => (b.type === 'wire' || b.type === 'caltrops') && b.done);
    this.time++;
    for (const unit of this.units.values()) {
      unit.lastX = unit.x;
      unit.lastZ = unit.z;
    }
    if (this.signals.length) this.signals = this.signals.filter((s) => this.time - s.time < SIGNAL.lasts);
    this.bless();
    for (const command of this.commands.splice(0)) this.apply(command);
    this.calmPrices();
    this.moveAnimals();
    this.lead();
    for (const hero of this.heroes) if (hero.charge) this.charge(hero, hero.charge);
    for (const unit of this.units.values()) {
      const prey = unit.store === null && unit.gather !== null ? this.deposits.get(unit.gather) : undefined;
      if (prey?.animal) this.hunt(unit, prey);
      else if (unit.prey !== undefined) this.stalk(unit, this.deposits.get(unit.prey));
      else this.fight(unit);
    }
    this.balance();
    this.layBridges();
    this.embark();
    this.disembark();
    for (const unit of this.units.values()) if (unit.scout) this.explore(unit, unit.scout);
    this.findPaths();
    this.land();
    this.rain();
    this.burn();
    this.blazes();
    if (this.holes.length) this.freeze();
    this.mend();
    this.druids();
    for (const unit of this.units.values()) if (unit.sermon) this.preach(unit, unit.sermon);
    this.spies();
    for (const unit of this.units.values()) if (unit.fixes) this.fixUp(unit);
    if (this.flames.size) this.wildfire();
    if (this.time % LOOK_TICKS === 0) { this.lurk(); this.sniff(); this.periscopes(); }
    if (this.mines.length) this.minefields();
    this.trap();
    if (this.time % 5 === 0) {
      this.prick();
      this.scratch();
    }
    this.mine();
    this.passages();
    if (this.founding.length) this.settled();
    if (this.time % TICKS_PER_SECOND === 0) for (const civ of ALL_CIVS) if (this.agenda[civ].length) this.study(civ);
    if (this.plans.size && this.time % (3 * TICKS_PER_SECOND) === 0) this.carryOut();
    this.roll();
    const crews = new Map<number, number>();
    this.linked = this.chains();
    for (const owner of new Set(this.linked.map(([a]) => a.owner))) if (!this.chronicle.of(owner).deeds?.ring && this.linked.filter(([a]) => a.owner === owner).length >= WAGONS.ring) this.chronicle.did(owner, 'ring');
    this.clearRails();
    for (const unit of this.units.values()) {
      if (unit.target) this.walk(unit);
      else if (unit.trot) unit.trot = 0;
      if (unit.state === 'work' && unit.gather !== null) this.dig(unit);
      else if (unit.state === 'work') crews.set(unit.jobs[0]!, (crews.get(unit.jobs[0]!) ?? 0) + 1);
    }
    for (const building of this.buildings.values()) {
      this.construct(building, crews.get(building.id) ?? 0);
      this.train(building);
      if (building.type === 'station') this.runTrain(building);
      if (building.type === 'factory' && building.done && !building.blaze && this.time % (FACTORY.seconds * TICKS_PER_SECOND) === 0) this.refund(building.owner, { [building.makes ?? 'gold']: FACTORY.lot });
      if (isTower(building.type) || building.type === 'town_center' || isFortress(building.type)) this.guard(building);
    }
    this.makeElbowRoom();
    this.keepBerths();
    // now that everybody has taken a step
    if (this.time % TRIP.every === 0) this.watchTraps();
    for (const { between: [a, b] } of this.pacts.expire(this.time)) this.agreed(a, b, 'war', true);
    if (this.time % this.chronicle.every === 1) this.chronicle.sample(this.time, this.standings());
    if (this.time % SIGHT_TICKS === 1) this.lookAtMap();
    if (this.surrenders && this.time % TICKS_PER_SECOND === 0) for (const civ of ALL_CIVS) this.despair(civ);
  }

  private get isBad(): boolean {
    return this.terrain.sky ? this.terrain.sky === 'bad' : rainAt(this.time) > 50;
  }

  /** Hard enough to matter. */
  get pours(): boolean {
    return !!this.terrain.showers && this.isBad;
  }

  /** Does he know the storms of this map from home? */
  isHardy(owner: Civ): boolean {
    return !!this.terrain.gales && GALE.hardy[this.terrain.gales].includes(owner);
  }

  /** A snowstorm or a sandstorm is passing. */
  get isStormy(): boolean {
    return !!this.terrain.gales && this.isBad;
  }

  /** People see less far now. */
  get isNight(): boolean {
    return !!this.terrain.dark || (!!this.terrain.hours && darknessAt(this.time).dark >= DARK_FROM);
  }

  private height({ x, z }: { x: number; z: number }): number {
    return heightAt(this.terrain.hills ?? [], x, z);
  }

  private farSight(at: { x: number; z: number; dimmed?: boolean }, rule: { sight: number }, lit = !this.isNight || this.isLitUp(at)): number {
    const far = (lit ? rule.sight * SCALE : Math.floor((rule.sight * SCALE * (at.dimmed ? NIGHT.dimmed : NIGHT.sight)) / 100)) + Math.floor(this.height(at) * HIGH.sight);
    return this.isStormy ? Math.floor((far * GALE.sight) / 100) : far;
  }

  /** All searchlights that shine, looked up once in every tick. */
  private searchlights: SimUnit[] = [];
  private isLitUp(at: { x: number; z: number }): boolean {
    if (!this.searchlights.length || !('owner' in at)) return false;
    return this.searchlights.some((l) => l.owner === at.owner && distance(l.x - at.x, l.z - at.z) <= SEARCHLIGHT.near * SCALE);
  }

  /** How far somebody can strike or shoot at a target; missiles fly further downhill. */
  private range(rule: FighterRule, from: { x: number; z: number }, target: { x: number; z: number }): number {
    const higher = rule.range > 1 ? Math.max(0, this.height(from) - this.height(target)) : 0;
    const shape = 'form' in from ? (from as SimUnit).form?.shape : undefined;
    // the men behind strike past those in front
    const over = rule.range <= 1 && (shape === 'wall' || shape === 'hedge') ? Math.round(FORMS[shape].over * SCALE) : 0;
    return rule.range * SCALE + over + Math.floor(higher * HIGH.range);
  }

  private isHidden(from: { x: number; z: number }, to: { x: number; z: number }): boolean {
    return this.terrain.rocks?.some((c) => isBetween(c, from.x, from.z, to.x, to.z)) ?? false;
  }

  /** No mountain in the way; stones are thrown over it. */
  private hasLine(rule: FighterRule, from: { x: number; z: number }, to: { x: number; z: number }): boolean {
    return rule.range <= 1 || THROWN.includes(rule.weapon) || !this.isHidden(from, to);
  }

  /** A lighthouse with its fire lit. */
  private shines(b: SimBuilding): boolean {
    return b.type === 'lighthouse' && b.done && !b.blaze;
  }

  private lookAtMap(): void {
    for (const civ of ALL_CIVS) this.sight[civ].begin();
    // allies show each other what they see
    const friends = forAll((civ) => this.pacts.friends(civ));
    const lights = this.isNight ? [...this.buildings.values()].filter((b) => this.shines(b)) : [];
    for (const u of this.units.values()) {
      const lit = isBoat(u.kind) && lights.some((b) => friends[u.owner].includes(b.owner) && distance(b.x - u.x, b.z - u.z) <= LIGHTHOUSE.light * SCALE);
      const beam = u.kind === 'searchlight' && this.isNight && !u.dimmed;
      const far = this.farSight(u, beam ? SEARCHLIGHT : this.fighter(u.owner, u.kind), lit || beam || !this.isNight || this.isLitUp(u));
      for (const civ of friends[u.owner]) this.sight[civ].look(u.x, u.z, far, looksDown(u.kind));
    }
    for (const b of this.buildings.values()) {
      const far = Math.max(b.halfX, b.halfZ) + this.farSight(b, { sight: (this.shines(b) ? LIGHTHOUSE.sight : b.trip && b.type !== 'trench' ? (b.type === 'powder' ? TRIP.keg : TRIP.sight) : buildingSight(b.owner, b.type)) + (b.done && this.isBlessed(b.owner, 'sight') ? BLESSINGS.sight : 0) + (b.done && this.techs[b.owner].includes('telegraph') ? TELEGRAPH.sight : 0) }, true); // there is light in the windows
      for (const civ of friends[b.owner]) this.sight[civ].look(b.x, b.z, far);
      if (this.isNight && (b.blaze || b.burning)) for (const civ of ALL_CIVS) this.sight[civ].look(b.x, b.z, NIGHT.fire * SCALE);
    }
    for (const map of this.surveys) for (const civ of friends[map.owner]) this.sight[civ].look(map.x, map.z, SURVEY.radius * SCALE, true);
    if (this.isNight) this.spotTorches(friends);
    else for (const u of this.units.values()) if (u.dimmed) u.dimmed = undefined;
  }

  /** Whoever comes with a torch is seen from far away. */
  private spotTorches(friends: Record<Civ, Civ[]>): void {
    const lookouts = [...this.units.values(), ...[...this.buildings.values()].filter((b) => b.done && !WALKABLE.includes(b.type))];
    const sides = new Set(lookouts.map((l) => l.owner));
    for (const u of this.units.values()) {
      if (!carriesTorch(u) || this.isUnseen(u)) continue;
      for (const civ of sides) {
        if (friends[u.owner].includes(civ) || this.sight[civ].sees(u.x, u.z)) continue;
        if (!lookouts.some((l) => l.owner === civ && distance(l.x - u.x, l.z - u.z) <= NIGHT.torch * SCALE && !this.isHidden(l, u))) continue;
        for (const friend of friends[civ]) this.sight[friend].look(u.x, u.z, Math.round(NIGHT.glow * SCALE));
      }
    }
  }

  /** One tick of a scout: on to the next unknown place as soon as the last one has been seen. */
  private explore(unit: SimUnit, scout: NonNullable<SimUnit['scout']>): void {
    const sight = this.sight[unit.owner];
    if (this.time <= SIGHT_TICKS) return; // nobody has looked yet
    if (scout.goal && unit.state === 'walk' && ((this.time + unit.id) % LOOK_TICKS !== 0 || sight.isUnknownAround(...scout.goal))) return;
    const others = [...this.units.values()].flatMap((u) => (u !== unit && u.owner === unit.owner && u.scout?.goal ? [u.scout.goal] : []));
    const [fromX, fromZ] = scout.turned ?? scout.home;
    const [vx, vz] = [unit.x - fromX, unit.z - fromZ];
    const speed = isAir(unit.kind) ? distance(vx, vz) : 0;
    let best: { place: [number, number]; spot: [number, number] } | undefined;
    let bestCost = Infinity;
    for (const place of sight.unknown()) {
      const [x, z] = place;
      if (scout.danger.some(([dx, dz]) => distance(dx - x, dz - z) < DANGER)) continue;
      // near ones first, and rather around the start than all across the map
      const away = distance(x - unit.x, z - unit.z);
      let cost = away + Math.floor(distance(x - scout.home[0], z - scout.home[1]) / 2);
      // who flies is quick and turns badly: rather straight on
      if (speed) cost = 2 * away - Math.trunc(((x - unit.x) * vx + (z - unit.z) * vz) / speed);
      for (const [ox, oz] of others) if (distance(ox - x, oz - z) < APART) cost += 2 * APART;
      for (const danger of scout.danger) if (passes(unit, place, danger)) cost += 4 * APART;
      if (cost >= bestCost) continue;
      const spots: [number, number][] = [place, ...AROUND.map(([ax, az]): [number, number] => [x + (ax * SCALE * 3) / 2000, z + (az * SCALE * 3) / 2000])];
      const spot = spots.find(([sx, sz]) => this.ways(unit).connected(unit.x, unit.z, sx, sz));
      if (!spot) continue;
      best = { place, spot };
      bestCost = cost;
    }
    if (best) {
      scout.goal = best.place;
      if (isAir(unit.kind)) scout.turned = [unit.x, unit.z];
      this.send(unit, ...best.spot);
      return;
    }
    this.endScouting(unit, false);
  }

  private endScouting(unit: SimUnit, hurt: boolean): void {
    const { home } = unit.scout!;
    this.clear(unit);
    this.events.push({ type: 'explored', owner: unit.owner, hurt });
    unit.route = [{ x: home[0], z: home[1], fight: false }];
    this.goOn(unit);
  }

  /** A side has lost when it has given up, or all its buildings are gone; fields, walls and towers do not count. */
  isBeaten(owner: Civ): boolean {
    if (this.founding.includes(owner)) return this.gaveUp.includes(owner) || ![...this.units.values()].some((u) => u.owner === owner && u.kind === 'citizen');
    return this.gaveUp.includes(owner) || ![...this.buildings.values()].some((b) => b.owner === owner && b.type !== 'farm' && !FORTIFICATIONS.includes(b.type));
  }

  /** From the first finished house on they are a side like all others. */
  private settled(): void {
    for (const b of this.buildings.values()) if (b.done && b.type !== 'farm' && !FORTIFICATIONS.includes(b.type) && this.founding.includes(b.owner)) this.founding.splice(this.founding.indexOf(b.owner), 1);
  }

  private despair(owner: Civ): void {
    if (this.isBeaten(owner) || this.population(owner).now) return;
    // friends may send something, and others trade
    if (ALL_CIVS.some((c) => c !== owner && this.pacts.relation(owner, c) !== 'war' && !this.isBeaten(c))) return;
    // a ram without anybody to bring it along helps nobody
    const schools = new Set([...this.buildings.values()].filter((b) => b.owner === owner && b.done && b.type !== 'siege_workshop').map((b) => b.type));
    if (Object.values(TRAINING[owner]).some((rule) => schools.has(rule.building) && this.knows(owner, rule) && this.canPay(owner, rule.cost))) return;
    this.gaveUp.push(owner);
    this.current.clear(); // their gates stand open now
    this.events.push({ type: 'surrender', owner });
  }

  affordable(owner: Civ, type: BuildingType): boolean {
    return this.canPay(owner, BUILDINGS[owner][type].cost);
  }

  /** Units of one side including those in training, and how many it may have. */
  population(owner: Civ): { now: number; limit: number } {
    let now = 0;
    let limit = this.gifts ? POPULATION_MAX : POPULATION_START[owner];
    for (const u of this.units.values()) if (u.owner === owner) now += 1 + (u.aboard?.length ?? 0);
    for (const b of this.buildings.values()) {
      if (b.owner !== owner) continue;
      now += b.queue.filter((kind) => !RESEARCH[kind]).length + (b.aboard?.length ?? 0);
      if (b.done && b.type === 'house') limit += POPULATION_HOUSE;
    }
    return { now, limit: this.crowd ? POPULATION_FREE : Math.min(limit, POPULATION_MAX) };
  }

  /** Buildings that wait until they can be paid, in the order in which they were wanted. */
  readonly plans = new Map<number, SimBuilding>();

  private plan(owner: Civ, type: BuildingType, x: number, z: number, turns: number, crew: number[]): void {
    const site = this.createBuilding(owner, type, x, z, turns);
    this.buildings.delete(site.id);
    this.plans.set(site.id, { ...site, crew });
  }

  /** Begins with what can be paid now. What an earlier plan lacks is not spent on a later one. */
  private carryOut(): void {
    const lacks = new Map<Civ, Set<string>>();
    const begun: SimBuilding[] = [];
    for (const plan of [...this.plans.values()]) {
      const { owner, type, x, z, turns } = plan;
      const { cost } = BUILDINGS[owner][type];
      const missing = lacks.get(owner) ?? new Set();
      lacks.set(owner, missing);
      if (Object.keys(cost).some((r) => missing.has(r))) continue;
      const short = Object.entries(cost).filter(([r, n]) => this.stock[owner][r as Resource] < n);
      if (short.length) {
        for (const [r] of short) missing.add(r);
        continue;
      }
      this.plans.delete(plan.id);
      // much may have changed since it was planned
      const reason = this.hasEnough(owner, type) ? 'works' : !this.canPlace(owner, type, x, z, turns, -1, true) ? 'space' : null;
      if (reason) { this.refuse(owner, reason); continue; }
      const citizens = [...this.units.values()].filter((u) => u.owner === owner && u.kind === 'citizen' && !this.isScared(u));
      const crew = citizens.filter((u) => plan.crew!.includes(u.id));
      if (!crew.length) crew.push(...citizens.sort((a, b) => distance(a.x - x, a.z - z) - distance(b.x - x, b.z - z) || a.id - b.id).slice(0, 1));
      const at = new Map(crew.map((u) => [u, u.back ?? this.deposits.get(u.gather ?? -1)]));
      begun.push(this.found(owner, type, x, z, turns, crew, true));
      // whoever was gathering goes back to it afterwards
      for (const [unit, d] of at) if (d) unit.back = { id: d.id, source: d.source, x: d.x, z: d.z };
    }
    const solid = begun.filter((site) => !WALKABLE.includes(site.type));
    if (solid.length) this.makeRoom(solid);
  }

  /** The line of this station, whether it begins or ends here. */
  lineOf(station: SimBuilding): { from: SimBuilding; line: Line } | null {
    if (station.line) return { from: station, line: station.line };
    for (const b of this.buildings.values()) if (b.line?.to === station.id) return { from: b, line: b.line };
    return null;
  }

  /** A new station looks for a second one, and then the train goes to and fro. */
  private runTrain(station: SimBuilding): void {
    if (!station.done || station.blaze) return;
    const { line } = station;
    if (line?.broken) this.mendRails(station, line);
    if (!line) {
      if ((this.time + station.id) % (2 * TICKS_PER_SECOND) === 0 && !this.lineOf(station)) this.joinRails(station);
      return;
    }
    if (line.gun !== undefined) this.fireRailgun(station, line);
    const goal = this.buildings.get(line.to)!;
    // nobody drives over a bridge that is not there
    if (line.wait === 1 && line.way.some((p, i) => i && this.spans.some((s, k) => this.isFallen(k) && onRails([line.way[i - 1]!, p], s.x, s.z, s.w / 2, s.d / 2)))) return;
    if (line.wait === 1 && line.broken) return;
    const [here, there] = line.dir > 0 ? [station, goal] : [goal, station];
    if (!line.wait && this.isHeld(station, line)) {
      line.held = (line.held ?? 0) + 1;
      return;
    }
    delete line.held;
    const news = run(line);
    if (news === 'left') for (const u of here.aboard ?? []) u.rides = true;
    if (news !== 'arrived') return;
    this.chronicle.did(station.owner, 'railway');
    this.refund(station.owner, { gold: Math.round((longOf(line.way) * RAIL.gold) / (100 * SCALE)) });
    const guests = here.aboard?.filter((u) => u.rides) ?? [];
    if (!guests.length) return;
    here.aboard = here.aboard!.filter((u) => !u.rides);
    for (const u of guests) delete u.rides;
    (there.aboard ??= []).push(...guests);
    this.letOut(there, (u) => guests.includes(u));
  }

  /** The gap in the rails of its side beside which a citizen without other work stands. */
  railsAt(unit: SimUnit): { x: number; z: number } | null {
    if (unit.kind !== 'citizen' || unit.state !== 'idle' || unit.post || unit.jobs.length || unit.gather !== null || this.isDown(unit)) return null;
    for (const { owner, line } of this.buildings.values()) if (owner === unit.owner) for (const { at } of line?.broken ?? []) {
      const [x, z] = spotOn(line!.way, at);
      if (distance(x - unit.x, z - unit.z) <= RAIL.hands) return { x, z };
    }
    return null;
  }

  /** Every gap of its side in the rails. */
  gapsOf(owner: Civ): { x: number; z: number }[] {
    return [...this.buildings.values()].flatMap((b) => (b.owner === owner ? b.line?.broken ?? [] : []).map(({ at }) => { const [x, z] = spotOn(b.line!.way, at); return { x, z }; }));
  }

  private mendRails({ owner }: SimBuilding, line: Line): void {
    const crew = [...this.units.values()].filter((u) => u.owner === owner && u.kind === 'citizen').map((u) => this.railsAt(u)).filter((at) => at !== null);
    if (!crew.length) return;
    for (const gap of [...line.broken!]) {
      const [x, z] = spotOn(line.way, gap.at);
      gap.work += crew.filter((at) => at.x === x && at.z === z).length;
      if (gap.work < RAIL.mend * TICKS_PER_SECOND) continue;
      line.broken = line.broken!.filter((g) => g !== gap);
      this.events.push({ type: 'rails', down: false, owner, x, z });
    }
    if (!line.broken!.length) delete line.broken;
  }

  /** A blast tears up the rails beside it, whosoever they are. */
  private breakRails(from: { x: number; z: number }): void {
    for (const { owner, line } of this.buildings.values()) {
      const at = line && nearestOn(line.way, from.x, from.z, RAIL.blast);
      if (at === null || at === undefined) continue;
      const near = line!.broken?.find((g) => Math.abs(g.at - at) < 2 * RAIL.gap);
      if (near) { near.work = 0; continue; }
      (line!.broken ??= []).push({ at, work: 0 });
      const [x, z] = spotOn(line!.way, at);
      this.events.push({ type: 'rails', down: true, owner, x, z });
    }
  }

  /** At men first, else at what stands closest; also while it drives. */
  private fireRailgun(station: SimBuilding, line: Line): void {
    const { rule, behind } = RAILGUN;
    if ((this.time + station.id) % LOOK_TICKS !== 0 || this.time - line.gun! < rule.reload * TICKS_PER_SECOND) return;
    const [x, z] = spotOn(line.way, line.at - behind);
    const from = { x, z };
    const fits = (foe: SimUnit | SimBuilding, away: number) => this.hostile(foe.owner, station.owner) && away >= rule.blind * SCALE && away <= this.range(rule, from, foe) && this.sight[station.owner].sees(foe.x, foe.z);
    const nearest = <T extends SimUnit | SimBuilding>(all: T[], far: (one: T) => number) => all.map((one) => ({ one, away: far(one) })).filter(({ one, away }) => fits(one, away)).sort((a, b) => a.away - b.away || a.one.id - b.one.id)[0];
    const best = nearest([...this.units.values()].filter((u) => !isAir(u.kind) && !this.isUnseen(u)), (u) => distance(u.x - x, u.z - z))
      ?? nearest([...this.buildings.values()].filter((b) => !WALKABLE.includes(b.type) && b.type !== 'bridge'), (b) => gap(b, from));
    if (!best) return;
    line.gun = this.time;
    const { one, away } = best;
    const man = 'kind' in one ? one : null;
    const start = this.time + SWING_TICKS;
    this.shots.push({ id: this.nextId++, from: station.id, target: one.id, missile: 'cannon', x, z, start, end: start + Math.ceil((away * TICKS_PER_SECOND) / (MISSILE_SPEED.cannon * SCALE)),
      damage: damageOf(rule, man ? this.fighter(man.owner, man.kind) : 'building'), ...(man ? { place: { x: man.x, z: man.z, r: Math.round(rule.area * SCALE), owner: station.owner } } : {}) });
  }

  /** Is there another train in its way, a bridge that has fallen, or somebody who cannot step aside? */
  private isHeld(station: SimBuilding, line: Line): boolean {
    if (meetsGap(line)) return true;
    const ahead = aheadOf(line, RAIL.brake);
    if (this.spans.some((s, k) => this.isFallen(k) && ahead.some(([x, z]) => Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2))) return true;
    const meets = (way: [number, number][], body: [number, number][]) => way.some(([x, z]) => body.some(([a, b]) => distance(x - a, z - b) < 2 * RAIL.wide));
    for (const other of this.buildings.values()) {
      if (!other.line || other === station || !meets(ahead, bodyOf(other.line))) continue;
      // when each is in the way of the other, the older line goes first
      if (station.id > other.id || other.line.wait || !meets(aheadOf(other.line, RAIL.brake), bodyOf(line))) return true;
    }
    if ((line.held ?? 0) >= RAIL.patience) return false;
    const near = aheadOf(line, SCALE);
    return [...this.units.values()].some((u) => !isOffGround(u.kind) && !this.isDown(u) && near.some(([x, z]) => distance(x - u.x, z - u.z) < RAIL.wide / 2));
  }

  /** The stretches of rails from which people keep away just now. */
  private danger: [number, number][] = [];
  private readonly isInDanger = (x: number, z: number): boolean => this.danger.some(([a, b]) => Math.abs(x - a) < RAIL.clear && Math.abs(z - b) < RAIL.clear && distance(x - a, z - b) < RAIL.clear);

  /** A train comes: whoever is on the rails steps aside, to the side where they are already. */
  private clearRails(): void {
    this.danger = [];
    for (const { line } of this.buildings.values()) if (line && line.wait <= TICKS_PER_SECOND) this.danger.push(...bodyOf(line), ...aheadOf(line, RAIL.warn));
    if (!this.danger.length) return;
    for (const unit of this.units.values()) {
      if (isOffGround(unit.kind) || unit.post || !this.isInDanger(unit.x, unit.z)) continue;
      const near = this.danger.map(([x, z], i) => ({ x, z, i, away: distance(unit.x - x, unit.z - z) })).sort((a, b) => a.away - b.away || a.i - b.i)[0]!;
      const next = this.danger[near.i + 1] ?? this.danger[near.i - 1]!;
      const [dx, dz] = [next[0] - near.x, next[1] - near.z];
      const long = distance(dx, dz) || 1;
      const side = Math.sign(dx * (unit.z - near.z) - dz * (unit.x - near.x)) || (unit.id % 2 ? 1 : -1);
      for (const way of [side, -side]) {
        const [x, z] = [unit.x - Math.trunc((dz * way * RAIL.aside) / long), unit.z + Math.trunc((dx * way * RAIL.aside) / long)];
        const [goal] = unit.path ?? [];
        if (!this.ways(unit).sees(unit.x, unit.z, x, z) || (goal && !this.ways(unit).sees(x, z, ...goal))) continue;
        [unit.x, unit.z] = [x, z];
        break;
      }
    }
  }

  /** To the nearest own one that has no line yet, if there is a way. */
  private joinRails(station: SimBuilding): void {
    const others = [...this.buildings.values()].filter((b) => b.type === 'station' && b.owner === station.owner && b.done && b.id !== station.id && !this.lineOf(b) && distance(b.x - station.x, b.z - station.z) >= RAIL.least)
      .sort((a, b) => distance(a.x - station.x, a.z - station.z) - distance(b.x - station.x, b.z - station.z) || a.id - b.id);
    if (!others.length) return;
    // trains need more room than people
    const free = new PathGrid(this.terrain.halfSize);
    free.copy(this.landWays(station.owner));
    for (const b of this.buildings.values()) if (!WALKABLE.includes(b.type) && !isGate(b.type) && b.type !== 'station') free.blockBox(b.x, b.z, b.halfX + RAIL.wide, b.halfZ + RAIL.wide);
    // around Stonehenge, not through it
    for (const { x, z } of this.henges) free.blockBox(x, z, HENGE, HENGE);
    for (const b of this.buildings.values()) if (isGate(b.type) && b.owner === station.owner) free.open(b.x, b.z, b.turns % 2 ? GATEWAY : b.halfX + RAIL.wide, b.turns % 2 ? b.halfZ + RAIL.wide : GATEWAY);
    // across other rails only where the way around them is much longer
    const apart = new PathGrid(this.terrain.halfSize);
    apart.copy(free);
    const lines = [...this.buildings.values()].flatMap((b) => (b.line ? [b.line] : []));
    for (const line of lines) for (const [x, z] of [...bodyOf({ ...line, at: longOf(line.way) }), ...aheadOf({ ...line, dir: 1, at: 0 }, longOf(line.way))]) apart.blockBox(x, z, 2 * RAIL.wide, 2 * RAIL.wide);
    for (const other of others) {
      const direct = layRails(station, other, free, this.terrain.halfSize);
      const around = direct && lines.length ? layRails(station, other, apart, this.terrain.halfSize) : null;
      const way = around && longOf(around) * 2 <= longOf(direct!) * 3 ? around : direct;
      if (!way) continue;
      station.line = { to: other.id, way, at: RAIL.train, dir: 1, wait: RAIL.stop * TICKS_PER_SECOND };
      return;
    }
  }

  /** Only so many factories and stations for each side. */
  private hasEnough(owner: Civ, type: BuildingType, more = 0): boolean {
    const most = type === 'factory' ? FACTORY.most : type === 'station' ? RAIL.most : Infinity;
    return [...this.buildings.values()].filter((b) => b.type === type && b.owner === owner).length + more >= most;
  }

  /** `but`: this one is about to go away. `below`: it may lie under a planned gate that will take its place. */
  canPlace(owner: Civ, type: BuildingType, x: number, z: number, turns: number, but = -1, below = false): boolean {
    if (x % GRID !== 0 || z % GRID !== 0 || (turns % 1 !== 0 && !canStandAskew(type))) return false;
    const [halfX, halfZ] = this.halfSize(owner, type, turns);
    const edge = this.terrain.halfSize;
    if (Math.abs(x) + halfX > edge || Math.abs(z) + halfZ > edge) return false;
    if (type === 'wonder' && [...this.buildings.values()].some((b) => b.owner === owner && b.type === 'wonder')) return false;
    if (type === 'dock' && !this.isShore(x, z, turns, halfX, halfZ)) return false;
    if (type === 'lighthouse' && this.depth(x, z) < -LIGHTHOUSE.shore * SCALE) return false;
    // wind mills came to Europe about 1180
    if (type === 'mill' && periodOf(owner) === 'viking' && !this.byWater(x, z)) return false;
    const overlaps = (ox: number, oz: number, ohx: number, ohz: number) => Math.abs(x - ox) < halfX + ohx && Math.abs(z - oz) < halfZ + ohz;
    for (const b of this.buildings.values()) if (b.id !== but && overlaps(b.x, b.z, b.halfX, b.halfZ) && !this.replaces(owner, type, x, z, halfX, halfZ, b)) return false;
    // kegs are put on them, to blow them up
    if (!isExplosive(type)) for (const b of this.buildings.values()) if (b.line && b.id !== but && b.line.to !== but && onRails(b.line.way, x, z, halfX, halfZ)) return false;
    for (const b of this.plans.values()) if (b.owner === owner && overlaps(b.x, b.z, b.halfX, b.halfZ) && !this.replaces(owner, type, x, z, halfX, halfZ, b)
      && !(below && this.replaces(owner, b.type, b.x, b.z, b.halfX, b.halfZ, { owner, type, x, z, halfX, halfZ }))) return false;
    // the ground is frozen hard, and so would the water be
    if (type === 'moat' && this.terrain.winter) return false;
    if (type === 'drawbridge' && [...this.buildings.values(), ...this.plans.values()].filter((b) => this.replaces(owner, type, x, z, halfX, halfZ, b)).length < 2) return false;
    if (type === 'bridge') return this.bridges.some((b) => b.down && x === b.x && z === b.z && turns % 2 === b.turns);
    // kegs may stand on it, to blow it up
    if (isExplosive(type) && this.spans.some((s, i) => !this.isFallen(i) && Math.abs(x - s.x) + halfX <= s.w / 2 && Math.abs(z - s.z) + halfZ <= s.d / 2)) return true;
    if (this.boxes().some((b) => overlaps(b.x, b.z, b.w / 2, b.d / 2)) || this.terrain.crossings?.some((c) => overlaps(c.x, c.z, c.w / 2, c.d / 2))) return false;
    const touches = (c: { x: number; z: number; r: number }) => {
      const dx = Math.max(0, Math.abs(c.x - x) - halfX);
      const dz = Math.max(0, Math.abs(c.z - z) - halfZ);
      return dx * dx + dz * dz < c.r * c.r;
    };
    for (const d of this.deposits.values()) if (touches(d)) return false;
    if (this.henges.some((at) => touches({ ...at, r: HENGE }))) return false;
    if (type === 'fireball' && this.height({ x, z }) < HIGH.from * SCALE) return false; // it could not roll
    if (type !== 'dock' && this.terrain.water?.some((c) => touches({ ...c, r: c.r + BANK }))) return false;
    if (this.terrain.ice?.some((c) => touches({ ...c, r: c.r + BANK }))) return false;
    if (this.terrain.soft?.some(touches)) return false;
    // walls and towers may lean against a mountain, or there would always be a gap beside them
    const leans = (c: { x: number; z: number; r: number }) => (type === 'wall' || type === 'tower') && !!this.terrain.rocks?.includes(c) && distance(c.x - x, c.z - z) >= c.r - LEAN;
    return !this.terrain.circles.some((c) => touches(c) && !leans(c)) && !this.isSteep(type, x, z, halfX, halfZ);
  }

  /** Swamps and brooks near each square of the map: there are many circles, and everybody who walks asks. */
  private readonly bogs = new Map<number, NonNullable<Terrain['soft']>>();
  /** Does one sink in here? The swamp counts more than a brook that runs through it. */
  softAt(x: number, z: number): Soft | null {
    if (!this.terrain.soft?.length) return null;
    const [i, k] = [Math.floor(x / SCALE), Math.floor(z / SCALE)];
    let near = this.bogs.get(i * 1000 + k);
    if (!near) this.bogs.set(i * 1000 + k, (near = this.terrain.soft.filter((c) => distance(c.x - (i + 0.5) * SCALE, c.z - (k + 0.5) * SCALE) < c.r + SCALE)));
    const here = near.filter((c) => distance(c.x - x, c.z - z) < c.r);
    return here.some((c) => c.kind === 'mire') ? 'mire' : here.length ? 'brook' : null;
  }

  /** How far into the water this is, below 0 on land. */
  depth(x: number, z: number): number {
    return Math.max(-Infinity, ...(this.terrain.water ?? []).map((c) => c.r - distance(c.x - x, c.z - z)));
  }

  private isFallen(i: number): boolean {
    return (this.spanDamage[i] ?? 0) >= SPAN;
  }

  /** One that is turned leads from north to south. */
  get bridges(): { x: number; z: number; turns: 0 | 1; down: boolean }[] {
    return this.spans.map((s, i) => ({ x: s.x, z: s.z, turns: s.d > s.w ? 1 : 0, down: this.isFallen(i) }));
  }

  /** Is there one to build again? */
  get bridgeDown(): boolean {
    return this.spans.some((_, i) => this.isFallen(i));
  }

  /** The latest signals of everybody. */
  signals: { owner: Civ; x: number; z: number; time: number }[] = [];

  /** Where a bridge is missing that somebody could use; nobody needs one over the ice. */
  get broken(): { x: number; z: number; turns: 0 | 1 } | null {
    const span = this.terrain.ice ? undefined : this.bridges.find((b) => b.down);
    return span ? { x: span.x, z: span.z, turns: span.turns } : null;
  }

  /** The bridge that carries here, or -1. */
  private spanAt({ x, z }: { x: number; z: number }, more = 0): number {
    return this.spans.findIndex((s, i) => !this.isFallen(i) && Math.abs(x - s.x) <= s.w / 2 + more && Math.abs(z - s.z) <= s.d / 2 + more);
  }

  private strikeSpan(which: number, damage: number): void {
    const { x, z } = this.spans[which]!;
    const suffered = Math.min(SPAN, (this.spanDamage[which] ?? 0) + damage);
    // who stands on it, while it stands
    const lost = [[...this.units.values()].filter((u) => this.spanAt(u) === which), [...this.buildings.values()].filter((b) => this.spanAt(b) === which)] as const;
    this.spanDamage[which] = suffered;
    if (!this.isFallen(which)) return;
    for (const unit of lost[0]) this.die(unit);
    for (const b of lost[1]) this.remove(b);
    this.events.push({ type: 'bridge', down: true, x, z });
    this.current.clear();
    this.checkPaths();
  }

  /** Is this the frozen river? Not on the bridge. */
  onIce(x: number, z: number): boolean {
    if (!this.terrain.ice?.some((c) => distance(c.x - x, c.z - z) < c.r)) return false;
    return this.spanAt({ x, z }) < 0;
  }

  /** Something heavy falls on the ice: whoever stands there is lost, and nobody gets over until it has frozen again. Fords are too shallow for it. */
  private crack(x: number, z: number, reach: number): void {
    if (!this.onIce(x, z) || this.terrain.crossings?.some((c) => c.slow && Math.abs(c.x - x) <= c.w / 2 && Math.abs(c.z - z) <= c.d / 2)) return;
    const r = Math.round(reach * SCALE);
    this.events.push({ type: 'crack', x, z, r });
    this.holes.push({ x, z, r, until: this.time + ICE.seconds * TICKS_PER_SECOND });
    for (const unit of [...this.units.values()]) if (distance(unit.x - x, unit.z - z) < r && this.onIce(unit.x, unit.z)) this.die(unit);
    this.current.clear();
    this.checkPaths();
  }

  private freeze(): void {
    const left = this.holes.filter((h) => h.until > this.time);
    if (left.length === this.holes.length) return;
    this.holes.splice(0, this.holes.length, ...left);
    this.current.clear();
  }

  /** Is there open water here, where boats can go? */
  isWater(x: number, z: number): boolean {
    return this.depth(x, z) > SHALLOWS;
  }

  /** Can this kind of unit stand here? */
  carries(kind: string, x: number, z: number): boolean {
    const above = this.terrain.crossings?.some((c) => c.cut && Math.abs(c.x - x) < c.w / 2 && Math.abs(c.z - z) < c.d / 2 && (c.slow || !this.isFallen(this.spans.indexOf(c))));
    if (above) return !isBoat(kind); // whoever flies as well
    return isAir(kind) || (isBoat(kind) ? this.isWater(x, z) : this.depth(x, z) < 0 && !this.holes.some((h) => distance(h.x - x, h.z - z) < h.r)
      && !(this.onIce(x, z) && ALL_CIVS.some((c) => TRAINING[c][kind]?.building === 'siege_workshop')) && !this.terrain.rocks?.some((c) => distance(c.x - x, c.z - z) < c.r));
  }

  /** Room for boats along the whole front of a dock, and dry land behind it. */
  private isShore(x: number, z: number, turns: number, halfX: number, halfZ: number): boolean {
    const [fx, fz] = FRONTS[turns % 4]!;
    return [-1, 0, 1].every((side) => {
      const along = (reach: number): [number, number] => [x + fx * (halfX + reach) + fz * side * halfX, z + fz * (halfZ + reach) + fx * side * halfZ];
      return this.isWater(...along(REACH + SHALLOWS)) && this.depth(...along(-2 * (fx ? halfX : halfZ))) < 0;
    });
  }

  private isSteep(type: BuildingType, x: number, z: number, halfX: number, halfZ: number): boolean {
    const heights = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, k]) => this.height({ x: x + i! * halfX, z: z + k! * halfZ }));
    return Math.max(...heights) - Math.min(...heights) > STEEPEST[FORTIFICATIONS.includes(type) ? 'fortification' : 'building'] * SCALE;
  }

  /** Short number that differs as soon as two browsers disagree. */
  checksum(): number {
    let sum = 17;
    const add = (n: number) => { sum = Math.imul(sum ^ n, 16777619) >>> 0; };
    for (const u of this.units.values()) [u.id, u.x, u.z, u.jobs.length, u.state.length, u.load?.amount ?? 0, u.progress, u.gather ?? 0, u.health, u.foe ?? 0, u.route.length, u.trot ?? 0, Number(u.hold) + 2 * Number(!!u.waits), u.form ? 1 + SHAPES.indexOf(u.form.shape) + 10 * u.form.toward[0] + Number(!!u.form.run) * 7 : 0, u.scout?.goal?.[0] ?? 0, u.rested ?? 0, u.shield ?? 0, u.calls ?? 0, u.sermon ? u.sermon.to + u.sermon.done * 8192 : 0, u.rage ?? 0, u.unseen ?? 0, u.lurks ?? 0, u.found ?? 0, u.braced ?? 0, u.scared ?? 0, u.drums ?? 0, u.chained ?? 0, u.gallop ?? 0, u.volley ?? 0, u.heel ?? 0, u.low ?? 0, u.down ?? 0, u.open ?? 0, u.merry ?? 0, u.charge?.[0] ?? 0, u.boards ?? 0, u.post?.wall ?? 0, u.aboard?.length ?? 0, u.landing?.[0] ?? 0, u.split ?? 0, u.fixes ?? 0].forEach(add);
    for (const p of this.plans.values()) [p.id, p.x, p.z, p.crew!.length].forEach(add);
    for (const d of this.deposits.values()) [d.id, d.left, d.x, d.z, d.burns?.since ?? 0].forEach(add);
    for (const b of this.buildings.values()) [b.id, b.x, b.z, b.work, b.queue.length, b.trained, b.damage, b.burning ?? 0, b.blaze ?? 0, b.fuse ?? 0, b.pitch ?? 0, b.held ?? 0, b.brews ?? 0, Number(!!b.spotted), Number(!!b.raised), b.trip ?? 0, b.unlocked ?? 0, b.dig?.gone ?? 0, b.dig?.lit ?? 0, b.dig?.meets ?? 0, b.passage?.gone ?? 0, b.passage?.due ?? 0, b.aboard?.length ?? 0, b.line ? b.line.at + b.line.wait + b.line.dir + (b.line.held ?? 0) * 7 + (b.line.gun ?? -1) * 3 : 0].forEach(add);
    for (const { line } of this.buildings.values()) for (const gap of line?.broken ?? []) [gap.at, gap.work].forEach(add);
    for (const b of this.buildings.values()) for (const [kind, goal] of Object.entries(b.rallies ?? {})) [b.id, kind.length, goal.x, goal.z, goal.deposit ?? 0].forEach(add);
    for (const r of this.rollers) [r.id, r.x, r.z, r.speed].forEach(add);
    for (const o of [...this.ornaments.values(), ...this.paving.values(), ...this.pets.values()]) [o.id, o.x, o.z].forEach(add);
    this.spanDamage.forEach((damage, i) => { if (damage) add(damage + i * 2 * SPAN); });
    for (const h of this.holes) [h.x, h.z, h.until].forEach(add);
    if (this.crowd) add(1);
    if (this.wolves) add(2);
    if (this.whole) add(7);
    if (this.spared) add(11);
    this.founding.forEach((civ) => add(ALL_CIVS.indexOf(civ) + 3));
    for (const s of this.signals) [s.x, s.z, s.time].forEach(add);
    for (const h of this.hails) [h.id, h.x, h.z, h.start].forEach(add);
    for (const m of [...this.mists, ...this.surveys]) [m.id, m.x, m.z, m.end].forEach(add);
    for (const m of this.mines) [m.id, m.x, m.z, m.known.length].forEach(add);
    for (const civ of ALL_CIVS) {
      const { food, wood, gold, stone } = this.stock[civ];
      [this.heroAt[civ], food, wood, gold, stone, this.age[civ], this.techs[civ].length, this.agenda[civ].length].forEach(add);
      if (this.prices[civ]) for (const r of ['food', 'wood', 'stone'] as const) add(this.prices[civ]![r] ?? 0);
    }
    if (!this.pacts.isEmpty) for (const a of ALL_CIVS) for (const b of ALL_CIVS) [this.pacts.relation(a, b).length, this.pacts.find(a, b)?.until ?? 0, this.pacts.gifts(a, b), this.pacts.broken(a, b)].forEach(add);
    return sum;
  }

  private canPay(owner: Civ, cost: Partial<Stock>): boolean {
    return this.gifts || Object.entries(cost).every(([r, amount]) => this.stock[owner][r as Resource] >= amount);
  }

  private pay(owner: Civ, cost: Partial<Stock>): void {
    if (this.gifts) return;
    for (const [r, amount] of Object.entries(cost)) this.stock[owner][r as Resource] -= amount;
  }

  /** What comes back when it is torn down: half of the cost or all of it, and less for a damaged one. A camp is only packed up. */
  salvage(building: SimBuilding): Partial<Stock> {
    const [left, all] = [healthOf(building), healthOf({ ...building, damage: 0 })];
    return Object.fromEntries(Object.entries(BUILDINGS[building.owner][building.type].cost).map(([r, n]) => [r, Math.floor((n * left) / all / (this.whole || building.type === 'settlement' ? 1 : 2))]));
  }

  /** Without this one its side would have lost. */
  isLast(building: SimBuilding): boolean {
    const counts = (b: SimBuilding) => b.owner === building.owner && b.type !== 'farm' && !FORTIFICATIONS.includes(b.type);
    return counts(building) && ![...this.buildings.values()].some((b) => b !== building && counts(b));
  }

  private refund(owner: Civ, cost: Partial<Stock>): void {
    if (this.gifts) return;
    for (const [r, amount] of Object.entries(cost)) this.stock[owner][r as Resource] += amount;
  }

  private halfSize(owner: Civ, type: BuildingType, turns: number): [number, number] {
    return groundOf(BUILDINGS[owner][type].size, turns);
  }

  private createBuilding(owner: Civ, type: BuildingType, x: number, z: number, turns: number): SimBuilding {
    const [halfX, halfZ] = this.halfSize(owner, type, turns);
    const building: SimBuilding = {
      id: this.nextId++, owner, type, x, z, turns, halfX, halfZ,
      work: 0, needed: BUILDINGS[owner][type].seconds * TICKS_PER_SECOND * WORK, done: false, damage: 0, struck: -1000, queue: [], trained: 0, rally: null,
    };
    this.buildings.set(building.id, building);
    if (!WALKABLE.includes(type)) this.current.clear();
    return building;
  }

  private own(command: { owner: Civ; units: number[] }): SimUnit[] {
    return command.units.flatMap((id) => {
      const unit = this.units.get(id);
      return unit?.owner === command.owner && !this.isScared(unit) ? [unit] : [];
    });
  }

  private apply(command: Command): void {
    switch (command.type) {
      case 'move': {
        const afoot = command.together && this.own(command).some((u) => !this.fighter(u.owner, u.kind).mounted);
        const pace = command.together ? Math.min(...this.own(command).map((u) => SPEEDS[u.owner][u.kind] ?? 0.6)) : undefined;
        command.units.forEach((id, i) => {
          const unit = this.units.get(id);
          const target = command.targets[i];
          if (unit?.owner !== command.owner || !target || this.isScared(unit)) return;
          const waits = command.queue && (unit.route.length > 0 || unit.foe !== null);
          if (!waits) this.clear(unit);
          this.takeRun(unit, target[0], target[1]);
          const round = command.round && distance(target[0] - unit.x, target[1] - unit.z) > SCALE ? true as const : undefined;
          unit.route.push({ x: target[0], z: target[1], fight: command.fight === true && !isPeaceful(unit.kind), ...(pace ? { pace } : {}), ...(afoot ? { afoot } : {}), ...(round ? { round } : {}) });
          // the way back is part of the first order
          if (round && !unit.route.slice(0, -1).some((leg) => leg.round)) unit.route.push({ ...unit.route.at(-1)!, x: unit.x, z: unit.z });
          if (!waits) this.goOn(unit);
        });
        break;
      }
      case 'guard': {
        const ward = this.units.get(command.ward) ?? this.buildings.get(command.ward);
        if (!ward || (ward.owner !== command.owner && this.pacts.relation(ward.owner, command.owner) !== 'alliance')) break;
        for (const unit of this.own(command)) {
          if (unit.id === ward.id || (isPeaceful(unit.kind) && !['druid', 'monk', 'musician', 'ambulance', 'searchlight', 'scout', 'monoplane', 'airship'].includes(unit.kind)) || (!isAir(unit.kind) && isBoat(unit.kind) !== ('kind' in ward && isBoat(ward.kind)))) continue;
          this.clear(unit);
          unit.ward = ward.id;
        }
        break;
      }
      case 'convert': {
        const man = this.units.get(command.target);
        if (!man || this.isUnseen(man)) break;
        if (man.owner !== command.owner && !this.hostile(man.owner, command.owner)) {
          this.refuse(command.owner, 'pact');
          break;
        }
        const able = this.own(command).filter((u) => u.kind === 'monk');
        const ready = able.filter((u) => !this.preachesIn(u) && this.canPreach(u, man));
        if (able.length && !ready.length) this.refuse(command.owner, able.some((u) => this.canPreach(u, man)) ? 'silence' : 'deaf');
        for (const unit of ready) {
          this.clear(unit);
          unit.sermon = { to: man.id, done: 0 };
        }
        break;
      }
      case 'stance':
        for (const unit of this.own(command)) {
          unit.hold = command.hold;
          if (command.waits) {
            unit.waits = true;
            if (!unit.ordered && unit.foe !== null) unit.foe = null;
          } else delete unit.waits;
        }
        break;
      case 'form':
        command.units.forEach((id, i) => {
          const unit = this.units.get(id);
          if (unit?.owner !== command.owner || this.isScared(unit)) return;
          const { shape, toward: all } = command;
          const toward = all[i];
          if (shape && (!toward || !canForm(unit.owner, unit.kind, shape, this.fighter(unit.owner, unit.kind)))) return;
          unit.form = shape && toward ? { shape, toward: [toward[0], toward[1]] } : undefined;
        });
        break;
      case 'railgun': {
        const station = this.buildings.get(command.building);
        if (station?.type !== 'station' || station.owner !== command.owner) break;
        const found = this.lineOf(station);
        if (found?.line.gun !== undefined) break;
        const reason = !found ? 'norail' : this.canPay(command.owner, RAILGUN.cost) ? null : 'resources';
        if (reason) { this.refuse(command.owner, reason); break; }
        this.pay(command.owner, RAILGUN.cost);
        found!.line.gun = this.time;
        break;
      }
      case 'mine':
        for (const unit of this.own(command)) {
          if (unit.kind !== 'minelayer') continue;
          const { x, z } = unit;
          const reason = this.mines.some((m) => m.owner === unit.owner && distance(m.x - x, m.z - z) < MINE.gap * SCALE) ? 'minefield' : this.canPay(unit.owner, { gold: MINE.gold }) ? null : 'resources';
          if (reason) { this.refuse(unit.owner, reason); continue; }
          this.pay(unit.owner, { gold: MINE.gold });
          this.mines.push({ id: this.nextId++, owner: unit.owner, x, z, known: [] });
        }
        break;
      case 'torches':
        for (const unit of this.own(command)) unit.dimmed = command.out || undefined;
        break;
      case 'stop':
        for (const unit of this.own(command)) {
          if (unit.post) Object.assign(unit, { foe: null, ordered: false, state: 'idle' });
          else this.clear(unit);
        }
        break;
      case 'explore':
        for (const unit of this.own(command)) {
          if (isBoat(unit.kind)) continue;
          this.clear(unit);
          unit.scout = { home: [unit.x, unit.z], goal: null, danger: [] };
        }
        break;
      case 'place': this.place(command); break;
      case 'wall': this.placeWall(command); break;
      case 'stamp': this.stamp(command); break;
      case 'limit':
        this.crowd = !command.on;
        break;
      case 'wolves': this.letLoose(command.on); break;
      case 'whole': this.whole = command.on; break;
      case 'spare': this.spare(command.on); break;
      case 'demolish': {
        const building = this.buildings.get(command.building);
        if (building?.owner !== command.owner || !building.done || this.isLast(building)) break;
        this.refund(building.owner, this.salvage(building));
        for (const kind of building.queue) this.refund(building.owner, orderRule(building.owner, kind)!.cost);
        building.queue = [];
        building.damage += healthOf(building);
        this.remove(building);
        break;
      }
      case 'construct': {
        const plan = this.plans.get(command.building);
        if (plan?.owner === command.owner) plan.crew = [...new Set([...plan.crew!, ...this.own(command).filter((u) => u.kind === 'citizen').map((u) => u.id)])];
        const site = this.buildings.get(command.building);
        if (site?.owner === command.owner) this.assign(this.own(command), site, command.queue);
        break;
      }
      case 'attack': {
        const foe = this.units.get(command.target) ?? this.buildings.get(command.target);
        // the own trenches and kegs are there to be lit
        if (!foe || ('kind' in foe && foe.owner !== command.owner && this.isUnseen(foe))) break;
        if ((foe.owner === command.owner && !('halfX' in foe && isReady(foe)))) break;
        if (foe.owner !== command.owner && !this.hostile(foe.owner, command.owner)) {
          this.refuse(command.owner, 'pact');
          break;
        }
        for (const unit of this.own(command)) {
          if (!this.canAttack(unit, foe)) continue;
          if (!unit.post || !this.reachesFromPost(unit, foe)) this.clear(unit);
          Object.assign(unit, { foe: foe.id, ordered: true });
          this.takeRun(unit, foe.x, foe.z);
        }
        break;
      }
      case 'leave': {
        const tower = this.buildings.get(command.building);
        if (tower?.owner !== command.owner) break;
        if (command.kind) {
          const some = (tower.aboard ?? []).filter((u) => u.kind === command.kind && !u.rides);
          const out = command.all ? some : some.slice(0, 1);
          this.letOut(tower, (u) => out.includes(u));
          break;
        }
        this.letOut(tower);
        for (const unit of this.units.values()) if (unit.post?.wall === tower.id || unit.boards === tower.id) this.clear(unit); // also who is still on his way
        break;
      }
      case 'bell': {
        if (command.calm) this.calm(command.owner);
        else this.ringBell(command.owner);
        break;
      }
      case 'board': {
        const tower = this.buildings.get(command.ship);
        if (tower) {
          this.callInside(tower, this.own(command));
          break;
        }
        const ship = this.units.get(command.ship);
        if (ship?.owner !== command.owner || ship.kind !== 'transport') break;
        const units = this.own(command).filter((u) => !isOffGround(u.kind) && !isAircraft(u.kind));
        for (const unit of units) {
          this.clear(unit);
          unit.boards = ship.id;
        }
        if (!units.length) break;
        this.clear(ship);
        const [first] = units.sort((a, b) => distance(a.x - ship.x, a.z - ship.z) - distance(b.x - ship.x, b.z - ship.z) || a.id - b.id);
        this.send(ship, first!.x, first!.z);
        break;
      }
      case 'unload':
        for (const ship of this.own(command)) {
          if (!ship.aboard?.length) continue;
          // clicked twice in a row: two of them
          const asked = ship.landing && ship.outs?.kind === command.kind ? ship.outs!.left : 0;
          this.clear(ship);
          ship.landing = [Math.round(command.x), Math.round(command.z)];
          if (command.kind) ship.outs = { kind: command.kind, left: command.all ? ship.aboard.length : asked + 1 };
          else delete ship.outs;
          this.send(ship, ...ship.landing);
        }
        break;
      case 'stalk': {
        const beast = this.deposits.get(command.deposit);
        if (!beast?.animal || !speciesOf(beast.key).bite) break;
        if (this.spared) { this.refuse(command.owner, 'spared'); break; }
        for (const unit of this.own(command)) if (this.stalks(unit)) this.setOn(unit, beast);
        break;
      }
      case 'gather':
        if (this.spared && this.deposits.get(command.deposit)?.animal) { this.refuse(command.owner, 'spared'); break; }
        for (const unit of this.own(command)) {
          const deposit = this.deposits.get(command.deposit);
          if (!deposit || isWolf(deposit.key) || !this.isOpen(deposit, unit)) continue;
          this.clear(unit);
          this.goGather(unit, deposit);
        }
        break;
      case 'deliver': {
        const store = this.buildings.get(command.building);
        if (!store) break;
        for (const unit of this.own(command)) {
          if (!unit.load || !this.isStore(store, unit)) continue;
          this.clear(unit);
          this.bringTo(unit, store);
        }
        break;
      }
      case 'train': this.enqueue(command); break;
      case 'agenda':
        this.agenda[command.owner] = [...new Set(command.kinds)].filter((k) => Object.hasOwn(RESEARCH, k) && !['done', 'running', 'never'].includes(this.progress(command.owner, k)));
        break;
      case 'untrain': {
        const building = this.buildings.get(command.building);
        const index = building?.owner === command.owner ? building.queue.lastIndexOf(command.kind) : -1;
        if (!building || index < 0) break;
        building.queue.splice(index, 1);
        if (index === 0) building.trained = 0;
        this.refund(command.owner, orderRule(command.owner, command.kind)!.cost);
        break;
      }
      case 'rally': {
        const building = this.buildings.get(command.building);
        if (building?.owner !== command.owner) break;
        const goal: Rally = { x: Math.round(command.x), z: Math.round(command.z), deposit: command.deposit };
        const source = this.deposits.get(command.deposit ?? -1)?.source;
        if (source) goal.source = source;
        const { kind } = command;
        if (kind === undefined) building.rally = goal;
        else if (Object.hasOwn(TRAINING[building.owner], kind) && TRAINING[building.owner][kind]!.building === building.type) {
          const { [kind]: _, ...others } = building.rallies ?? {};
          const now = command.off ? others : { ...others, [kind]: goal };
          if (Object.keys(now).length) building.rallies = now;
          else delete building.rallies;
        }
        break;
      }
      case 'relocate': this.relocate(command); break;
      case 'cancel': {
        if (this.plans.get(command.building)?.owner === command.owner) { this.plans.delete(command.building); break; }
        const site = this.buildings.get(command.building);
        if (!site || site.owner !== command.owner || site.done) break;
        if (!site.used) this.refund(site.owner, site.moved ? this.salvage({ ...site, damage: 0, done: true, work: site.needed }) : BUILDINGS[site.owner][site.type].cost);
        this.remove(site);
        break;
      }
      case 'roll': this.push(command); break;
      case 'trip': {
        const ball = this.buildings.get(command.building);
        if (ball?.owner !== command.owner || !isTripped(ball.type)) break;
        for (const b of ball.type === 'trench' ? this.trenchLine(ball) : [ball]) b.trip = Math.min(TRIP.most, command.many) || undefined;
        break;
      }
      case 'dig': this.digUnder(command); break;
      case 'counter': this.digAgainst(command); break;
      case 'passage': this.digPassage(command); break;
      case 'through': this.goThrough(command); break;
      case 'light': {
        const keg = this.buildings.get(command.building);
        if (keg?.owner === command.owner && keg.dig && !keg.dig.lit && !keg.dig.meets && keg.dig.gone >= keg.dig.long) keg.dig.lit = this.time + SAP.wait * TICKS_PER_SECOND;
        if (keg?.owner === command.owner && isExplosive(keg.type)) this.ignite(keg, FUSE_SECONDS * TICKS_PER_SECOND);
        break;
      }
      case 'serve': this.serve(command.owner, command.building); break;
      case 'fix': {
        const gun = this.units.get(command.target);
        const able = this.own(command).filter((u) => u.kind === 'citizen');
        if (!gun?.split || gun.owner !== command.owner || !able.length) break;
        if (!this.canPay(command.owner, { gold: BURST.gold })) {
          this.refuse(command.owner, 'resources');
          break;
        }
        for (const unit of able) { this.clear(unit); unit.fixes = gun.id; }
        break;
      }
      case 'sabotage': {
        const target = this.buildings.get(command.target) ?? this.deposits.get(command.target);
        const able = this.own(command).filter((u) => u.kind === 'spy');
        if (!target || !able.length) break;
        if ('type' in target && target.type === 'sap' && target.owner === command.owner) {
          if (!this.wayOut(target)) this.refuse(command.owner, 'unready');
          else for (const unit of able) { this.clear(unit); unit.creep = { at: target.id }; }
          break;
        }
        if (!this.plotFor(command.owner, target)) {
          this.refuse(command.owner, 'harmless');
          break;
        }
        const ready = able.filter((u) => !this.preachesIn(u));
        if (!ready.length) this.refuse(command.owner, 'lielow');
        // one is enough
        const unit = ready.sort((a, b) => distance(a.x - target.x, a.z - target.z) - distance(b.x - target.x, b.z - target.z) || a.id - b.id)[0];
        if (!unit) break;
        this.clear(unit);
        unit.plot = { at: target.id, done: 0 };
        break;
      }
      case 'hoist': {
        const bridge = this.buildings.get(command.building);
        if (bridge?.owner !== command.owner || bridge.type !== 'drawbridge' || !bridge.done) break;
        bridge.raised = command.up || undefined;
        this.current.clear();
        if (command.up) this.makeRoom([bridge]); // off it, before it tips them
        break;
      }
      case 'pour': this.pour(command.owner, command.building); break;
      case 'special': this.special(command); break;
      case 'treaty': this.treat(command); break;
      case 'decline': {
        const offer = this.pacts.offer(command.to, command.owner);
        if (!offer) break;
        this.pacts.forget(command.to, command.owner);
        this.events.push({ type: 'declined', owner: command.to, from: command.owner, kind: offer.kind, reason: command.reason ?? null });
        break;
      }
      case 'tribute': {
        const { owner, to, resource } = command;
        const amount = Math.floor(command.amount);
        if (owner === to || !(amount > 0) || this.isBeaten(to)) break;
        if (this.stock[owner][resource] < amount) {
          this.refuse(owner, 'resources');
          break;
        }
        this.stock[owner][resource] -= amount;
        this.stock[to][resource] += amount;
        this.pacts.give(owner, to, amount);
        this.events.push({ type: 'gift', owner: to, from: owner, resource, amount });
        break;
      }
      case 'trade': this.trade(command); break;
      case 'market': this.barter(command); break;
      case 'make': {
        const works = this.buildings.get(command.building);
        if (works?.type === 'factory' && works.owner === command.owner) works.makes = command.resource;
        break;
      }
      case 'aid':
        if (this.pacts.relation(command.owner, command.to) === 'alliance') this.events.push({ type: 'aid', owner: command.to, from: command.owner, ...(command.sorry ? { sorry: true as const } : {}) });
        break;
      case 'signal': {
        const [x, z] = [Math.round(command.x), Math.round(command.z)];
        if (this.signals.some((s) => s.owner === command.owner && this.time - s.time < SIGNAL.pause)) break;
        this.signals.push({ owner: command.owner, x, z, time: this.time });
        this.events.push({ type: 'signal', owner: command.owner, x, z });
        break;
      }
      case 'deed':
        this.workshop?.do(command.deed, command.by);
        break;
      case 'kill':
        for (const unit of this.own(command)) this.die(unit);
    }
  }

  /** Are these two at war? Nobody is with himself. */
  hostile(a: Civ, b: Civ): boolean {
    return !(this.gaveUp.length && (this.gaveUp.includes(a) || this.gaveUp.includes(b))) && this.pacts.hostile(a, b);
  }

  /** What a lot is worth where it is not as usual. */
  private prices: Partial<Record<Civ, Partial<Record<Resource, number>>>> = {};

  /** Gold for one lot. */
  pricesOf(owner: Civ, resource: Resource): { buy: number; sell: number } {
    const price = this.prices[owner]?.[resource] ?? MARKET.price;
    return { buy: Math.round((price * (100 + MARKET.fee)) / 100), sell: Math.round((price * (100 - MARKET.fee)) / 100) };
  }

  private barter({ owner, deal, resource }: Extract<Command, { type: 'market' }>): void {
    if (resource === 'gold') return;
    if (![...this.buildings.values()].some((b) => b.type === 'market' && b.owner === owner && b.done && !b.blaze)) return this.refuse(owner, 'market');
    const { buy, sell } = this.pricesOf(owner, resource);
    const [cost, gain]: [Partial<Stock>, Partial<Stock>] = deal === 'buy' ? [{ gold: buy }, { [resource]: MARKET.lot }] : [{ [resource]: MARKET.lot }, { gold: sell }];
    if (!this.canPay(owner, cost)) return this.refuse(owner, 'resources');
    this.pay(owner, cost);
    this.refund(owner, gain);
    const price = (this.prices[owner]?.[resource] ?? MARKET.price) + (deal === 'buy' ? MARKET.step : -MARKET.step);
    this.prices[owner] = { ...this.prices[owner], [resource]: Math.max(MARKET.least, Math.min(MARKET.most, price)) };
  }

  /** Prices come back to what is usual. */
  private calmPrices(): void {
    if (this.time % (MARKET.calm * TICKS_PER_SECOND)) return;
    for (const [owner, prices] of Object.entries(this.prices)) {
      for (const [resource, price] of Object.entries(prices) as [Resource, number][]) {
        if (price === MARKET.price) delete prices[resource];
        else prices[resource] = price + Math.sign(MARKET.price - price);
      }
      if (!Object.keys(prices).length) delete this.prices[owner as Civ];
    }
  }

  private trade({ owner, to, give, take }: Extract<Command, { type: 'trade' }>): void {
    const relation = this.pacts.relation(owner, to);
    if (give === take || owner === to || this.isBeaten(to)) return;
    if (relation === 'war') return this.refuse(owner, 'trade');
    if (this.stock[owner][give] < TRADE.give) return this.refuse(owner, 'resources');
    const got = TRADE[relation];
    if (this.stock[to][take] - got < TRADE.keep) return this.refuse(owner, 'short');
    this.stock[owner][give] -= TRADE.give;
    this.stock[to][give] += TRADE.give;
    this.stock[to][take] -= got;
    this.stock[owner][take] += got;
    this.pacts.give(owner, to, TRADE.thanks);
    this.events.push({ type: 'traded', owner: to, from: owner, give, take, got });
  }

  private treat({ owner, to, kind }: Extract<Command, { type: 'treaty' }>): void {
    if (this.isBeaten(owner) || this.isBeaten(to)) return;
    if (kind === 'war') {
      if (this.pacts.breakOff(owner, to)) this.agreed(owner, to, 'war', false);
      return;
    }
    const answer = this.pacts.ask(owner, to, kind, this.time);
    if (answer === 'made') this.agreed(owner, to, kind, false);
    else if (answer === 'asked') this.events.push({ type: 'offered', owner: to, from: owner, kind });
  }

  private agreed(a: Civ, b: Civ, kind: Relation, over: boolean): void {
    this.current.clear(); // gates open for allies, and close again
    if (kind !== 'war') for (const side of [a, b]) this.chronicle.did(side, 'pact');
    this.events.push({ type: 'pact', owner: a, with: b, kind, over });
  }

  private place(command: Extract<Command, { type: 'place' }>): void {
    const { owner, building: type, x, z, turns } = command;
    const builders = this.own(command).filter((u) => u.kind === 'citizen');
    if (!builders.length || !this.knows(owner, BUILDINGS[owner][type]) || this.roomFor(owner, type) <= 0) return;
    // checked again here: the map may have changed since the player clicked
    const planned = command.plan ? [...this.plans.values()].filter((p) => p.type === type && p.owner === owner).length : 0;
    const reason = this.hasEnough(owner, type, planned) ? 'works' : !this.canPlace(owner, type, x, z, turns) ? 'space' : !this.affordable(owner, type) ? 'resources' : null;
    if (reason === 'resources' && command.plan) return this.plan(owner, type, x, z, turns, builders.map((u) => u.id));
    if (reason) {
      this.refuse(owner, reason);
      return;
    }
    const site = this.found(owner, type, x, z, turns, builders, command.queue);
    if (!WALKABLE.includes(type)) this.makeRoom([site]); // one can walk on a field
  }

  canMove(building: SimBuilding): boolean {
    return building.done && !building.blaze && !building.burning && isMovable(building.type) && this.buildings.has(building.id);
  }

  /** It costs nothing, but has to be built again, in half the time. The nearest citizens come and go back to their work afterwards. */
  private relocate({ owner, building: id, x, z, turns }: Extract<Command, { type: 'relocate' }>): void {
    const old = this.buildings.get(id);
    if (old?.owner !== owner || !this.canMove(old) || (old.x === x && old.z === z && old.turns === turns)) return;
    if (!this.canPlace(owner, old.type, x, z, turns, id)) return this.refuse(owner, 'space');
    this.remove(old);
    const site = this.createBuilding(owner, old.type, x, z, turns);
    Object.assign(site, { moved: true, needed: Math.ceil(old.needed / 2), queue: old.queue, trained: old.trained, rally: old.rally }, old.rallies && { rallies: old.rallies }, old.makes && { makes: old.makes });
    if (old.moved) site.needed = old.needed;
    const near = [...this.units.values()].filter((u) => u.owner === owner && u.kind === 'citizen' && !this.isScared(u) && !u.jobs.length)
      .sort((a, b) => distance(a.x - x, a.z - z) - distance(b.x - x, b.z - z) || a.id - b.id).slice(0, 3);
    const work = new Map(near.map((u) => [u, u.back ?? this.deposits.get(u.gather ?? -1)]));
    this.assign(near, site, false);
    for (const [unit, d] of work) if (d) unit.back = { id: d.id, source: d.source, x: d.x, z: d.z };
    if (!WALKABLE.includes(old.type)) this.makeRoom([site]);
  }

  /** Pays for it, clears the ground and sends the builders. */
  private found(owner: Civ, type: BuildingType, x: number, z: number, turns: number, builders: SimUnit[], queue: boolean): SimBuilding {
    this.pay(owner, BUILDINGS[owner][type].cost);
    const [halfX, halfZ] = this.halfSize(owner, type, turns);
    let through = false;
    for (const b of this.buildings.values()) if (this.replaces(owner, type, x, z, halfX, halfZ, b)) {
      through ||= b.type === 'gate' && b.done;
      this.remove(b);
    }
    for (const p of [...this.plans.values()]) if (this.replaces(owner, type, x, z, halfX, halfZ, p)) this.plans.delete(p.id);
    const site = this.createBuilding(owner, type, x, z, turns);
    if (through) site.through = true;
    this.assign(builders, site, queue);
    return site;
  }

  /** So many more pieces at once. Those that cost nothing count until they are finished. */
  private roomFor(owner: Civ, type: BuildingType): number {
    if (BARRIERS.includes(type) && USELESS[owner].includes(type)) return 0; // their walls are of wood already
    if (!BARRIERS.includes(type) || Object.keys(BUILDINGS[owner][type].cost).length) return LINE_LIMIT;
    return LINE_LIMIT - [...this.buildings.values()].filter((b) => b.owner === owner && b.type === type && !b.done).length;
  }

  private placeWall({ owner, units, cells, queue, piece = 'wall', plan }: Extract<Command, { type: 'wall' }>): void {
    const builders = this.own({ owner, units }).filter((u) => u.kind === 'citizen');
    if (!builders.length || !this.knows(owner, BUILDINGS[owner][piece])) return;
    const { cost } = BUILDINGS[owner][piece];
    let room = this.roomFor(owner, piece);
    const sites: SimBuilding[] = [];
    let blocked = false;
    for (const [x, z] of cells) {
      if (room <= 0) break;
      if (!this.canPlace(owner, piece, x, z, 0)) {
        blocked = true;
        continue;
      }
      if (!this.canPay(owner, cost)) {
        if (plan) { this.plan(owner, piece, x, z, 0, builders.map((u) => u.id)); room--; continue; }
        this.refuse(owner, 'resources');
        break;
      }
      this.pay(owner, cost);
      sites.push(this.createBuilding(owner, piece, x, z, 0));
      room--;
    }
    if (!sites.length && blocked) this.refuse(owner, 'space');
    sites.forEach((site, i) => this.assign(builders, site, queue || i > 0));
    if (sites.length && !WALKABLE.includes(piece)) this.makeRoom(sites);
  }

  /** All of it is planned first and then paid in its order, so that a large castle grows as the goods come in. */
  private stamp({ owner, units, pieces }: Extract<Command, { type: 'stamp' }>): void {
    const crew = this.own({ owner, units }).filter((u) => u.kind === 'citizen').map((u) => u.id);
    if (!crew.length) return;
    let [planned, blocked] = [false, false];
    for (const { building: type, x, z, turns } of pieces) {
      if (!this.knows(owner, BUILDINGS[owner][type]) || USELESS[owner].includes(type) || this.roomFor(owner, type) <= 0) continue;
      const waiting = [...this.plans.values()].filter((p) => p.type === type && p.owner === owner).length;
      if (this.hasEnough(owner, type, waiting)) continue;
      if (this.canPlace(owner, type, x, z, turns)) { this.plan(owner, type, x, z, turns, crew); planned = true; } else blocked = true;
    }
    if (planned) this.carryOut();
    else if (blocked) this.refuse(owner, 'space');
  }

  /** New ways around the sites, and nobody idle inside them. */
  private makeRoom(sites: SimBuilding[]): void {
    this.checkPaths();
    for (const unit of this.units.values()) {
      if (unit.state !== 'idle') continue;
      const site = sites.find((s) => Math.abs(unit.x - s.x) < s.halfX && Math.abs(unit.z - s.z) < s.halfZ);
      if (site) this.send(unit, ...this.spotAt(site, unit, []));
    }
  }

  /** Gates and towers take the place of the own wall that lies wholly below them. */
  private replaces(owner: Civ, type: BuildingType, x: number, z: number, halfX: number, halfZ: number, b: Pick<SimBuilding, 'owner' | 'type' | 'x' | 'z' | 'halfX' | 'halfZ'>): boolean {
    return (((isGate(type) || type === 'tower') && b.type === (HOSTS[type] ?? 'wall')) || (type === 'towngate' && b.type === 'gate')) && b.owner === owner
      && Math.abs(b.x - x) + b.halfX <= halfX && Math.abs(b.z - z) + b.halfZ <= halfZ;
  }

  /** Does it belong to the age of this side? */
  knows(owner: Civ, rule: { age?: Age; until?: Age }): boolean {
    return this.age[owner] >= (rule.age ?? 1) && this.age[owner] <= (rule.until ?? 4);
  }

  /** How far this side can get here. */
  lastAge(owner: Civ): Age {
    return Math.min(LAST_AGE[owner], this.terrain.until ?? 4) as Age;
  }

  /** Can this side still research it, and is nobody at it already? */
  canResearch(owner: Civ, kind: string): boolean {
    return this.progress(owner, kind) === 'open';
  }

  /** How far a side is with it; `never`: not in its time. */
  progress(owner: Civ, kind: string): 'done' | 'running' | 'open' | 'locked' | 'never' {
    const rule: ResearchRule | undefined = RESEARCH[kind];
    if (!rule || Math.max(rule.age ?? 1, rule.from ?? 1) > this.lastAge(owner) || USELESS[owner].includes(rule.building)) return 'never';
    if (rule.age ? this.age[owner] >= rule.age : this.techs[owner].includes(kind)) return 'done';
    if ([...this.buildings.values()].some((b) => b.owner === owner && b.queue.includes(kind))) return 'running';
    return (rule.from ?? 1) > this.age[owner] || (rule.after && this.progress(owner, rule.after) !== 'done') ? 'locked' : 'open';
  }

  /** Begins with the next one on the list. It saves for the first that could begin; whatever still lacks a building or something before it does not hold up the others. */
  private study(owner: Civ): void {
    const list = this.agenda[owner];
    for (const kind of list) {
      const state = this.progress(owner, kind);
      if (state === 'locked') continue;
      const { needs, cost } = RESEARCH[kind]!;
      const own = [...this.buildings.values()].filter((b) => b.owner === owner && b.done);
      const place = own.filter((b) => teaches(b.type, kind)).sort((a, b) => a.queue.length - b.queue.length || Number(b.type === 'smithy') - Number(a.type === 'smithy') || a.id - b.id)[0];
      if (state === 'open' && (!place || (needs && !own.some((b) => b.type === needs)))) continue;
      if (state === 'open') {
        // one at a time in each building, or the money would only lie there
        if (place!.queue.some((k) => RESEARCH[k]) || place!.queue.length >= QUEUE_LIMIT) continue;
        if (!this.canPay(owner, cost)) return;
        this.research(place!, kind);
      }
      this.agenda[owner] = list.filter((k) => k !== kind);
      return;
    }
  }

  private research(building: SimBuilding, kind: string): void {
    const { owner } = building;
    const rule = RESEARCH[kind]!;
    if (!teaches(building.type, kind) || !this.canResearch(owner, kind)) return;
    const ready = !rule.needs || [...this.buildings.values()].some((b) => b.owner === owner && b.done && b.type === rule.needs);
    const reason = !ready ? (rule.needs === 'barracks' ? 'barracks' : rule.needs === 'factory' ? 'factory' : 'workshop') : building.queue.length >= QUEUE_LIMIT ? 'queue' : !this.canPay(owner, rule.cost) ? 'resources' : null;
    if (reason) return this.refuse(owner, reason);
    this.pay(owner, rule.cost);
    building.queue.push(kind);
  }

  private enqueue({ owner, building: id, kind, count }: Extract<Command, { type: 'train' }>): void {
    const building = this.buildings.get(id);
    if (!building?.done || building.owner !== owner) return;
    if (RESEARCH[kind]) return this.research(building, kind);
    const rule = TRAINING[owner][kind];
    if (rule?.building !== building.type || !this.knows(owner, rule)) return;
    if (isHero(kind)) {
      count = Math.min(count, 1);
      const missing = this.heroMissing(owner);
      if (missing) return this.refuse(owner, missing);
    }
    if (SINGLE.includes(kind)) {
      count = Math.min(count, 1);
      if (this.has(owner, kind)) return this.refuse(owner, 'vasa');
    }
    for (let i = 0; i < count; i++) {
      const { now, limit } = this.population(owner);
      const reason = building.queue.length >= QUEUE_LIMIT ? 'queue' : now >= limit ? 'population' : !this.canPay(owner, rule.cost) ? 'resources' : null;
      if (reason) return this.refuse(owner, reason);
      this.pay(owner, rule.cost);
      building.queue.push(kind);
    }
  }

  /** Is there one already, or will there be? */
  has(owner: Civ, kind: string): boolean {
    return [...this.units.values()].some((u) => u.owner === owner && u.kind === kind) || [...this.buildings.values()].some((b) => b.owner === owner && b.queue.includes(kind));
  }

  /** Why this side cannot train its hero at the moment, apart from the price. */
  heroMissing(owner: Civ): 'hero' | 'mourning' | null {
    const lives = [...this.units.values()].some((u) => u.owner === owner && (isHero(u.kind) || u.aboard?.some((p) => isHero(p.kind)))) || [...this.buildings.values()].some((b) => b.owner === owner && (b.queue.some(isHero) || b.aboard?.some((p) => isHero(p.kind))));
    return lives ? 'hero' : this.time < this.heroAt[owner] ? 'mourning' : null;
  }

  /** Who leads this side: the living hero, or whoever would come next. */
  leader(owner: Civ): string {
    return [...this.units.values()].find((u) => u.owner === owner && isHero(u.kind))?.kind ?? heroKind(owner, this.age[owner]);
  }

  /** A new age, and with the third and the fourth one somebody else may take over, as hurt as the old hero was. */
  private reach(owner: Civ, age: Age): void {
    this.age[owner] = age;
    const kind = heroKind(owner, age);
    // Wallace leads in every age, Tell and the others only as long as there are crossbows
    const stays = (k: string) => isChosen(k) && age <= (TRAINING[owner][k]?.until ?? age);
    const all = [...this.units.values(), ...[...this.units.values(), ...this.buildings.values()].flatMap((u) => u.aboard ?? [])];
    for (const unit of all) {
      if (unit.owner !== owner || !isHero(unit.kind) || unit.kind === kind || stays(unit.kind)) continue;
      unit.health = Math.max(1, Math.round((unit.health * this.fighter(owner, kind).health) / this.fighter(owner, unit.kind).health));
      unit.kind = kind;
    }
    const heir = (k: string) => (isHero(k) && !stays(k) ? kind : k);
    for (const b of this.buildings.values()) {
      if (b.owner !== owner) continue;
      b.queue = b.queue.map(heir);
      if (b.rallies) b.rallies = Object.fromEntries(Object.entries(b.rallies).map(([k, goal]) => [heir(k), goal]));
    }
  }

  private train(building: SimBuilding): void {
    const kind = building.queue[0];
    if (!kind) return;
    building.trained++;
    const drafted = RESEARCH[kind] ? 100 - (this.isBlessed(building.owner, 'study') ? BLESSINGS.study : 0) - (this.studies(building.owner) ? SCHOOL.study : 0) - this.copies(building.owner)
      : !isSoldier(building.owner, kind) ? 100 : 100 - (this.techs[building.owner].includes('conscription') ? GIVES.conscription : 0) - (this.techs[building.owner].includes('telegraph') ? TELEGRAPH.drill : 0) - (this.isBlessed(building.owner, 'drill') ? BLESSINGS.drill : 0);
    if (building.trained * 100 < secondsIn(building.owner, kind, building.type) * TICKS_PER_SECOND * drafted) return;
    building.trained = 0;
    building.queue.shift();
    const research = RESEARCH[kind];
    if (research) {
      if (research.age) this.reach(building.owner, research.age);
      else this.techs[building.owner].push(kind);
      this.events.push({ type: 'advanced', owner: building.owner, building: building.id, kind });
      return;
    }
    this.chronicle.of(building.owner).trained++;
    this.chronicle.did(building.owner, `trained:${kind}`);
    this.events.push({ type: 'trained', owner: building.owner, building: building.id, kind });
    const { x, z, halfX, halfZ } = building;
    const rally = building.rallies?.[kind] ?? building.rally;
    const [fx, fz] = building.type === 'dock' ? FRONTS[building.turns % 4]! : FRONTS[0];
    const goal: Rally = rally ?? { x: x + fx * (halfX + SCALE), z: z + fz * (halfZ + SCALE), deposit: null };
    const unit = this.addUnit(building.owner, kind, goal.x, goal.z);
    // out of the door on the side of the goal
    if (isBoat(kind)) [unit.x, unit.z] = [x + fx * (halfX + REACH), z + fz * (halfZ + REACH)];
    else [unit.x, unit.z] = this.spotAt(building, unit, []);
    [unit.lastX, unit.lastZ] = [unit.x, unit.z];
    if (kind === 'scout' && !rally) {
      unit.scout = { home: [goal.x, goal.z], goal: null, danger: [] };
      return;
    }
    const deposit = this.deposits.get(goal.deposit ?? -1);
    if (deposit ? this.isOpen(deposit, unit) : goal.source && isWorker(kind) && isBoat(kind) === (goal.source === 'fish')) this.goGather(unit, deposit ?? { id: -1, source: goal.source!, x: goal.x, z: goal.z });
    if (!unit.gather) this.send(unit, ...this.freeSpot(goal.x, goal.z, unit));
  }

  /** Place near a point where nobody stands or is heading, and no building is in the way. */
  private freeSpot(x: number, z: number, unit: SimUnit): [number, number] {
    const gap = isBoat(unit.kind) ? 3 * GRID : GRID;
    for (let ring = 0; ring <= 8; ring++) {
      for (let i = -ring; i <= ring; i++) {
        for (let j = -ring; j <= ring; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
          const spot: [number, number] = [x + i * gap, z + j * gap];
          if (this.isFree(spot, unit)) return spot;
        }
      }
    }
    return [x, z];
  }

  private isFree([x, z]: [number, number], unit: SimUnit): boolean {
    if (!this.ways(unit).connected(unit.x, unit.z, x, z)) return false;
    const boat = isBoat(unit.kind);
    const [long] = hullOf(unit.kind);
    for (const u of this.units.values()) {
      if (boat !== isBoat(u.kind)) continue;
      const room = boat ? Math.max(GRID * 2.8, ((long + hullOf(u.kind)[0]) * SCALE) / 2) : GRID * 0.8;
      const [ux, uz] = u.target ?? [u.x, u.z];
      if (u !== unit && Math.abs(ux - x) < room && Math.abs(uz - z) < room) return false;
    }
    return true;
  }

  private assign(units: SimUnit[], site: SimBuilding, queue: boolean): void {
    if (!this.needsHands(site)) return;
    for (const unit of units) {
      if (unit.kind !== 'citizen' || (queue && unit.jobs.includes(site.id))) continue;
      if (queue && unit.jobs.length) unit.jobs.push(site.id);
      else {
        this.clear(unit);
        unit.jobs = [site.id];
        this.startJob(unit);
      }
    }
  }

  /** To build it, or to repair it. */
  needsHands(site: SimBuilding): boolean {
    return site.done ? site.damage > 0 || !!site.blaze : !(FOUNDATION_ONLY[site.owner] && site.work >= FOUNDATION_SECONDS * TICKS_PER_SECOND * WORK);
  }

  /** Go to the next job that still needs hands, or rest. */
  private startJob(unit: SimUnit): void {
    while (unit.jobs.length) {
      const site = this.buildings.get(unit.jobs[0]!);
      if (site && this.needsHands(site)) {
        const taken = [...this.units.values()].filter((u) => u !== unit && u.jobs[0] === site.id).map((u): [number, number] => u.target ?? [u.x, u.z]);
        this.send(unit, ...this.spotAt(site, unit, taken));
        return;
      }
      unit.jobs.shift();
    }
    unit.target = null;
    unit.state = 'idle';
    const { back } = unit;
    if (!back) return;
    unit.back = undefined;
    this.goGather(unit, back);
  }

  private release(site: number): void {
    for (const unit of this.units.values()) {
      const current = unit.jobs[0] === site;
      unit.jobs = unit.jobs.filter((id) => id !== site);
      if (current) this.startJob(unit);
    }
  }

  /** Forget all orders; the load stays. */
  private clear(unit: SimUnit): void {
    if (unit.post) this.stepDown(unit, unit.post);
    Object.assign(unit, { jobs: [], gather: null, store: null, target: null, path: null, state: 'idle', progress: 0, foe: null, ordered: false, route: [], scout: null, boards: null, landing: null, ward: undefined, prey: undefined });
    if (unit.back) unit.back = undefined;
    if (unit.sermon) unit.sermon = undefined;
    if (unit.plot) unit.plot = undefined;
    if (unit.creep) unit.creep = undefined;
    if (unit.fixes) unit.fixes = undefined;
  }

  /** To the current way point, if there is one. */
  private goOn(unit: SimUnit): void {
    const leg = unit.route[0];
    if (!leg) return;
    const free = this.ways(unit).connected(unit.x, unit.z, leg.x, leg.z);
    this.send(unit, ...(free ? [leg.x, leg.z] as const : this.freeSpot(leg.x, leg.z, unit)));
  }

  /** Leave the enemy alone and go on with what was ordered before. */
  private breakOff(unit: SimUnit): void {
    const { route, ward } = unit;
    this.clear(unit);
    Object.assign(unit, { route, ward });
    this.goOn(unit);
  }

  private refuse(owner: Civ, reason: Refusal): void {
    // one message is enough when a whole group is refused
    if (!this.events.some((e) => e.type === 'refused' && e.owner === owner && e.reason === reason)) this.events.push({ type: 'refused', owner, reason });
  }

  /** Places around a deposit where one can stand and work. */
  private around(deposit: SimDeposit): [number, number][] {
    const reach = deposit.r + REACH;
    return AROUND.map(([x, z]) => [deposit.x + Math.round((x * reach) / 1000), deposit.z + Math.round((z * reach) / 1000)]);
  }

  /** Would it find room there, and a way? */
  canGather(unit: SimUnit, deposit: SimDeposit): boolean {
    return this.isOpen(deposit, unit) && this.hasRoom(deposit, unit) && this.hasAccess(deposit, unit);
  }

  private hasAccess(deposit: SimDeposit, unit: SimUnit): boolean {
    return this.around(deposit).some(([x, z]) => this.ways(unit).connected(unit.x, unit.z, x, z));
  }

  /** Can this unit work there? Fields belong to somebody, everything else is free for all; fish is for boats. */
  private isOpen(deposit: SimDeposit, unit: SimUnit): boolean {
    if (!isWorker(unit.kind) || isBoat(unit.kind) !== (deposit.source === 'fish') || (this.spared && deposit.animal)) return false;
    return deposit.farm === null || this.buildings.get(deposit.farm)?.owner === unit.owner;
  }

  private hasRoom(deposit: SimDeposit, unit: SimUnit): boolean {
    let count = 0;
    for (const u of this.units.values()) if (u !== unit && u.gather === deposit.id) count++;
    return count < GATHERERS[unit.owner][deposit.source];
  }

  /** Start at this deposit, or at the nearest one of the same kind with room. */
  private goGather(unit: SimUnit, wanted: { id: number; source: Source; x: number; z: number }): void {
    let best = this.deposits.get(wanted.id);
    if (!best || !this.hasAccess(best, unit) || !this.hasRoom(best, unit)) {
      best = undefined;
      let bestDistance = SEARCH;
      const dens = this.dens();
      for (const d of this.deposits.values()) {
        if (d.source !== wanted.source || !this.isOpen(d, unit) || (d.animal && speciesOf(d.key).bite) || dens.some((den) => nearDen(den, d))) continue; // nobody takes on a boar without being told
        const away = distance(d.x - wanted.x, d.z - wanted.z);
        if (away >= bestDistance || !this.hasAccess(d, unit) || !this.hasRoom(d, unit)) continue;
        best = d;
        bestDistance = away;
      }
    }
    if (!best) {
      this.clear(unit);
      if (unit.load) this.bringHome(unit);
      this.refuse(unit.owner, 'full');
      return;
    }
    const deposit = best;
    unit.gather = deposit.id;
    unit.lastDeposit = { id: deposit.id, source: deposit.source, x: deposit.x, z: deposit.z };
    unit.progress = 0;
    if (deposit.animal) return; // hunt() takes over
    const taken = [...this.units.values()].filter((u) => u !== unit && u.gather === deposit.id && u.store === null).map((u): [number, number] => u.target ?? [u.x, u.z]);
    this.send(unit, ...this.nearest(this.around(deposit), unit, taken));
  }

  /** So much somebody brings home at once. */
  capacityOf(unit: SimUnit): number {
    return isBoat(unit.kind) ? BOAT_CAPACITY : CAPACITY[unit.owner] + (this.techs[unit.owner].includes('carts') ? GIVES.load : 0);
  }

  /** One tick of work at a deposit. */
  private dig(unit: SimUnit): void {
    const deposit = this.deposits.get(unit.gather!);
    if (!deposit) return this.moveOn(unit);
    const { resource, source } = deposit;
    if (source === 'farm' && this.buildings.get(deposit.farm!)?.blaze) return;
    if (unit.load?.resource !== resource) unit.load = null;
    const capacity = this.capacityOf(unit);
    if ((unit.load?.amount ?? 0) < capacity) {
      unit.progress += 1000 / TICKS_PER_SECOND;
      const needed = this.gatherMs(unit.owner, source, source === 'farm' ? this.buildings.get(deposit.farm!) : undefined);
      if (unit.progress < needed) return;
      unit.progress -= needed;
      unit.load = { resource, amount: (unit.load?.amount ?? 0) + 1 };
      if (source !== 'farm') deposit.left--;
      if (deposit.left === 0) {
        this.deposits.delete(deposit.id);
        this.current.clear();
      }
    }
    if (unit.load!.amount >= capacity) this.bringHome(unit);
    else if (deposit.left === 0) this.goGather(unit, deposit);
  }

  /** The deposit was used up by somebody else: look around from here. */
  private moveOn(unit: SimUnit): void {
    if (unit.lastDeposit) this.goGather(unit, unit.lastDeposit);
    else this.clear(unit);
  }

  private isStore(building: SimBuilding, unit: SimUnit): boolean {
    return building.done && building.owner === unit.owner && !!unit.load && takes(unit.kind, building.type, unit.load.resource);
  }

  private bringHome(unit: SimUnit): void {
    let best: SimBuilding | undefined;
    let bestDistance = Infinity;
    for (const b of this.buildings.values()) {
      if (!this.isStore(b, unit)) continue;
      const away = distance(b.x - unit.x, b.z - unit.z);
      if (away >= bestDistance) continue;
      best = b;
      bestDistance = away;
    }
    if (best) return this.bringTo(unit, best);
    this.clear(unit);
    this.refuse(unit.owner, 'store');
  }

  private bringTo(unit: SimUnit, store: SimBuilding): void {
    unit.store = store.id;
    this.send(unit, ...this.spotAt(store, unit, []));
  }

  private deliver(unit: SimUnit): void {
    if (unit.load) {
      this.stock[unit.owner][unit.load.resource] += unit.load.amount;
      this.chronicle.gather(unit.owner, unit.load.resource, unit.load.amount);
    }
    unit.load = null;
    unit.store = null;
    unit.state = 'idle';
    if (unit.gather !== null) this.moveOn(unit);
  }

  /** Nearest free place along the outside of a building. */
  private spotAt(site: SimBuilding, unit: SimUnit, taken: [number, number][]): [number, number] {
    return this.nearest(this.outside(site), unit, taken);
  }

  private outside(site: SimBuilding): [number, number][] {
    const [hx, hz] = [site.halfX + REACH, site.halfZ + REACH];
    const spots: [number, number][] = [];
    for (let x = -site.halfX; x <= site.halfX; x += GRID) spots.push([site.x + x, site.z - hz], [site.x + x, site.z + hz]);
    for (let z = -site.halfZ; z <= site.halfZ; z += GRID) spots.push([site.x - hx, site.z + z], [site.x + hx, site.z + z]);
    return spots;
  }

  private nearest(all: [number, number][], unit: SimUnit, taken: [number, number][]): [number, number] {
    const reachable = all.filter(([x, z]) => this.ways(unit).connected(unit.x, unit.z, x, z));
    const spots = reachable.length ? reachable : all;
    let best = spots[0]!;
    let bestDistance = Infinity;
    for (const spot of spots) {
      const crowd = taken.filter(([x, z]) => x === spot[0] && z === spot[1]).length;
      const d = distance(spot[0] - unit.x, spot[1] - unit.z) + crowd * 100 * SCALE;
      if (d < bestDistance) {
        best = spot;
        bestDistance = d;
      }
    }
    return best;
  }

  private send(unit: SimUnit, x: number, z: number): void {
    const edge = this.terrain.halfSize;
    const inside = (n: number) => Math.max(-edge, Math.min(edge, Math.round(n)));
    unit.target = [inside(x), inside(z)];
    unit.path = null;
    unit.state = 'walk';
    if (!this.searching.includes(unit.id)) this.searching.push(unit.id);
  }

  /** Where this unit can go. */
  private ways(unit: { owner: Civ; kind: string }): PathGrid {
    if (isAir(unit.kind)) return this.sky;
    return isBoat(unit.kind) ? this.seaWays() : this.landWays(unit.owner, unit.kind === 'spy' ? 'spy' : this.terrain.ice !== undefined && TRAINING[unit.owner][unit.kind]?.building === 'siege_workshop' ? 'heavy' : undefined);
  }

  /** Open water, the same for both sides. */
  private seaWays(): PathGrid {
    if (this.current.has('sea')) return this.sea;
    this.current.add('sea');
    if (!this.openSea) {
      this.openSea = new PathGrid(this.terrain.halfSize);
      this.openSea.blockAll();
      for (const c of this.terrain.water ?? []) this.openSea.openCircle(c.x, c.z, c.r - SHALLOWS);
      for (const c of this.terrain.crossings ?? []) if (c.cut) this.openSea.blockBox(c.x, c.z, c.w / 2, c.d / 2);
    }
    this.sea.copy(this.openSea);
    for (const b of this.buildings.values()) if (b.type === 'dock') this.sea.blockBox(b.x, b.z, b.halfX, b.halfZ);
    return this.sea;
  }

  /** Where this side can walk, brought up to date. */
  private landWays(owner: Civ, who?: 'heavy' | 'spy'): PathGrid {
    const name = who ? (`${who} ${owner}` as const) : owner;
    const heavy = who === 'heavy';
    if (who && !this.otherGrids.has(name)) this.otherGrids.set(name, new PathGrid(this.terrain.halfSize));
    const grid = who ? this.otherGrids.get(name)! : this.grids[owner];
    if (this.current.has(name)) return grid;
    this.current.add(name);
    // water and mountains never change
    if (heavy) grid.clear();
    else grid.copy(this.shores);
    if (heavy) {
      for (const c of this.terrain.ice!) grid.blockCircle(c.x, c.z, c.r);
      for (const c of this.terrain.crossings ?? []) if (c.slow || !this.isFallen(this.spans.indexOf(c))) grid.open(c.x, c.z, c.w / 2, c.d / 2);
    }
    if (this.terrain.ice) {
      for (const h of this.holes) grid.blockCircle(h.x, h.z, h.r);
      // nobody climbs over the rails of the bridge from the ice
      for (const [i, c] of this.spans.entries()) if (!this.isFallen(i)) for (const side of [1, -1]) grid.blockBox(c.x, c.z + side * (c.d / 2 + SCALE / 4), c.w / 2 - SCALE / 4, SCALE / 5);
    }
    for (const b of this.boxes()) if (!('name' in b && b.name === 'stonehenge')) grid.blockBox(b.x, b.z, b.w / 2, b.d / 2);
    for (const at of this.henges) for (const c of blocksOf(at)) grid.blockCircle(c.x, c.z, c.r);
    if (heavy) for (const c of [...(this.terrain.water ?? []), ...(this.terrain.rocks ?? [])]) grid.blockCircle(c.x, c.z, c.r);
    for (const d of this.deposits.values()) if (!['hunt', 'farm', 'fish'].includes(d.source)) grid.blockCircle(d.x, d.z, d.r);
    for (const b of this.buildings.values()) if (!WALKABLE.includes(b.type)) grid.blockBox(b.x, b.z, b.halfX, b.halfZ);
    if (!this.terrain.ice) for (const [i, s] of this.spans.entries()) {
      if (!this.isFallen(i)) continue;
      const gap = (long: number) => Math.round((long * 14) / 48); // of the usual one 1.4 to either side
      grid.blockBox(s.x, s.z, s.d > s.w ? s.w / 2 : gap(s.w), s.d > s.w ? gap(s.d) : s.d / 2);
    }
    const friends = this.pacts.friends(owner);
    for (const b of this.buildings.values()) {
      if (!isGate(b.type) || (!b.done && !b.through) || b.raised || (!friends.includes(b.owner) && who !== 'spy' && !b.unlocked)) continue;
      grid.open(b.x, b.z, b.turns % 2 ? GATEWAY : b.halfX, b.turns % 2 ? b.halfZ : GATEWAY);
    }
    for (const u of this.units.values()) {
      const wall = u.owner === owner && this.buildings.get(u.bridge ?? -1);
      if (wall) grid.open(wall.x, wall.z, wall.halfX, wall.halfZ);
    }
    return grid;
  }

  /** Winter, and the ground as hard as stone. */
  get isFrozen(): boolean { return !!this.terrain.winter; }
  get passes(): { x: number; z: number; width: number }[] {
    return this.terrain.passes ?? [];
  }

  /** Can one walk from here to there, apart from walls and the like? */
  sameShore(a: { x: number; z: number }, b: { x: number; z: number }): boolean {
    return this.shores.connected(a.x, a.z, b.x, b.z);
  }

  seatsLeft(ship: SimUnit): number {
    return SEATS - (ship.aboard ?? []).reduce((n, u) => n + seatsOf(u.owner, u.kind), 0);
  }

  /** Everybody who is called on board walks to the ship, and gets in where it is close enough. */
  private embark(): void {
    for (const unit of [...this.units.values()]) {
      if (!unit.boards) continue;
      const tower = this.buildings.get(unit.boards);
      if (tower) {
        this.climb(unit, tower);
        continue;
      }
      const ship = this.units.get(unit.boards);
      const reason = ship && this.seatsLeft(ship) < seatsOf(unit.owner, unit.kind) ? 'seats' : null;
      if (!ship || reason) {
        this.clear(unit);
        if (reason) this.refuse(unit.owner, reason);
        continue;
      }
      if (distance(ship.x - unit.x, ship.z - unit.z) <= GANGWAY) {
        this.vanish(unit, ship);
        continue;
      }
      if (unit.state === 'walk' || (this.time + unit.id) % LOOK_TICKS !== 0) continue;
      const [x, z] = this.ways(unit).find(unit.x, unit.z, ship.x, ship.z).path.at(-1)!;
      if (distance(x - unit.x, z - unit.z) > REACH) this.send(unit, x, z);
      else if (ship.state !== 'walk') {
        // as close as one can get, and the ship is not coming
        this.clear(unit);
        this.refuse(unit.owner, 'shore');
      }
    }
  }

  private vanish(unit: SimUnit, into: SimUnit | SimBuilding): void {
    this.clear(unit);
    if (unit.bridge) {
      unit.bridge = null;
      this.current.clear();
    }
    this.units.delete(unit.id);
    (into.aboard ??= []).push(unit);
  }

  /** The closest ones go, as many as there is room for. */
  private callInside(tower: SimBuilding, units: SimUnit[]): void {
    if (ON_WALL[tower.type]) return this.callUp(tower, units);
    if (!roomOf(tower.type) || !tower.done || units[0]?.owner !== tower.owner) return;
    const called = [...this.units.values()].filter((u) => u.boards === tower.id && !units.includes(u)).length;
    const free = roomOf(tower.type) - (tower.aboard?.filter((u) => !u.rides).length ?? 0) - called;
    const fit = units.filter((u) => fitsInside(u.owner, u.kind) && (tower.type !== 'town_center' || isWorker(u.kind))).sort((a, b) => gap(tower, a) - gap(tower, b) || a.id - b.id);
    if (fit.length > free) this.refuse(tower.owner, 'room');
    for (const unit of fit.slice(0, Math.max(0, free))) this.goInside(unit, tower);
  }

  private goInside(unit: SimUnit, into: SimBuilding): void {
    const site = this.deposits.get(unit.gather ?? -1);
    const after = { gather: site?.source ? { id: site.id, source: site.source, x: site.x, z: site.z } : null, jobs: unit.jobs };
    this.clear(unit);
    if (isWorker(unit.kind)) unit.after = after;
    unit.boards = into.id;
    this.send(unit, ...this.spotAt(into, unit, []));
  }

  /** Each citizen to the nearest place that still has room, those who are closest first. */
  private ringBell(owner: Civ): void {
    const own = [...this.units.values()].filter((u) => u.owner === owner);
    const places = [...this.buildings.values()].filter((b) => b.owner === owner && b.done && roomOf(b.type) && b.type !== 'station')
      .map((b) => ({ b, free: roomOf(b.type) - (b.aboard?.length ?? 0) - own.filter((u) => u.boards === b.id).length }));
    const pairs = own.filter((u) => isWorker(u.kind) && !isBoat(u.kind) && !u.boards)
      .flatMap((unit) => places.filter(({ b }) => this.ways(unit).connected(unit.x, unit.z, ...this.spotAt(b, unit, []))).map((place) => ({ unit, place, away: gap(place.b, unit) })))
      .sort((a, b) => a.away - b.away || a.unit.id - b.unit.id || a.place.b.id - b.place.b.id);
    const called = new Set<number>();
    for (const { unit, place } of pairs) {
      if (called.has(unit.id) || place.free <= 0) continue;
      called.add(unit.id);
      place.free--;
      this.goInside(unit, place.b);
    }
    if (places.every(({ free }) => free <= 0)) this.refuse(owner, 'shelter');
  }

  /** Soldiers stay in their towers, the citizens take up their work again. */
  private calm(owner: Civ): void {
    for (const b of this.buildings.values()) if (b.owner === owner && b.aboard?.length) this.letOut(b, (u) => isWorker(u.kind));
    for (const unit of this.units.values()) if (unit.owner === owner && unit.boards && unit.after && this.buildings.has(unit.boards)) this.resume(unit);
  }

  private resume(unit: SimUnit): void {
    const { after } = unit;
    delete unit.after;
    this.clear(unit);
    const jobs = after?.jobs.filter((id) => this.buildings.has(id)) ?? [];
    if (jobs.length) {
      unit.jobs = jobs;
      this.startJob(unit);
    } else if (after?.gather) this.goGather(unit, after.gather);
  }

  /** How many citizens are inside or on their way. */
  sheltered(owner: Civ): number {
    let count = 0;
    for (const b of this.buildings.values()) if (b.owner === owner) count += b.aboard?.filter((u) => isWorker(u.kind)).length ?? 0;
    for (const u of this.units.values()) if (u.owner === owner && u.after && u.boards) count++;
    return count;
  }

  /** Archers and the like spread over the wall, starting at this piece. */
  private callUp(wall: SimBuilding, units: SimUnit[]): void {
    if (!wall.done || units[0]?.owner !== wall.owner) return;
    const left = units.filter((u) => fitsInside(u.owner, u.kind) && this.canShoot(u));
    const others = [...this.units.values()].filter((u) => !left.includes(u));
    const line = [wall];
    for (let i = 0; i < line.length && left.length; i++) {
      const piece = line[i]!;
      const taken = others.filter((u) => (u.boards ?? u.post?.wall) === piece.id).length;
      for (let n = taken; n < ON_WALL[piece.type]! && left.length; n++) {
        left.sort((a, b) => gap(piece, a) - gap(piece, b) || a.id - b.id);
        const unit = left.shift()!;
        this.clear(unit);
        unit.boards = piece.id;
        this.send(unit, ...this.spotAt(piece, unit, []));
      }
      for (const b of this.buildings.values()) {
        const [dx, dz] = [Math.abs(b.x - piece.x) - b.halfX - piece.halfX, Math.abs(b.z - piece.z) - b.halfZ - piece.halfZ];
        if (ON_WALL[b.type] && b.done && b.owner === wall.owner && Math.max(dx, dz) === 0 && dx !== dz && !line.includes(b)) line.push(b);
      }
    }
    if (left.length) this.refuse(wall.owner, 'rampart');
  }

  private canShoot(unit: SimUnit): boolean {
    const { range, only } = this.fighter(unit.owner, unit.kind);
    return range > 1 && !only && !isPeaceful(unit.kind);
  }

  private mount(unit: SimUnit, wall: SimBuilding): void {
    const from: [number, number] = [unit.x, unit.z];
    this.clear(unit);
    const taken = [...this.units.values()].flatMap((u) => (u.post?.wall === wall.id ? [u.post.place] : []));
    const place = Array.from({ length: ON_WALL[wall.type]! }, (_, i) => i).find((i) => !taken.includes(i));
    if (place === undefined) return this.refuse(unit.owner, 'rampart');
    if (unit.bridge) {
      unit.bridge = null;
      this.current.clear();
    }
    const isGate = wall.type === 'gate';
    const [alongX, alongZ] = isGate ? [wall.halfX > wall.halfZ, wall.halfZ > wall.halfX] : this.runs(wall);
    // at corners and ends the platform is small
    const apart = isGate ? [0.25, 0.7][place >> 1]! : alongX === alongZ ? 0.12 : 0.25;
    const aside = (place % 2 ? 1 : -1) * Math.round(SCALE * apart);
    unit.post = { wall: wall.id, place, from };
    [unit.x, unit.z] = alongX && !alongZ ? [wall.x + aside, wall.z] : [wall.x, wall.z + aside];
  }

  /** Does the wall go on to both sides along x, along z? */
  private runs(wall: SimBuilding): [boolean, boolean] {
    const goesOn = (dx: number, dz: number) => [...this.buildings.values()].some((b) => ['wall', 'postern', 'gate', 'towngate', 'tower', 'rampart'].includes(b.type) && b !== wall && Math.abs(wall.x + dx - b.x) < b.halfX && Math.abs(wall.z + dz - b.z) < b.halfZ);
    return [goesOn(SCALE, 0) && goesOn(-SCALE, 0), goesOn(0, SCALE) && goesOn(0, -SCALE)];
  }

  /** Back to where he climbed up, if there is still room; when the wall has fallen he stands where it was. */
  private stepDown(unit: SimUnit, { wall: id, from }: NonNullable<SimUnit['post']>): void {
    unit.post = null;
    const wall = this.buildings.get(id);
    if (!wall) return;
    [unit.x, unit.z] = this.ways(unit).connected(...from, ...from) ? from : this.spotAt(wall, unit, []);
  }

  private reachesFromPost(unit: SimUnit, foe: SimUnit | SimBuilding): boolean {
    const rule = this.fighter(unit.owner, unit.kind);
    const away = 'halfX' in foe ? gap(foe, unit) : distance(foe.x - unit.x, foe.z - unit.z);
    return away <= this.range(rule, unit, foe) + UPSTAIRS * SCALE && this.hasLine(rule, unit, foe);
  }

  /** From the wall one shoots at whoever comes near, and never leaves it for that. */
  private watch(unit: SimUnit, rule: FighterRule): void {
    const known = this.units.get(unit.foe ?? -1) ?? this.buildings.get(unit.foe ?? -1);
    const kept = known && this.reachesFromPost(unit, known) ? known : undefined;
    if (!kept) Object.assign(unit, { foe: null, ordered: false, state: 'idle' });
    const foe = kept ?? ((this.time + unit.id) % LOOK_TICKS === 0 ? this.target(unit, unit, rule, UPSTAIRS * SCALE) : undefined);
    if (!foe) return;
    Object.assign(unit, { foe: foe.id, state: 'attack' });
    if (this.time - unit.struck < this.reload(unit, rule)) return;
    if ('halfX' in foe) this.strike(unit, foe.id, missileOf(rule), gap(foe, unit), damageOf(rule, 'building'));
    else this.strike(unit, foe.id, missileOf(rule), distance(foe.x - unit.x, foe.z - unit.z), damageOf(rule, this.fighter(foe.owner, foe.kind)));
  }

  /** On the way into a tower or up a wall. */
  private climb(unit: SimUnit, tower: SimBuilding): void {
    if (gap(tower, unit) <= REACH + STRETCH) {
      if (ON_WALL[tower.type]) return this.mount(unit, tower);
      if ((tower.aboard?.filter((u) => !u.rides).length ?? 0) < roomOf(tower.type)) {
        if (unit.load && this.isStore(tower, unit)) {
          this.stock[unit.owner][unit.load.resource] += unit.load.amount;
          this.chronicle.gather(unit.owner, unit.load.resource, unit.load.amount);
          unit.load = null;
        }
        return this.vanish(unit, tower);
      }
      this.clear(unit);
      return this.refuse(unit.owner, 'room');
    }
    if (unit.state === 'walk' || (this.time + unit.id) % LOOK_TICKS !== 0) return;
    const [x, z] = this.ways(unit).find(unit.x, unit.z, ...this.spotAt(tower, unit, [])).path.at(-1)!;
    if (distance(x - unit.x, z - unit.z) > REACH) return this.send(unit, x, z);
    this.clear(unit);
    this.refuse(unit.owner, 'way');
  }

  /** All at once, each where he came from. */
  private letOut(tower: SimBuilding, who: (unit: SimUnit) => boolean = (u) => !u.rides): void {
    const taken: [number, number][] = [];
    const stay = tower.aboard?.filter((u) => !who(u)) ?? [];
    for (const unit of tower.aboard ?? []) {
      if (stay.includes(unit)) continue;
      const spot = this.spotAt(tower, unit, taken);
      taken.push(spot);
      [unit.x, unit.z] = [unit.lastX, unit.lastZ] = spot;
      this.units.set(unit.id, unit);
      if (unit.after) this.resume(unit);
    }
    if (tower.aboard) tower.aboard = stay;
  }

  /** Transports that have arrived let one after the other out. */
  private disembark(): void {
    for (const ship of [...this.units.values()]) {
      if (!ship.landing || ship.state === 'walk' || this.time % JUMP_TICKS !== 0) continue;
      const { outs } = ship;
      const unit = outs?.left === 0 ? undefined : ship.aboard?.find((u) => !outs || u.kind === outs.kind);
      const spot = unit && this.landingSpot(ship, unit, ship.landing);
      if (!unit || !spot) {
        if (unit) this.refuse(ship.owner, 'shore');
        ship.landing = null;
        delete ship.outs;
        continue;
      }
      ship.aboard = ship.aboard!.filter((u) => u !== unit);
      if (outs) outs.left--;
      [unit.x, unit.z] = [unit.lastX, unit.lastZ] = spot;
      this.units.set(unit.id, unit);
      // make room for the next one
      this.send(unit, ...this.freeSpot(...ship.landing, unit));
    }
  }

  /** Dry land beside the ship, as close as possible to where they want to go. */
  private landingSpot(ship: SimUnit, unit: SimUnit, [gx, gz]: [number, number]): [number, number] | undefined {
    let best: [number, number] | undefined;
    let bestDistance = Infinity;
    for (let i = -7; i <= 7; i++) {
      for (let k = -7; k <= 7; k++) {
        const [x, z] = [ship.x + (i * SCALE) / 4, ship.z + (k * SCALE) / 4];
        const away = distance(x - gx, z - gz);
        if (away >= bestDistance || distance(x - ship.x, z - ship.z) > GANGWAY || Math.max(Math.abs(x), Math.abs(z)) > this.terrain.halfSize || !this.ways(unit).connected(x, z, x, z)) continue;
        best = [x, z];
        bestDistance = away;
      }
    }
    return best;
  }

  /** The closest place from which a ship, or an archer on the shore, can hit what it cannot get to. */
  shotFrom(unit: SimUnit, foe: SimUnit | SimBuilding): [number, number] | null {
    const rule = this.fighter(unit.owner, unit.kind);
    if (rule.range <= 1) return null;
    const [x, z] = this.ways(unit).find(unit.x, unit.z, foe.x, foe.z).path.at(-1)!;
    const away = 'halfX' in foe ? gap(foe, { x, z }) : distance(foe.x - x, foe.z - z);
    return away <= this.range(rule, { x, z }, foe) && this.hasLine(rule, { x, z }, foe) ? [x, z] : null;
  }

  canAttack(unit: SimUnit, foe: SimUnit | SimBuilding): boolean {
    const { only, weapon } = this.fighter(unit.owner, unit.kind);
    if (unit.split) return false;
    if (isBoat(unit.kind) && isPeaceful(unit.kind)) return false;
    if ('kind' in foe && isAir(foe.kind)) return hitsSky(this.fighter(unit.owner, unit.kind));
    if (only === 'aircraft') return 'kind' in foe && isAircraft(foe.kind);
    if (only === 'ships') return 'kind' in foe && isBoat(foe.kind);
    // a hole in the ground: all one can do is light it
    if ('halfX' in foe && foe.type === 'trench') return weapon === 'arrow' && isReady(foe);
    // earth and brushwood, thrown in by hand
    if ('halfX' in foe && foe.type === 'moat') return !only && !isBoat(unit.kind) && !this.fighter(unit.owner, unit.kind).mounted && this.fighter(unit.owner, unit.kind).range <= 1 && this.fighter(unit.owner, unit.kind).attack > 0;
    // the own kegs are only lit, from afar
    if ('halfX' in foe && isExplosive(foe.type) && foe.owner === unit.owner) return weapon === 'arrow' && isReady(foe);
    return !only || ('halfX' in foe && (only === 'buildings' || foe.type === 'wall'));
  }

  /** A siege tower that has reached its wall opens a way over it for its own side. */
  private layBridges(): void {
    for (const unit of this.units.values()) {
      if (this.fighter(unit.owner, unit.kind).only !== 'walls') continue;
      const wall = unit.state === 'attack' && unit.foe !== null && this.buildings.has(unit.foe) ? unit.foe : null;
      if (wall === (unit.bridge ?? null)) continue;
      const before = this.buildings.get(unit.bridge ?? -1);
      unit.bridge = wall;
      this.current.clear();
      if (before) this.makeRoom([before]);
    }
  }

  /** Would a siege tower at this piece of a wall open the way to the goal? At a corner it leads nowhere. */
  leadsTo(unit: SimUnit, wall: SimBuilding, goal: SimBuilding): boolean {
    const ways = this.ways(unit);
    const inside = this.outside(goal);
    const [dx, dz] = [wall.halfX + GRID, wall.halfZ + GRID];
    return ([[dx, 0], [-dx, 0], [0, dz], [0, -dz]] as const).some(([x, z]) => ways.connected(unit.x, unit.z, wall.x + x, wall.z + z)
      && inside.some((spot) => ways.connected(...spot, wall.x - x, wall.z - z)));
  }

  /** Can a ship get to this place on the water? */
  sails(ship: SimUnit, { x, z }: { x: number; z: number }): boolean {
    return this.ways(ship).connected(ship.x, ship.z, x, z);
  }

  /** Can this unit walk up to that one? */
  reaches(unit: SimUnit, goal: SimUnit | SimBuilding): boolean {
    const wall = 'post' in goal ? this.buildings.get(goal.post?.wall ?? -1) : undefined;
    const spots = wall ? this.outside(wall) : 'halfX' in goal ? this.outside(goal) : [[goal.x, goal.z] as const];
    return spots.some(([x, z]) => this.ways(unit).connected(unit.x, unit.z, x, z));
  }

  /** Could such a unit walk from there to the building? */
  leadsFrom(owner: Civ, kind: string, x: number, z: number, goal: SimBuilding): boolean {
    return this.outside(goal).some((spot) => this.ways({ owner, kind }).connected(x, z, ...spot));
  }

  /** From the middle of the map to its edge. */
  get edge(): number {
    return this.terrain.halfSize;
  }

  private findPaths(): void {
    let effort = 0;
    let done = 0;
    while (done < this.searching.length && effort < SEARCH_EFFORT) {
      const unit = this.units.get(this.searching[done++]!);
      if (!unit?.target || unit.path) continue;
      const found = this.ways(unit).find(unit.x, unit.z, ...unit.target);
      unit.path = found.path;
      unit.target = found.path.at(-1)!;
      effort += found.effort;
    }
    this.searching.splice(0, done);
  }

  /** After something new stands on the map: look again where the way is blocked now. */
  private checkPaths(): void {
    for (const unit of this.units.values()) {
      if (!unit.path || !unit.target) continue;
      let [x, z] = [unit.x, unit.z];
      const free = unit.path.every(([nx, nz]) => {
        const clear = this.ways(unit).sees(x, z, nx, nz);
        [x, z] = [nx, nz];
        return clear;
      });
      if (!free) this.send(unit, ...unit.target);
    }
  }

  /** A galley in the calm water near land. */
  private hugsCoast(unit: SimUnit): boolean {
    return unit.kind === 'galley' && this.depth(unit.x, unit.z) < GALLEY.shore * SCALE;
  }

  private walk(unit: SimUnit): void {
    if (!unit.path || this.isDown(unit) || this.isChained(unit)) return;
    if (this.fighter(unit.owner, unit.kind).mounted) unit.trot = (unit.trot ?? 0) + 1;
    let step = Math.round((Math.min(SPEEDS[unit.owner][unit.kind] ?? 0.6, (unit.foe === null && unit.route[0]?.pace) || Infinity) * SCALE) / TICKS_PER_SECOND);
    if (this.hugsCoast(unit)) step = Math.floor((step * GALLEY.pace) / 100);
    if (this.isLed(unit, 'pace')) step = Math.floor((step * HERO_PACE) / 100);
    if (this.gallops(unit)) step = Math.floor((step * (this.fighter(unit.owner, unit.kind).mounted ? GALLOP.ridden : GALLOP.pace)) / 100);
    else if (this.canters(unit)) step = Math.floor((step * CANTER.pace) / 100);
    if (this.stands(unit)) step = Math.floor((step * FORMS[unit.form!.shape as 'wall'].pace) / 100);
    if (this.hearsBand(unit)) step = Math.floor((step * MEHTER.pace) / 100);
    else if (this.marches(unit)) step = Math.floor((step * MUSIC.pace) / 100);
    if (this.isStormy && !isBoat(unit.kind) && (isAir(unit.kind) || !this.isHardy(unit.owner))) step = Math.floor((step * (isAir(unit.kind) ? GALE.air : GALE.pace)) / 100);
    if (this.pours && this.fighter(unit.owner, unit.kind).mounted) step = Math.floor((step * RAIN.horse) / 100);
    if (this.terrain.winter && !isOffGround(unit.kind)) {
      const heavy = isEngine(unit) || unit.kind === 'cyclist' || this.fighter(unit.owner, unit.kind).mounted;
      if (heavy || !WINTER.hardy.includes(unit.owner)) step = Math.floor((step * (heavy ? WINTER.heavy : WINTER.foot)) / 100);
    }
    if (this.terrain.ice) { if (!isOffGround(unit.kind) && this.onIce(unit.x, unit.z)) step = Math.floor((step * ICE.pace) / 100); }
    else if (this.terrain.crossings?.some((c) => c.slow && (c.cut ? Math.abs(unit.x - c.x) < c.w / 2 && Math.abs(unit.z - c.z) < c.d / 2 && this.depth(unit.x, unit.z) > 0 : Math.abs(unit.x - c.x) < 1.4 * SCALE && Math.abs(unit.z - c.z) < c.d / 2 + 0.6 * SCALE))) step = Math.floor((step * WADING) / 100);
    const soft = this.terrain.winter || isOffGround(unit.kind) ? null : this.softAt(unit.x, unit.z);
    if (soft) step = Math.floor((step * SOFT[soft][isEngine(unit) || unit.kind === 'cyclist' ? 'heavy' : this.fighter(unit.owner, unit.kind).mounted ? 'mounted' : 'foot']) / 100);
    if (this.fighter(unit.owner, unit.kind).mounted && this.amongStakes(unit)) step = Math.floor((step * STAKES.pace) / 100);
    const snag = this.wires.length ? this.snags(unit) : undefined;
    if (snag) step = Math.floor((step * (snag.type === 'wire' ? WIRE : CALTROPS).pace[this.fighter(unit.owner, unit.kind).mounted ? 'mounted' : 'foot']) / 100);
    while (unit.path.length) {
      const [tx, tz] = unit.path[0]!;
      const [dx, dz] = [tx - unit.x, tz - unit.z];
      const away = distance(dx, dz);
      const [x, z] = away > step ? [unit.x + Math.trunc((dx * step) / away), unit.z + Math.trunc((dz * step) / away)] : [tx, tz];
      const wagon = this.linked.length && !isOffGround(unit.kind) ? this.chainAhead(unit, x, z) : undefined;
      if (wagon) {
        // nobody gets through there: fighters go for the wagon, the others wait
        if (!isPeaceful(unit.kind)) Object.assign(unit, { foe: wagon.id, target: null, path: null, state: 'attack' });
        return;
      }
      // waits until the train has passed
      if (this.danger.length && !isOffGround(unit.kind) && this.isInDanger(x, z) && !this.isInDanger(unit.x, unit.z)) return;
      if (away > step) {
        [unit.x, unit.z] = [x, z];
        return;
      }
      unit.x = tx;
      unit.z = tz;
      step -= away;
      unit.path.shift();
    }
    unit.target = null;
    unit.path = null;
    if (unit.prey !== undefined || (unit.store === null && this.deposits.get(unit.gather ?? -1)?.animal)) unit.state = 'idle'; // hunt() goes on
    else if (!this.atWork(unit)) {
      this.clear(unit);
      this.refuse(unit.owner, 'way');
    } else if (unit.store !== null) this.deliver(unit);
    else if (unit.foe === null && unit.route.length) {
      unit.state = 'idle';
      const leg = unit.route.shift()!;
      if (leg.round) unit.route.push(leg);
      this.goOn(unit);
    } else unit.state = unit.jobs.length || unit.gather !== null ? 'work' : 'idle';
  }

  /** Did the way really lead to the building or deposit? */
  private atWork(unit: SimUnit): boolean {
    const building = this.buildings.get(unit.store ?? unit.jobs[0] ?? -1);
    const near = REACH + STRETCH + (building && isBoat(unit.kind) ? BERTH : 0);
    if (building) return Math.abs(unit.x - building.x) <= building.halfX + near && Math.abs(unit.z - building.z) <= building.halfZ + near;
    const deposit = this.deposits.get(unit.gather ?? -1);
    return !deposit || distance(unit.x - deposit.x, unit.z - deposit.z) <= deposit.r + near;
  }

  /** For the practice ground: stands at once, in place of the wall below it where that is allowed. */
  put(owner: Civ, type: BuildingType, x: number, z: number, turns: number): void {
    const [halfX, halfZ] = this.halfSize(owner, type, turns);
    for (const b of [...this.buildings.values()]) if (this.replaces(owner, type, x, z, halfX, halfZ, b)) this.remove(b);
    const building = this.addBuilding(owner, type, x, z, turns);
    if (!WALKABLE.includes(type)) this.makeRoom([building]);
  }

  private boxes(): Terrain['boxes'] {
    return this.ornaments.size ? [...this.terrain.boxes, ...this.ornaments.values()] : this.terrain.boxes;
  }

  /** Stone circles: the one of the map, and those from the creative mode. */
  get henges(): { x: number; z: number }[] {
    const { stones } = this.terrain;
    return [...(stones ? [stones] : []), ...[...this.ornaments.values()].filter((o) => o.name === 'stonehenge')];
  }

  /** Is there room for a tree, an animal or ore? */
  canPlant(source: Exclude<Source, 'farm'>, x: number, z: number, r: number): boolean {
    const others = [...this.deposits.values()];
    const apart = (other: SimDeposit) => (source === other.source && source === 'wood' ? CLOSE : r + other.r);
    const lives = source === 'hunt' || source === 'fish';
    if (source === 'fish' ? this.depth(x, z) < SHALLOWS + r : !this.isBare(x, z, r, r, source !== 'hunt')) return false;
    if (others.some((d) => (lives || d.source !== 'hunt') && distance(d.x - x, d.z - z) < apart(d))) return false;
    return true;
  }

  /** Creative mode: a tree, an ore, berries, mushrooms, deer or fish; null where nothing can be. */
  plant(name: string, source: Exclude<Source, 'farm'>, x: number, z: number, r: number): SimDeposit | null {
    if (!this.canPlant(source, x, z, r)) return null;
    const lives = source === 'hunt' || source === 'fish';
    const id = this.nextId++;
    const deposit: SimDeposit = {
      id, key: `${name}:+${id}`, resource: lives || source === 'forage' ? 'food' : source, source, x, z, r, left: SPECIES[name]?.food ?? FORAGE[name] ?? AMOUNTS[source], lastX: x, lastZ: z, farm: null,
      animal: source === 'hunt' ? { health: speciesOf(name).health, home: [x, z], target: null, fleeing: false } : null,
    };
    this.deposits.set(id, deposit);
    if (deposit.animal) this.herd.add(deposit);
    this.current.clear();
    return deposit;
  }

  /** Is there room for an ornament? */
  canAdorn(x: number, z: number, w: number, d: number, turns: number): boolean {
    if (turns % 2) [w, d] = [d, w];
    if (!this.isBare(x, z, w / 2, d / 2, true)) return false;
    return ![...this.deposits.values()].some((o) => o.source !== 'hunt' && Math.abs(o.x - x) < w / 2 + o.r && Math.abs(o.z - z) < d / 2 + o.r);
  }

  /** Creative mode: something that only stands there. Full size before turning. */
  adorn(name: string, x: number, z: number, w: number, d: number, turns: number): Ornament | null {
    if (!this.canAdorn(x, z, w, d, turns)) return null;
    if (turns % 2) [w, d] = [d, w];
    const ornament: Ornament = { id: this.nextId++, name, x, z, w, d, turns };
    this.ornaments.set(ornament.id, ornament);
    this.current.clear();
    return ornament;
  }

  /** Dry ground without rocks, square by square; buildings and trees may stand on it. */
  canPave(x: number, z: number): boolean {
    const { halfSize, ice, rocks } = this.terrain;
    if (this.paving.size >= PAVING_LIMIT || Math.max(Math.abs(x), Math.abs(z)) > halfSize || (x + halfSize - SCALE / 2) % SCALE !== 0 || (z + halfSize - SCALE / 2) % SCALE !== 0) return false;
    if (this.depth(x, z) > -SCALE / 2 || [...(ice ?? []), ...(rocks ?? [])].some((c) => distance(c.x - x, c.z - z) < c.r)) return false;
    return ![...this.paving.values()].some((p) => p.x === x && p.z === z);
  }

  /** Creative mode. */
  pave(x: number, z: number): void {
    if (!this.canPave(x, z)) return;
    const paving = { id: this.nextId++, x, z };
    this.paving.set(paving.id, paving);
  }

  canKeep(kind: string, x: number, z: number): boolean {
    if (kind === 'frog' && this.isLake(x / SCALE, z / SCALE)) return true;
    return SWIMMERS.includes(kind) ? this.isLake(x / SCALE, z / SCALE) : this.isMeadow(x / SCALE, z / SCALE);
  }

  /** Creative mode: an animal that lives around this place. */
  keep(kind: string, x: number, z: number): { id: number; kind: string; x: number; z: number } | null {
    if (!this.canKeep(kind, x, z)) return null;
    const pet = { id: this.nextId++, kind, x, z };
    this.pets.set(pet.id, pet);
    return pet;
  }

  /** Can a duck swim here? In map units, for the graphics. */
  isLake(x: number, z: number): boolean {
    const [px, pz] = [x * SCALE, z * SCALE];
    return this.depth(px, pz) > SCALE / 2 && !this.terrain.ice?.length && !this.terrain.crossings?.some((c) => Math.abs(c.x - px) < (c.w + SCALE) / 2 && Math.abs(c.z - pz) < (c.d + SCALE) / 2) && ![...this.buildings.values()].some((b) => isInside(b, { x: px, z: pz }, SCALE / 5));
  }

  /** Can a small animal walk here? In map units, for the graphics. */
  isMeadow(x: number, z: number): boolean {
    const [px, pz] = [x * SCALE, z * SCALE];
    if (!this.isBare(px, pz, FOOTING, FOOTING, false) || this.terrain.circles.some((c) => distance(c.x - px, c.z - pz) < c.r)) return false;
    for (const d of this.deposits.values()) if (d.source !== 'hunt' && distance(d.x - px, d.z - pz) < d.r + FOOTING) return false;
    return true;
  }

  /** Dry, level enough and without buildings, ornaments and, if it matters, people. */
  private isBare(x: number, z: number, halfX: number, halfZ: number, people: boolean): boolean {
    const edge = this.terrain.halfSize;
    if (Math.abs(x) + halfX > edge || Math.abs(z) + halfZ > edge) return false;
    const reach = Math.max(halfX, halfZ);
    if (this.depth(x, z) > -reach || this.terrain.ice?.some((c) => distance(c.x - x, c.z - z) < c.r + reach) || this.terrain.rocks?.some((c) => distance(c.x - x, c.z - z) < c.r + reach)) return false;
    const covers = (ox: number, oz: number, ohx: number, ohz: number) => Math.abs(x - ox) < halfX + ohx && Math.abs(z - oz) < halfZ + ohz;
    if (this.henges.some((at) => covers(at.x, at.z, HENGE, HENGE))) return false;
    if ([...this.buildings.values()].some((b) => covers(b.x, b.z, b.halfX, b.halfZ)) || this.boxes().some((b) => covers(b.x, b.z, b.w / 2, b.d / 2))) return false;
    return !people || ![...this.units.values()].some((u) => covers(u.x, u.z, 0, 0));
  }

  /** Creative mode: all that can be put on the map or taken away. */
  things() {
    return [
      ...[...this.buildings.values()].map((it) => ({ sort: 'building' as const, it })),
      ...[...this.deposits.values()].map((it) => ({ sort: 'deposit' as const, it })),
      ...[...this.ornaments.values()].map((it) => ({ sort: 'ornament' as const, it })),
      ...[...this.paving.values()].map((it) => ({ sort: 'paving' as const, it })),
      ...[...this.pets.values()].map((it) => ({ sort: 'pet' as const, it })),
      ...[...this.units.values()].map((it) => ({ sort: 'unit' as const, it })),
    ];
  }

  /** Creative mode: something that was taken away stands where it was. */
  putBack({ sort, it }: ReturnType<Sim['things']>[number]): void {
    if (sort === 'building') {
      this.buildings.set(it.id, it);
      if (!WALKABLE.includes(it.type)) this.makeRoom([it]);
    } else if (sort === 'deposit') {
      // the picture of one that belonged to the map is gone, so it counts as planted
      if (!it.key.includes(':+') && it.source !== 'farm') it.key = `${it.key.split(':')[0]}:+${it.id}`;
      this.deposits.set(it.id, it);
      if (it.animal) this.herd.add(it);
    } else if (sort === 'ornament') this.ornaments.set(it.id, it);
    else if (sort === 'paving') this.paving.set(it.id, it);
    else if (sort === 'pet') this.pets.set(it.id, it);
    else {
      this.clear(it);
      this.units.set(it.id, it);
    }
    this.current.clear();
  }

  /** Creative mode: whatever has this number is gone, without a trace. */
  takeOut(id: number): boolean {
    const building = this.buildings.get(id);
    if (building) {
      this.takeAway(building);
      return true;
    }
    const deposit = this.deposits.get(id);
    if (deposit) {
      this.deposits.delete(id);
      this.herd.delete(deposit);
      this.current.clear();
      for (const unit of this.units.values()) if (unit.gather === id) this.clear(unit);
      return true;
    }
    if (this.paving.delete(id) || this.pets.delete(id) || this.units.delete(id)) return true;
    this.current.clear();
    return this.ornaments.delete(id);
  }

  /** Without a trace, for the practice ground. */
  takeAway(building: SimBuilding): void {
    building.aboard = [];
    this.remove(building);
  }

  private remove(building: SimBuilding): void {
    this.buildings.delete(building.id);
    this.current.clear();
    this.release(building.id);
    // the train stops where the line ends, and everybody gets off
    const other = building.type === 'station' ? [...this.buildings.values()].find((b) => b.line?.to === building.id) ?? this.buildings.get(building.line?.to ?? -1) : undefined;
    for (const b of other ? [building, other] : [building]) {
      for (const u of b.aboard ?? []) delete u.rides;
      delete b.line;
    }
    if (other) this.letOut(other);
    this.letOut(building);
    for (const unit of this.units.values()) if (unit.post?.wall === building.id) this.clear(unit);
    const field = [...this.deposits.values()].find((d) => d.farm === building.id);
    if (!field) return;
    this.deposits.delete(field.id);
    for (const unit of this.units.values()) if (unit.gather === field.id && unit.store === null) this.moveOn(unit);
  }

  towerRule(owner: Civ, type: BuildingType = 'tower'): FighterRule {
    const rule = type === 'fort' ? FORT : type === 'keep' ? KEEP : TOWERS[owner];
    const more = (this.techs[owner].includes('loopholes') ? GIVES.loopholes : 0) + (this.isBlessed(owner, 'loopholes') ? BLESSINGS.loopholes : 0);
    return more ? { ...rule, attack: Math.round((rule.attack * (100 + more)) / 100) } : rule;
  }

  /** A finished tower shoots at the nearest enemy in range. */
  private guard(tower: SimBuilding): void {
    if (!tower.done) return;
    if (tower.type === 'town_center') {
      tower.aboard?.forEach((man, i) => { if (i % SHELTER.each === 0) this.shootFrom(tower, man, WINDOWS, 'arrow', 0); });
      return;
    }
    this.shootFrom(tower, tower, this.towerRule(tower.owner, tower.type), tower.type === 'fort' ? 'cannon' : 'arrow', 0);
    for (const man of tower.aboard ?? []) {
      const rule = this.fighter(man.owner, man.kind);
      if (rule.range > 1 && !rule.only && !isPeaceful(man.kind)) this.shootFrom(tower, man, rule, missileOf(rule), UPSTAIRS * SCALE);
    }
  }

  /** The nearest enemy within reach of somebody who does not move. */
  private target(from: SimBuilding | SimUnit, who: SimBuilding | SimUnit, rule: FighterRule, further: number): SimUnit | undefined {
    let best: SimUnit | undefined;
    let bestDistance = Infinity;
    for (const unit of this.units.values()) {
      if (!this.hostile(unit.owner, who.owner) || unit.kind === 'ambulance' || this.isUnseen(unit) || (isAir(unit.kind) && !hitsSky(rule))) continue;
      if (this.terrain.calm && unit.waits && unit.foe === null) continue;
      const away = 'halfX' in from ? gap(from, unit) : distance(from.x - unit.x, from.z - unit.z);
      if (away >= bestDistance || away > this.range(rule, from, unit) + further || !this.hasLine(rule, from, unit)) continue;
      best = unit;
      bestDistance = away;
    }
    return best;
  }

  /** `who` is the tower itself or somebody inside; each has his own pace. */
  private shootFrom(tower: SimBuilding, who: SimBuilding | SimUnit, rule: FighterRule, missile: Missile | null, further: number): void {
    const reload = 'kind' in who ? this.reload(who, rule) : rule.reload! * TICKS_PER_SECOND;
    if ((this.time + who.id) % LOOK_TICKS !== 0 || this.time - who.struck < reload) return;
    const best = this.target(tower, who, rule, further);
    if (!best) return;
    const { struck } = tower;
    this.strike(tower, best.id, missile, gap(tower, best), damageOf(rule, this.fighter(best.owner, best.kind)));
    if (who !== tower) [who.struck, tower.struck] = [this.time, struck];
  }

  /** Chase and strike the enemy of this unit, or look for one. */
  private fight(unit: SimUnit): void {
    if (unit.charge || this.isDown(unit) || this.isScared(unit)) return;
    const rule = this.fighter(unit.owner, unit.kind);
    if (unit.split) {
      if (unit.foe !== null) this.breakOff(unit);
      return;
    }
    if (unit.post) return this.watch(unit, rule);
    if (unit.foe === null) {
      if (unit.ward !== undefined && (this.time + unit.id) % LOOK_TICKS === 0) this.stayWith(unit, unit.ward);
      const alert = unit.state === 'idle' || (unit.state === 'walk' && unit.route[0]?.fight);
      if (alert && !unit.scout && !isPeaceful(unit.kind) && (this.time + unit.id) % LOOK_TICKS === 0) this.lookAround(unit, rule);
      if (unit.foe === null) return;
    }
    const foe = this.units.get(unit.foe) ?? this.buildings.get(unit.foe);
    if (!foe) {
      const { route, ward } = unit;
      this.clear(unit);
      Object.assign(unit, { route, ward });
      if (!isPeaceful(unit.kind) && route[0]?.fight !== false) this.lookAround(unit, rule);
      if (unit.foe === null) this.goOn(unit);
      return;
    }
    if ('post' in foe && foe.post && rule.range <= 1) {
      unit.foe = foe.post.wall; // no sword reaches him up there
      return;
    }
    const isBuilding = 'halfX' in foe;
    if (foe.owner !== unit.owner && !this.hostile(foe.owner, unit.owner)) return this.breakOff(unit);
    if (!isBuilding && this.isUnseen(foe)) return this.breakOff(unit);
    if (isBuilding && (foe.fuse || (foe.type === 'trench' && !isReady(foe)))) return this.breakOff(unit);
    const away = isBuilding ? gap(foe, unit) : distance(foe.x - unit.x, foe.z - unit.z);
    if (away <= this.range(rule, unit, foe) && this.hasLine(rule, unit, foe)) {
      Object.assign(unit, { target: null, path: null, state: 'attack' });
      if (rule.only === 'walls') return; // see layBridges
      if (unit.kind === 'fireship') return this.goUp(unit);
      if (!isBuilding && away < (rule.blind ?? 0) * SCALE) {
        if (!unit.ordered) this.breakOff(unit); // somebody else perhaps
        return;
      }
      if ((unit.open ?? 0) > this.time) return;
      // her captain closes the gun ports before it is too late, unless he has his orders
      if (unit.kind === 'vasa' && !unit.ordered && (unit.heel ?? 0) + this.jerk >= HEEL.over) return;
      if (this.time - unit.struck < this.reload(unit, rule)) return;
      if (BURST.kinds.includes(unit.kind) && burstsAt(unit.id, this.time)) return this.burst(unit);
      const stabs = rule.bayonet && !isBuilding && !isAir(foe.kind) && away <= BAYONET * SCALE;
      const used = stabs ? { ...rule, weapon: 'pike' as const, attack: rule.bayonet! } : rule;
      this.strike(unit, foe.id, missileOf(used), away, damageOf(used, isBuilding ? 'building' : this.fighter(foe.owner, foe.kind)));
      return;
    }
    if (!unit.ordered && (this.stays(unit) || away > this.farSight(unit, rule) * LEASH)) return this.breakOff(unit);
    if (unit.state === 'walk') {
      // still on the way: only turn when the enemy is somewhere else by now
      const [tx, tz] = unit.target!;
      if (isBuilding || (this.time + unit.id) % LOOK_TICKS !== 0 || distance(foe.x - tx, foe.z - tz) <= rule.range * SCALE + MOVED) return;
    }
    const spots = isBuilding ? this.outside(foe) : this.near(foe, rule);
    if (!spots.some(([x, z]) => this.ways(unit).connected(unit.x, unit.z, x, z))) {
      const { ordered } = unit;
      // between ship and shore perhaps
      const place = ordered && (!isBuilding || isBoat(unit.kind)) ? this.shotFrom(unit, foe) : null;
      if (place) return this.send(unit, ...place);
      this.breakOff(unit);
      if (ordered) this.refuse(unit.owner, 'way');
      return;
    }
    const taken = [...this.units.values()].filter((u) => u !== unit && u.foe === foe.id).map((u): [number, number] => u.target ?? [u.x, u.z]);
    this.send(unit, ...this.nearest(spots, unit, taken));
  }

  /** Go after whom he guards, when that one has gone too far away. */
  private stayWith(unit: SimUnit, id: number): void {
    const ward = this.units.get(id) ?? this.buildings.get(id);
    if (!ward) {
      unit.ward = undefined;
      return;
    }
    const far = (at: { x: number; z: number }) => ('halfX' in ward ? gap(ward, at) : distance(ward.x - at.x, ward.z - at.z)) > 2 * SCALE;
    if (!far(unit.route[0] ?? unit)) return;
    const [dx, dz] = AROUND[unit.id % AROUND.length]!;
    const [hx, hz] = 'halfX' in ward ? [ward.halfX, ward.halfZ] : [0, 0];
    unit.route = [{ x: ward.x + Math.round((dx * (hx + 1.2 * SCALE)) / 1000), z: ward.z + Math.round((dz * (hz + 1.2 * SCALE)) / 1000), fight: true }];
    this.goOn(unit);
  }

  /** Places around an enemy; archers simply walk towards him until he is in range. */
  private near(foe: SimUnit, rule: FighterRule): [number, number][] {
    const reach = Math.min(rule.range, 1) * SCALE * 0.8;
    return AROUND.map(([x, z]) => [foe.x + Math.round((x * reach) / 1000), foe.z + Math.round((z * reach) / 1000)]);
  }

  /** Take on the nearest enemy unit in sight that can be reached. */
  private lookAround(unit: SimUnit, rule: FighterRule): void {
    if (unit.waits && !unit.route[0]?.fight) return;
    const sight = this.farSight(unit, rule);
    let best: SimUnit | SimBuilding | undefined;
    let bestDistance = Infinity;
    for (const other of this.units.values()) {
      // the wounded and those who carry them are spared, unless somebody orders otherwise
      if (!this.hostile(other.owner, unit.owner) || other.kind === 'ambulance' || this.isUnseen(other) || (rule.only && !(rule.only === 'aircraft' && isAircraft(other.kind)) && !(rule.only === 'ships' && isBoat(other.kind))) || (other.post && rule.range <= 1) || (isAir(other.kind) && !hitsSky(rule))) continue;
      const away = distance(other.x - unit.x, other.z - unit.z);
      if (away >= bestDistance || away < (rule.blind ?? 0) * SCALE) continue;
      const range = this.range(rule, unit, other);
      if (away > (this.stays(unit) ? range : sight) || this.isHidden(unit, other)) continue;
      if (away > range && !this.near(other, rule).some(([x, z]) => this.ways(unit).connected(unit.x, unit.z, x, z))) continue;
      best = other;
      bestDistance = away;
    }
    // who fights his way does not walk past a tower that shoots at him
    if (!best && unit.route[0]?.fight) {
      best = [...this.buildings.values()].find((b) => (isTower(b.type) || rule.only === 'buildings') && rule.only !== 'walls' && rule.only !== 'aircraft' && rule.only !== 'ships' && this.hostile(b.owner, unit.owner) && gap(b, unit) <= (this.stays(unit) ? this.range(rule, unit, b) : sight) && this.reaches(unit, b));
    }
    if (best) Object.assign(unit, { foe: best.id, ordered: false });
  }

  /** Heroes of this tick, and what some of them give back to their soldiers. */
  private lead(): void {
    this.heroes = [...this.units.values()].filter((u) => isHero(u.kind));
    this.players = [...this.units.values()].filter((u) => u.kind === 'musician' && !this.isDown(u));
    if (this.time % (BREWERY.every * TICKS_PER_SECOND) === 0) for (const unit of this.units.values()) {
      if (this.isMerry(unit)) unit.health = Math.max(unit.health, Math.min(this.fighter(unit.owner, unit.kind).health, unit.health + BREWERY.heal));
    }
    if (this.time % TICKS_PER_SECOND !== 0 || !this.heroes.some((h) => helpsOf(h.owner, h.kind).includes('heal'))) return;
    for (const unit of this.units.values()) {
      const full = this.fighter(unit.owner, unit.kind).health;
      if (unit.health < full && this.isLed(unit, 'heal')) unit.health = Math.min(full, unit.health + HERO_HEAL);
    }
  }

  /** Is this a soldier whose hero is nearby and helps in this way? The hero himself does not count. */
  private isLed(unit: SimUnit, help: Help): boolean {
    const side = unit.owner;
    return !isHero(unit.kind) && isSoldier(side, unit.kind) && this.heroes.some((h) => h.owner === side && helpsOf(side, h.kind).includes(help) && distance(h.x - unit.x, h.z - unit.z) <= HERO_REACH * SCALE);
  }

  /** Ticks between two strikes; Henry V makes his bowmen faster. */
  private reload(unit: SimUnit, rule: FighterRule): number {
    const dry = (rule.reload ?? RELOAD_SECONDS) * TICKS_PER_SECOND;
    const usual = this.pours && !this.techs[unit.owner].includes('percussion') && (rule.weapon === 'gun' || rule.weapon === 'cannon' || rule.weapon === 'bomb') ? Math.floor((dry * RAIN.powder) / 100) : dry;
    const keen = this.isMerry(unit) ? Math.floor((usual * BREWERY.reload) / 100) : usual;
    const led = rule.weapon === 'arrow' && this.isLed(unit, 'reload') ? Math.floor((keen * HERO_RELOAD) / 100) : rule.weapon === 'gun' && this.isLed(unit, 'drill') ? Math.floor((keen * DRILL) / 100) : keen;
    return this.hearsBand(unit) ? Math.floor((led * MEHTER.reload) / 100) : this.isChained(unit) ? Math.floor((led * WAGONS.reload) / 100) : led;
  }

  private special({ owner, hero: id, x, z }: Extract<Command, { type: 'special' }>): void {
    const hero = this.units.get(id);
    if (hero?.owner !== owner || !isHero(hero.kind)) return;
    const special = specialOf(owner, hero.kind);
    if (this.time < (hero.rested ?? 0)) return this.refuse(owner, 'rest');
    if (special === 'hail' || special === 'barrage') {
      const rule = special === 'hail' ? HAIL : BARRAGE;
      if (distance(x - hero.x, z - hero.z) > rule.range * SCALE) return this.refuse(owner, 'far');
      const start = this.time + rule.delay;
      this.hails.push({ id: this.nextId++, owner, from: id, x: Math.round(x), z: Math.round(z), start, end: start + rule.ticks, ...(special === 'barrage' && { balls: true as const }) });
    } else if (special === 'survey') {
      if (distance(x - hero.x, z - hero.z) > SURVEY.range * SCALE) return this.refuse(owner, 'far');
      this.surveys.push({ id: this.nextId++, owner, x: Math.round(x), z: Math.round(z), start: this.time, end: this.time + SURVEY.ticks });
    } else if (special === 'lunge') {
      const trouble = this.lungeTrouble(hero, x, z);
      if (trouble) return this.refuse(owner, trouble);
      this.clear(hero);
      hero.charge = [Math.round(x), Math.round(z)];
    } else if (special === 'apple') {
      const goal = this.appleGoal(hero, x, z);
      if (typeof goal === 'string') return this.refuse(owner, goal);
      const start = this.time + SWING_TICKS;
      const away = distance(goal.x - hero.x, goal.z - hero.z);
      hero.struck = this.time;
      this.shots.push({ id: this.nextId++, from: id, target: goal.id, missile: 'arrow', x: hero.x, z: hero.z, start, end: start + Math.ceil((away * TICKS_PER_SECOND) / (MISSILE_SPEED.arrow * SCALE)), damage: APPLE.damage });
    } else if (special === 'hold') {
      for (const b of this.buildings.values()) {
        if (b.owner !== owner || !b.done || !isRampart(b.type) || gap(b, hero) > HERO_REACH * SCALE) continue;
        b.held = this.time + HELD.ticks;
        b.damage = Math.max(0, b.damage - HELD.mends);
      }
    } else if (special === 'soup') {
      for (const unit of [...this.units.values()]) {
        if (unit.post || isOffGround(unit.kind) || !this.hostile(unit.owner, owner) || distance(unit.x - hero.x, unit.z - hero.z) > SOUP.radius * SCALE) continue;
        this.hurt(unit, SOUP.damage, hero);
        if (this.units.has(unit.id) && isSoldier(unit.owner, unit.kind) && !isHero(unit.kind)) this.scare(unit, hero);
      }
    } else if (special === 'horn') {
      for (const unit of this.units.values()) {
        if (this.hostile(unit.owner, owner) && isSoldier(unit.owner, unit.kind) && !isHero(unit.kind) && !unit.post && distance(hero.x - unit.x, hero.z - unit.z) <= HERO_REACH * SCALE) this.scare(unit, hero);
      }
    } else if (special === 'volley') {
      for (const unit of this.units.values()) {
        if (unit.owner !== owner || isBoat(unit.kind) || distance(hero.x - unit.x, hero.z - unit.z) > HERO_REACH * SCALE || !['gun', 'cannon'].includes(this.fighter(owner, unit.kind).weapon)) continue;
        Object.assign(unit, { volley: this.time + VOLLEY.ticks, struck: -Infinity });
      }
    } else if (special === 'fort') {
      for (const unit of this.units.values()) if (unit.owner === owner && unit.kind === 'wagon' && distance(hero.x - unit.x, hero.z - unit.z) <= HERO_REACH * SCALE) unit.chained = this.time + WAGONS.ticks;
    } else {
      for (const unit of this.units.values()) {
        if (unit.owner !== owner || !isSoldier(owner, unit.kind) || distance(hero.x - unit.x, hero.z - unit.z) > HERO_REACH * SCALE) continue;
        if (special === 'schiltron') {
          if (unit.kind === 'pikeman') unit.braced = this.time + SCHILTRON.ticks;
        } else if (special === 'ambush') unit.unseen = this.time + AMBUSH.ticks;
        else if (special === 'gallop') {
          if (this.fighter(owner, unit.kind).mounted) unit.gallop = this.time + GALLOP.ticks;
        } else if (special === 'band') unit.drums = this.time + MEHTER.ticks;
        else if (special === 'charge') unit.gallop = this.time + GALLOP.ticks;
        else if (special === 'low') unit.low = this.time + LOW.ticks;
        else if (special === 'rage') unit.rage = this.time + RAGE.ticks;
        else unit.shield = this.time + BANNER.ticks;
        if (special === 'dismount' && unit.kind === 'cavalry') {
          unit.health = Math.max(1, Math.round((unit.health * this.fighter(owner, 'footknight').health) / this.fighter(owner, 'cavalry').health));
          unit.kind = 'footknight';
        }
      }
    }
    hero.rested = this.time + HERO_REST * TICKS_PER_SECOND;
    this.chronicle.did(owner, 'special');
    this.events.push({ type: 'special', owner, x: hero.x, z: hero.z });
  }

  /** Makes somebody run straight away from there, as far as the way is free. */
  private scare(unit: SimUnit, from: { x: number; z: number }): void {
    this.clear(unit);
    const away = Math.max(1, distance(unit.x - from.x, unit.z - from.z));
    for (const part of [4, 3, 2, 1]) {
      const [x, z] = [unit.x + Math.trunc(((unit.x - from.x) * HORN.far * SCALE * part) / 4 / away), unit.z + Math.trunc(((unit.z - from.z) * HORN.far * SCALE * part) / 4 / away)];
      if (!this.ways(unit).sees(unit.x, unit.z, x, z)) continue;
      unit.route.push({ x, z, fight: false });
      this.goOn(unit);
      break;
    }
    unit.scared = this.time + HORN.ticks;
  }

  /** Does he run from the war horns? */
  isScared(unit: SimUnit): boolean {
    return (unit.scared ?? 0) > this.time;
  }

  /** Does he wait for the word to shoot? */
  isLoaded(unit: SimUnit): boolean {
    return (unit.volley ?? 0) > this.time;
  }

  /** So much further the Vasa heels with a broadside, right now. */
  private get jerk(): number {
    return this.pours ? HEEL.gust : HEEL.shot;
  }

  /** Every broadside pushes her over, and slowly she gets up again. */
  private balance(): void {
    for (const ship of this.units.values()) {
      if (ship.kind !== 'vasa') continue;
      if (ship.struck === this.time) ship.heel = (ship.heel ?? 0) + this.jerk;
      else if (ship.heel) ship.heel = Math.max(0, ship.heel - HEEL.back);
      if ((ship.heel ?? 0) < HEEL.over) continue;
      this.chronicle.fall(ship.owner, undefined, ship.kind);
      this.events.push({ type: 'capsized', owner: ship.owner, unit: ship.id, x: ship.x, z: ship.z });
      this.die(ship);
    }
  }

  /** Does he lie flat, so that balls and bullets fly over him? */
  lies(unit: SimUnit): boolean {
    return (unit.low ?? 0) > this.time;
  }

  /** On a long way, with nobody on foot to wait for. */
  canters(unit: SimUnit): boolean {
    if ((unit.trot ?? 0) < CANTER.after || !unit.target || unit.state !== 'walk') return false;
    return distance(unit.target[0] - unit.x, unit.target[1] - unit.z) > CANTER.near * SCALE && (unit.foe !== null || !unit.route[0]?.afoot);
  }

  /** Does he storm ahead, ready for the first blow? */
  gallops(unit: SimUnit): boolean {
    return (unit.gallop ?? 0) > this.time;
  }

  /** Is this wagon part of a ring? */
  isChained(unit: SimUnit): boolean {
    return (unit.chained ?? 0) > this.time;
  }

  /** Each wagon of a ring is chained to the two nearest ones, every pair once. */
  chains(): [SimUnit, SimUnit][] {
    const wagons = [...this.units.values()].filter((u) => u.kind === 'wagon' && this.isChained(u));
    const pairs = new Map<string, [SimUnit, SimUnit]>();
    for (const a of wagons) {
      const near = wagons.filter((b) => b !== a && b.owner === a.owner).map((b) => ({ b, away: distance(a.x - b.x, a.z - b.z) })).filter(({ away }) => away <= WAGONS.chain * SCALE);
      for (const { b } of near.sort((p, q) => p.away - q.away || p.b.id - q.b.id).slice(0, 2)) pairs.set(`${Math.min(a.id, b.id)} ${Math.max(a.id, b.id)}`, a.id < b.id ? [a, b] : [b, a]);
    }
    return [...pairs.values()];
  }

  /** The nearer wagon of the chain that is in the way of an enemy. */
  private chainAhead(unit: SimUnit, x: number, z: number): SimUnit | undefined {
    const side = (a: { x: number; z: number }, b: { x: number; z: number }, px: number, pz: number) => Math.sign((b.x - a.x) * (pz - a.z) - (b.z - a.z) * (px - a.x));
    for (const [a, b] of this.linked) {
      if (!this.hostile(a.owner, unit.owner)) continue;
      const from = side(a, b, unit.x, unit.z);
      if (!from || side(a, b, x, z) === from) continue; // who stands on it when it is put up may leave
      if (side(unit, { x, z }, a.x, a.z) === side(unit, { x, z }, b.x, b.z)) continue;
      return distance(a.x - unit.x, a.z - unit.z) <= distance(b.x - unit.x, b.z - unit.z) ? a : b;
    }
    return undefined;
  }

  /** Is he on a chained wagon or on foot right behind one? */
  isCovered(unit: SimUnit): boolean {
    if (unit.owner !== 'hussites') return false;
    if (unit.kind === 'wagon') return this.isChained(unit);
    if (isBoat(unit.kind) || isEngine(unit)) return false;
    for (const u of this.units.values()) if (u.kind === 'wagon' && u.owner === unit.owner && this.isChained(u) && distance(u.x - unit.x, u.z - unit.z) <= WAGONS.near * SCALE) return true;
    return false;
  }

  /** Does a musician of his side play beside him, on the march? */
  marches(unit: SimUnit): boolean {
    return this.players.length > 0 && isSoldier(unit.owner, unit.kind) && !isEngine(unit) && !this.fighter(unit.owner, unit.kind).mounted
      && this.players.some((p) => p.owner === unit.owner && distance(p.x - unit.x, p.z - unit.z) <= MUSIC.reach * SCALE);
  }

  /** Does he march and fight to the music of the band? */
  hearsBand(unit: SimUnit): boolean {
    return (unit.drums ?? 0) > this.time;
  }

  /** Does he stand in the schiltron, spears to all sides? */
  isBraced(unit: SimUnit): boolean {
    return (unit.braced ?? 0) > this.time;
  }

  /** Does he lie in ambush? Then no enemy can see him. */
  isUnseen(unit: SimUnit): boolean {
    return (unit.unseen ?? 0) > this.time || ((unit.kind === 'spy' || unit.kind === 'submarine') && (unit.found ?? 0) <= this.time);
  }

  /** Why Winkelried cannot run there. */
  /** Whom Tell would hit there: the one nearest to that place. */
  appleGoal(hero: SimUnit, x: number, z: number): SimUnit | 'far' | 'nobody' {
    if (distance(x - hero.x, z - hero.z) > APPLE.range * SCALE) return 'far';
    let [best, least] = [null as SimUnit | null, APPLE.near * SCALE];
    for (const unit of this.units.values()) {
      const away = distance(unit.x - x, unit.z - z);
      if (away > least || (best && away === least) || !this.hostile(unit.owner, hero.owner) || isAir(unit.kind) || this.isBelow(unit) || this.isUnseen(unit)) continue;
      [best, least] = [unit, away];
    }
    return best ?? 'nobody';
  }

  lungeTrouble(hero: SimUnit, x: number, z: number): 'far' | 'way' | null {
    if (distance(x - hero.x, z - hero.z) > LUNGE.range * SCALE) return 'far';
    return this.ways(hero).sees(hero.x, hero.z, Math.round(x), Math.round(z)) ? null : 'way';
  }

  /** The same for the pointer: only looking must not change when the ways are worked out, or two browsers could drift apart. */
  lungeHint(hero: SimUnit, x: number, z: number): 'far' | 'way' | null {
    const before = new Set(this.current);
    const trouble = this.lungeTrouble(hero, x, z);
    for (const name of this.current) if (!before.has(name)) this.current.delete(name);
    return trouble;
  }

  /** One tick of his run. Where he meets enemies he falls; with nobody there he just stands there. */
  private charge(hero: SimUnit, [x, z]: [number, number]): void {
    // whatever he was told meanwhile has to wait
    this.clear(hero);
    const foes = (reach: number) => [...this.units.values()].filter((u) => this.hostile(u.owner, hero.owner) && !isEngine(u) && distance(u.x - hero.x, u.z - hero.z) <= reach * SCALE);
    const away = distance(x - hero.x, z - hero.z);
    const arrives = away <= LUNGE.speed;
    if (!foes(LUNGE.touch).length) {
      hero.x = arrives ? x : hero.x + Math.trunc(((x - hero.x) * LUNGE.speed) / away);
      hero.z = arrives ? z : hero.z + Math.trunc(((z - hero.z) * LUNGE.speed) / away);
      hero.state = 'walk';
      if (!arrives) return;
    }
    hero.charge = undefined;
    hero.state = 'idle';
    const victims = foes(LUNGE.radius);
    if (!victims.length) return;
    for (const unit of victims) unit.open = this.time + LUNGE.ticks;
    this.chronicle.did(hero.owner, 'sacrifice');
    this.events.push({ type: 'sacrifice', owner: hero.owner, x: hero.x, z: hero.z });
    this.die(hero);
    this.heroAt[hero.owner] = this.time + LUNGE.wait * TICKS_PER_SECOND;
  }

  /** A blow has more behind it after a run, however often he is sent. */
  private takeRun(unit: SimUnit, x: number, z: number): void {
    if (unit.form?.shape === 'wedge' && distance(x - unit.x, z - unit.z) > FORMS.wedge.run * SCALE) unit.form = { ...unit.form, run: true };
  }

  /** Shield wall and hedge do not run after anybody. */
  private stands(unit: SimUnit): boolean {
    return unit.form?.shape === 'wall' || unit.form?.shape === 'hedge';
  }
  private stays(unit: SimUnit): boolean {
    return unit.hold || this.stands(unit);
  }

  /** Is he in this shape, with enough comrades, or in open order with nobody too close? */
  inForm(unit: SimUnit, shape: Shape): boolean {
    if (unit.form?.shape !== shape) return false;
    const reach = (shape === 'loose' ? FORMS.loose.apart : FORMS[shape].reach) * SCALE;
    let near = 0;
    for (const other of this.units.values()) {
      if (other !== unit && other.owner === unit.owner && (shape === 'loose' || other.form?.shape === shape) && Math.abs(other.x - unit.x) <= reach && distance(other.x - unit.x, other.z - unit.z) <= reach) near++;
    }
    return shape === 'loose' ? near === 0 : near >= FORMS[shape].friends;
  }

  /** What his blow or shot is worth in his shape, in percent. */
  private formAttack(unit: SimUnit, goal: SimUnit | SimBuilding | undefined, breaks: boolean): number {
    if (!unit.form) return 100;
    if (breaks) return FORMS.wedge.first;
    if (unit.form.shape === 'wall') return this.inForm(unit, 'wall') ? FORMS.wall.attack : 100;
    const rides = goal && 'kind' in goal && this.fighter(goal.owner, goal.kind).mounted;
    return rides && this.inForm(unit, 'hedge') ? FORMS.hedge.back : 100;
  }

  /** What a hit from there still does to him in his shape, in percent. */
  private formTakes(unit: SimUnit, missile: Missile | null, from: { x: number; z: number }, attacker: SimUnit | SimBuilding | undefined, breaks = false): number {
    const shape = unit.form?.shape;
    if (!shape || !this.inForm(unit, shape)) return 100;
    const heavy = missile === 'stone' || missile === 'cannon' || missile === 'bolt' || missile === 'grenade' || missile === 'bomb';
    if (shape === 'wedge') return missile && !heavy ? FORMS.wedge.shots : 100;
    if (shape === 'loose') return heavy ? FORMS.loose.stones : missile ? FORMS.loose.shots : FORMS.loose.blows;
    if (shape === 'hedge') {
      if (missile) return heavy ? FORMS.hedge.stones : FORMS.hedge.shots;
      return attacker && 'kind' in attacker && this.fighter(attacker.owner, attacker.kind).mounted ? FORMS.hedge.riders : FORMS.hedge.blows;
    }
    if (heavy) return FORMS.wall.stones;
    const [dx, dz] = [from.x - unit.x, from.z - unit.z];
    const [tx, tz] = unit.form!.toward;
    if (dx * tx + dz * tz < distance(dx, dz) * FORMS.wall.ahead) return FORMS.wall.behind;
    return breaks ? 100 : missile ? FORMS.wall.shots : FORMS.wall.blows;
  }

  /** Do enough others stand with this pikeman? */
  private inSquare(unit: SimUnit): boolean {
    if (!CLOSE_RANKS.includes(unit.kind) && !this.fighter(unit.owner, unit.kind).bayonet) return false;
    let friends = 0;
    for (const other of this.units.values()) {
      if (other !== unit && other.owner === unit.owner && other.kind === unit.kind && distance(other.x - unit.x, other.z - unit.z) <= SQUARE.reach * SCALE) friends++;
    }
    return friends >= SQUARE.friends;
  }

  /** One tick of all hails of arrows. */
  private rain(): void {
    for (const hail of [...this.hails]) {
      const rule = hail.balls ? BARRAGE : HAIL;
      if (this.time > hail.start && (this.time - hail.start) % rule.every === 0) {
        if (hail.balls) {
          for (const b of [...this.buildings.values()]) {
            const away = distance(Math.max(0, Math.abs(b.x - hail.x) - b.halfX), Math.max(0, Math.abs(b.z - hail.z) - b.halfZ));
            if (this.hostile(b.owner, hail.owner) && away <= rule.radius * SCALE) this.hitThing(b.id, BARRAGE.walls, this.units.get(hail.from));
          }
        }
        for (const unit of [...this.units.values()]) {
          if (!this.hostile(unit.owner, hail.owner) || distance(unit.x - hail.x, unit.z - hail.z) > rule.radius * SCALE) continue;
          const blow = Math.max(1, rule.attack - this.fighter(unit.owner, unit.kind).armour[hail.balls ? 'cannon' : 'arrow']);
          const from = this.units.get(hail.from);
          const suffered = Math.max(1, Math.floor((blow * this.formTakes(unit, hail.balls ? 'cannon' : 'arrow', from ?? hail, from) * this.mistTakes(unit, from ?? { x: Infinity, z: 0 })) / 10000));
          this.hurt(unit, this.lies(unit) ? Math.max(1, Math.floor((suffered * LOW.taken) / 100)) : suffered, from);
        }
      }
      if (this.time >= hail.end) this.hails.splice(this.hails.indexOf(hail), 1);
    }
  }

  private die(unit: SimUnit): void {
    this.units.delete(unit.id);
    for (const lost of unit.aboard ?? []) this.die(lost);
    if (!isHero(unit.kind)) return;
    this.heroAt[unit.owner] = this.time + HERO_WAIT * TICKS_PER_SECOND;
    this.events.push({ type: 'fallen', owner: unit.owner, ...(unit.kind !== 'hero' && { kind: unit.kind as 'marshal' }) });
  }

  private strike(unit: SimUnit | SimBuilding, target: number, missile: Missile | null, away: number, usual: number): void {
    unit.struck = this.time;
    const goal = this.units.get(target) ?? this.buildings.get(target);
    const isAbove = goal !== undefined && this.height(unit) - this.height(goal) >= HIGH.from * SCALE;
    const strong = 'kind' in unit && this.isLed(unit, 'damage') ? Math.floor((usual * HERO_DAMAGE) / 100) : usual;
    const helped = 'kind' in unit && (unit.rage ?? 0) > this.time ? Math.floor((strong * RAGE.damage) / 100) : strong;
    const sudden = 'kind' in unit && this.isUnseen(unit) ? Math.floor((helped * AMBUSH.damage) / 100) : helped;
    const stormed = 'kind' in unit && this.gallops(unit) ? Math.floor((sudden * GALLOP.damage) / 100) : sudden;
    if ('kind' in unit) Object.assign(unit, { unseen: 0 }, unit.gallop && { gallop: 0 }, unit.kind === 'submarine' && { found: this.time + SUBMARINE.shown * TICKS_PER_SECOND });
    const loud = 'kind' in unit && this.isLoaded(unit) && (missile === 'gun' || missile === 'cannon');
    const salvo = loud ? Math.floor((stormed * VOLLEY.damage) / 100) : stormed;
    if (loud) (unit as SimUnit).volley = 0;
    const near = 'kind' in unit && this.hugsCoast(unit) ? Math.floor((salvo * GALLEY.harm) / 100) : salvo;
    const level = isAbove ? Math.floor((near * HIGH.damage) / 100) : near;
    const breaks = 'kind' in unit && missile === null && !!unit.form?.run && this.inForm(unit, 'wedge');
    if ('kind' in unit && unit.form?.run) unit.form = { shape: unit.form.shape, toward: unit.form.toward };
    const damage = Math.max(1, Math.floor((level * ('kind' in unit ? this.formAttack(unit, goal, breaks) : 100)) / 100));
    const start = this.time + SWING_TICKS;
    const straight = missile ? Math.ceil((away * TICKS_PER_SECOND) / (MISSILE_SPEED[missile] * SCALE)) : 0;
    // a bomb needs its time to fall
    const flight = 'kind' in unit && isAir(unit.kind) ? Math.max(FALL_TICKS, straight) : straight;
    const area = 'kind' in unit && missile !== null && this.fighter(unit.owner, unit.kind).area;
    const place = area && goal && 'kind' in goal ? { place: { x: goal.x, z: goal.z, r: Math.round(area * SCALE), owner: unit.owner, ...(isAir(goal.kind) ? { high: true as const } : {}) } } : {};
    this.shots.push({ id: this.nextId++, from: unit.id, target, missile, x: unit.x, z: unit.z, start, end: start + flight, damage, ...(breaks ? { breaks } : {}), ...place });
  }

  /** Blows and arrows that arrive in this tick. */
  private land(): void {
    for (let i = 0; i < this.shots.length;) {
      const shot = this.shots[i]!;
      const attacker = this.units.get(shot.from) ?? this.buildings.get(shot.from);
      // who falls while still reaching back does not strike any more
      if (!attacker && this.time <= shot.start) this.shots.splice(i, 1);
      else if (this.time < shot.end) i++;
      else {
        this.shots.splice(i, 1);
        this.hit(shot, attacker);
      }
    }
  }

  private hit({ target, damage: thrown, place, missile, breaks, x, z }: SimShot, attacker: SimUnit | SimBuilding | undefined): void {
    const goal = place ?? this.units.get(target);
    const struck = goal && (missile === 'stone' || missile === 'cannon' || missile === 'bomb') ? this.spanAt(goal) : -1;
    if (struck >= 0) this.strikeSpan(struck, thrown);
    if (goal && this.terrain.ice && (missile === 'stone' || missile === 'cannon' || missile === 'bomb')) this.crack(goal.x, goal.z, ICE.shot);
    if (place) {
      // a stream of bullets follows whom it is meant for, a shell only falls where he was
      const swept = missile === 'gun' && this.units.get(target);
      if (swept) place = { ...place, x: swept.x, z: swept.z };
      for (const unit of [...this.units.values()]) {
        const away = distance(unit.x - place.x, unit.z - place.z);
        if (!this.hostile(unit.owner, place.owner) || away > place.r || isAir(unit.kind) !== (place.high === true)) continue;
        const usual = away <= SCALE / 4 ? thrown : Math.floor((thrown * NEARBY) / 100);
        const blow = Math.max(1, Math.floor((usual * this.formTakes(unit, missile, { x, z }, attacker) * (missile ? this.mistTakes(unit, { x, z }) : 100)) / 10000));
        this.hurt(unit, this.lies(unit) ? Math.max(1, Math.floor((blow * LOW.taken) / 100)) : blow, attacker);
      }
      return;
    }
    const unit = this.units.get(target);
    const damage = unit ? Math.max(1, Math.floor((thrown * this.formTakes(unit, missile, { x, z }, attacker, breaks) * (missile ? this.mistTakes(unit, { x, z }) : 100)) / 10000)) : thrown;
    if (unit?.post && missile && missile !== 'stone') return this.hurt(unit, Math.max(1, Math.floor((damage * COVER) / 100)), attacker);
    if (unit && missile && this.lies(unit)) return this.hurt(unit, Math.max(1, Math.floor((damage * LOW.taken) / 100)), attacker);
    if (unit && missile === null && this.isBraced(unit)) {
      this.hurt(unit, Math.max(1, Math.floor((damage * SCHILTRON.taken) / 100)), attacker);
      if (attacker && 'kind' in attacker && this.units.has(attacker.id)) this.hurt(attacker, Math.max(1, Math.floor((damageOf(this.fighter(unit.owner, unit.kind), this.fighter(attacker.owner, attacker.kind)) * SCHILTRON.back) / 100)), unit);
      return;
    }
    if (unit) return this.hurt(unit, missile === null && !unit.form && this.inSquare(unit) ? Math.max(1, Math.floor((damage * SQUARE.damage) / 100)) : damage, attacker);
    const house = missile === 'bomb' ? this.buildings.get(target) : undefined;
    this.hitThing(target, damage, attacker);
    if (!house || !attacker) return;
    for (const near of [...this.units.values()]) if (this.hostile(near.owner, attacker.owner) && !near.post && gap(house, near) <= BOMB.reach * SCALE) this.hurt(near, Math.max(1, Math.floor((this.fighter(attacker.owner, 'kind' in attacker ? attacker.kind : 'citizen').attack * NEARBY) / 100)), attacker);
    if (house.damage * 100 >= healthOfType(house.owner, house.type) * BOMB.fire) this.kindle(house);
  }

  private hurt(unit: SimUnit, damage: number, attacker: SimUnit | SimBuilding | undefined): void {
    if (unit.charge || this.isBelow(unit)) return; // nobody stops him now, or gets at him
    unit.sore = this.time;
    const wild = (unit.rage ?? 0) > this.time ? Math.floor((damage * RAGE.taken) / 100) : damage;
    const known = attacker && this.isMapped(attacker.owner, unit) ? Math.floor((wild * SURVEY.damage) / 100) : wild;
    const wound = (unit.open ?? 0) > this.time ? Math.floor((known * LUNGE.damage) / 100) : known;
    const left = (unit.shield ?? 0) > this.time ? BANNER.damage : this.isCovered(unit) ? WAGONS.taken : 100;
    unit.health -= left < 100 ? Math.max(1, Math.floor((wound * left) / 100)) : wound;
    if (unit.health <= 0) {
      for (const lost of [unit, ...(unit.aboard ?? [])]) this.chronicle.fall(lost.owner, attacker?.owner, lost.kind);
      this.die(unit);
    } else if (attacker && unit.scout) {
      unit.scout.danger.push([attacker.x, attacker.z]);
      unit.scout.goal = null;
      if (unit.health * 2 < this.fighter(unit.owner, unit.kind).health) this.endScouting(unit, true);
    } else if (attacker && unit.state === 'idle' && unit.foe === null && !isPeaceful(unit.kind) && this.canAttack(unit, attacker)) unit.foe = attacker.id;
  }

  /** Does somebody stand where this side, or an ally, has its map spread out? */
  isMapped(owner: Civ, at: { x: number; z: number }): boolean {
    return this.surveys.some((m) => (m.owner === owner || this.pacts.relation(m.owner, owner) === 'alliance') && distance(m.x - at.x, m.z - at.z) <= SURVEY.radius * SCALE);
  }

  /** How much of the damage still gets through, in percent: Bubenberg looks after walls and towers. */
  private guarded(b: SimBuilding): number {
    if (!isRampart(b.type)) return 100;
    if ((b.held ?? 0) > this.time) return HELD.taken;
    return this.heroes.some((h) => h.owner === b.owner && helpsOf(h.owner, h.kind).includes('walls') && gap(b, h) <= HERO_REACH * SCALE) ? HELD.near : 100;
  }

  private hitThing(target: number, damage: number, attacker: SimUnit | SimBuilding | undefined): void {
    const deer = this.deposits.get(target);
    if (deer?.animal) this.wound(deer, damage, attacker && 'kind' in attacker ? attacker : undefined);
    const building = this.buildings.get(target);
    if (building?.type === 'trench') return this.ignite(building);
    if (!building) return;
    // fire and shots set gunpowder off, a sword only breaks the kegs
    const byHand = attacker && 'kind' in attacker && missileOf(this.fighter(attacker.owner, attacker.kind)) === null;
    if (isExplosive(building.type) && building.done && !byHand) return this.ignite(building);
    const holds = (this.techs[building.owner].includes('masonry') ? GIVES.masonry : 0) + (this.isBlessed(building.owner, 'masonry') ? BLESSINGS.masonry : 0);
    const kept = holds ? Math.max(1, Math.floor((damage * (100 - holds)) / 100)) : damage;
    const guarded = this.guarded(building);
    building.damage += guarded < 100 ? Math.max(1, Math.floor((kept * guarded) / 100)) : kept;
    const torch = byHand && attacker ? (building.type === 'farm' ? FIELD_FIRE : TORCHES[attacker.owner]) : undefined;
    if (torch && building.damage * 100 >= healthOfType(building.owner, building.type) * torch) {
      if (this.wouldBurn(building)) this.chronicle.did(attacker!.owner, 'torched');
      this.kindle(building);
    }
    // the fire does the rest
    if (building.type === 'farm' && building.blaze && byHand) for (const u of [...this.units.values()]) if (u.foe === target) this.breakOff(u);
    if (healthOf(building) > 0) return;
    this.chronicle.raze(building.owner, attacker?.owner, building.type);
    this.remove(building);
    this.events.push({ type: 'destroyed', owner: building.owner, building: building.type, x: building.x, z: building.z });
  }

  /** Set fire to a trench, who rests in it runs out; or to gunpowder, which goes off after `wait` ticks. */
  ignite(b: SimBuilding, wait = CHAIN): void {
    if (isExplosive(b.type) && b.done && (!b.fuse || b.fuse > this.time + wait)) b.fuse = this.time + wait;
    if (b.type !== 'trench' || !isReady(b) || this.pours) return;
    b.burning = this.time + FIRE.seconds * TICKS_PER_SECOND;
    this.makeRoom([b]);
  }

  /** Of every side that has something on the map. */
  standings(): Sample['sides'] {
    const sides: Sample['sides'] = {};
    const of = (civ: Civ) => (sides[civ] ??= [0, 0, 0]);
    const count = (unit: SimUnit) => {
      if (unit.kind === 'citizen') of(unit.owner)[1]++;
      else if (!isPeaceful(unit.kind)) of(unit.owner)[0] += Object.values(TRAINING[unit.owner][unit.kind]?.cost ?? {}).reduce((sum, n) => sum + n, 0);
      unit.aboard?.forEach(count);
    };
    for (const unit of this.units.values()) count(unit);
    for (const b of this.buildings.values()) {
      if (b.done && !['wall', 'postern', 'gate', 'towngate', 'trench', 'farm', 'bridge', 'drawbridge', 'wicket', ...BARRIERS].includes(b.type)) of(b.owner)[2]++;
      b.aboard?.forEach(count);
    }
    return sides;
  }

  private elbow(unit: SimUnit): number {
    if (isAir(unit.kind)) return (unit.kind === 'airship' ? ELBOW.airship : ELBOW.aeroplane) * SCALE;
    return (isEngine(unit) || isAircraft(unit.kind) ? ELBOW.engine : this.fighter(unit.owner, unit.kind).mounted ? ELBOW.mounted : unit.form?.shape === 'wall' ? ELBOW.wall : ELBOW.foot) * SCALE;
  }

  /** Who stands too close to a comrade shuffles aside; who walks or works passes through. */
  private makeElbowRoom(): void {
    const cell = SCALE / 2;
    const cells = new Map<number, { unit: SimUnit; own: number; layer: number }[]>();
    const key = (x: number, z: number) => x * 4096 + z;
    // on the ground and in the air
    const widest: [number, number] = [0, 0];
    const standing = [...this.units.values()].filter((u) => (u.state === 'idle' || u.state === 'attack' || isAir(u.kind)) && !u.post && !u.charge && !u.boards && !isBoat(u.kind) && !this.isDown(u) && !this.isChained(u)).map((unit) => {
      const layer: 0 | 1 = isAir(unit.kind) ? 1 : 0;
      const one = { unit, own: this.elbow(unit), layer };
      const at = key(Math.floor(unit.x / cell), Math.floor(unit.z / cell));
      const there = cells.get(at);
      if (there) there.push(one);
      else cells.set(at, [one]);
      widest[layer] = Math.max(widest[layer], one.own);
      return one;
    });
    for (const { unit, own, layer } of standing) {
      const [cx, cz] = [Math.floor(unit.x / cell), Math.floor(unit.z / cell)];
      const reach = Math.ceil((own + widest[layer]) / cell);
      let [px, pz] = [0, 0];
      for (let i = -reach; i <= reach; i++) for (let k = -reach; k <= reach; k++) for (const other of cells.get(key(cx + i, cz + k)) ?? []) {
        const wanted = own + other.own;
        const dx = unit.x - other.unit.x;
        const dz = unit.z - other.unit.z;
        if (other.unit === unit || Math.abs(dx) >= wanted || Math.abs(dz) >= wanted || layer !== other.layer) continue;
        const away = distance(dx, dz);
        if (away >= wanted - ELBOW.step || (!layer && this.hostile(other.unit.owner, unit.owner))) continue;
        const [ax, az] = away ? [dx / away, dz / away] : AROUND[(unit.id * 5) % AROUND.length]!.map((v) => v / 1000);
        px += ax! * (1 - away / wanted);
        pz += az! * (1 - away / wanted);
      }
      const push = Math.max(Math.abs(px), Math.abs(pz));
      if (push < 0.02) continue;
      const step = Math.min(1, push * 4) * ELBOW.step * (layer ? 4 : 1);
      const foe = unit.foe === null ? undefined : this.units.get(unit.foe) ?? this.buildings.get(unit.foe);
      const range = foe ? this.range(this.fighter(unit.owner, unit.kind), unit, foe) - ELBOW.step : 0;
      // straight away from them, or else along the wall
      for (const [mx, mz] of [[px, pz], [px, 0], [0, pz]] as const) {
        const [x, z] = [unit.x + Math.trunc((mx / push) * step), unit.z + Math.trunc((mz / push) * step)];
        if (x === unit.x && z === unit.z) continue;
        if (foe && ('halfX' in foe ? gap(foe, { x, z }) : distance(foe.x - x, foe.z - z)) > range) continue;
        if (!this.ways(unit).sees(unit.x, unit.z, x, z)) continue;
        [unit.x, unit.z] = [x, z];
        break;
      }
    }
  }

  /** Which way a ship lies: as it sails, and in a fight towards the enemy, or with its side to him where the guns are. */
  private bowOf(ship: SimUnit): [number, number] {
    const foe = ship.state === 'attack' && ship.foe !== null ? this.units.get(ship.foe) ?? this.buildings.get(ship.foe) : undefined;
    const [dx, dz] = foe ? [foe.x - ship.x, foe.z - ship.z] : ship.target ? [ship.x - ship.lastX, ship.z - ship.lastZ] : [0, 0];
    const far = Math.sqrt(dx * dx + dz * dz);
    if (far < 100) return ship.bow ?? [ship.x > 0 ? -1 : 1, 0];
    const [fx, fz] = [dx / far, dz / far];
    if (!foe || !BROADSIDES.includes(ship.kind)) return [fx, fz];
    // the side that takes less turning
    const [bx, bz] = ship.bow ?? [1, 0];
    return bz * fx - bx * fz >= 0 ? [-fz, fx] : [fz, -fx];
  }

  /** Ships keep off each other: who sails steers around the others to starboard, who lies there drifts aside. */
  private keepBerths(): void {
    const ships = [...this.units.values()].filter((u) => isBoat(u.kind));
    if (ships.length < 2) { for (const ship of ships) ship.bow = this.bowOf(ship); return; }
    for (const ship of ships) {
      // turns slowly, like the ship itself
      const [now, goal] = [ship.bow ?? this.bowOf(ship), this.bowOf(ship)];
      const [x, z] = [now[0] * 5 + goal[0], now[1] * 5 + goal[1]];
      const far = Math.sqrt(x * x + z * z);
      ship.bow = far ? [x / far, z / far] : goal;
    }
    // from the middle to the hull in this direction: a ship is an ellipse
    const reach = ({ kind, bow }: SimUnit, ux: number, uz: number) => {
      const [long, wide] = hullOf(kind);
      const [along, across] = [(ux * bow![0] + uz * bow![1]) * long, (ux * bow![1] - uz * bow![0]) * wide];
      return Math.sqrt(along * along + across * across) * SCALE;
    };
    for (const ship of ships) {
      // who fishes, fetches somebody or wants to ram stays on course
      if (ship.kind === 'fireship' || ship.gather !== null || ship.store !== null || ship.jobs.length || ship.landing || ship.state === 'work') continue;
      const sails = !!ship.target;
      // the faster, the sooner it has to turn, and the harder
      const pace = Math.round(((SPEEDS[ship.owner][ship.kind] ?? 0.6) * SCALE) / TICKS_PER_SECOND);
      const early = 2 * SCALE + pace * 15;
      const [bx, bz] = ship.bow!;
      let [px, pz] = [0, 0];
      let [blocked, stops] = [false, false];
      for (const other of ships) {
        if (other === ship || other.kind === 'fireship') continue;
        const [dx, dz] = [ship.x - other.x, ship.z - other.z];
        if (Math.abs(dx) > 9 * SCALE || Math.abs(dz) > 9 * SCALE) continue;
        const away = Math.sqrt(dx * dx + dz * dz);
        const [ux, uz] = away ? [dx / away, dz / away] : AROUND[(ship.id * 5) % AROUND.length]!.map((v) => v / 1000) as [number, number];
        const least = reach(ship, ux, uz) + reach(other, ux, uz) + BERTHS.gap * SCALE;
        const ahead = -(ux * bx + uz * bz);
        if (away < least) {
          const hard = Math.min(1, ((least - away) / SCALE) * 4);
          px += ux * hard;
          pz += uz * hard;
          if (sails && ahead > 0.3) stops = true;
        }
        if (!sails) continue;
        const goal = distance(ship.target![0] - other.x, ship.target![1] - other.z);
        if (goal < least && away < least + SCALE) blocked = true;
        // steers aside in time, to starboard if they meet head on
        if (ahead < 0.3 || away > least + early) continue;
        const [sx, sz] = [-bz, bx];
        const off = ux * sx + uz * sz;
        const side = off < -0.25 ? -1 : 1;
        const hard = Math.min(1, (least + early - away) / SCALE) * 0.9;
        px += sx * side * hard;
        pz += sz * side * hard;
      }
      const push = Math.sqrt(px * px + pz * pz);
      if (push < 0.05) continue;
      // no farther ahead while somebody is in the way
      if (stops && this.ways(ship).sees(ship.lastX, ship.lastZ, ...(ship.path?.[0] ?? [ship.lastX, ship.lastZ]))) [ship.x, ship.z] = [ship.lastX, ship.lastZ];
      const step = Math.min(1, push) * (sails ? Math.max(BERTHS.step, pace * 0.8) : BERTHS.step);
      const foe = ship.state === 'attack' && ship.foe !== null ? this.units.get(ship.foe) ?? this.buildings.get(ship.foe) : undefined;
      const range = foe ? this.range(this.fighter(ship.owner, ship.kind), ship, foe) - ELBOW.step : 0;
      const next = ship.path?.[0];
      for (const [mx, mz] of [[px, pz], [px, 0], [0, pz]] as const) {
        const [x, z] = [ship.x + Math.trunc((mx / push) * step), ship.z + Math.trunc((mz / push) * step)];
        if (x === ship.x && z === ship.z) continue;
        if (foe && ('halfX' in foe ? gap(foe, { x, z }) : distance(foe.x - x, foe.z - z)) > range) continue;
        if (!this.ways(ship).sees(ship.x, ship.z, x, z) || (next && !this.ways(ship).sees(x, z, ...next))) continue;
        [ship.x, ship.z] = [x, z];
        break;
      }
      // its place is taken: here is as good
      if (blocked && ship.target && ship.foe === null && distance(ship.target[0] - ship.x, ship.target[1] - ship.z) < 5 * SCALE) ship.path = [[ship.x, ship.z]];
    }
  }

  /** Would it burn now? Not in the rain, not twice, and no field under the snow. */
  wouldBurn(b: SimBuilding): boolean {
    return b.done && !this.pours && BURNS.includes(b.type) && !b.charred && !(b.type === 'farm' && this.terrain.winter) && this.buildings.has(b.id) && healthOf(b) > 0;
  }

  /** Set fire to a building, if there is something to burn. */
  kindle(b: SimBuilding): void {
    if (!this.wouldBurn(b)) return;
    b.blaze = this.time + this.blazeTicks();
    b.charred = true;
    b.lit = this.time;
    this.events.push({ type: 'aflame', owner: b.owner, building: b.id });
  }

  private blazeTicks(): number {
    return Math.floor((BLAZE.seconds * TICKS_PER_SECOND * (this.terrain.winter ? BLAZE.snow : 100)) / 100);
  }

  /** One tick of the burning buildings. */
  private blazes(): void {
    for (const b of [...this.buildings.values()]) {
      if (!b.blaze) continue;
      if (this.pours) b.blaze -= RAIN.douse - 1;
      const age = this.time - b.lit!;
      if (this.time >= b.blaze) {
        b.blaze = undefined;
        continue;
      }
      if (age === BLAZE.spread * TICKS_PER_SECOND) {
        for (const next of this.buildings.values()) {
          if (next === b || Math.abs(next.x - b.x) - next.halfX - b.halfX > BLAZE.gap * SCALE || Math.abs(next.z - b.z) - next.halfZ - b.halfZ > BLAZE.gap * SCALE) continue;
          if (b.type !== 'farm' || next.type === 'farm') this.kindle(next); // corn is gone too fast to light a house
          if (isReady(next)) this.ignite(next);
        }
      }
      if (age % BLAZE.every !== 0) continue;
      this.callHelp(b);
      if (age) this.hitThing(b.id, BLAZE.heat, undefined);
    }
  }

  /** Citizens without work run to put it out. */
  private callHelp(b: SimBuilding): void {
    let there = 0;
    for (const u of this.units.values()) if (u.jobs[0] === b.id) there++;
    if (there >= BLAZE.crew) return;
    const free = [...this.units.values()].filter((u) => u.owner === b.owner && u.kind === 'citizen' && (u.state === 'idle' || (b.type === 'farm' && this.deposits.get(u.gather ?? -1)?.farm === b.id)) && !u.post && !this.isScared(u) && gap(b, u) <= BLAZE.near * SCALE);
    this.assign(free.sort((p, q) => gap(b, p) - gap(b, q) || p.id - q.id).slice(0, BLAZE.crew - there), b, false);
  }

  /** Hurts everybody around, tears down what is near and lights the next one. */
  private explode(b: SimBuilding, what: Explosive): void {
    if (!this.buildings.has(b.id)) return;
    this.remove(b);
    this.blast(b, what, { ship: BLAST[what].man, ...BLAST[what] });
  }

  /** The crew has lit it and jumped: the ship burns, and all around it too. */
  private goUp(unit: SimUnit): void {
    this.die(unit);
    this.blast(unit, 'fireship', FIRESHIP);
  }

  private blast(b: { x: number; z: number }, what: Explosive | 'fireship' | 'seamine', { reach, ship, man, wall }: typeof FIRESHIP): void {
    this.events.push({ type: 'blast', what, x: b.x, z: b.z });
    const struck = this.spanAt(b, Math.round((reach * SCALE) / 2));
    if (struck >= 0) this.strikeSpan(struck, SPAN);
    this.breakRails(b);
    if (this.terrain.ice) this.crack(Math.round(b.x), Math.round(b.z), reach / 2);
    const share = (full: number, away: number) => Math.floor((full * Math.max(0, Math.min(1000, Math.floor((2000 * (reach * SCALE - away)) / (reach * SCALE))))) / 1000);
    for (const unit of [...this.units.values()]) {
      // a ship is hit at its side, not in its middle
      const damage = isAir(unit.kind) ? 0 : isBoat(unit.kind) ? share(ship, Math.max(0, distance(unit.x - b.x, unit.z - b.z) - hullOf(unit.kind)[1] * SCALE)) : share(man, distance(unit.x - b.x, unit.z - b.z));
      if (!damage) continue;
      this.toss(unit, b, share(1000, distance(unit.x - b.x, unit.z - b.z)));
      this.hurt(unit, damage, undefined);
    }
    for (const thing of [...this.buildings.values()]) {
      const damage = share(wall, gap(thing, b));
      if (damage) this.hitThing(thing.id, damage, undefined);
      if (damage) this.kindle(thing);
    }
    for (const deer of [...this.herd]) {
      const damage = share(man, distance(deer.x - b.x, deer.z - b.z));
      if (damage) this.hitThing(deer.id, damage, undefined);
      if (!deer.animal || distance(deer.x - b.x, deer.z - b.z) > FRIGHT) continue;
      delete deer.animal.angry;
      this.flee(deer, b);
    }
  }

  /** Throws somebody away from a blast, `force` in thousandths, as far as the ground is free. */
  private toss(unit: SimUnit, from: { x: number; z: number }, force: number): void {
    if (unit.post || isOffGround(unit.kind) || isEngine(unit)) return;
    const away = distance(unit.x - from.x, unit.z - from.z);
    const [dx, dz] = away ? [unit.x - from.x, unit.z - from.z] : [1, 0];
    const far = (THROW.far * SCALE * force) / 1000 / (this.fighter(unit.owner, unit.kind).mounted ? 2 : 1);
    const { x, z } = unit;
    for (const part of [4, 3, 2, 1]) {
      const [toX, toZ] = [dx, dz].map((d) => Math.trunc((d * far * part) / 4 / Math.max(1, away))) as [number, number];
      if (!this.ways(unit).sees(x, z, x + toX, z + toZ)) continue;
      Object.assign(unit, { x: x + toX, z: z + toZ, lastX: x + toX, lastZ: z + toZ });
      break;
    }
    unit.down = this.time + THROW.ticks;
    this.events.push({ type: 'thrown', unit: unit.id, x, z, toX: unit.x, toZ: unit.z });
    // the way starts somewhere else now
    if (unit.target) this.send(unit, ...unit.target);
  }

  /** Does he lie on the ground after a blast? */
  isDown(unit: SimUnit): boolean {
    return (unit.down ?? 0) > this.time;
  }

  /** One tick of all fires: they spread, burn who is inside, and go out. */
  private burn(): void {
    for (const b of [...this.buildings.values()]) if (b.fuse && this.time >= b.fuse && isExplosive(b.type)) this.explode(b, b.type);
    const lit = [...this.buildings.values()].filter((b) => b.burning);
    for (const b of lit) {
      const age = this.time - (b.burning! - FIRE.seconds * TICKS_PER_SECOND);
      if (age === FIRE.spread) {
        for (const next of this.buildings.values()) if (isReady(next) && Math.abs(next.x - b.x) <= SCALE && Math.abs(next.z - b.z) <= SCALE) this.ignite(next);
        for (const next of this.buildings.values()) if (gap(next, b) <= SCALE) this.kindle(next);
      }
      if (age > 0 && age % FIRE.every === 0) for (const unit of [...this.units.values()]) if (isInside(b, unit) && !isAir(unit.kind)) this.hurt(unit, FIRE.heat, undefined);
      if (this.time < b.burning!) continue;
      // empty now: citizens can fill it again
      Object.assign(b, { burning: undefined, done: false, work: 0, damage: 0, used: true });
    }
  }

  /** Seconds until the pitch over this gate is hot again. */
  pitchIn(gate: SimBuilding): number {
    return Math.max(0, Math.ceil(((gate.pitch ?? 0) - this.time) / TICKS_PER_SECOND));
  }

  isMerry(unit: SimUnit): boolean {
    return (unit.merry ?? 0) > this.time;
  }
  /** Seconds until this brewery has enough for another round. */
  brewsFor(house: SimBuilding): number {
    return Math.max(0, Math.ceil(((house.brews ?? 0) - this.time) / TICKS_PER_SECOND));
  }
  private serve(owner: Civ, id: number): void {
    const house = this.buildings.get(id);
    if (house?.owner !== owner || house.type !== 'brewery' || !house.done || house.blaze) return;
    if (this.brewsFor(house)) return this.refuse(owner, 'brewing');
    const guests = [...this.units.values()].filter((u) => u.owner === owner && isSoldier(owner, u.kind) && gap(house, u) <= BREWERY.reach * SCALE);
    if (!guests.length) return this.refuse(owner, 'sober');
    if (!this.canPay(owner, { food: BREWERY.food })) return this.refuse(owner, 'resources');
    this.pay(owner, { food: BREWERY.food });
    const monk = [...this.units.values()].some((u) => u.kind === 'monk' && u.owner === owner && gap(house, u) <= BREWERY.reach * SCALE);
    house.brews = this.time + Math.round((BREWERY.wait * TICKS_PER_SECOND * (100 - (monk ? MONK.brews : 0))) / 100);
    for (const unit of guests) unit.merry = this.time + BREWERY.seconds * TICKS_PER_SECOND;
    this.events.push({ type: 'served', owner, building: id, guests: guests.length });
  }

  private pour(owner: Civ, id: number): void {
    const gate = this.buildings.get(id);
    if (gate?.owner !== owner || gate.type !== 'gate' || !gate.done) return;
    if (![...this.units.values()].some((u) => u.owner === owner && u.post?.wall === id)) return this.refuse(owner, 'pourer');
    if (this.pitchIn(gate)) return this.refuse(owner, 'pitch');
    if (!this.canPay(owner, { wood: PITCH.wood })) return this.refuse(owner, 'resources');
    this.pay(owner, { wood: PITCH.wood });
    gate.pitch = this.time + PITCH.wait * TICKS_PER_SECOND;
    this.chronicle.did(owner, 'poured');
    this.events.push({ type: 'poured', owner, building: id, x: gate.x, z: gate.z });
    for (const unit of [...this.units.values()]) {
      if (unit.post || isOffGround(unit.kind) || !this.hostile(unit.owner, owner) || gap(gate, unit) > PITCH.reach * SCALE) continue;
      this.hurt(unit, isEngine(unit) ? PITCH.engine : PITCH.man, gate);
    }
  }

  private push({ owner, building: id, x, z }: Extract<Command, { type: 'roll' }>): void {
    const ball = this.buildings.get(id);
    if (ball?.owner !== owner || ball.type !== 'fireball' || !ball.done) return;
    if (distance(x - ball.x, z - ball.z) < SCALE / 2) return;
    const roller = this.rollerTo(ball, x, z);
    if (!roller) return this.refuse(owner, 'uphill');
    this.remove(ball);
    this.rollers.push(roller);
  }

  /** A burning ball on its way there; null if that is not downhill. */
  private rollerTo(ball: SimBuilding, x: number, z: number): SimRoller | null {
    const away = distance(x - ball.x, z - ball.z);
    if (!away) return null;
    const [dx, dz] = [Math.trunc(((x - ball.x) * 1000) / away), Math.trunc(((z - ball.z) * 1000) / away)];
    if (this.height({ x: ball.x + dx * 50, z: ball.z + dz * 50 }) >= this.height(ball)) return null;
    return { id: ball.id, x: ball.x, z: ball.z, lastX: ball.x, lastZ: ball.z, dx, dz, speed: ROLL.start, hit: [] };
  }

  /** Where this ball would come to rest, or null if that is not downhill. Changes nothing. */
  rollsTo(ball: SimBuilding, x: number, z: number): { x: number; z: number } | null {
    const r = this.rollerTo(ball, x, z);
    if (!r) return null;
    for (let i = 0; i < 60 * TICKS_PER_SECOND; i++) {
      this.rollOn(r);
      if (r.speed <= 200 || this.isStopped(r, this.met(r).some((b) => b.id !== ball.id && !WALKABLE.includes(b.type)))) break;
    }
    return { x: r.x, z: r.z };
  }

  /** Everything that touches this piece of a trench, and so on. */
  private trenchLine(from: SimBuilding): SimBuilding[] {
    const rest = new Set([...this.buildings.values()].filter((b) => b.type === 'trench' && b.owner === from.owner && b !== from));
    const line = [from];
    for (const b of line) for (const next of rest) if (Math.abs(next.x - b.x) <= SCALE && Math.abs(next.z - b.z) <= SCALE) { line.push(next); rest.delete(next); }
    return line;
  }

  private watchTraps(): void {
    const done = new Set<number>();
    for (const b of [...this.buildings.values()]) {
      if (!b.trip || !b.done || done.has(b.id)) continue;
      if (b.type === 'fireball') { this.lookOut(b, b.trip); continue; }
      if (!isReady(b)) continue;
      const line = b.type === 'trench' ? this.trenchLine(b).filter(isReady) : [b];
      for (const piece of line) done.add(piece.id);
      const caught = (u: SimUnit) => !isAir(u.kind) && u.health > 0 && (b.type === 'powder' ? distance(u.x - b.x, u.z - b.z) <= BLAST.powder.reach * SCALE : line.some((piece) => isInside(piece, u)));
      const inside = [...this.units.values()].filter(caught);
      const foes = inside.filter((u) => this.hostile(u.owner, b.owner) && this.sight[b.owner].sees(u.x, u.z) && !this.isUnseen(u));
      if (foes.length < b.trip || inside.some((u) => !this.hostile(u.owner, b.owner))) continue;
      // a trench catches fire where somebody is, and the flames run on from there
      const at = b.type === 'trench' ? line.find((piece) => isInside(piece, foes[0]!))! : b;
      this.ignite(at);
      if (at.burning || at.fuse) this.events.push({ type: 'tripped', owner: b.owner, what: b.type as Tripped, x: at.x, z: at.z });
    }
  }

  /** A watched ball: off it goes where it hits most of them, if enough are near its way and nobody of its own side is in it. */
  private lookOut(ball: SimBuilding, many: number): void {
    const reach = (TRIP.sight + 15) * SCALE;
    const near = [...this.units.values()].filter((u) => !isAir(u.kind) && u.health > 0 && distance(u.x - ball.x, u.z - ball.z) < reach);
    const foes = near.filter((u) => this.hostile(u.owner, ball.owner) && this.sight[ball.owner].sees(u.x, u.z) && !this.isUnseen(u));
    if (foes.length < many) return;
    const spared = near.filter((u) => !this.hostile(u.owner, ball.owner));
    /** Where somebody will be that many ticks later, if they go on like this. */
    const later = (u: SimUnit, ticks: number) => ({ x: u.x + (u.x - u.lastX) * Math.min(ticks, 60), z: u.z + (u.z - u.lastZ) * Math.min(ticks, 60) });
    const around = [...this.buildings.values()].filter((b) => b !== ball && distance(b.x - ball.x, b.z - ball.z) < reach + 5 * SCALE);
    let best: { roller: SimRoller; hits: number } | undefined;
    const first = foes.map((u) => ({ u, away: distance(u.x - ball.x, u.z - ball.z) })).sort((a, b) => a.away - b.away || a.u.id - b.u.id).slice(0, TRIP.foes);
    for (const { u } of first) for (const ahead of u.x === u.lastX && u.z === u.lastZ ? [0] : [0, TRIP.ahead]) {
      const goal = later(u, ahead);
      const roller = this.rollerTo(ball, goal.x, goal.z);
      if (!roller) continue;
      const way = { ...roller };
      const [hits, close] = [new Set<number>(), new Set<number>()];
      let clear = true;
      for (let tick = 1; clear && tick < 20 * TICKS_PER_SECOND; tick++) {
        this.rollOn(way);
        for (const foe of foes) {
          const at = later(foe, tick), away = distance(at.x - way.x, at.z - way.z);
          if (away < TRIP.near * SCALE) close.add(foe.id);
          if (away < FIRE.reach * SCALE) hits.add(foe.id);
        }
        clear = !spared.some((own) => { const at = later(own, tick); return distance(at.x - way.x, at.z - way.z) < 2 * FIRE.reach * SCALE; });
        if (way.speed <= 200 || this.isStopped(way, around.some((b) => !WALKABLE.includes(b.type) && isInside(b, way, ROLL.wide)))) break;
      }
      if (clear && close.size >= many && hits.size && hits.size > (best?.hits ?? 0)) best = { roller, hits: hits.size };
    }
    if (!best) return;
    this.remove(ball);
    this.rollers.push(best.roller);
    this.events.push({ type: 'tripped', owner: ball.owner, what: 'fireball', x: ball.x, z: ball.z });
  }

  private rollOn(r: SimRoller): void {
    [r.lastX, r.lastZ] = [r.x, r.z];
    r.x += Math.trunc((r.dx * r.speed) / 1000);
    r.z += Math.trunc((r.dz * r.speed) / 1000);
    const [before, now] = [this.height({ x: r.lastX, z: r.lastZ }), this.height(r)];
    r.speed = Math.min(ROLL.most, r.speed + Math.trunc((before - now) / 4) - ROLL.drag);
    if (now > 0 && now <= before) r.speed = Math.max(ROLL.least, r.speed);
  }

  private met(r: SimRoller): SimBuilding[] {
    return [...this.buildings.values()].filter((b) => isInside(b, r, ROLL.wide));
  }

  private isStopped(r: SimRoller, wall: boolean): boolean {
    const edge = this.terrain.halfSize;
    return wall || Math.abs(r.x) > edge || Math.abs(r.z) > edge
      || (this.terrain.ice !== undefined && this.onIce(r.x, r.z)) || this.depth(r.x, r.z) > 0
      || this.terrain.circles.some((c) => distance(c.x - r.x, c.z - r.z) < c.r)
      || [...this.deposits.values()].some((d) => d.source !== 'farm' && d.source !== 'hunt' && distance(d.x - r.x, d.z - r.z) < d.r);
  }

  /** One tick of the burning balls: faster downhill, slower on the level, until something stops them. */
  private roll(): void {
    for (const r of [...this.rollers]) {
      this.rollOn(r);
      for (const unit of [...this.units.values()]) {
        if (r.hit.includes(unit.id) || isAir(unit.kind) || distance(unit.x - r.x, unit.z - r.z) > FIRE.reach * SCALE) continue;
        r.hit.push(unit.id);
        this.hurt(unit, FIRE.ball, undefined);
      }
      const met = this.met(r);
      for (const b of met) if (b.type === 'trench') this.ignite(b);
      for (const b of met) if (b.type === 'farm') this.kindle(b);
      const wall = met.find((b) => !WALKABLE.includes(b.type));
      const blocked = this.isStopped(r, !!wall);
      if (this.terrain.ice !== undefined && this.onIce(r.x, r.z)) this.crack(r.x, r.z, ICE.fire);
      if (wall) this.hitThing(wall.id, FIRE.wall, undefined);
      if (wall) this.kindle(wall);
      if (!blocked && r.speed > 200) continue;
      this.rollers.splice(this.rollers.indexOf(r), 1);
      this.events.push({ type: 'burst', x: r.x, z: r.z });
    }
  }

  /** Follow a living deer and throw spears at it; its meat is gathered like anything else. */
  private hunt(unit: SimUnit, prey: SimDeposit): void {
    const away = distance(prey.x - unit.x, prey.z - unit.z);
    if (away <= HUNT_RANGE * SCALE) {
      Object.assign(unit, { target: null, path: null, state: 'attack' });
      if (this.time - unit.struck >= RELOAD_SECONDS * TICKS_PER_SECOND) this.strike(unit, prey.id, 'arrow', away, this.fighter(unit.owner, unit.kind).attack);
      return;
    }
    if (unit.state === 'walk' && unit.target) {
      const [tx, tz] = unit.target;
      if ((this.time + unit.id) % LOOK_TICKS !== 0 || distance(prey.x - tx, prey.z - tz) <= MOVED) return;
    }
    if (!this.hasAccess(prey, unit)) return this.goGather(unit, prey); // another one, or give up
    this.send(unit, prey.x, prey.z);
  }

  private stalks(unit: SimUnit): boolean {
    return !isPeaceful(unit.kind) && !isBoat(unit.kind) && !this.fighter(unit.owner, unit.kind).only;
  }
  private setOn(unit: SimUnit, beast: SimDeposit): void {
    this.clear(unit);
    unit.prey = beast.id;
  }
  /** A soldier fights the animal with his own weapon, unless there are enemies. */
  private stalk(unit: SimUnit, beast: SimDeposit | undefined): void {
    const rule = this.fighter(unit.owner, unit.kind);
    if (!beast?.animal || beast.animal.leaves !== undefined) return this.clear(unit);
    if ((this.time + unit.id) % LOOK_TICKS === 0) this.lookAround(unit, rule);
    if (unit.foe !== null) {
      unit.prey = undefined;
      return;
    }
    const away = distance(beast.x - unit.x, beast.z - unit.z);
    if (away <= Math.max(rule.range * SCALE, SNOUT * 1.3)) {
      Object.assign(unit, { target: null, path: null, state: 'attack' });
      if (this.time - unit.struck >= this.reload(unit, rule)) this.strike(unit, beast.id, missileOf(rule), away, rule.attack);
      return;
    }
    if (unit.state === 'walk' && unit.target) {
      const [tx, tz] = unit.target;
      if ((this.time + unit.id) % LOOK_TICKS !== 0 || distance(beast.x - tx, beast.z - tz) <= MOVED) return;
    }
    if (!this.hasAccess(beast, unit)) return this.clear(unit);
    this.send(unit, beast.x, beast.z);
  }
  /** It has bitten somebody: his comrades around do not just look on, and neither does he. */
  private defend(victim: SimUnit, beast: SimDeposit): void {
    for (const u of this.units.values()) {
      if (u.owner !== victim.owner || u.state !== 'idle' || u.foe !== null || u.prey !== undefined || u.post || u.hold || u.scout || u.boards || !this.stalks(u)) continue;
      if (distance(u.x - beast.x, u.z - beast.z) <= COMRADES * SCALE) this.setOn(u, beast);
    }
  }

  private wound(deer: SimDeposit, damage: number, hunter: SimUnit | undefined): void {
    const animal = deer.animal!;
    if (animal.leaves !== undefined || this.spared) return;
    animal.health -= damage;
    const { flees, bite } = speciesOf(deer.key);
    if (hunter && bite && this.units.get(animal.angry ?? -1) === undefined) Object.assign(animal, { angry: hunter.id, target: null });
    if (hunter && flees) {
      for (const d of this.herd) {
        if (d.animal && speciesOf(d.key).flees && distance(d.x - deer.x, d.z - deer.z) < HERD) this.flee(d, hunter);
      }
    }
    if (animal.health > 0) return;
    if (isWolf(deer.key)) {
      // it is not killed, it has had enough
      Object.assign(animal, { health: 1, leaves: this.time + WOLVES.leaves, target: null });
      delete animal.angry;
      return this.flee(deer, hunter ?? { x: animal.home[0], z: animal.home[1] });
    }
    deer.animal = null;
    this.herd.delete(deer);
    [deer.lastX, deer.lastZ] = [deer.x, deer.z];
    for (const unit of this.units.values()) if (unit.gather === deer.id && unit.store === null) this.goGather(unit, deer);
  }

  private spare(on: boolean): void {
    this.spared = on;
    if (!on) return;
    this.letLoose(false);
    for (const unit of this.units.values()) if (unit.prey !== undefined || (unit.store === null && this.deposits.get(unit.gather ?? -1)?.source === 'hunt')) this.clear(unit);
    for (const d of [...this.deposits.values()]) if (d.source === 'hunt') {
      if (d.animal) delete d.animal.angry;
      else this.deposits.delete(d.id);
    }
  }

  /** Away from the hunter or a blast, or a little to the side when something is in the way. */
  private flee(deer: SimDeposit, hunter: { x: number; z: number }): void {
    const [dx, dz] = [deer.x - hunter.x, deer.z - hunter.z];
    const away = Math.max(1, distance(dx, dz));
    const [x, z] = [Math.trunc((dx * FLIGHT) / away), Math.trunc((dz * FLIGHT) / away)];
    for (const [a, b] of [[x, z], [z, -x], [-z, x]] as const) {
      if (this.leadDeer(deer, deer.x + a, deer.z + b, true)) {
        deer.animal!.home = deer.animal!.target!;
        return;
      }
    }
  }

  private leadDeer(deer: SimDeposit, x: number, z: number, fleeing: boolean): boolean {
    const edge = this.terrain.halfSize - SCALE;
    // wolves slip through between the trees
    if (Math.abs(x) > edge || Math.abs(z) > edge || !(isWolf(deer.key) ? this.canProwl(x, z) : this.landWays('england').sees(deer.x, deer.z, x, z))) return false;
    Object.assign(deer.animal!, { target: [x, z], fleeing });
    return true;
  }

  /** After the one who hurt it, unless he is gone, far from its home or out of reach. */
  private charges(beast: SimDeposit, { bite, run }: Species): boolean {
    const animal = beast.animal!;
    const enemy = this.units.get(animal.angry!);
    if (!enemy || !bite || distance(enemy.x - animal.home[0], enemy.z - animal.home[1]) > bite.far * SCALE || (animal.rests ?? 0) > this.time || (!isWolf(beast.key) && !this.landWays('england').sees(beast.x, beast.z, enemy.x, enemy.z))) {
      delete animal.angry;
      if (!this.leadDeer(beast, ...animal.home, true)) animal.home = [beast.x, beast.z];
      return false;
    }
    const [dx, dz] = [enemy.x - beast.x, enemy.z - beast.z];
    const away = distance(dx, dz);
    const pace = Math.round((run * SCALE) / TICKS_PER_SECOND);
    if (isWolf(beast.key)) {
      // they come from three sides
      const [i, k] = [[0, 90], [78, -45], [-78, -45]][beast.id % 3]!;
      const [gx, gz] = [dx + Math.trunc((i! * SNOUT) / 100), dz + Math.trunc((k! * SNOUT) / 100)];
      const far = distance(gx, gz);
      const step = Math.min(far, pace);
      if (far) {
        const [x, z] = [beast.x + Math.trunc((gx * step) / far), beast.z + Math.trunc((gz * step) / far)];
        if (this.canProwl(x, z)) [beast.x, beast.z] = [x, z];
        else if (away > SNOUT * 1.3) animal.rests = this.time + 10 * TICKS_PER_SECOND; // water or a wall: they give up for a while
      }
    } else if (away > SNOUT) {
      const step = Math.min(away - SNOUT, pace);
      beast.x += Math.trunc((dx * step) / away);
      beast.z += Math.trunc((dz * step) / away);
    }
    if (away <= SNOUT * 1.3 && this.time - (animal.bitten ?? -Infinity) >= bite.every) {
      animal.bitten = this.time;
      this.hurt(enemy, bite.damage, undefined);
      this.defend(enemy, beast);
      if (isWolf(beast.key)) this.runHome(enemy);
    }
    return true;
  }

  /** Where the packs live. */
  dens(): { x: number; z: number }[] {
    if (!this.wolves) return [];
    return [...this.herd].filter((d) => isWolf(d.key) && d.animal && d.animal.leaves === undefined).map((d) => ({ x: d.animal!.home[0], z: d.animal!.home[1] }));
  }

  /** One pack for every village, all about as far away; none at all where not everybody would get one. */
  private letLoose(on: boolean): void {
    if (this.spared) on = false; // they would have to be driven away
    if (this.wolves === on) return;
    this.wolves = on;
    if (!on) {
      for (const d of [...this.herd]) if (isWolf(d.key)) { this.deposits.delete(d.id); this.herd.delete(d); }
      return;
    }
    const houses = [...this.buildings.values()];
    // where there is no house yet, the first citizen is what comes next to it
    const homes = ALL_CIVS.flatMap((civ) => houses.find((b) => b.type === 'town_center' && b.owner === civ) ?? [...this.units.values()].find((u) => u.owner === civ && u.kind === 'citizen' && this.founding.includes(civ)) ?? []);
    const trees = [...this.deposits.values()].filter((d) => d.source === 'wood');
    const dens: { x: number; z: number }[] = [];
    const room = Math.round(0.35 * SCALE);
    for (const home of homes) {
      let best: { x: number; z: number } | undefined;
      let least = Infinity;
      for (const tree of trees) {
        const away = distance(tree.x - home.x, tree.z - home.z);
        if (away < WOLVES.least * SCALE || away > WOLVES.most * SCALE) continue;
        // a wood and not a single tree
        const score = Math.abs(away - WOLVES.out * SCALE);
        if (score >= least || trees.filter((t) => distance(t.x - tree.x, t.z - tree.z) < 3 * SCALE).length < 6) continue;
        if (houses.some((b) => distance(b.x - tree.x, b.z - tree.z) < WOLVES.least * SCALE) || dens.some((d) => distance(d.x - tree.x, d.z - tree.z) < 8 * SCALE)) continue;
        const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([i, k]) => ({ x: tree.x + i! * SCALE, z: tree.z + k! * SCALE }))
          .find((p) => this.isBare(p.x, p.z, room, room, false) && trees.every((t) => distance(t.x - p.x, t.z - p.z) > room + SCALE / 5) && this.sameShore(home, p));
        if (spot) [best, least] = [spot, score];
      }
      if (!best) return;
      dens.push(best);
    }
    dens.forEach(({ x, z }, n) => {
      for (let i = 0; i < WOLVES.pack; i++) {
        const at = [x + (i - 1) * Math.round(0.45 * SCALE), z + (i % 2) * Math.round(0.4 * SCALE)] as const;
        const wolf: SimDeposit = {
          id: this.nextId++, key: `wolf:${n}`, resource: 'food', source: 'hunt', x: at[0], z: at[1], r: Math.round(0.3 * SCALE), left: 1, lastX: at[0], lastZ: at[1], farm: null,
          animal: { health: speciesOf('wolf').health, home: [x, z], target: null, fleeing: false },
        };
        this.deposits.set(wolf.id, wolf);
        this.herd.add(wolf);
      }
    });
  }

  private canProwl(x: number, z: number): boolean {
    return this.isBare(x, z, SCALE / 5, SCALE / 5, false);
  }
  /** The whole pack goes for whoever comes too near, unless there are too many with weapons. */
  private prowl(wolf: SimDeposit): void {
    if ((this.time + wolf.id) % LOOK_TICKS !== 0 || (wolf.animal!.rests ?? 0) > this.time) return;
    const [hx, hz] = wolf.animal!.home;
    let prey: SimUnit | undefined;
    let least = WOLVES.near * SCALE;
    for (const u of this.units.values()) {
      const away = distance(u.x - wolf.x, u.z - wolf.z);
      if (away >= least || isOffGround(u.kind) || distance(u.x - hx, u.z - hz) > speciesOf(wolf.key).bite!.far * SCALE) continue;
      [prey, least] = [u, away];
    }
    if (!prey) return;
    const { x, z, owner, id } = prey;
    if ([...this.units.values()].filter((u) => u.owner === owner && !isPeaceful(u.kind) && distance(u.x - x, u.z - z) <= COMRADES * SCALE).length >= WOLVES.fear) return;
    for (const d of this.herd) if (d.key === wolf.key && d.animal?.leaves === undefined) Object.assign(d.animal!, { angry: id, target: null });
    this.events.push({ type: 'wolves', owner, x: wolf.x, z: wolf.z });
  }

  /** Citizens drop everything and run to the next store. */
  private runHome(unit: SimUnit): void {
    if (!isPeaceful(unit.kind) || !this.units.has(unit.id) || (unit.state === 'walk' && unit.gather === null && !unit.jobs.length)) return;
    const stores = [...this.buildings.values()].filter((b) => b.owner === unit.owner && STORES.includes(b.type) && b.done);
    const store = stores.sort((a, b) => distance(a.x - unit.x, a.z - unit.z) - distance(b.x - unit.x, b.z - unit.z) || a.id - b.id)[0];
    if (!store) return;
    const [dx, dz] = [unit.x - store.x, unit.z - store.z];
    const away = Math.max(1, distance(dx, dz));
    this.clear(unit);
    this.send(unit, store.x + Math.trunc((dx * 2.4 * SCALE) / away), store.z + Math.trunc((dz * 2.4 * SCALE) / away));
  }

  private moveAnimals(): void {
    for (const deer of this.herd) {
      const { animal } = deer;
      if (!animal) continue;
      [deer.lastX, deer.lastZ] = [deer.x, deer.z];
      const kind = speciesOf(deer.key);
      if (animal.leaves !== undefined && this.time >= animal.leaves) {
        this.deposits.delete(deer.id);
        this.herd.delete(deer);
        if (![...this.herd].some((d) => d.key === deer.key)) this.events.push({ type: 'wolvesGone', x: deer.x, z: deer.z });
        continue;
      }
      if (isWolf(deer.key) && animal.angry === undefined && animal.leaves === undefined) this.prowl(deer);
      if (animal.angry !== undefined && this.charges(deer, kind)) continue;
      if (!animal.target) {
        if ((this.time + deer.id * 37) % GRAZE_TICKS !== 0) continue;
        // looks random, but is the same in every browser
        const dice = Math.imul(this.time ^ (deer.id * 7919), 2654435761) >>> 8;
        const [i, k] = [dice % 31, Math.floor(dice / 31) % 31];
        this.leadDeer(deer, animal.home[0] + (i - 15) * (SCALE / 10), animal.home[1] + (k - 15) * (SCALE / 10), false);
        continue;
      }
      const step = Math.round(((animal.fleeing ? kind.run : kind.graze) * SCALE) / TICKS_PER_SECOND);
      const [dx, dz] = [animal.target[0] - deer.x, animal.target[1] - deer.z];
      const away = distance(dx, dz);
      if (away > step) {
        deer.x += Math.trunc((dx * step) / away);
        deer.z += Math.trunc((dz * step) / away);
      } else {
        [deer.x, deer.z] = animal.target;
        animal.target = null;
      }
    }
  }

  /** The work place of a finished field. */
  private openField({ id, x, z }: SimBuilding): SimDeposit {
    const deposit: SimDeposit = {
      id: this.nextId++, key: `farm:${id}`, resource: 'food', source: 'farm', x, z, r: Math.round(SCALE * 0.4), left: 1, animal: null, lastX: x, lastZ: z, farm: id,
    };
    this.deposits.set(deposit.id, deposit);
    return deposit;
  }

  /** Who is getting well in this tick. */
  readonly mending = new Set<number>();

  /** The own dock looks after ships that lie near it, the temple after people, unless they are shot at. */
  private mend(): void {
    this.mending.clear();
    const places = [...this.buildings.values()].filter((b) => b.done && (b.type === 'dock' || b.type === 'smithy' || b.type === 'airfield' || b.type === healerOf(b.owner)));
    const { henges } = this;
    const monks = [...this.units.values()].filter((u) => u.kind === 'monk');
    const vans = [...this.units.values()].filter((u) => u.kind === 'ambulance');
    if (!places.length && !this.blessed.size && !henges.length && !monks.length && !vans.length) return;
    for (const unit of this.units.values()) {
      const boat = isBoat(unit.kind);
      const engine = !boat && TRAINING[unit.owner][unit.kind]?.building === 'siege_workshop';
      const flies = isAircraft(unit.kind);
      const { reach, life, wait } = boat ? MEND : engine || flies ? SMITHY : TEMPLE;
      const type = boat ? 'dock' : flies ? 'airfield' : engine ? 'smithy' : healerOf(unit.owner);
      const { health } = this.fighter(unit.owner, unit.kind);
      if (unit.health >= health || this.time - (unit.sore ?? -Infinity) < wait * TICKS_PER_SECOND) continue;
      const near = places.some((b) => b.type === type && b.owner === unit.owner && gap(b, unit) <= reach * SCALE);
      if ((engine || flies) && !near) continue;
      // the hospital of a wonder reaches everybody, but takes longer
      const blessed = !boat && this.isBlessed(unit.owner, 'healing');
      // the stones help everybody
      const between = !boat && henges.some((at) => isInHenge(at, unit));
      const nursed = !near && !boat && monks.some((m) => m.id !== unit.id && m.owner === unit.owner && distance(m.x - unit.x, m.z - unit.z) <= MONK.reach * SCALE);
      const treated = !near && !boat && vans.some((v) => v.id !== unit.id && v.owner === unit.owner && distance(v.x - unit.x, v.z - unit.z) <= AMBULANCE.reach * SCALE);
      if (!near && !blessed && !between && !nursed && !treated) continue;
      unit.health = Math.min(health, unit.health + (near ? (life * (100 + (!boat && !engine && this.techs[unit.owner].includes('medicine') ? GIVES.medicine : 0))) / 100 : Math.max(blessed ? life / 2 : 0, between ? HENGE_LIFE : 0, nursed ? MONK.life : 0, treated ? AMBULANCE.life : 0)) / TICKS_PER_SECOND);
      this.mending.add(unit.id);
    }
  }

  /** Seconds until this monk can win over somebody again. */
  preachesIn(monk: SimUnit): number {
    return Math.max(0, Math.ceil(((monk.rested ?? 0) - this.time) / TICKS_PER_SECOND));
  }
  /** Heroes, monks and druids do not listen, nor do engines and ships, and nobody on a wall. */
  canPreach(monk: SimUnit, man: SimUnit): boolean {
    return monk.kind === 'monk' && man.owner !== monk.owner && !isHero(man.kind) && !isBoat(man.kind) && !isAircraft(man.kind) && man.kind !== 'monk' && man.kind !== 'druid' && !man.post && TRAINING[man.owner][man.kind]?.building !== 'siege_workshop';
  }
  /** Ticks that it takes to win this man over: the worse he is off, the sooner he listens. */
  sermonFor(man: SimUnit): number {
    const { seconds, least } = MONK.preach;
    return Math.round(Math.max(least, (seconds * man.health) / this.fighter(man.owner, man.kind).health) * TICKS_PER_SECOND);
  }
  private preach(monk: SimUnit, sermon: { to: number; done: number }): void {
    const man = this.units.get(sermon.to);
    if (!man || !this.canPreach(monk, man) || !this.hostile(man.owner, monk.owner) || this.isUnseen(man) || this.isScared(monk) || this.isDown(monk)) return void this.clear(monk);
    if (distance(man.x - monk.x, man.z - monk.z) > MONK.preach.reach * SCALE) {
      if ((this.time + monk.id) % LOOK_TICKS !== 0) return;
      if (sermon.done) sermon.done = 0;
      const { x, z } = man;
      if (!this.ways(monk).connected(monk.x, monk.z, x, z) && distance(x - monk.x, z - monk.z) > 2 * MONK.preach.reach * SCALE) return void this.clear(monk);
      monk.route = [{ x, z, fight: false }];
      return this.goOn(monk);
    }
    if (monk.target) Object.assign(monk, { target: null, path: null, route: [], state: 'idle' });
    // every blow makes him lose the thread, so that two against one are too many
    if (this.time - (monk.sore ?? -Infinity) <= 1) sermon.done = Math.max(0, sermon.done - 3);
    else if (++sermon.done >= this.sermonFor(man)) this.winOver(monk, man);
  }
  private winOver(monk: SimUnit, man: SimUnit): void {
    this.clear(monk);
    const { now, limit } = this.population(monk.owner);
    if (now >= limit) return this.refuse(monk.owner, 'population');
    const from = man.owner;
    const share = man.health / this.fighter(from, man.kind).health;
    const { range } = this.fighter(from, man.kind);
    this.clear(man);
    man.owner = monk.owner;
    // no lances for him here: he takes what the others have
    if (!TRAINING[man.owner][man.kind]) man.kind = range > 1.5 ? 'archer' : 'infantry';
    Object.assign(man, { health: Math.max(1, Math.round(share * this.fighter(man.owner, man.kind).health)), form: undefined, merry: undefined, unseen: undefined, lurks: undefined, load: null, hold: false });
    for (const other of this.units.values()) {
      if (other.sermon?.to === man.id && other !== monk) this.clear(other);
      if (other.foe === man.id && !this.hostile(other.owner, man.owner)) this.breakOff(other);
      if (other.ward === man.id) other.ward = undefined;
    }
    monk.rested = this.time + MONK.preach.rest * TICKS_PER_SECOND;
    this.chronicle.did(monk.owner, 'converted');
    this.events.push({ type: 'converted', owner: monk.owner, from, unit: man.id, x: man.x, z: man.z });
  }

  /** What a spy of this side could do here; null: nothing. */
  plotFor(owner: Civ, at: SimBuilding | SimDeposit): Mischief | null {
    if ('source' in at) return at.source === 'wood' && !at.burns && !this.terrain.winter && !this.pours ? 'wood' : null;
    if (!at.done || !this.hostile(owner, at.owner)) return null;
    if (isGate(at.type)) return at.unlocked ? null : 'unlock';
    if (['town_center', 'settlement', 'house', 'keep', 'fort'].includes(at.type)) return 'poison';
    return this.wouldBurn(at) && !at.blaze ? 'burn' : null;
  }

  private spies(): void {
    for (const b of this.buildings.values()) if (b.unlocked && this.time >= b.unlocked) {
      b.unlocked = undefined;
      this.current.clear();
    }
    const { guards, found, poison } = SPY;
    for (const u of this.units.values()) {
      if (u.sick) {
        const least = (this.fighter(u.owner, u.kind).health * poison.least) / 100;
        if (this.time >= u.sick) u.sick = undefined;
        else if (u.health > least) u.health = Math.max(least, u.health - poison.life / TICKS_PER_SECOND);
      }
      if (u.kind !== 'spy') continue;
      if (this.time % LOOK_TICKS === 0 && this.isUnseen(u)) {
        const guard = [...this.units.values()].find((o) => !isPeaceful(o.kind) && this.hostile(o.owner, u.owner) && distance(o.x - u.x, o.z - u.z) <= guards * SCALE)
          ?? [...this.buildings.values()].find((b) => b.done && (b.type === 'tower' || isFortress(b.type)) && this.hostile(b.owner, u.owner) && gap(b, u) <= guards * SCALE);
        if (guard) {
          u.found = this.time + found * TICKS_PER_SECOND;
          this.events.push({ type: 'exposed', owner: u.owner, by: guard.owner, x: u.x, z: u.z });
        }
      }
      if (u.plot) this.plotOn(u, u.plot);
      if (u.creep) this.creepOn(u, u.creep);
    }
  }

  /** The barrel gives way, and the ball stays where it is. */
  private burst(gun: SimUnit): void {
    gun.struck = this.time;
    gun.split = BURST.seconds * TICKS_PER_SECOND;
    for (const unit of this.units.values()) {
      const away = distance(unit.x - gun.x, unit.z - gun.z);
      if (away > BURST.near * SCALE || isOffGround(unit.kind) || this.isBelow(unit)) continue;
      const lost = Math.floor((this.fighter(unit.owner, unit.kind).health * (unit === gun ? BURST.harm : BURST.hurt)) / 100);
      unit.health = Math.max(Math.min(1, unit.health), unit.health - lost);
      unit.sore = this.time;
    }
    this.breakOff(gun);
    this.events.push({ type: 'split', owner: gun.owner, unit: gun.id, x: gun.x, z: gun.z });
  }

  /** Is this citizen at work on a burst gun right now? Then that one. */
  fixing(unit: SimUnit): SimUnit | undefined {
    const gun = unit.fixes ? this.units.get(unit.fixes) : undefined;
    return gun?.split && !unit.target && distance(gun.x - unit.x, gun.z - unit.z) <= BURST.reach * SCALE ? gun : undefined;
  }

  /** To the burst gun, and then every pair of hands helps. */
  private fixUp(unit: SimUnit): void {
    const gun = this.units.get(unit.fixes!);
    if (!gun?.split || gun.owner !== unit.owner || this.isScared(unit) || this.isDown(unit)) return this.clear(unit);
    if (distance(gun.x - unit.x, gun.z - unit.z) > BURST.reach * SCALE) {
      if ((this.time + unit.id) % LOOK_TICKS !== 0 || (unit.target && this.time % (3 * TICKS_PER_SECOND) >= LOOK_TICKS)) return;
      const [x, z] = this.freeSpot(gun.x, gun.z, unit);
      if (!this.ways(unit).connected(unit.x, unit.z, x, z)) {
        this.refuse(unit.owner, 'way');
        return this.clear(unit);
      }
      return this.send(unit, x, z);
    }
    if (unit.target) Object.assign(unit, { target: null, path: null, route: [], state: 'idle' });
    if (--gun.split > 0) return;
    if (!this.canPay(gun.owner, { gold: BURST.gold })) {
      gun.split = 1;
      this.refuse(gun.owner, 'resources');
      return this.clear(unit);
    }
    this.pay(gun.owner, { gold: BURST.gold });
    gun.split = undefined;
    for (const other of this.units.values()) if (other.fixes === gun.id) this.clear(other);
    this.events.push({ type: 'fixed', owner: gun.owner, unit: gun.id, x: gun.x, z: gun.z });
  }

  isBelow(unit: SimUnit): boolean {
    return unit.creep?.until !== undefined;
  }

  /** Where one comes up behind the wall when the tunnel is ready; null: not yet, or there is no room. */
  private wayOut({ x, z, dig }: SimBuilding): [number, number] | null {
    if (!dig || dig.lit || dig.meets || dig.gone < dig.long || !dig.long) return null;
    for (let on = 2; on <= 20; on++) {
      const [px, pz] = [dig.x + Math.trunc(((dig.x - x) * on * SCALE) / (4 * dig.long)), dig.z + Math.trunc(((dig.z - z) * on * SCALE) / (4 * dig.long))];
      if (this.isBare(px, pz, SCALE / 5, SCALE / 5, false) && ![...this.deposits.values()].some((d) => !d.animal && distance(d.x - px, d.z - pz) < d.r + SCALE / 5)) return [px, pz];
    }
    return null;
  }

  /** To the nearer end of the tunnel, and out at the other one. */
  private creepOn(spy: SimUnit, creep: { at: number; until?: number }): void {
    const sap = this.buildings.get(creep.at);
    const out = sap && this.wayOut(sap);
    if (!out || this.isDown(spy)) return this.clear(spy);
    const inside = distance(out[0] - spy.x, out[1] - spy.z);
    const near = gap(sap, spy);
    if (creep.until === undefined) {
      if (Math.min(inside, near) > 0.6 * SCALE) {
        if ((this.time + spy.id) % LOOK_TICKS !== 0 || (spy.target && this.time % (3 * TICKS_PER_SECOND) >= LOOK_TICKS)) return;
        const ends = [{ away: near, at: this.nearest(this.outside(sap), spy, []) }, { away: inside, at: out }].sort((a, b) => a.away - b.away);
        const end = ends.find(({ at }) => this.ways(spy).connected(spy.x, spy.z, at[0], at[1]));
        if (!end) {
          this.refuse(spy.owner, 'way');
          return this.clear(spy);
        }
        spy.route = [{ x: end.at[0], z: end.at[1], fight: false }];
        return this.goOn(spy);
      }
      Object.assign(spy, { target: null, path: null, route: [], state: 'idle' });
      creep.until = this.time + Math.ceil((sap.dig!.long * TICKS_PER_SECOND) / (SPY.creep * SCALE));
    }
    if (this.time < creep.until) return;
    const [x, z] = near <= inside ? out : this.nearest(this.outside(sap), spy, []);
    this.clear(spy);
    Object.assign(spy, { x, z, lastX: x, lastZ: z });
  }

  private plotOn(spy: SimUnit, plot: { at: number; done: number }): void {
    const target = this.buildings.get(plot.at) ?? this.deposits.get(plot.at);
    const deed = target && this.plotFor(spy.owner, target);
    if (!target || !deed || this.isScared(spy) || this.isDown(spy)) return void this.clear(spy);
    const away = 'halfX' in target ? gap(target, spy) : distance(target.x - spy.x, target.z - spy.z) - target.r;
    if (away > 0.7 * SCALE) {
      plot.done = 0;
      if ((this.time + spy.id) % LOOK_TICKS !== 0 || (spy.target && this.time % (3 * TICKS_PER_SECOND) >= LOOK_TICKS)) return;
      const [x, z] = this.nearest('halfX' in target ? this.outside(target) : this.around(target), spy, []);
      if (!this.ways(spy).connected(spy.x, spy.z, x, z)) {
        this.refuse(spy.owner, 'way');
        return void this.clear(spy);
      }
      spy.route = [{ x, z, fight: false }];
      return this.goOn(spy);
    }
    if (spy.target) Object.assign(spy, { target: null, path: null, route: [], state: 'idle' });
    if (++plot.done >= SPY.seconds * TICKS_PER_SECOND) this.sabotage(spy, target, deed);
  }

  private sabotage(spy: SimUnit, target: SimBuilding | SimDeposit, deed: Mischief): void {
    this.clear(spy);
    spy.rested = this.time + SPY.rest * TICKS_PER_SECOND;
    const { owner } = spy;
    const { x, z } = target;
    if ('source' in target) this.torchTree(target, SPY.wood.far);
    else if (deed === 'burn') this.kindle(target);
    else if (deed === 'unlock') {
      target.unlocked = this.time + SPY.gate * TICKS_PER_SECOND;
      target.raised = undefined;
      this.current.clear();
    } else for (const u of this.units.values()) if (!isBoat(u.kind) && this.hostile(u.owner, owner) && distance(u.x - x, u.z - z) <= SPY.poison.reach * SCALE) u.sick = this.time + SPY.poison.seconds * TICKS_PER_SECOND;
    this.events.push({ type: 'sabotaged', owner, victim: 'source' in target ? null : target.owner, deed, x, z, ...('source' in target ? {} : { building: target.type }) });
  }

  private torchTree(tree: SimDeposit, far: number): void {
    tree.burns = { since: this.time, far };
    this.flames.add(tree);
  }

  /** The fire leaps from crown to crown until it has gone far enough, or the rain comes. */
  private wildfire(): void {
    const { gap: near, leaps, seconds } = SPY.wood;
    for (const tree of [...this.flames]) {
      const { since, far } = tree.burns!;
      if (!this.deposits.has(tree.id) || this.pours) {
        tree.burns = undefined;
        this.flames.delete(tree);
        continue;
      }
      if (far > 0 && this.time - since === leaps * TICKS_PER_SECOND) {
        for (const d of this.deposits.values()) if (d.source === 'wood' && !d.burns && distance(d.x - tree.x, d.z - tree.z) <= near * SCALE) this.torchTree(d, far - 1);
      }
      if (this.time - since < seconds * TICKS_PER_SECOND) continue;
      this.flames.delete(tree);
      this.deposits.delete(tree.id);
      this.current.clear();
      for (const unit of this.units.values()) if (unit.gather === tree.id && unit.store === null) this.goGather(unit, tree);
    }
  }

  /** They heal in every second, and call a fog when their people are shot at. */
  /** Nobody hostile sees that there is a pit. */
  isCoveredPit(b: SimBuilding): boolean {
    return b.type === 'pit' && b.done && !b.spotted;
  }

  /** Light troops who stand still in the woods are not seen. */
  private lurk(): void {
    for (const u of this.units.values()) {
      if (!HIDING.kinds.includes(u.kind)) continue;
      const busy = u.target || u.foe !== null || (u.found ?? 0) > this.time || this.time - Math.max(u.shot ?? -1e9, u.sore ?? -1e9) < HIDING.still * TICKS_PER_SECOND;
      if (busy || !this.amongTrees(u) || [...this.units.values()].some((o) => distance(o.x - u.x, o.z - u.z) < HIDING.close * SCALE && this.hostile(o.owner, u.owner))) { delete u.lurks; continue; }
      u.lurks ??= this.time;
      if (this.time - u.lurks >= HIDING.still * TICKS_PER_SECOND) u.unseen = Math.max(u.unseen ?? 0, this.time + LOOK_TICKS + 1);
    }
  }

  /** Where a tunnel from there would end below this building, or why there is no way. */
  tunnelTo(sap: { x: number; z: number }, goal: SimBuilding): { x: number; z: number; long: number } | 'far' | 'space' | 'flooded' {
    // under the nearest side of a big building, not under its middle
    const inside = (from: number, middle: number, half: number) => Math.min(Math.max(from, middle - half + SCALE / 4), middle + half - SCALE / 4);
    const [x, z] = [inside(sap.x, goal.x, goal.halfX), inside(sap.z, goal.z, goal.halfZ)];
    return this.wayUnder(sap, x, z);
  }

  /** A tunnel from there to that point, or why there is no way. */
  private wayUnder(sap: { x: number; z: number }, x: number, z: number): { x: number; z: number; long: number } | 'far' | 'space' | 'flooded' {
    const long = Math.round(distance(x - sap.x, z - sap.z));
    if (long > SAP.reach * SCALE) return 'far';
    const along = (steps: number) => Array.from({ length: steps + 1 }, (_, i): [number, number] => [sap.x + Math.trunc(((x - sap.x) * i) / (steps || 1)), sap.z + Math.trunc(((z - sap.z) * i) / (steps || 1))]);
    if (along(Math.ceil((2 * long) / SCALE)).some(([px, pz]) => this.depth(px, pz) > 0)) return 'space';
    const moats = [...this.buildings.values()].filter((b) => b.type === 'moat' || b.type === 'drawbridge');
    if (moats.length && along(Math.ceil((4 * long) / SCALE)).some(([px, pz]) => moats.some((b) => Math.abs(b.x - px) <= b.halfX && Math.abs(b.z - pz) <= b.halfZ))) return 'flooded';
    return { x, z, long };
  }

  private digUnder({ owner, building, target }: Extract<Command, { type: 'dig' }>): void {
    const [sap, goal] = [this.buildings.get(building), this.buildings.get(target)];
    if (sap?.owner !== owner || sap.type !== 'sap' || !sap.done || sap.dig?.lit || !goal || !this.hostile(owner, goal.owner)) return;
    const way = this.tunnelTo(sap, goal);
    if (typeof way === 'string') return this.refuse(owner, way);
    sap.dig = { ...way, gone: 0, owner: goal.owner };
    // whoever dug towards the old one finds nothing there
    for (const b of this.buildings.values()) if (b.dig?.meets === sap.id) delete b.dig;
  }

  /** The shortest way to the line that the enemy digs along; there the miners wait for him. */
  private digAgainst({ owner, building }: Extract<Command, { type: 'counter' }>): void {
    const shaft = this.buildings.get(building);
    if (shaft?.owner !== owner || shaft.type !== 'sap' || !shaft.done || shaft.dig?.lit) return;
    const lines = [...this.buildings.values()].filter((b) => b.dig?.by?.includes(owner) && this.hostile(owner, b.owner)).map((enemy) => {
      const { x, z, long } = enemy.dig!;
      const [dx, dz] = [x - enemy.x, z - enemy.z];
      const part = long ? Math.max(0, Math.min(1, ((shaft.x - enemy.x) * dx + (shaft.z - enemy.z) * dz) / (dx * dx + dz * dz))) : 0;
      const [px, pz] = [enemy.x + Math.round(dx * part), enemy.z + Math.round(dz * part)];
      return { enemy, px, pz, away: distance(px - shaft.x, pz - shaft.z) };
    }).sort((a, b) => a.away - b.away || a.enemy.id - b.enemy.id);
    const [line] = lines;
    if (!line) return this.refuse(owner, 'hush');
    const way = this.wayUnder(shaft, line.px, line.pz);
    if (typeof way === 'string') return this.refuse(owner, way);
    shaft.dig = { ...way, gone: 0, owner: line.enemy.owner, meets: line.enemy.id };
  }

  /** Every shaft is an ear in the ground. */
  private listen(): void {
    const digs = [...this.buildings.values()].filter((b) => b.dig && !b.dig.meets && b.dig.gone);
    if (digs.length) for (const shaft of this.buildings.values()) {
      if (shaft.type !== 'sap' || !shaft.done) continue;
      for (const { owner, x, z, dig } of digs) {
        if (!this.hostile(shaft.owner, owner) || dig!.by?.includes(shaft.owner)) continue;
        const part = dig!.gone / (dig!.long || 1);
        const [hx, hz] = [x + Math.round((dig!.x - x) * part), z + Math.round((dig!.z - z) * part)];
        if (distance(hx - shaft.x, hz - shaft.z) > LISTEN.reach * SCALE) continue;
        (dig!.by ??= []).push(shaft.owner);
        this.events.push({ type: 'listened', owner: shaft.owner, x: hx, z: hz, building: shaft.id });
      }
    }
  }

  /** Has the tunnel broken into the one it was dug against? Then that one falls in. */
  private breakInto(shaft: SimBuilding): void {
    const { x, z, long, gone, meets } = shaft.dig!;
    const enemy = this.buildings.get(meets!);
    if (!enemy?.dig) return void delete shaft.dig;
    if (gone < long || enemy.dig.gone < distance(x - enemy.x, z - enemy.z)) return;
    this.remove(enemy);
    delete shaft.dig;
    this.chronicle.did(shaft.owner, 'countered');
    this.events.push({ type: 'countered', owner: shaft.owner, victim: enemy.owner, x, z });
  }

  /** The nearest other castle without a passage that miners can get to from here. */
  passageFrom(castle: SimBuilding): { to: SimBuilding; long: number } | null {
    if (!castle.done || !isFortress(castle.type) || castle.passage) return null;
    const near = [...this.buildings.values()].filter((b) => b.id !== castle.id && b.owner === castle.owner && b.done && isFortress(b.type) && !b.passage)
      .map((to) => ({ to, long: Math.round(distance(to.x - castle.x, to.z - castle.z)) })).filter(({ long }) => long <= PASSAGE.reach * SCALE)
      .sort((a, b) => a.long - b.long || a.to.id - b.to.id);
    // deep enough for a moat, but not for a lake
    return near.find(({ to, long }) => {
      const steps = Math.ceil((2 * long) / SCALE);
      return !Array.from({ length: steps + 1 }, (_, i) => this.depth(castle.x + Math.trunc(((to.x - castle.x) * i) / steps), castle.z + Math.trunc(((to.z - castle.z) * i) / steps))).some((d) => d > 0);
    }) ?? null;
  }

  private digPassage({ owner, building }: { owner: Civ; building: number }): void {
    const castle = this.buildings.get(building);
    if (castle?.owner !== owner || castle.passage) return;
    const way = this.passageFrom(castle);
    if (!way) return this.refuse(owner, 'apart');
    if (!this.canPay(owner, PASSAGE.cost)) return this.refuse(owner, 'resources');
    this.pay(owner, PASSAGE.cost);
    castle.passage = { to: way.to.id, long: way.long, gone: 0 };
    way.to.passage = { to: castle.id, long: way.long, gone: 0 };
  }

  private goThrough({ owner, building }: { owner: Civ; building: number }): void {
    const castle = this.buildings.get(building);
    const { passage } = castle ?? {};
    if (castle?.owner !== owner || !passage || passage.due || !castle.aboard?.length) return;
    if (passage.gone < passage.long) return this.refuse(owner, 'undug');
    passage.due = this.time + Math.ceil((passage.long * TICKS_PER_SECOND) / (PASSAGE.walk * SCALE));
  }

  private passages(): void {
    for (const castle of this.buildings.values()) {
      const { passage } = castle;
      if (!passage) continue;
      const there = this.buildings.get(passage.to);
      if (!there || there.owner !== castle.owner) {
        delete castle.passage;
        continue;
      }
      if (passage.gone < passage.long) {
        passage.gone = Math.min(passage.long, passage.gone + Math.round((PASSAGE.pace * SCALE) / TICKS_PER_SECOND));
        if (passage.gone === passage.long && castle.id < there.id) this.events.push({ type: 'passage', owner: castle.owner, came: 0, x: castle.x, z: castle.z });
      }
      if (!passage.due || this.time < passage.due) continue;
      delete passage.due;
      const came = (castle.aboard ?? []).splice(0, Math.max(0, roomOf(there.type) - (there.aboard?.length ?? 0)));
      if (!came.length) {
        if (castle.aboard?.length) this.refuse(castle.owner, 'full');
        continue;
      }
      for (const unit of came) Object.assign(unit, { x: there.x, z: there.z, lastX: there.x, lastZ: there.z });
      (there.aboard ??= []).push(...came);
      this.chronicle.did(castle.owner, 'passage');
      this.events.push({ type: 'passage', owner: castle.owner, came: came.length, x: there.x, z: there.z });
    }
  }

  /** The miners go on, and what is lit falls in. */
  private mine(): void {
    if (this.time % LOOK_TICKS === 0) this.listen();
    for (const sap of [...this.buildings.values()]) {
      const { dig } = sap;
      if (!dig || !sap.done) continue;
      dig.gone = Math.min(dig.long, dig.gone + Math.round((SAP.pace * SCALE) / TICKS_PER_SECOND));
      if (dig.meets) {
        this.breakInto(sap);
        continue;
      }
      if (!dig.heard && dig.long - dig.gone < SAP.hear * SCALE) {
        dig.heard = true;
        // a shaft has told of it already
        if (!dig.by?.includes(dig.owner)) {
          (dig.by ??= []).push(dig.owner);
          this.events.push({ type: 'heard', owner: dig.owner, x: dig.x, z: dig.z });
        }
      }
      if (!dig.lit || this.time < dig.lit) continue;
      if ([...this.buildings.values()].some((b) => this.hostile(sap.owner, b.owner) && gap(b, dig) < SAP.burn.reach * SCALE)) this.chronicle.did(sap.owner, 'undermined');
      this.remove(sap);
      if (this.age[sap.owner] > 1) this.blast(dig, 'powder', SAP.powder);
      else this.caveIn(dig, sap.owner);
    }
  }

  /** The props are burnt through: the ground gives way. */
  private caveIn({ x, z }: { x: number; z: number }, owner: Civ): void {
    this.events.push({ type: 'cavein', owner, x, z });
    const { reach, man, wall } = SAP.burn;
    const share = (full: number, away: number) => Math.floor((full * Math.max(0, Math.min(1000, Math.floor((2000 * (reach * SCALE - away)) / (reach * SCALE))))) / 1000);
    for (const unit of [...this.units.values()]) { const damage = share(man, distance(unit.x - x, unit.z - z)); if (damage) this.hurt(unit, damage, undefined); }
    for (const thing of [...this.buildings.values()]) { const damage = share(wall, gap(thing, { x, z })); if (damage) this.hitThing(thing.id, damage, undefined); }
  }

  private amongTrees(u: SimUnit): boolean {
    // reeds are higher than a man
    if (this.softAt(u.x, u.z) === 'mire' && !this.terrain.winter) return true;
    let trees = 0;
    for (const d of this.deposits.values()) if (d.source === 'wood' && distance(d.x - u.x, d.z - u.z) < HIDING.near * SCALE && ++trees >= HIDING.trees) return true;
    return false;
  }

  /** Who steps on a covered pit falls onto the spikes. */
  private trap(): void {
    for (const pit of this.buildings.values()) {
      if (!this.isCoveredPit(pit)) continue;
      const victim = [...this.units.values()].find((u) => this.hostile(u.owner, pit.owner) && !isOffGround(u.kind) && !u.post && isInside(pit, u));
      if (!victim) continue;
      Object.assign(pit, { done: false, work: 0, damage: 0, used: true, spotted: undefined });
      this.events.push({ type: 'trapped', owner: pit.owner, victim: victim.owner, x: pit.x, z: pit.z });
      this.hurt(victim, this.fighter(victim.owner, victim.kind).mounted ? PIT.rider : PIT.foot, pit);
    }
  }

  /** May this side see the mine on its map? Who laid it, friends, and whoever found it. */
  knowsMine(side: Civ, mine: SimMine): boolean {
    return mine.owner === side || mine.known.includes(side) || this.pacts.relation(mine.owner, side) === 'alliance';
  }

  /** Minelayers find and clear those of the enemy; any other hostile ship that touches one goes up with it. */
  private minefields(): void {
    const ships = [...this.units.values()].filter((u) => isBoat(u.kind));
    if (ships.length) for (const mine of [...this.mines]) {
      const near = (far: number, layers: boolean) => ships.find((u) => u.health > 0 && (u.kind === 'minelayer') === layers && this.hostile(u.owner, mine.owner) && distance(u.x - mine.x, u.z - mine.z) <= far * SCALE);
      const gone = () => this.mines.splice(this.mines.indexOf(mine), 1);
      const { x, z } = mine;
      for (const u of ships) if (u.kind === 'minelayer' && !mine.known.includes(u.owner) && this.hostile(u.owner, mine.owner) && distance(u.x - x, u.z - z) <= MINE.finds * SCALE) mine.known.push(u.owner);
      const sweeper = near(MINE.clears, true);
      if (sweeper) {
        gone();
        this.events.push({ type: 'swept', owner: sweeper.owner, x, z });
      } else if (near(MINE.touch, false)) {
        gone();
        this.blast(mine, 'seamine', MINE);
      }
    }
  }

  /** All finished barbed wire and caltrops, looked up once in every tick. */
  private wires: SimBuilding[] = [];
  /** Riders among hostile stakes. */
  private prick(): void {
    const riders = [...this.units.values()].filter((u) => this.fighter(u.owner, u.kind).mounted);
    if (riders.length) for (const row of [...this.buildings.values()].filter((b) => b.type === 'stakes' && b.done)) {
      for (const rider of riders) {
        if (rider.health <= 0 || isAir(rider.kind) || !this.hostile(rider.owner, row.owner) || !isInside(row, rider)) continue;
        this.hurt(rider, STAKES.hurt, row);
        this.hitThing(row.id, STAKES.wear, rider);
        if (!this.buildings.has(row.id)) break;
      }
    }
  }

  /** Everybody hostile in barbed wire or among caltrops. */
  private scratch(): void {
    for (const row of this.wires) {
      for (const unit of [...this.units.values()]) {
        if (!this.buildings.has(row.id)) break;
        const car = unit.kind === 'armoured_car';
        if (car && row.type === 'caltrops') continue;
        // a car is broad: between two pieces it takes both along
        if (unit.health <= 0 || isOffGround(unit.kind) || !this.hostile(unit.owner, row.owner) || !(car ? gap(row, unit) <= WIRE.wide * SCALE : isInside(row, unit))) continue;
        if (car) this.hitThing(row.id, healthOf(row), unit);
        else if (!isEngine(unit)) {
          const how = this.fighter(unit.owner, unit.kind).mounted ? 'mounted' : 'foot';
          this.hurt(unit, (row.type === 'wire' ? WIRE : CALTROPS).hurt[how], row);
          this.hitThing(row.id, row.type === 'wire' ? WIRE.wear : CALTROPS.wear[how], unit);
        }
      }
    }
  }

  /** What holds somebody up; wire more than caltrops. */
  private snags(unit: SimUnit): SimBuilding | undefined {
    if (unit.kind === 'armoured_car' || isOffGround(unit.kind)) return undefined;
    const under = this.wires.filter((b) => isInside(b, unit) && this.hostile(unit.owner, b.owner));
    return under.find((b) => b.type === 'wire') ?? under[0];
  }

  private amongStakes(unit: SimUnit): boolean {
    for (const b of this.buildings.values()) if (b.type === 'stakes' && b.done && isInside(b, unit) && this.hostile(unit.owner, b.owner)) return true;
    return false;
  }

  private sniff(): void {
    const scouts = [...this.units.values()].filter((u) => u.kind === 'scout');
    if (scouts.length) for (const pit of this.buildings.values()) {
      const scout = this.isCoveredPit(pit) ? scouts.find((s) => this.hostile(s.owner, pit.owner) && distance(pit.x - s.x, pit.z - s.z) <= NOSE * SCALE) : undefined;
      if (!scout) continue;
      pit.spotted = true;
      this.events.push({ type: 'scented', owner: scout.owner, x: pit.x, z: pit.z, pit: true });
    }
    const hidden = [...this.units.values()].filter((u) => u.kind !== 'submarine' && this.isUnseen(u));
    if (!hidden.length) return;
    for (const scout of this.units.values()) {
      if (scout.kind !== 'scout') continue;
      const found = hidden.filter((u) => this.isUnseen(u) && this.hostile(scout.owner, u.owner) && distance(u.x - scout.x, u.z - scout.z) <= NOSE * SCALE);
      for (const unit of found) Object.assign(unit, { unseen: 0, found: this.time + SCENT * TICKS_PER_SECOND });
      if (found[0]) this.events.push({ type: 'scented', owner: scout.owner, x: found[0].x, z: found[0].z });
    }
  }

  /** Who comes close to a submarine finds it. */
  private periscopes(): void {
    const boats = [...this.units.values()].filter((u) => u.kind === 'submarine');
    if (boats.length) for (const other of this.units.values()) {
      const hunts = SUBMARINE.hunters.includes(other.kind);
      if (!hunts && (!isBoat(other.kind) || other.kind === 'submarine')) continue;
      for (const boat of boats) if (this.hostile(other.owner, boat.owner) && distance(boat.x - other.x, boat.z - other.z) <= (hunts ? SUBMARINE.hunted : SUBMARINE.near) * SCALE) boat.found = Math.max(boat.found ?? 0, this.time + SUBMARINE.shown * TICKS_PER_SECOND);
    }
  }

  private druids(): void {
    for (let i = this.surveys.length - 1; i >= 0; i--) if (this.time >= this.surveys[i]!.end) this.surveys.splice(i, 1);
    for (let i = this.mists.length - 1; i >= 0; i--) if (this.time >= this.mists[i]!.end) this.mists.splice(i, 1);
    const druids = [...this.units.values()].filter((u) => u.kind === 'druid');
    if (!druids.length) return;
    const { reach, life, fog } = DRUID;
    for (const unit of this.units.values()) {
      if (isOffGround(unit.kind) || TRAINING[unit.owner][unit.kind]?.building === 'siege_workshop') continue;
      const { health } = this.fighter(unit.owner, unit.kind);
      if (unit.health >= health || !druids.some((d) => d.owner === unit.owner && distance(d.x - unit.x, d.z - unit.z) <= reach * SCALE)) continue;
      this.mending.add(unit.id);
      if (this.time % TICKS_PER_SECOND === 0) unit.health = Math.min(health, unit.health + life);
    }
    if (this.time % LOOK_TICKS !== 0) return;
    for (const druid of druids) {
      if ((druid.calls ?? 0) > this.time || this.isScared(druid) || this.isDown(druid)) continue;
      const struck = [...this.units.values()].filter((u) => u.owner === druid.owner && (u.shot ?? -Infinity) > this.time - 2 * TICKS_PER_SECOND && distance(u.x - druid.x, u.z - druid.z) <= fog.radius * SCALE);
      if (!struck.length || this.mists.some((m) => m.owner === druid.owner && distance(m.x - druid.x, m.z - druid.z) <= fog.radius * SCALE)) continue;
      druid.calls = this.time + fog.rest * TICKS_PER_SECOND;
      this.mists.push({ id: this.nextId++, owner: druid.owner, x: druid.x, z: druid.z, start: this.time, end: this.time + fog.lasts * TICKS_PER_SECOND });
      this.events.push({ type: 'mist', owner: druid.owner, x: druid.x, z: druid.z });
    }
  }

  /** Is he hidden by a fog of his own side or of a friend? */
  inMist(unit: Pick<SimUnit, 'x' | 'z' | 'owner'>): boolean {
    return this.mists.some((m) => (m.owner === unit.owner || this.pacts.relation(m.owner, unit.owner) === 'alliance') && distance(m.x - unit.x, m.z - unit.z) <= DRUID.fog.radius * SCALE);
  }
  /** What a shot from there still does to him, in percent; who stands in the fog as well sees where he shoots. */
  private mistTakes(unit: SimUnit, from: { x: number; z: number }): number {
    unit.shot = this.time;
    const inside = this.mists.some((m) => distance(m.x - from.x, m.z - from.z) <= DRUID.fog.radius * SCALE && distance(m.x - unit.x, m.z - unit.z) <= DRUID.fog.radius * SCALE);
    return !inside && this.inMist(unit) ? DRUID.fog.taken : 100;
  }

  private repair(building: SimBuilding, crew: number): void {
    if (!crew) return;
    if (building.blaze) return void (building.blaze -= BLAZE.douse * crew); // first things first
    if (!building.damage) return;
    building.damage = Math.max(0, building.damage - Math.floor((REPAIR * (crew + 1)) / (2 * TICKS_PER_SECOND)));
    if (building.damage) return;
    building.charred = undefined;
    this.release(building.id);
    if (building.type === 'farm') this.tend(building, [...this.deposits.values()].find((d) => d.farm === building.id));
  }

  private construct(site: SimBuilding, crew: number): void {
    if (site.done) return this.repair(site, crew);
    const alone = !this.needsHands(site);
    const skill = this.techs[site.owner].includes('geometry') ? 100 + GIVES.geometry : 100;
    const work = alone ? WORK : crew > 0 ? WORK + MORE_WORK * (crew - 1) : 0;
    site.work += Math.round((work * skill) / 100);
    if (site.work >= site.needed) {
      site.work = site.needed;
      site.done = true;
      if (site.type === 'bridge') {
        this.remove(site);
        this.spanDamage[this.spans.findIndex((s) => s.x === site.x && s.z === site.z)] = 0;
        this.events.push({ type: 'bridge', down: false, x: site.x, z: site.z });
        return;
      }
      if (isGate(site.type)) this.current.clear();
      if (site.type === 'keep' && !site.moved) this.chronicle.did(site.owner, 'built:keep');
      this.events.push({ type: 'finished', owner: site.owner, building: site.id });
    }
    if (!alone && !this.needsHands(site)) this.release(site.id);
    if (!site.done || site.type !== 'farm') return;
    this.tend(site, this.openField(site));
  }

  /** The nearest citizen without work, usually the builder, starts right away. */
  private tend(site: SimBuilding, field: SimDeposit | undefined): void {
    if (!field || [...this.units.values()].some((u) => u.gather === field.id)) return;
    let best: SimUnit | undefined;
    for (const unit of this.units.values()) {
      if (unit.owner !== site.owner || unit.kind !== 'citizen' || unit.state !== 'idle') continue;
      const away = distance(unit.x - site.x, unit.z - site.z);
      if (away < 3 * SCALE && (!best || away < distance(best.x - site.x, best.z - site.z))) best = unit;
    }
    if (best) this.goGather(best, field);
  }
}
