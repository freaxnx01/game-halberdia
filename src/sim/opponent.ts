import { canForm, inSteps, places, SHAPES, type Shape } from './forms';
import { LAST_AGE, MINE, RAIL, RAILGUN,
  FACTORY,
  ALL_CIVS, BURNS, hitsSky, MEND, BLAST, PASSAGE, roomOf, BREWERY, isExplosive, isBoat, isOffGround, isAircraft, isPeaceful, isWorker, seatsOf, SEATS,
  APPLE, SURVEY, SOUP, isRampart, isAir, teaches, isGate, isTower, TOWN_GATES, BEATS, BARRAGE, heroKind, isHero, leaderFor, specialOf, BUILDINGS, healerOf, isSoldier, TEMPLE, LUNGE, FIGHTERS, GATHERERS, GRID, HAIL, HERO_REACH, POPULATION_MAX, FORTIFICATIONS, ON_WALL, healthOfType, RESEARCH, SCALE, STORES, MILL, TICKS_PER_SECOND, TRAINING, USELESS, WALKABLE,
  type BuildingType, type Civ, type Resource, type Source, type Stock, speciesOf, isFortress, PITCH, HEEL, SINGLE, BURST } from './rules';
import { longOf, spotOn } from './rails';
import { healthOf, nearDen } from './sim';
import type { Reason, Sim, SimBuilding, SimDeposit, SimUnit } from './sim';

export type Level = 'easy' | 'normal' | 'hard';

/** All numbers are our own, to be tuned by playing. Times in seconds. */
const LEVELS = {
  easy: { think: 3, citizens: 10, scholars: 5, centres: 1, farms: 4, barracks: 1, firstAttack: 480, pause: 240, wave: 5, growth: 2, army: 14, gunpowder: 720, revolution: 1800, industry: 3000, learn: 300, techs: 4, towers: 0, guards: 0, boats: 2, transports: 1, warships: 1, raiders: 0, forms: false },
  normal: { think: 1, citizens: 34, scholars: 22, centres: 2, farms: 14, barracks: 2, firstAttack: 240, pause: 130, wave: 8, growth: 4, army: 50, gunpowder: 360, revolution: 1080, industry: 1800, learn: 90, techs: 15, towers: 2, guards: 4, boats: 4, transports: 2, warships: 2, raiders: 3, forms: true },
  hard: { think: 1, citizens: 46, scholars: 26, centres: 3, farms: 20, barracks: 3, firstAttack: 300, pause: 110, wave: 16, growth: 6, army: 90, gunpowder: 300, revolution: 840, industry: 1400, learn: 60, techs: 21, towers: 3, guards: 5, boats: 5, transports: 3, warships: 4, raiders: 5, forms: true },
};
/** What it finds out: first what brings more in; what is for the fight waits for the next age, with this many seconds in between. */
const EARNS = ['axes', 'plough', 'mining'];
/** Only with a school. */
const LETTERS = ['medicine', 'printing', 'geometry'];
const ARMS = ['blades', 'fletching', 'padding', 'carts', 'steel', 'broadheads', 'masonry', 'mail', 'powder', 'loopholes', 'conscription', 'percussion', 'smokeless'];
const LEARN_PAUSE = 80;
/** How the citizens are shared out while the village grows, and once it is big and pays for soldiers. */
const GROWING: Record<Resource, number> = { food: 7, wood: 7, gold: 4.5, stone: 0.7 };
const GROWN: Record<Resource, number> = { food: 6, wood: 6, gold: 8, stone: 0.7 };
/** So many are needed for each shape, and so far it looks around for whom to stand against, in map units. */
const DRILL_MEN: Record<Shape, number> = { wall: 5, hedge: 6, wedge: 5, loose: 4 };
const DRILL_SIGHT = 8;
const isDeer = (d: SimDeposit | undefined) => d?.source === 'hunt' && speciesOf(d.key).flees;
const SOURCES: Record<Resource, Source[]> = { food: ['forage', 'hunt', 'farm'], wood: ['wood'], gold: ['gold'], stone: ['stone'] };
/** Map units: gathering this far from home, enemies this close to a building are a danger, soldiers fight whom they meet this close. */
const GATHER_REACH = 21;
/** A big village also goes this far, as long as it is not nearer to the enemy. */
const FAR_REACH = 36;
/** Seconds after which it thinks of a wonder. */
const WONDER_FROM = 1500;
/** Shoals this far from home are worth a dock. */
const FISH_REACH = 26;
/** A store this close to a mine is good enough. */
const MINE_REACH = 8;
const WOOD_REACH = 4;
/** Archers in each tower. */
const WATCH = 2;
/** So many more guards on the gate and in the towers after every wave. */
const GUARDS_PER_WAVE = 2;
/** Passes less wide than this are shut; how far behind the open one the towers stand. */
const NARROW = 3 * SCALE;
const AT_PASS = 5 * SCALE;
const DANGER = 7;
/** The attackers turn back when the soldiers near them are so much stronger, in percent. Towers do not count, or it would never dare. */
const HOPELESS = 160;
const MEET = 6;
const NEAR_RAIDER = 2.5;
/** After this many seconds of waiting one soldier less is enough for an attack. */
const IMPATIENCE = 20;
/** To win against somebody it takes so much for each defender and each tower, in percent of a soldier. */
const SURE = { soldier: 120, tower: 200 };
/** So much later it attacks when it has no barracks at the beginning. */
const SETTLING = 150;
/** The next age waits at most this long for the army. */
const PATIENCE = 200;
/** One siege engine, of whatever kind, for this many other soldiers; siege towers only where a wall shuts it out. */
const PER_ENGINE = 5;
/** Who carries less than this may drop it and do something else. */
const LIGHT = 5;
/** Good against crowds, but of little use against buildings: rams and cannons come first. */
const LATER = ['organ_gun', 'horsegun'];
/** Mines around its dock. */
const MINES: Record<Level, number> = { easy: 0, normal: 4, hard: 6 };
/** Seconds until it asks for a truce again. */
const PLEA = 180;
/** Soldiers before it thinks of a spy, and seconds until it sends for the next one. */
const SPY_FROM = 8;
const SPY_AGAIN = 240;
/** The same for the scout; no more than one at a time. */
const SCOUT_FROM = 8;
const SCOUT_AGAIN = 200;
/** Raiders this close to the town centre (map units) send the citizens inside. */
const RAID = 9;
/** From so many citizens on there should always be so many soldiers. */
const HAMLET = 14;
const GUARDS = 10;
/** So many always bring food, even if there is only deer. */
const FEEDERS = 4;
/** So many more of one kind than of another are fine. */
const UNEVEN = 2;
/** With so many soldiers the computer saves up for a kind it has none of. */
const ENOUGH = 12;
/** So many soldiers before a hero is worth it, and so many who would profit from the special action. */
const HERO_ARMY = 6;
const WORTH = 3;
/** So many fields make a mill worth its wood. */
const MILL_FROM = 3;
/** Soldiers and workshops come first: only then is there enough wood for it. */
const PLENTY_OF_WOOD = 300;
/** So far from the town centre towards the enemy stands the castle, map units; the land for its moat must be free with it. And this share of the citizens breaks stone for it. */
const CASTLE = { ahead: 8, search: 13, quarry: 3, wood: 100, after: 15 };
/** At the market it sells or pays with what it has more of than `HEAPS`, for what is below `SCARCE`; gold it wants more of, or it would never get together enough for works and engines once the mines are empty. */
const [HEAPS, SCARCE, PURSE] = [900, 150, 500];
/** Parts of the full health: the hero leaves the fight, others go to the temple in quiet times, and they are well again. */
const HERO_LEAVES = 0.35;
const WOUNDED = 0.6;
const WELL = 0.9;
/** Seconds for the way to a signal, how long the helpers stay after the last fight there, and at most. */
const CALLED = 60;
const STAY = 15;
const LONGEST = 240;
/** No work on the bridge with enemies this near. */
const AT_BRIDGE = 8;
/** The trench lies so far in front of the gate. */
const TRENCH = 3;
/** The covered pits so far, that is before the trench; how many, and the wood that must be left for soldiers. */
/** Wire, or caltrops against horses: so far in front of the gate, so many of them, and with this much gold to spare. */
const HINDER = { ahead: 7, wide: 9, least: 5, spare: 60, riders: 3 };
/** Rails of the enemy: seconds between two attempts, and no soldier or tower this close to the place. */
const CUT = { every: 240, clear: 8 };
const PITS = { ahead: 5, count: 3, spare: 200 };
/** What is worth a tunnel; how far from it the way in may be, and from how near an enemy one is noticed. */
export const SAPPED: BuildingType[] = ['wall', 'postern', 'gate', 'towngate', 'tower', 'keep'];
const MINERS = { near: 5, far: 8, seen: 10 };
/** A shaft to listen in stands so near (map units) to what it guards; only a village of so many citizens with wood to spare digs one. */
const EAR = { near: 4, citizens: 26, wood: 250 };
/** Who takes their place in the later ages, one after the other. */
const OUTDATED: Record<string, string> = { grenadier: 'fusilier', cavalier: 'hussar', dragoon: 'cyclist', mortar: 'howitzer', crossbow: 'gunner', infantry: 'line', pikeman: 'line', archer: 'line', gunner: 'line', guard: 'line', footknight: 'line', cavalry: 'hussar', catapult: 'fieldgun', trebuchet: 'fieldgun', ballista: 'fieldgun', cannon: 'fieldgun', line: 'fusilier', rifleman: 'fusilier', fieldgun: 'quickgun' };
export const ENGINES = ['ram', 'catapult', 'trebuchet', 'ballista', 'wagon', 'cannon', 'organ_gun', 'fieldgun', 'horsegun', 'mortar', 'maxim', 'quickgun', 'armoured_car', 'skygun', 'howitzer'];

const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) + Math.min(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) / 2;
function nearest<T extends { x: number; z: number }>(list: Iterable<T>, to: { x: number; z: number }): T | undefined {
  let best: T | undefined;
  for (const item of list) if (!best || away(item, to) < away(best, to)) best = item;
  return best;
}

/**
 * Plays one side with the same commands as a player. It decides only by what
 * the simulation says, so it does the same in every browser. It sees the whole
 * map, also where the fog of war hides it from the player.
 */
export class Opponent {
  private readonly attackers = new Set<number>();
  /** On the way to an ally whose village is attacked. */
  private readonly helpers = new Set<number>();
  /** Wounded, at the temple until they are well again. */
  private readonly resting = new Set<number>();
  /** An ally has called there, and until when the helpers stay. */
  private called: { x: number; z: number; until: number; last: number } | null = null;
  /** Tick of the latest signal it has looked at. */
  private heard = -1;
  /** In a shield wall or a hedge just now; worked out anew each time. */
  private readonly standing = new Set<number>();
  private waves = 0;
  /** Whom the attackers go for. With several enemies each wave takes the next one. */
  private victim: Civ | null = null;
  /** For which gifts it has already done somebody a favour. */
  private thanked: Partial<Record<Civ, number>> = {};
  /** Tick from which on it may ask for a truce again. */
  private nextPlea = 0;
  private nextSpy = 0;
  private nextScout = 0;
  /** Citizens sent to each place in this thought; they are not there yet. */
  private readonly sent = new Map<number, number>();
  /** Has this one been told something in this thought already? */
  private isCalled = (_: number): boolean => false;
  private start: number;
  /** Puts money aside for the next age. */
  private saving = false;
  private nextAttack: number;
  /** Sends waves by itself, retreats and makes peace; besiegers only do as they are told. */
  protected schedule = true;
  /** Sends so many groups up to the towers and walls also before it has attacked. */
  protected watches = 0;
  /** No more soldiers than this. */
  protected most = Infinity;
  /** There is water between the two sides. */
  private apart = false;
  /** What is left to spend in this turn; goes below zero to save up for something important. */
  private purse: Stock = { food: 0, wood: 0, gold: 0, stone: 0 };

  /** `can` tells what this look has models for, `since` is the tick at which it takes over. */
  constructor(readonly owner: Civ, readonly level: Level, protected readonly can: (kindOrBuilding: string) => boolean = () => true, since = 0) {
    this.start = since / TICKS_PER_SECOND;
    this.nextAttack = this.start + LEVELS[level].firstAttack;
  }

  save() {
    const { level, waves, start, saving, nextAttack, learnt, victim, thanked, nextPlea, nextSpy, nextScout } = this;
    return { level, waves, start, saving, nextAttack, learnt, victim, thanked, nextPlea, nextSpy, nextScout, called: this.called, heard: this.heard, attackers: [...this.attackers], helpers: [...this.helpers], resting: [...this.resting] };
  }

  static restore(owner: Civ, { level, attackers, helpers, ...rest }: Omit<ReturnType<Opponent['save']>, 'helpers' | 'called' | 'heard' | 'resting' | 'nextSpy' | 'nextScout'> & Partial<Pick<ReturnType<Opponent['save']>, 'helpers' | 'called' | 'heard' | 'resting' | 'nextSpy' | 'nextScout'>>, can?: (kindOrBuilding: string) => boolean): Opponent {
    const opponent = new Opponent(owner, level, can);
    opponent.adopt({ attackers, helpers, ...rest });
    return opponent;
  }

  protected adopt({ attackers, helpers, resting, ...rest }: Omit<Parameters<typeof Opponent.restore>[1], 'level'>): void {
    Object.assign(this, rest);
    this.charge(attackers);
    for (const id of helpers ?? []) this.helpers.add(id);
    for (const id of resting ?? []) this.resting.add(id);
  }

  /** From now on these go for the enemy. */
  protected charge(units: number[]): void {
    for (const id of units) this.attackers.add(id);
  }

  protected countAttackers(sim: Sim): number {
    return [...this.attackers].filter((id) => sim.units.has(id)).length;
  }

  /** How it feels about somebody, and what counts most against him. From 2 on it makes a truce, from 5 on an alliance. */
  mood(sim: Sim, civ: Civ): { score: number; reason: Reason } {
    const power = (owner: Civ) => [...sim.units.values()].filter((u) => u.owner === owner && !isPeaceful(u.kind)).length;
    const [mine, theirs] = [power(this.owner), power(civ)];
    const strength = theirs >= mine * 1.5 + 2 ? 2 : mine >= theirs * 1.5 + 2 ? -2 : 0;
    const grudge = 4 * sim.pacts.broken(civ, this.owner);
    const gifts = Math.min(4, Math.floor((sim.pacts.gifts(civ, this.owner) - (this.thanked[civ] ?? 0)) / 100));
    const worries = this.enemiesBesides(sim, civ).length ? 1 : 0;
    const score = strength + gifts + worries - grudge;
    return { score, reason: grudge ? 'grudge' : strength < 0 ? 'stronger' : 'cold' };
  }

  private enemiesBesides(sim: Sim, civ: Civ): Civ[] {
    return ALL_CIVS.filter((c) => c !== civ && sim.hostile(c, this.owner) && !sim.isBeaten(c));
  }

  /** Answers offers after a moment, and asks for a truce itself when it is losing. */
  private negotiate(sim: Sim, soldiers: SimUnit[], intruders: SimUnit[]): void {
    for (const { from, kind, made } of sim.pacts.offers.filter((o) => o.to === this.owner)) {
      if (sim.time - made < 2 * TICKS_PER_SECOND) continue;
      const { score, reason } = this.mood(sim, from);
      const common = this.enemiesBesides(sim, from).some((c) => sim.hostile(c, from));
      const refusal = kind === 'alliance' && !common ? 'alone' : score < (kind === 'alliance' ? 5 : 2) ? reason : null;
      if (refusal) sim.issue({ type: 'decline', owner: this.owner, to: from, reason: refusal });
      else {
        sim.issue({ type: 'treaty', owner: this.owner, to: from, kind });
        // the next favour costs something again
        this.thanked[from] = sim.pacts.gifts(from, this.owner);
      }
    }
    const threat = intruders.find((u) => !isPeaceful(u.kind))?.owner;
    if (!this.schedule || !threat || sim.time < this.nextPlea) return;
    const attackers = intruders.filter((u) => u.owner === threat && !isPeaceful(u.kind)).length;
    if (attackers < 4 || soldiers.length * 2 > attackers) return;
    this.nextPlea = sim.time + PLEA * TICKS_PER_SECOND;
    sim.issue({ type: 'treaty', owner: this.owner, to: threat, kind: 'truce' });
  }

  /** Call before every tick. */
  think(sim: Sim): void {
    const plan = LEVELS[this.level];
    if (sim.gaveUp.includes(this.owner)) return;
    if (sim.time % (plan.think * TICKS_PER_SECOND) !== 0) return;
    this.sent.clear();
    this.isCalled = (id) => sim.isCalled(id);
    const units = [...sim.units.values()];
    const mine = units.filter((u) => u.owner === this.owner);
    const citizens = mine.filter((u) => u.kind === 'citizen');
    const soldiers = mine.filter((u) => !isPeaceful(u.kind) && !isBoat(u.kind) && !u.split);
    const ships = mine.filter((u) => isBoat(u.kind) && !isWorker(u.kind));
    // nobody has to replace those in the towers
    const inside = [...sim.buildings.values()].flatMap((b) => (b.owner === this.owner ? b.aboard ?? [] : []));
    const army = [...soldiers, ...inside.filter((u) => !isWorker(u.kind))];
    // boats do no harm, and most soldiers cannot get at them
    const enemies = units.filter((u) => sim.hostile(u.owner, this.owner) && !isOffGround(u.kind) && u.kind !== 'ambulance' && !sim.isUnseen(u));
    const buildings = [...sim.buildings.values()].filter((b) => b.owner === this.owner);
    const home = buildings.find((b) => b.type === 'town_center') ?? buildings.find((b) => !FORTIFICATIONS.includes(b.type));
    if (sim.time === 0 && this.start === 0 && !buildings.some((b) => b.type === 'barracks')) this.nextAttack += SETTLING;
    this.purse = { ...sim.stock[this.owner] };
    // only ships get to the enemy
    const other = home && this.enemyCentre(sim, home);
    this.apart = home !== undefined && other !== undefined ? !sim.sameShore(home, other) : this.apart;
    if (home) {
      if (!this.lacksWorkshop(sim, buildings)) this.learn(sim, citizens, army, enemies, buildings);
      this.settleDown(sim, citizens, buildings, home);
      this.saveForWorks(sim, citizens, army, buildings, home);
      this.build(sim, citizens, buildings, home);
      this.barter(sim, buildings);
      // the wood for it is not spent on bows and fields while a house is going up
      if (this.lacksWorkshop(sim, buildings) && this.can('siege_workshop')) this.pay(BUILDINGS[this.owner].siege_workshop.cost);
      const train = this.trainer(sim, buildings);
      // a big village needs a few to guard it first; while it saves up in peace, half of them, or the waves eat up the next age
      const guards = this.saving && !this.intruders(enemies, buildings, sim).length ? GUARDS / 2 : GUARDS;
      if (citizens.length >= HAMLET && army.length < guards) this.recruit(sim, army, enemies, buildings, train);
      // every town centre teaches one at a time
      const learning = buildings.filter((b) => b.queue.includes('citizen')).length;
      const schools = buildings.filter((b) => b.done && b.type === 'town_center').length;
      // the food for the next age is not eaten up by still more of them
      const most = (this.saving ? plan.scholars : plan.citizens) - inside.filter((u) => isWorker(u.kind)).length;
      for (let i = learning; i < schools && citizens.length + i < most; i++) train('citizen');
      this.fish(sim, mine.filter((u) => u.kind === 'fishing_boat'), buildings, home, train);
      if (this.apart) this.arm(sim, ships, soldiers, buildings, train);
      // cheap, and wanted right now, so before it saves up for anything
      this.sendScout(sim, mine.filter((u) => u.kind === 'scout'), soldiers, buildings, train);
      this.takeOff(sim, mine.filter((u) => u.kind === 'monoplane'), buildings, train);
      this.advance(sim, citizens, army, enemies, buildings);
      // saving up for it early would leave the village without soldiers
      const usual = heroKind(this.owner, sim.age[this.owner]);
      const called = leaderFor(this.owner, sim.age[this.owner], army.filter((u) => u.kind === 'pikeman').length, army.length);
      const leader = this.can(called) ? called : usual;
      if (army.length >= HERO_ARMY && !this.saving && this.can(leader) && !sim.heroMissing(this.owner) && ((sim.age[this.owner] >= 2 && army.length >= 2 * HERO_ARMY) || this.canPay(leader))) train(leader);
      if (this.isShutOut(sim, army, buildings) && this.can('siege_tower') && !this.saving && this.canPay('siege_tower')) train('siege_tower');
      this.recruit(sim, army, enemies, buildings, train);
      this.callDruids(sim, mine.filter((u) => u.kind === 'druid'), soldiers, train);
      this.sendSpy(sim, mine.filter((u) => u.kind === 'spy'), soldiers, enemies, buildings, train);
      this.callMonks(sim, mine.filter((u) => u.kind === 'monk'), soldiers, enemies, train);
      this.callHelpers(sim, mine, soldiers, train);
      this.employ(sim, citizens, buildings, home, mine.filter((u) => u.kind === 'fishing_boat'));
    }
    if (!home && sim.founding.includes(this.owner)) this.found(sim, citizens, buildings);
    if (home) this.ring(sim, home, citizens, soldiers, enemies);
    this.dodge(sim, mine);
    this.negotiate(sim, army, this.intruders(enemies, buildings, sim));
    this.standing.clear();
    if (plan.forms) this.drill(sim, soldiers, enemies);
    this.command(sim, soldiers, enemies, buildings);
    this.setOff(sim, mine, enemies);
    this.kindle(sim, mine, enemies, buildings);
    this.scald(sim, enemies, buildings);
    this.hoist(sim, enemies, buildings);
    this.treat(sim, soldiers, buildings);
    this.blowUp(sim, soldiers, citizens, buildings);
    this.undermine(sim, soldiers, citizens, buildings);
    this.listen(sim, citizens, buildings);
    this.mend(sim, citizens, enemies, buildings);
    this.mendRails(sim, citizens, enemies);
    this.cutRails(sim, citizens, enemies, buildings);
    this.delve(sim, enemies, buildings);
    this.sail(sim, ships, soldiers, home);
    this.man(sim, soldiers, buildings);
    this.special(sim, soldiers, enemies);
  }

  private shoals(sim: Sim, home: SimBuilding): SimDeposit[] {
    return [...sim.deposits.values()].filter((d) => d.source === 'fish' && away(d, home) <= FISH_REACH * SCALE);
  }

  /** Boats for the dock, and work for them. */
  private fish(sim: Sim, boats: SimUnit[], buildings: SimBuilding[], home: SimBuilding, train: (kind: string) => boolean): void {
    if (!buildings.some((b) => b.done && b.type === 'dock')) return;
    const shoals = this.shoals(sim, home);
    if (!shoals.length) return;
    const learning = buildings.some((b) => b.queue.includes('fishing_boat'));
    if (!learning && boats.length < Math.min(LEVELS[this.level].boats, shoals.length * GATHERERS[this.owner].fish) && this.canPay('fishing_boat')) train('fishing_boat');
    for (const boat of boats) {
      if (boat.state !== 'idle' || boat.gather !== null) continue;
      const goal = nearest(shoals.filter((d) => boats.filter((u) => u.gather === d.id).length < GATHERERS[this.owner].fish), boat);
      if (goal) sim.issue({ type: 'gather', owner: this.owner, units: [boat.id], deposit: goal.id });
    }
  }

  /** Transports first, then warships to protect them. */
  private arm(sim: Sim, ships: SimUnit[], soldiers: SimUnit[], buildings: SimBuilding[], train: (kind: string) => boolean): void {
    const plan = LEVELS[this.level];
    if (soldiers.length < plan.wave / 2 || this.saving) return;
    const count = (kind: string) => ships.filter((u) => u.kind === kind).length + buildings.reduce((n, b) => n + b.queue.filter((k) => k === kind).length, 0);
    if (!buildings.some((b) => b.done && b.type === 'dock')) return;
    if (count('transport') < 1 || (this.waves > 1 && count('transport') < plan.transports)) train('transport');
    else if (this.waves > 0 && count('warship') + count('carrack') + count('vasa') + count('liner') + count('cruiser') + count('galley') < plan.warships) {
      const kind = ['cruiser', 'liner', 'vasa', ...(count('galley') <= count('carrack') ? ['galley'] : []), 'carrack'].find((k) => this.can(k) && !(SINGLE.includes(k) && sim.has(this.owner, k)) && TRAINING[this.owner][k] && sim.knows(this.owner, TRAINING[this.owner][k]!)) ?? 'warship';
      if (this.can(kind) && this.canPay(kind)) train(kind);
    } else if (this.waves > 0 && plan.warships > 0 && count('torpedo_boat') < 2 && this.can('torpedo_boat') && TRAINING[this.owner].torpedo_boat && sim.knows(this.owner, TRAINING[this.owner].torpedo_boat!) && this.canPay('torpedo_boat')
      && [...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && ['cruiser', 'liner', 'vasa', 'carrack', 'galley', 'warship'].includes(u.kind))) train('torpedo_boat');
    else if (this.waves > 0 && plan.warships > 1 && !count('minelayer') && this.can('minelayer') && TRAINING[this.owner].minelayer && sim.knows(this.owner, TRAINING[this.owner].minelayer!) && this.canPay('minelayer')
      && [...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && isBoat(u.kind) && u.kind !== 'fishing_boat')) train('minelayer');
    else if (this.waves > 1 && plan.warships > 1 && !count('submarine') && this.can('submarine') && TRAINING[this.owner].submarine && sim.knows(this.owner, TRAINING[this.owner].submarine!) && this.canPay('submarine')
      && [...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && ['cruiser', 'liner'].includes(u.kind))) train('submarine');
    else if (this.waves > 1 && plan.warships > 1 && this.can('fireship') && TRAINING[this.owner].fireship && sim.knows(this.owner, TRAINING[this.owner].fireship!) && !count('fireship') && this.canPay('fireship')
      && [...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && isBoat(u.kind))) train('fireship');
  }

  /** Brings the attackers across, and lets the warships shoot at what they can reach. */
  private sail(sim: Sim, ships: SimUnit[], soldiers: SimUnit[], home: SimBuilding | undefined): void {
    const theirs = [...sim.buildings.values()].filter((b) => sim.hostile(b.owner, this.owner) && !WALKABLE.includes(b.type));
    const docks = [...sim.buildings.values()].filter((b) => b.done && b.owner === this.owner && b.type === 'dock');
    for (const ship of ships) {
      const { health } = FIGHTERS[this.owner][ship.kind]!;
      const dock = ship.kind === 'transport' || ship.kind === 'fireship' ? undefined : nearest(docks, ship);
      const near = dock && away(dock, ship) < (MEND.reach + 1) * SCALE;
      // home before it is lost, and not out again before it is mended
      if (dock && ship.health < health * (near ? 0.95 : 0.35)) {
        if (!near && ship.state !== 'walk') sim.issue({ type: 'move', owner: this.owner, units: [ship.id], targets: [[dock.x, dock.z]] });
        if (!near || ship.foe === null) continue;
      }
      if (ship.kind === 'minelayer') {
        if (dock) this.mine(sim, ship, dock);
        continue;
      }
      if (ship.kind === 'transport') {
        if (ship.landing || !home) continue;
        if (soldiers.some((u) => u.boards === ship.id)) continue;
        // away from the towers, if there is a choice
        const goal = nearest(theirs.filter((b) => !FORTIFICATIONS.includes(b.type)), ship) ?? nearest(theirs, ship);
        const waiting = soldiers.filter((u) => this.attackers.has(u.id) && !u.boards && sim.sameShore(u, home) && (u.foe === null || !sim.units.has(u.foe))).sort((a, b) => away(a, ship) - away(b, ship) || a.id - b.id);
        let seats = sim.seatsLeft(ship);
        const group = waiting.filter((u) => seats >= seatsOf(this.owner, u.kind) && (seats -= seatsOf(this.owner, u.kind)) >= 0);
        if (group.length && sim.seatsLeft(ship) > SEATS / 4) sim.issue({ type: 'board', owner: this.owner, units: group.map((u) => u.id), ship: ship.id });
        else if (ship.aboard?.length && goal) sim.issue({ type: 'unload', owner: this.owner, units: [ship.id], x: goal.x, z: goal.z });
      } else if ((ship.heel ?? 0) > HEEL.over / 2) {
        // no more orders until she stands upright again: her captain knows best
        if (ship.ordered && ship.foe !== null) sim.issue({ type: 'move', owner: this.owner, units: [ship.id], targets: [[ship.x, ship.z]] });
      } else if (ship.foe === null && ship.state !== 'walk') {
        const boat = nearest([...sim.units.values()].filter((u) => sim.hostile(u.owner, this.owner) && isBoat(u.kind) && !sim.isUnseen(u) && sim.reaches(ship, u)), ship);
        const goal = boat ?? theirs.sort((a, b) => away(a, ship) - away(b, ship) || a.id - b.id).slice(0, 8).find((b) => sim.canAttack(ship, b) && sim.shotFrom(ship, b));
        if (goal) sim.issue({ type: 'attack', owner: this.owner, units: [ship.id], target: goal.id });
      }
    }
  }

  /** A few mines in front of the dock, on the side the enemy comes from; its own ships know the way through. */
  private mine(sim: Sim, ship: SimUnit, dock: SimBuilding): void {
    if (ship.state === 'walk') return;
    const free = (p: { x: number; z: number }) => sim.mines.every((m) => m.owner !== this.owner || away(m, p) >= (MINE.gap + 0.5) * SCALE);
    if (this.purse.gold < MINE.gold + 150 || sim.mines.filter((m) => m.owner === this.owner && away(m, dock) < 9 * SCALE).length >= MINES[this.level]) return;
    const foe = nearest([...sim.buildings.values()].filter((b) => sim.hostile(b.owner, this.owner)), dock) ?? ship;
    const spots: { id: number; x: number; z: number }[] = [];
    // two rings of sixteen places
    for (const far of [4, 6]) for (const [i, [a, b]] of [[1000, 0], [924, 383], [707, 707], [383, 924]].entries()) {
      for (const [k, [x, z]] of [[a!, b!], [-b!, a!], [-a!, -b!], [b!, -a!]].entries()) {
        const spot = { id: far * 100 + i * 4 + k, x: dock.x + (x! * far * SCALE) / 1000, z: dock.z + (z! * far * SCALE) / 1000 };
        if (sim.isWater(spot.x, spot.z) && free(spot) && sim.sails(ship, spot)) spots.push(spot);
      }
    }
    const spot = spots.sort((a, b) => away(a, foe) - away(b, foe) || a.id - b.id)[0];
    if (!spot) return;
    if (away(ship, spot) > SCALE / 2) sim.issue({ type: 'move', owner: this.owner, units: [ship.id], targets: [[spot.x, spot.z]] });
    else {
      sim.issue({ type: 'mine', owner: this.owner, units: [ship.id] });
      this.pay({ gold: MINE.gold });
    }
  }

  /** On the shore of the nearest lake, as close to home as possible. */
  private placeDock(sim: Sim, builder: SimUnit | undefined, home: SimBuilding): boolean {
    const shoal = nearest(this.shoals(sim, home), home);
    if (!builder || !shoal) return false;
    const [cx, cz] = [Math.round(shoal.x / GRID), Math.round(shoal.z / GRID)];
    const spots: { x: number; z: number }[] = [];
    for (let i = -16; i <= 16; i++) for (let k = -16; k <= 16; k++) spots.push({ x: (cx + i) * GRID, z: (cz + k) * GRID });
    // the closest first: to try them all takes too long for one tick
    const far = (p: { x: number; z: number }) => away(p, home);
    let spot: { x: number; z: number; turns: number } | undefined;
    for (const place of spots.sort((a, b) => far(a) - far(b))) {
      const turns = [0, 1, 2, 3].find((t) => sim.canPlace(this.owner, 'dock', place.x, place.z, t));
      if (turns === undefined) continue;
      spot = { ...place, turns };
      break;
    }
    if (!spot) return false;
    sim.issue({ type: 'place', owner: this.owner, building: 'dock', ...spot, units: [builder.id], queue: false });
    return true;
  }

  private canPay(kind: string): boolean {
    return Object.entries(TRAINING[this.owner][kind]!.cost).every(([r, n]) => this.purse[r as Resource] >= n);
  }

  /** The banner when several fight around the hero, the hail of arrows where several enemies stand together; Winkelried needs both. */
  private special(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[]): void {
    const hero = soldiers.find((u) => isHero(u.kind));
    if (!hero || sim.time < (hero.rested ?? 0)) return;
    const near = (list: SimUnit[], to: { x: number; z: number }, reach: number) => list.filter((u) => away(u, to) <= reach * SCALE);
    const crowd = (range: number, radius: number) => near(enemies, hero, range * 0.9).filter((e) => near(enemies, e, radius).length >= WORTH);
    const fighting = near(soldiers, hero, HERO_REACH).filter((u) => u !== hero && u.state === 'attack' && sim.units.has(u.foe ?? -1)).length;
    const place = {
      hail: () => crowd(HAIL.range, HAIL.radius)[0],
      // a hero first, otherwise whoever can take the most
      apple: () => near(enemies, hero, APPLE.range * 0.9).filter((u) => !isAir(u.kind) && !isPeaceful(u.kind)).sort((a, b) => Number(isHero(b.kind)) - Number(isHero(a.kind)) || b.health - a.health || a.id - b.id)[0],
      hold: () => ([...sim.buildings.values()].some((b) => b.owner === this.owner && isRampart(b.type) && b.damage > 0 && away(b, hero) <= HERO_REACH * SCALE) && near(enemies, hero, HERO_REACH + 3).length >= WORTH ? hero : undefined),
      soup: () => (near(enemies, hero, SOUP.radius).filter((u) => !isPeaceful(u.kind)).length >= WORTH ? hero : undefined),
      barrage: () => crowd(BARRAGE.range, BARRAGE.radius)[0],
      // where his men are fighting already
      survey: () => (fighting >= WORTH ? near(enemies, hero, HERO_REACH + 3).filter((e) => near(enemies, e, SURVEY.radius).length >= WORTH)[0] : undefined),
      // under fire from afar
      low: () => (near(enemies, hero, HERO_REACH + 3).filter((u) => ['gun', 'cannon', 'arrow'].includes(FIGHTERS[u.owner][u.kind]?.weapon ?? '')).length >= WORTH && fighting >= WORTH ? hero : undefined),
      charge: () => (near(soldiers, hero, HERO_REACH).length > WORTH && near(enemies, hero, HERO_REACH + 2).filter((u) => !isPeaceful(u.kind)).length >= WORTH ? hero : undefined),
      banner: () => (fighting + Number(hero.state === 'attack') >= WORTH ? hero : undefined),
      dismount: () => (fighting + Number(hero.state === 'attack') >= WORTH ? hero : undefined),
      // before the first blow, not after it
      ambush: () => (near(soldiers, hero, HERO_REACH).length > WORTH && near(enemies, hero, HERO_REACH + 1).length ? hero : undefined),
      schiltron: () => (near(soldiers, hero, HERO_REACH).filter((u) => u.kind === 'pikeman').length >= WORTH && near(enemies, hero, 3).filter((u) => !isPeaceful(u.kind)).length >= WORTH ? hero : undefined),
      horn: () => (near(enemies, hero, HERO_REACH - 1).filter((u) => !isPeaceful(u.kind)).length >= WORTH && near(soldiers, hero, HERO_REACH).some((u) => u.state === 'attack') ? hero : undefined),
      rage: () => (fighting >= WORTH ? hero : undefined),
      // before the first blow; it is wasted on two or three
      gallop: () => (near(soldiers, hero, HERO_REACH).filter((u) => FIGHTERS[this.owner][u.kind]?.mounted).length > WORTH && near(enemies, hero, HERO_REACH + 2).filter((u) => !isPeaceful(u.kind)).length >= WORTH ? hero : undefined),
      volley: () => (near(soldiers, hero, HERO_REACH).filter((u) => ['gun', 'cannon'].includes(FIGHTERS[this.owner][u.kind]?.weapon ?? '')).length > WORTH && near(enemies, hero, HERO_REACH + 1).filter((u) => !isPeaceful(u.kind)).length >= WORTH ? hero : undefined),
      fort: () => (fighting >= WORTH && near(soldiers, hero, HERO_REACH).some((u) => u.kind === 'wagon') ? hero : undefined),
      band: () => (fighting >= WORTH ? hero : undefined),
      lunge: () => (fighting >= WORTH ? crowd(LUNGE.range, LUNGE.radius).find((e) => !sim.lungeTrouble(hero, e.x, e.z)) : undefined),
    }[specialOf(this.owner, hero.kind)]();
    if (place) sim.issue({ type: 'special', owner: this.owner, hero: hero.id, x: place.x, z: place.z });
  }

  /** Reserves the money even when there is not enough yet, so that later wishes do not eat it up. */
  private pay(cost: Partial<Stock>): boolean {
    const enough = Object.entries(cost).every(([r, n]) => this.purse[r as Resource] >= n);
    for (const [r, n] of Object.entries(cost)) this.purse[r as Resource] -= n;
    return enough;
  }

  /** Without any house: a town centre comes first, right where the people are. */
  private found(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): void {
    const [first] = citizens;
    if (first && !first.jobs.length && sim.affordable(this.owner, 'town_center')) this.place(sim, 'town_center', first, first, buildings, 26, first);
  }

  private build(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): void {
    const plan = LEVELS[this.level];
    const count = (type: BuildingType) => buildings.filter((b) => b.type === type).length;
    // sites nobody works at any more
    for (const site of buildings) {
      if (site.done || !sim.needsHands(site) || citizens.some((u) => u.jobs.includes(site.id))) continue;
      // nobody fills a trench again in the middle of a fight
      if (['trench', 'pit', 'moat', 'drawbridge', 'wire', 'caltrops'].includes(site.type) && [...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && away(u, site) < AT_BRIDGE * SCALE)) continue;
      const builder = this.builder(citizens, site);
      if (builder) sim.issue({ type: 'construct', owner: this.owner, units: [builder.id], building: site.id, queue: false });
    }
    // in a big village something else is always going up, so these two would wait for ever behind it
    if (this.surround(sim, citizens, buildings) || this.erect(sim, citizens, buildings, home)) return;
    // one thing after the other, but the dock and the passes are far away, and mill, market and lighthouse can wait
    if (buildings.some((b) => !b.done && !['farm', 'dock', 'wall', 'trench', 'pit', 'wire', 'caltrops', 'petard', 'mill', 'market', 'lighthouse', 'school', 'fort', 'keep', 'moat', 'drawbridge', 'factory', 'station', 'airfield', 'brewery', 'smithy'].includes(b.type))) {
      // in a big village there is always a house or a tower going up, and the fields would wait for their mill for ever
      this.grind(sim, citizens, buildings);
      return;
    }
    if (this.repair(sim, citizens, buildings) || this.patch(sim, citizens, home)) return;
    if (this.settle(sim, citizens, buildings, home) || this.bar(sim, citizens, buildings) || this.dig(sim, citizens, buildings, home) || this.lay(sim, citizens, buildings, home) || this.hinder(sim, citizens, buildings, home)) return;
    const { now, limit } = sim.population(this.owner);
    const wishes: [BuildingType, boolean][] = [
      ['town_center', count('town_center') === 0],
      ['house', limit - now < 4 && limit < POPULATION_MAX && !USELESS[this.owner].includes('house')],
      ['barracks', count('barracks') === 0],
      ['settlement', count('settlement') === 0],
      // more citizens in the same time
      ['town_center', count('town_center') < plan.centres && citizens.length >= 6],
      ['stable', count('stable') === 0 && this.can('cavalry') && !USELESS[this.owner].includes('stable') && citizens.length >= 8],
      ['dock', count('dock') === 0 && citizens.length >= (this.apart ? 10 : 15) && this.can('fishing_boat') && this.shoals(sim, home).length > 1],
      ['temple', count('temple') === 0 && !USELESS[this.owner].includes('temple') && citizens.length >= 15],
      ['siege_workshop', count('siege_workshop') === 0 && sim.age[this.owner] >= 2 && this.can('cannon')],
      ['siege_workshop', count('siege_workshop') === 0 && citizens.length >= 16 && this.can('ram')],
      ['barracks', count('barracks') < plan.barracks && citizens.length >= 14],
      // the crown of a rich village
      ['wonder', this.level !== 'easy' && count('wonder') === 0 && sim.age[this.owner] >= Math.min(3, sim.lastAge(this.owner)) && citizens.length >= 24 && sim.time >= WONDER_FROM * TICKS_PER_SECOND],
      // besides the two that stand at the start
      ['tower', count('tower') < (sim.age[this.owner] >= 2 && this.wantsCastle(sim, citizens, buildings) ? 1 : 2 + plan.towers) && citizens.length >= 14 && sim.stock[this.owner].stone >= 250],
    ];
    // only for these it puts something aside, otherwise the fields come first
    const big = sim.age[this.owner] >= 2 || citizens.length >= plan.scholars + 4;
    const vital = (type: BuildingType) => type === 'house' || (!count(type) && ['town_center', 'barracks', 'settlement', ...(big ? ['siege_workshop'] : [])].includes(type));
    for (const [type] of wishes.filter(([type, wanted]) => wanted && this.can(type) && (vital(type) || this.affords(BUILDINGS[this.owner][type].cost)))) {
      if (!this.pay(BUILDINGS[this.owner][type].cost)) return;
      // towers guard the way through the mountains, on the own side of it
      const open = sim.passes.find((p) => p.width >= NARROW);
      const at = type === 'tower' && open ? { x: open.x + Math.sign(home.x - open.x) * AT_PASS, z: open.z } : home;
      if (type === 'dock' ? this.placeDock(sim, this.builder(citizens, home), home) : this.place(sim, type, this.builder(citizens, at), at, buildings)) return;
      // no room for it: then the next thing
      for (const [r, n] of Object.entries(BUILDINGS[this.owner][type].cost)) this.purse[r as Resource] += n;
    }
    this.grind(sim, citizens, buildings) || this.openMarket(sim, citizens, buildings, home) || this.raise(sim, citizens, buildings) || this.kindleLight(sim, citizens, buildings) || this.openBrewery(sim, citizens, buildings, home) || this.openSmithy(sim, citizens, buildings, home) || this.foundSchool(sim, citizens, buildings, home) || this.startWorks(sim, citizens, buildings, home) || this.fortify(sim, citizens, buildings, home) || this.layLine(sim, citizens, buildings, home) || this.levelField(sim, citizens, buildings, home);
  }

  /** A mill in the middle of the fields, as soon as there are some; without water nearby the vikings go without. */
  private grind(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    if (!this.can('mill') || citizens.length < 16 || buildings.some((b) => b.type === 'mill') || this.lacksWorkshop(sim, buildings)) return false;
    const fields = buildings.filter((b) => b.type === 'farm' && b.done);
    const { cost } = BUILDINGS[this.owner].mill;
    if (fields.length < MILL_FROM || !this.affords({ ...cost, wood: PLENTY_OF_WOOD })) return false;
    const around = (f: SimBuilding) => fields.filter((other) => away(f, other) < (MILL.reach - 2) * SCALE).length;
    // in the middle, or at the next field with room beside it
    const busiest = [...fields].sort((a, b) => around(b) - around(a) || a.id - b.id).filter((f) => around(f) >= 2);
    // beside one field it may still be too far from the others
    const serves = (x: number, z: number) => fields.filter((f) => (f.x - x) ** 2 + (f.z - z) ** 2 <= (MILL.reach * SCALE) ** 2).length >= 2;
    if (!busiest.some((f) => this.place(sim, 'mill', this.builder(citizens, f), f, buildings, 2 * (MILL.reach - 2), f, serves))) return false;
    this.pay(cost);
    return true;
  }

  /** For a grown village with wood to spare. */
  private openMarket(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost } = BUILDINGS[this.owner].market;
    if (!this.can('market') || citizens.length < 20 || buildings.some((b) => b.type === 'market') || this.lacksWorkshop(sim, buildings) || !this.affords({ ...cost, wood: 2 * PLENTY_OF_WOOD })) return false;
    return this.place(sim, 'market', this.builder(citizens, home), home, buildings) && this.pay(cost);
  }

  /** Later than the market, when it eats less than it has. */
  private openBrewery(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost } = BUILDINGS[this.owner].brewery;
    if (this.level === 'easy' || !this.can('brewery') || citizens.length < 23 || !buildings.some((b) => b.type === 'market' && b.done) || buildings.some((b) => b.type === 'brewery') || this.lacksWorkshop(sim, buildings)) return false;
    return this.affords({ food: 3 * BREWERY.food, wood: 2 * PLENTY_OF_WOOD, stone: 2 * cost.stone! }) && this.place(sim, 'brewery', this.builder(citizens, home), home, buildings) && this.pay(cost);
  }
  /** When it has a market, as long as there is still something to be learned about weapons. */
  private openSmithy(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost } = BUILDINGS[this.owner].smithy;
    if (this.level === 'easy' || !this.can('smithy') || citizens.length < 21 || !buildings.some((b) => b.type === 'market' && b.done) || buildings.some((b) => b.type === 'smithy') || this.lacksWorkshop(sim, buildings)) return false;
    if (ARMS.filter((k) => ['open', 'locked'].includes(sim.progress(this.owner, k))).length < 2) return false;
    return this.affords({ wood: 2 * PLENTY_OF_WOOD, stone: 2 * cost.stone! }) && this.place(sim, 'smithy', this.builder(citizens, home), home, buildings) && this.pay(cost);
  }
  /** A round for those who are about to fight, or do already. */
  private treat(sim: Sim, soldiers: SimUnit[], buildings: SimBuilding[]): void {
    if (sim.time % TICKS_PER_SECOND > 4 || sim.stock[this.owner].food < 3 * BREWERY.food) return;
    for (const house of buildings) {
      if (house.type !== 'brewery' || !house.done || house.blaze || sim.brewsFor(house)) continue;
      const guests = soldiers.filter((u) => away(u, house) < BREWERY.reach * SCALE && (u.foe !== null || this.attackers.has(u.id)));
      if (guests.length >= WORTH + 2) return sim.issue({ type: 'serve', owner: this.owner, building: house.id });
    }
  }

  /** When the village is big, has a market and still more than it needs. */
  private foundSchool(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost } = BUILDINGS[this.owner].school;
    if (this.level === 'easy' || !this.can('school') || citizens.length < 26 || !buildings.some((b) => b.type === 'market' && b.done) || buildings.some((b) => b.type === 'school') || this.lacksWorkshop(sim, buildings)) return false;
    return this.affords({ wood: 2 * PLENTY_OF_WOOD, stone: 2 * cost.stone! }) && this.place(sim, 'school', this.builder(citizens, home), home, buildings) && this.pay(cost);
  }

  /** The rich ones let machines work for them, for whatever they have least of. */
  private startWorks(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const works = buildings.filter((b) => b.type === 'factory');
    const stock = sim.stock[this.owner];
    const least = (['food', 'wood', 'gold', 'stone'] as const).reduce((a, b) => (stock[b] < stock[a] ? b : a));
    if (sim.time % (30 * TICKS_PER_SECOND) === 0) for (const b of works) if (b.done && (b.makes ?? 'gold') !== least) sim.issue({ type: 'make', owner: this.owner, building: b.id, resource: least });
    const { cost } = BUILDINGS[this.owner].factory;
    if (this.level === 'easy' || !this.can('factory') || citizens.length < 24 || works.length >= FACTORY.most || works.some((b) => !b.done)) return false;
    return this.affords({ ...cost, wood: 2 * cost.wood! }) && this.place(sim, 'factory', this.builder(citizens, home), home, buildings) && this.pay(cost);
  }

  /** The first factory comes before still more towers and soldiers: once the mines are empty, nothing else brings gold. */
  private saveForWorks(sim: Sim, citizens: SimUnit[], army: SimUnit[], buildings: SimBuilding[], home: SimBuilding): void {
    const { cost, age } = BUILDINGS[this.owner].factory;
    if (this.level === 'easy' || !this.can('factory') || sim.age[this.owner] < (age ?? 1) || citizens.length < 24 || army.length < HERO_ARMY || buildings.some((b) => b.type === 'factory') || this.lacksWorkshop(sim, buildings)) return;
    if (this.affords(cost)) this.place(sim, 'factory', this.builder(citizens, home), home, buildings);
    this.pay(cost);
  }

  /** When it looks for a place for a station again. */
  private surveyed = 0;

  /** One station at home and one far behind it, away from the enemy. */
  private layLine(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const stations = buildings.filter((b) => b.type === 'station');
    const { cost } = BUILDINGS[this.owner].station;
    if (this.armTrain(sim, stations)) return true;
    if (this.level === 'easy' || !this.can('station') || sim.time < this.surveyed || citizens.length < 24 || stations.length >= 2 || stations.some((b) => !b.done) || !buildings.some((b) => b.type === 'factory' && b.done)) return false;
    // the star fort comes first, its stone is not for stations
    const fort = this.can('fort') && !buildings.some((b) => b.type === 'fort') ? BUILDINGS[this.owner].fort.cost.stone! + 200 : 0;
    if (!this.affords({ ...cost, wood: 2 * cost.wood!, stone: cost.stone! + fort })) return false;
    const [first] = stations;
    const foes = [...sim.buildings.values()].filter((b) => b.type === 'town_center' && sim.hostile(b.owner, this.owner));
    const safe = (x: number, z: number) => foes.every((f) => Math.hypot(f.x - x, f.z - z) > Math.hypot(home.x - x, home.z - z));
    const suits = first ? (x: number, z: number) => Math.hypot(first.x - x, first.z - z) >= RAIL.least + 2 * SCALE && safe(x, z) : undefined;
    if (this.place(sim, 'station', this.builder(citizens, home), home, buildings, first ? 44 : 26, home, suits)) return this.pay(cost);
    this.surveyed = sim.time + 60 * TICKS_PER_SECOND; // no room at the moment
    return false;
  }

  /** A gun for the train, once there is money to spare. */
  private armTrain(sim: Sim, stations: SimBuilding[]): boolean {
    const { cost } = RAILGUN;
    if (this.level === 'easy' || this.saving || !this.affords({ wood: 2 * cost.wood, gold: 2 * cost.gold })) return false;
    const station = stations.find((b) => b.done && b.owner === this.owner && sim.lineOf(b) && sim.lineOf(b)!.line.gun === undefined);
    if (!station) return false;
    sim.issue({ type: 'railgun', owner: this.owner, building: station.id });
    return this.pay(cost);
  }

  /** A meadow for its aeroplane. */
  private levelField(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost } = BUILDINGS[this.owner].airfield;
    if (this.level === 'easy' || !this.can('airfield') || sim.time < this.surveyed || citizens.length < 24 || buildings.some((b) => b.type === 'airfield' || (b.type === 'station' && !b.done)) || !buildings.some((b) => b.type === 'factory' && b.done)) return false;
    if (!this.affords({ wood: 2 * cost.wood!, gold: 2 * cost.gold! })) return false;
    if (this.place(sim, 'airfield', this.builder(citizens, home), home, buildings, 30)) return this.pay(cost);
    this.surveyed = sim.time + 60 * TICKS_PER_SECOND;
    return false;
  }

  /** A grown village without a castle. After the revolution nobody builds any more of them; a star fort may stand beside it. */
  private wantsCastle(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    return this.level !== 'easy' && this.can('keep') && !USELESS[this.owner].includes('keep') && citizens.length >= Math.max(20, LEVELS[this.level].scholars) && !buildings.some((b) => isFortress(b.type))
      // the way through the mountains is guarded first
      && !(sim.passes.length && buildings.filter((b) => b.type === 'tower').length < 2 + LEVELS[this.level].towers) && sim.age[this.owner] < 3 && !this.lacksWorkshop(sim, buildings);
  }

  /** The castle stands between the village and the enemy, with room for its moat and a way around it. */
  private erect(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost, size: [w, d] } = BUILDINGS[this.owner].keep;
    if (sim.time % (10 * TICKS_PER_SECOND) !== 0 || this.saving || !this.affords(cost) || !this.wantsCastle(sim, citizens, buildings)) return false;
    const enemy = this.enemyCentre(sim, home) ?? { x: 0, z: 0 };
    const far = Math.max(1, away(enemy, home));
    const builder = this.builder(citizens, home);
    const [cx, cz] = [enemy.x - home.x, enemy.z - home.z].map((n, i) => Math.round(((i ? home.z : home.x) + (n / far) * CASTLE.ahead * SCALE) / SCALE) * SCALE) as [number, number];
    for (let ring = 0; builder && ring <= CASTLE.search; ring++) {
      for (let i = -ring; i <= ring; i++) for (let k = -ring; k <= ring; k += Math.abs(i) === ring || !ring ? 1 : 2 * ring) {
        const [x, z] = [cx + i * SCALE, cz + k * SCALE];
        // what costs little is looked at first
        if (buildings.some((o) => Math.abs(o.x - x) < o.halfX + (w / 2 + 2) * SCALE && Math.abs(o.z - z) < o.halfZ + (d / 2 + 2) * SCALE)) continue;
        if (!sim.canPlace(this.owner, 'keep', x, z, 0) || !sim.sameShore(home, { x, z })) continue;
        if (!sim.isFrozen && !this.around({ x, z, halfX: (w / 2) * SCALE, halfZ: (d / 2) * SCALE }).every(([a, b]) => sim.canPlace(this.owner, 'moat', a, b, 0))) continue;
        this.pay(cost);
        sim.issue({ type: 'place', owner: this.owner, building: 'keep', x, z, turns: 0, units: [builder.id], queue: false });
        return true;
      }
    }
    return false;
  }

  /** The squares all around a building. */
  private around({ x, z, halfX, halfZ }: { x: number; z: number; halfX: number; halfZ: number }): [number, number][] {
    const [a, b] = [halfX / SCALE + 0.5, halfZ / SCALE + 0.5];
    const cells: [number, number][] = [];
    for (let i = -a; i <= a; i++) for (let k = -b; k <= b; k++) if (Math.abs(i) === a || Math.abs(k) === b) cells.push([x + i * SCALE, z + k * SCALE]);
    return cells;
  }

  /** A moat around the finished castle, and a drawbridge at its door. */
  private surround(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    const keep = buildings.find((b) => b.type === 'keep' && b.done);
    if (!keep || sim.isFrozen || !this.can('moat') || USELESS[this.owner].includes('moat') || buildings.some((b) => b.type === 'drawbridge')) return false;
    if ([...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && away(u, keep) < AT_BRIDGE * SCALE)) return false;
    const moat = buildings.filter((b) => b.type === 'moat');
    const cost = BUILDINGS[this.owner];
    if (!moat.length) {
      const cells = this.around(keep).filter(([x, z]) => sim.canPlace(this.owner, 'moat', x, z, 0));
      const wood = cost.moat.cost.wood! * cells.length;
      if (!cells.length || !this.affords({ wood: wood + CASTLE.wood })) return false;
      const diggers = [...citizens].filter((u) => !u.jobs.length && !this.isCalled(u.id)).sort((a, b) => away(a, keep) - away(b, keep) || a.id - b.id).slice(0, 3);
      if (!diggers.length || !this.pay({ wood })) return false;
      sim.issue({ type: 'wall', owner: this.owner, units: diggers.map((u) => u.id), cells, queue: false, piece: 'moat' });
      return true;
    }
    if (!this.can('drawbridge') || moat.some((b) => !b.done) || !this.affords(cost.drawbridge.cost)) return false;
    const [x, z] = [keep.x, keep.z + keep.halfZ + SCALE / 2];
    const builder = sim.canPlace(this.owner, 'drawbridge', x, z, 1) ? this.builder(citizens, { x, z: z + SCALE }) : undefined;
    if (!builder || !this.pay(cost.drawbridge.cost)) return false;
    sim.issue({ type: 'place', owner: this.owner, building: 'drawbridge', x, z, turns: 1, units: [builder.id], queue: false });
    return true;
  }

  /** Up with the bridge when several enemies stand before it. */
  private hoist(sim: Sim, enemies: SimUnit[], buildings: SimBuilding[]): void {
    for (const b of buildings) {
      if (b.type !== 'drawbridge' || !b.done) continue;
      const near = enemies.filter((u) => !isPeaceful(u.kind) && away(u, b) < DANGER * SCALE).length;
      const up = near >= WORTH || (!!b.raised && near > 0);
      if (up !== !!b.raised) sim.issue({ type: 'hoist', owner: this.owner, building: b.id, up });
    }
  }

  /** One star fort, once the village earns well and has stone lying around. */
  private fortify(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const { cost } = BUILDINGS[this.owner].fort;
    // it takes a lot of ground, so not at every thought
    if (this.level === 'easy' || !this.can('fort') || sim.time % (10 * TICKS_PER_SECOND) !== 0 || citizens.length < 24 || !buildings.some((b) => b.type === 'mill') || buildings.some((b) => b.type === 'fort') || this.lacksWorkshop(sim, buildings)) return false;
    return this.affords({ ...cost, stone: cost.stone! + 200 }) && this.place(sim, 'fort', this.builder(citizens, home), home, buildings, 40) && this.pay(cost);
  }

  /** The gate that looks at the enemy grows into a tower, when there is stone left over and nobody attacks. */
  private raise(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    const { cost } = BUILDINGS[this.owner].towngate;
    if (this.level === 'easy' || !TOWN_GATES.includes(this.owner) || !this.can('towngate') || citizens.length < 16 || buildings.some((b) => b.type === 'towngate')) return false;
    const gate = this.front(sim, buildings);
    if (gate?.type !== 'gate' || !this.affords({ ...cost, stone: cost.stone! + 100 })) return false;
    if ([...sim.units.values()].some((u) => sim.hostile(u.owner, this.owner) && away(u, gate) < AT_BRIDGE * SCALE)) return false;
    const builder = this.builder(citizens, gate);
    if (!builder || !sim.canPlace(this.owner, 'towngate', gate.x, gate.z, gate.turns) || !this.pay(cost)) return false;
    sim.issue({ type: 'place', owner: this.owner, building: 'towngate', x: gate.x, z: gate.z, turns: gate.turns, units: [builder.id], queue: false });
    return true;
  }

  /** Beside the dock, when there is a lot of stone left over. */
  private kindleLight(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    const dock = buildings.find((b) => b.type === 'dock' && b.done);
    const { cost } = BUILDINGS[this.owner].lighthouse;
    // to look for a place takes long, so not at every thought
    if (!dock || !this.can('lighthouse') || sim.time % (10 * TICKS_PER_SECOND) !== 0 || citizens.length < 20 || buildings.some((b) => b.type === 'lighthouse') || this.lacksWorkshop(sim, buildings)) return false;
    if (!this.affords({ wood: PLENTY_OF_WOOD, stone: 3 * cost.stone! })) return false;
    const builder = this.builder(citizens, dock);
    // the dock itself stands in the water
    return builder !== undefined && this.place(sim, 'lighthouse', builder, dock, buildings, 14, builder) && this.pay(cost);
  }

  /** What lies around in heaps goes for gold, and gold for what is missing. */
  private barter(sim: Sim, buildings: SimBuilding[]): void {
    const stock = sim.stock[this.owner];
    // the higher the heap, the more often
    const often = Math.max(stock.food, stock.wood, stock.stone) > 2 * HEAPS ? 3 : 10;
    if (sim.time % (often * TICKS_PER_SECOND) !== 0 || !buildings.some((b) => b.type === 'market' && b.done)) return;
    const wanted = this.saving ? Math.max(PURSE, RESEARCH[this.nextAge(sim)]!.cost.gold ?? 0) : PURSE;
    const goods = ([...['food', 'wood', 'stone'] as const]).sort((a, b) => stock[b] - stock[a]);
    const [most, least] = [goods[0]!, goods.at(-1)!];
    // without any gold there are no soldiers: then half a heap will do
    const heap = stock.gold < SCARCE ? HEAPS / 2 : HEAPS;
    if (stock.gold < wanted && stock[most] > heap) sim.issue({ type: 'market', owner: this.owner, deal: 'sell', resource: most });
    else if (stock.gold > HEAPS && stock[least] < SCARCE) sim.issue({ type: 'market', owner: this.owner, deal: 'buy', resource: least });
  }

  /** Walls across the narrow passes; the wide one stays open, or nobody could attack any more. */
  private bar(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    if (!LEVELS[this.level].towers || citizens.length < 12 || buildings.some((b) => !b.done && b.type === 'wall')) return false;
    for (const { x, z, width } of sim.passes) {
      if (width >= NARROW) continue;
      const [column, middle, reach] = [Math.round(x / SCALE), Math.round(z / SCALE), Math.ceil(width / SCALE)];
      const cells = Array.from({ length: 2 * reach + 1 }, (_, i): [number, number] => [(column + 0.5) * SCALE, (middle + i - reach + 0.5) * SCALE])
        .filter(([cx, cz]) => sim.canPlace(this.owner, 'wall', cx, cz, 0));
      const builder = cells.length ? this.builder(citizens, { x, z }) : undefined;
      const { stone = 0 } = BUILDINGS[this.owner].wall.cost;
      if (!builder || !this.pay({ stone: stone * cells.length })) continue;
      sim.issue({ type: 'wall', owner: this.owner, units: [builder.id], cells, queue: false });
      return true;
    }
    return false;
  }

  /** One citizen after the other mends what has suffered, once the enemies are gone. */
  /** A trench full of pitch in front of the gate that looks at the enemy. */
  private dig(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    if (!LEVELS[this.level].towers || this.apart || !this.can('trench') || citizens.length < 16 || buildings.some((b) => b.type === 'trench')) return false;
    const gate = buildings.find((b) => b.type === 'towngate' && b.done) ?? this.front(sim, buildings);
    const enemy = gate && this.enemyCentre(sim, home);
    if (!enemy || !isGate(gate.type)) return false;
    const [dx, dz] = [enemy.x - gate.x, enemy.z - gate.z];
    const flat = Math.abs(dx) >= Math.abs(dz);
    const cell = (n: number) => (Math.floor(n / SCALE) + 0.5) * SCALE;
    const cells = Array.from({ length: 7 }, (_, i): [number, number] => {
      const [ahead, across] = [TRENCH * SCALE * Math.sign(flat ? dx : dz), (i - 3) * SCALE];
      return flat ? [cell(gate.x + ahead), cell(gate.z + across)] : [cell(gate.x + across), cell(gate.z + ahead)];
    }).filter(([x, z]) => sim.canPlace(this.owner, 'trench', x, z, 0));
    const builder = cells.length >= 4 ? this.builder(citizens, gate) : undefined;
    const { wood = 0 } = BUILDINGS[this.owner].trench.cost;
    if (!builder || this.purse.wood < wood * cells.length || !this.pay({ wood: wood * cells.length })) return false;
    sim.issue({ type: 'wall', owner: this.owner, units: [builder.id], cells, queue: false, piece: 'trench' });
    return true;
  }

  /** With the trench ready, a few covered pits on the way to it. */
  private lay(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const pits = buildings.filter((b) => b.type === 'pit');
    if (pits.length >= PITS.count || this.purse.wood < PITS.spare || pits.some((b) => !b.done) || !this.can('pit') || !buildings.some((b) => b.type === 'trench' && b.done)) return false;
    const gate = buildings.find((b) => b.type === 'towngate' && b.done) ?? this.front(sim, buildings);
    const enemy = gate && this.enemyCentre(sim, home);
    if (!enemy || !isGate(gate.type)) return false;
    const [dx, dz] = [enemy.x - gate.x, enemy.z - gate.z];
    const flat = Math.abs(dx) >= Math.abs(dz);
    const cell = (n: number) => (Math.floor(n / SCALE) + 0.5) * SCALE;
    const [ahead, across] = [PITS.ahead * SCALE * Math.sign(flat ? dx : dz), (pits.length - 1) * 2 * SCALE];
    const [x, z] = flat ? [cell(gate.x + ahead), cell(gate.z + across)] : [cell(gate.x + across), cell(gate.z + ahead)];
    const builder = sim.canPlace(this.owner, 'pit', x, z, 0) ? this.builder(citizens, gate) : undefined;
    if (!builder || !this.pay(BUILDINGS[this.owner].pit.cost)) return false;
    sim.issue({ type: 'place', owner: this.owner, building: 'pit', x, z, turns: 0, units: [builder.id], queue: false });
    return true;
  }

  /** Enemies in the own trench, and hardly any of the own people: an archer shoots at the pitch. */
  /** Pitch on whoever stands before the gate, once it is worth it. */
  private scald(sim: Sim, enemies: SimUnit[], buildings: SimBuilding[]): void {
    for (const gate of buildings) {
      if (gate.type !== 'gate' || !gate.done || sim.pitchIn(gate)) continue;
      const below = enemies.filter((u) => !u.post && !isBoat(u.kind) && away(u, gate) < (1 + PITCH.reach) * SCALE);
      const worth = below.length >= WORTH || below.some((u) => TRAINING[u.owner][u.kind]?.building === 'siege_workshop');
      if (worth && [...sim.units.values()].some((u) => u.post?.wall === gate.id) && sim.stock[this.owner].wood >= PITCH.wood) sim.issue({ type: 'pour', owner: this.owner, building: gate.id });
    }
  }

  private kindle(sim: Sim, mine: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[]): void {
    if (sim.pours) return;
    const ready = buildings.filter((b) => b.type === 'trench' && b.done && !b.burning);
    if (!ready.length) return;
    const around = (u: SimUnit) => ready.some((b) => away(u, b) < 1.1 * SCALE);
    const inside = enemies.filter((u) => !isBoat(u.kind) && around(u));
    if (inside.length < WORTH || mine.filter(around).length * 3 > inside.length) return;
    const at = nearest(ready, inside[0]!)!;
    const archer = nearest(mine.filter((u) => FIGHTERS[this.owner][u.kind]?.weapon === 'arrow' && away(u, at) < 9 * SCALE), at);
    if (archer && archer.foe !== at.id) sim.issue({ type: 'attack', owner: this.owner, units: [archer.id], target: at.id });
  }

  /** Guns with a burst barrel come home, and there somebody mends them. */
  private patch(sim: Sim, citizens: SimUnit[], home: SimBuilding): boolean {
    for (const gun of sim.units.values()) {
      if (gun.owner !== this.owner || !gun.split) continue;
      if (Math.hypot(gun.x - home.x, gun.z - home.z) > 12 * SCALE) {
        if (gun.state === 'idle') sim.issue({ type: 'move', owner: this.owner, units: [gun.id], targets: [[home.x, home.z + home.halfZ + 2 * SCALE]] });
        continue;
      }
      if (sim.stock[this.owner].gold < BURST.gold || citizens.some((u) => u.fixes === gun.id)) continue;
      const smith = this.builder(citizens, gun);
      if (!smith) return false;
      sim.issue({ type: 'fix', owner: this.owner, units: [smith.id], target: gun.id });
      return true;
    }
    return false;
  }

  private repair(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): boolean {
    const broken = buildings.filter((b) => b.done && b.type !== 'farm' && b.type !== 'trench' && b.damage > healthOfType(this.owner, b.type) / 10 && !citizens.some((u) => u.jobs.includes(b.id)));
    const enemies = [...sim.units.values()].filter((u) => sim.hostile(u.owner, this.owner) && !sim.isUnseen(u));
    // fire does not wait for a quiet hour
    const fire = buildings.find((b) => b.blaze && citizens.filter((u) => u.jobs[0] === b.id).length < 3);
    if (fire && !this.intruders(enemies, buildings, sim).some((u) => Math.hypot(u.x - fire.x, u.z - fire.z) < 6 * SCALE)) {
      const helper = this.builder(citizens, fire);
      if (helper) sim.issue({ type: 'construct', owner: this.owner, units: [helper.id], building: fire.id, queue: false });
      if (helper) return true;
    }
    if (!broken.length || this.intruders(enemies, buildings, sim).length) return false;
    const builder = this.builder(citizens, broken[0]!);
    if (builder) sim.issue({ type: 'construct', owner: this.owner, units: [builder.id], building: broken[0]!.id, queue: false });
    return builder !== undefined;
  }

  /** A settlement at the edge of the wood, and one where gold is when it is only left far from every store. */
  private settle(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const stores = buildings.filter((b) => STORES.includes(b.type));
    for (const [source, reach, most] of [['gold', MINE_REACH, Infinity], ['wood', WOOD_REACH, 3]] as const) {
      if (stores.length > most || (source === 'wood' && citizens.length < 10)) continue;
      const places = [...sim.deposits.values()].filter((d) => d.source === source && this.isInReach(sim, d, home, source === 'gold' ? citizens.length : 0) && sim.sameShore(d, home));
      const served = places.filter((d) => stores.some((b) => away(b, d) < reach * SCALE));
      // one mine does not have room for everybody in a big village
      const enough = source === 'gold' && citizens.length >= LEVELS[this.level].scholars ? 2 : 1;
      const place = nearest(places.filter((d) => !served.includes(d)), home);
      if (!place || served.length >= enough || !this.pay(BUILDINGS[this.owner].settlement.cost)) continue;
      return this.place(sim, 'settlement', this.builder(citizens, place), place, buildings);
    }
    return false;
  }

  /** Tick of the last progress. */
  private learnt = 0;

  /** What brings the next age, or the last one there is. */
  private nextAge(sim: Sim): 'gunpowder' | 'revolution' | 'industry' {
    const [age, last] = [sim.age[this.owner], sim.lastAge(this.owner)];
    return age >= 3 && last >= 4 ? 'industry' : age >= 2 && last >= 3 ? 'revolution' : 'gunpowder';
  }

  /** Saves up for the next age once the village stands and nobody attacks it. */
  private advance(sim: Sim, citizens: SimUnit[], soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[]): void {
    const plan = LEVELS[this.level];
    const goesOn = this.saving;
    const next = this.nextAge(sim);
    this.saving = false;
    if (sim.time < (this.start + plan[next]) * TICKS_PER_SECOND || citizens.length < plan.scholars) return;
    // saving stops the training, so there should be some soldiers first, but not for ever
    if (soldiers.length < plan.wave * (goesOn ? 1 : 1.5) && sim.time < (this.start + plan[next] + PATIENCE) * TICKS_PER_SECOND) return;
    // and first of all it makes something of the age it is in
    const fresh = soldiers.filter((u) => (TRAINING[this.owner][u.kind]?.age ?? 1) === sim.age[this.owner]).length;
    if (sim.age[this.owner] > 1 && fresh < plan.wave / 2 && sim.time < (this.start + plan[next] + PATIENCE) * TICKS_PER_SECOND) return;
    const { building, needs, cost } = RESEARCH[next]!;
    const centre = buildings.find((b) => b.done && b.type === building);
    if (!centre || !buildings.some((b) => b.done && b.type === needs) || !sim.canResearch(this.owner, next)) return;
    if (this.intruders(enemies, buildings, sim).length) return;
    this.saving = !this.pay(cost);
    if (!this.saving) sim.issue({ type: 'train', owner: this.owner, building: centre.id, kind: next, count: 1 });
  }

  /** One progress after the other, as long as nobody attacks. For weapons it puts the money aside. */
  private learn(sim: Sim, citizens: SimUnit[], soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[]): void {
    const plan = LEVELS[this.level];
    if (sim.time < (this.start + plan.learn) * TICKS_PER_SECOND || sim.techs[this.owner].length >= plan.techs || citizens.length < plan.citizens * 0.5) return;
    if ([...EARNS, ...ARMS, ...LETTERS].some((kind) => sim.progress(this.owner, kind) === 'running') || this.intruders(enemies, buildings, sim).length) return;
    const can = (k: string) => sim.canResearch(this.owner, k) && buildings.some((b) => b.done && teaches(b.type, k));
    const peace = ['open', 'running'].includes(sim.progress(this.owner, 'gunpowder'));
    // the first new soldiers come before
    if (sim.time - this.learnt < (EARNS.some(can) ? LEARN_PAUSE / 4 : LEARN_PAUSE) * TICKS_PER_SECOND) return;
    const kind = EARNS.find(can) ?? (peace || this.saving || soldiers.length < plan.wave + 2 * ARMS.filter((k) => sim.techs[this.owner].includes(k)).length ? undefined : ARMS.find(can) ?? LETTERS.find(can));
    if (!kind) return;
    const { cost } = RESEARCH[kind]!;
    if (!this.pay(cost)) return;
    this.learnt = sim.time;
    const place = buildings.filter((b) => b.done && teaches(b.type, kind)).sort((a, b) => a.queue.length - b.queue.length || Number(b.type === 'smithy') - Number(a.type === 'smithy'))[0]!;
    sim.issue({ type: 'train', owner: this.owner, building: place.id, kind, count: 1 });
  }

  private affords(cost: Partial<Stock>): boolean {
    return Object.entries(cost).every(([r, n]) => this.purse[r as Resource] >= n);
  }

  /** The citizens hide when raiders are in the village and nobody is there to stop them, and come out as soon as it is quiet. */
  private ring(sim: Sim, home: SimBuilding, citizens: SimUnit[], soldiers: SimUnit[], enemies: SimUnit[]): void {
    if (this.level === 'easy') return;
    const near = (u: SimUnit) => away(u, home) < RAID * SCALE && !isPeaceful(u.kind);
    // whoever stands before a closed wall does not keep them from their work
    const raiders = enemies.filter((u) => near(u) && sim.reaches(u, home)).length;
    if (sim.sheltered(this.owner)) {
      if (!raiders || soldiers.filter(near).length >= raiders) sim.issue({ type: 'bell', owner: this.owner, calm: true });
    } else if (raiders > 2 && raiders > 2 * soldiers.filter(near).length && enemies.some((e) => citizens.some((c) => e.foe === c.id))) sim.issue({ type: 'bell', owner: this.owner });
  }

  protected intruders(enemies: SimUnit[], buildings: SimBuilding[], _sim: Sim): SimUnit[] {
    return enemies.filter((e) => buildings.some((b) => away(e, b) < DANGER * SCALE));
  }

  /** The nearest citizen who is not building already, idle ones first. */
  private builder(citizens: SimUnit[], place: { x: number; z: number }): SimUnit | undefined {
    const free = citizens.filter((u) => !u.jobs.length && !u.fixes && !this.isCalled(u.id));
    return nearest(free.filter((u) => u.state === 'idle'), place) ?? nearest(free, place);
  }

  /** On the first free spot around the centre, with a lane to the next building so that nobody gets shut in. */
  private place(sim: Sim, type: BuildingType, builder: SimUnit | undefined, home: { x: number; z: number }, buildings: SimBuilding[], most = 26, from: { x: number; z: number } = home, suits = (_x: number, _z: number) => true): boolean {
    if (!builder) return false;
    const [w, d] = BUILDINGS[this.owner][type].size;
    const lane = type === 'farm' ? 0.25 : 1;
    const start = Math.round(home.x / GRID);
    const startZ = Math.round(home.z / GRID);
    for (let ring = 5; ring <= most; ring++) {
      for (let i = -ring; i <= ring; i++) {
        for (const [a, b] of [[i, ring], [i, -ring], [ring, i], [-ring, i]] as const) {
          const [x, z] = [(start + a) * GRID, (startZ + b) * GRID];
          if (!sim.canPlace(this.owner, type, x, z, 0) || !sim.sameShore(from, { x, z }) || !suits(x, z)) continue;
          if (buildings.some((o) => Math.abs(o.x - x) < o.halfX + (w / 2 + lane) * SCALE && Math.abs(o.z - z) < o.halfZ + (d / 2 + lane) * SCALE)) continue;
          sim.issue({ type: 'place', owner: this.owner, building: type, x, z, turns: 0, units: [builder.id], queue: false });
          return true;
        }
      }
    }
    return false;
  }

  /** Trains one unit where the queue is shortest, if there is money and room for it. */
  private trainer(sim: Sim, buildings: SimBuilding[]): (kind: string) => boolean {
    let { now, limit } = sim.population(this.owner);
    return (kind) => {
      const rule = TRAINING[this.owner][kind]!;
      const school = buildings.filter((b) => b.done && b.type === rule.building).sort((a, b) => a.queue.length - b.queue.length || a.id - b.id)[0];
      if (!school || school.queue.length > 1 || now >= limit || !this.pay(rule.cost)) return false;
      now++;
      sim.issue({ type: 'train', owner: this.owner, building: school.id, kind, count: 1 });
      return true;
    };
  }

  /** One for every ten soldiers, and each of them goes with somebody, first of all with the hero. */
  private callDruids(sim: Sim, druids: SimUnit[], soldiers: SimUnit[], train: (kind: string) => boolean): void {
    if (!this.can('druid') || !TRAINING[this.owner].druid) return;
    if (!this.saving && druids.length < Math.min(3, Math.floor(soldiers.length / 10)) && this.canPay('druid')) train('druid');
    const wards = [...soldiers].filter((u) => !u.post && !u.scout && TRAINING[this.owner][u.kind]?.building !== 'siege_workshop').sort((a, b) => Number(isHero(b.kind)) - Number(isHero(a.kind)) || a.id - b.id);
    if (!wards.length) return;
    druids.forEach((d, i) => {
      if (d.ward !== undefined && sim.units.has(d.ward)) return;
      sim.issue({ type: 'guard', owner: this.owner, units: [d.id], ward: wards[(i * 7) % wards.length]!.id });
    });
  }

  /** Opens a gate when the soldiers wait before it, and otherwise goes where nobody is on guard. */
  private sendSpy(sim: Sim, spies: SimUnit[], soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[], train: (kind: string) => boolean): void {
    if (this.level === 'easy' || !this.can('spy')) return;
    const learning = buildings.some((b) => b.queue.includes('spy'));
    if (!spies.length && !learning && !this.saving && soldiers.length >= SPY_FROM && sim.time >= this.nextSpy && this.canPay('spy') && train('spy')) this.nextSpy = sim.time + SPY_AGAIN * TICKS_PER_SECOND;
    const spy = spies.find((u) => !u.plot && !u.target && !sim.preachesIn(u) && sim.isUnseen(u));
    if (!spy) return;
    const watched = (b: SimBuilding) => enemies.some((u) => !isPeaceful(u.kind) && away(u, b) < 3 * SCALE);
    const goals = [...sim.buildings.values()].filter((b) => sim.plotFor(this.owner, b));
    const gate = goals.find((b) => isGate(b.type) && soldiers.filter((u) => away(u, b) < 9 * SCALE).length >= 4);
    const goal = gate ?? nearest(goals.filter((b) => !isGate(b.type) && !watched(b) && sim.reaches(spy, b)), spy);
    if (goal) sim.issue({ type: 'sabotage', owner: this.owner, units: [spy.id], target: goal.id });
  }

  /**
   * It knows the map anyway, but his dog smells pits and whoever lies in ambush:
   * he looks around, and once the soldiers set out he goes with them.
   */
  private sendScout(sim: Sim, scouts: SimUnit[], soldiers: SimUnit[], buildings: SimBuilding[], train: (kind: string) => boolean): void {
    if (this.level === 'easy' || !this.can('scout')) return;
    const learning = buildings.some((b) => b.queue.includes('scout'));
    if (!scouts.length && !learning && (soldiers.length >= SCOUT_FROM || this.attackers.size >= WORTH) && sim.time >= this.nextScout && this.canPay('scout') && train('scout')) this.nextScout = sim.time + SCOUT_AGAIN * TICKS_PER_SECOND;
    if (this.attackers.size < WORTH) return;
    for (const scout of scouts) {
      if (this.attackers.has(scout.ward ?? -1) && sim.units.has(scout.ward!)) continue;
      const ward = nearest(soldiers.filter((u) => this.attackers.has(u.id) && !u.post && !ENGINES.includes(u.kind) && sim.reaches(scout, u)), scout);
      if (ward) sim.issue({ type: 'guard', owner: this.owner, units: [scout.id], ward: ward.id });
    }
  }

  /** When the next aeroplane may be bought, and when one takes off again. */
  private nextPlane = 0;
  private nextFlight = 0;

  /** First it explores the map, later it looks at what the enemy is doing. */
  private takeOff(sim: Sim, planes: SimUnit[], buildings: SimBuilding[], train: (kind: string) => boolean): void {
    if (this.level === 'easy' || !this.can('monoplane') || sim.isStormy) return;
    if (!planes.length && sim.time >= this.nextPlane && !this.saving && buildings.some((b) => b.type === 'airfield' && b.done && !b.queue.length) && this.canPay('monoplane') && train('monoplane')) this.nextPlane = sim.time + 300 * TICKS_PER_SECOND;
    const plane = planes.find((u) => u.state === 'idle' && !u.scout);
    if (!plane || sim.time < this.nextFlight) return;
    this.nextFlight = sim.time + 90 * TICKS_PER_SECOND;
    const home = buildings.find((b) => b.type === 'airfield' && b.done);
    // shot to pieces: it is mended beside the airfield
    if (home && plane.health * 2 < FIGHTERS[this.owner].monoplane!.health) return sim.issue({ type: 'move', owner: this.owner, units: [plane.id], targets: [[home.x, home.z]] });
    if (sim.sight[this.owner].unknown().length > 12) return sim.issue({ type: 'explore', owner: this.owner, units: [plane.id] });
    const foe = nearest([...sim.buildings.values()].filter((b) => b.type === 'town_center' && sim.hostile(b.owner, this.owner)), plane);
    // bombs for what nobody guards who can shoot upwards
    const guards = [...sim.units.values()].filter((u) => sim.hostile(u.owner, this.owner) && hitsSky(FIGHTERS[u.owner][u.kind]!));
    const prey = nearest([...sim.buildings.values()].filter((b) => BURNS.includes(b.type) && b.done && !b.blaze && sim.hostile(b.owner, this.owner) && !guards.some((u) => away(u, b) < 7 * SCALE)), plane);
    if (prey && sim.canAttack(plane, prey)) return sim.issue({ type: 'attack', owner: this.owner, units: [plane.id], target: prey.id });
    if (foe && home) sim.issue({ type: 'move', owner: this.owner, units: [plane.id], targets: [[foe.x, foe.z]] });
  }

  /** One stays at the church and copies books, another goes with the soldiers; both talk to whoever comes near. */
  private callMonks(sim: Sim, monks: SimUnit[], soldiers: SimUnit[], enemies: SimUnit[], train: (kind: string) => boolean): void {
    if (this.level === 'easy' || !this.can('monk') || !TRAINING[this.owner].monk) return;
    if (!this.saving && monks.length < Math.min(2, Math.floor(soldiers.length / 14)) && this.canPay('monk')) train('monk');
    monks.forEach((monk, i) => {
      if (monk.sermon) return;
      const man = sim.preachesIn(monk) ? undefined : nearest(enemies.filter((u) => sim.canPreach(monk, u) && away(u, monk) < 5 * SCALE), monk);
      if (man) return sim.issue({ type: 'convert', owner: this.owner, units: [monk.id], target: man.id });
      if (i === 0 || (monk.ward !== undefined && sim.units.has(monk.ward))) return;
      const ward = soldiers.find((u) => !u.post && !u.scout && TRAINING[this.owner][u.kind]?.building !== 'siege_workshop');
      if (ward) sim.issue({ type: 'guard', owner: this.owner, units: [monk.id], ward: ward.id });
    });
  }

  /** One musician, one ambulance goes with the army, and in the dark a searchlight. */
  private callHelpers(sim: Sim, mine: SimUnit[], soldiers: SimUnit[], train: (kind: string) => boolean): void {
    if (this.level === 'easy') return;
    for (const kind of ['musician', 'ambulance', 'searchlight']) {
      const rule = TRAINING[this.owner][kind];
      if (!rule || !this.can(kind)) continue;
      const own = mine.filter((u) => u.kind === kind);
      if (!this.saving && !own.length && soldiers.length >= 10 && (kind !== 'searchlight' || sim.isNight) && sim.knows(this.owner, rule) && this.canPay(kind)) train(kind);
      for (const helper of own) {
        if (helper.ward !== undefined && sim.units.has(helper.ward)) continue;
        const free = soldiers.filter((u) => !u.post && !u.scout && !isBoat(u.kind));
        const ward = free.find((u) => this.attackers.has(u.id)) ?? free[0];
        if (ward) sim.issue({ type: 'guard', owner: this.owner, units: [helper.id], ward: ward.id });
      }
    }
  }

  private recruit(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[], train: (kind: string) => boolean): void {
    const plan = LEVELS[this.level];
    const learning = (kind: string) => buildings.reduce((n, b) => n + b.queue.filter((k) => k === kind).length, 0);
    if (soldiers.length >= Math.min(plan.army, this.most)) return;
    // of each kind the same, but more of the kind that beats what the enemy has most of
    const weapon = (civ: Civ, kind: string) => FIGHTERS[civ][kind]!.weapon;
    const theirs = new Map<string, number>();
    for (const u of enemies) if (!isPeaceful(u.kind)) theirs.set(weapon(u.owner, u.kind), (theirs.get(weapon(u.owner, u.kind)) ?? 0) + 1);
    const most = [...theirs].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
    // guns against aircraft only once there are any, and not more than two
    const flying = enemies.some((u) => isAircraft(u.kind)) && soldiers.filter((u) => u.kind === 'skygun').length + learning('skygun') < 2;
    const known = Object.keys(TRAINING[this.owner]).filter((k) => (k !== 'skygun' || flying) && !isPeaceful(k) && !isBoat(k) && k !== 'siege_tower' && !isHero(k) && this.can(k) && sim.knows(this.owner, TRAINING[this.owner][k]!) && buildings.some((b) => b.done && b.type === TRAINING[this.owner][k]!.building));
    // nobody learns the pike any more once there are muskets with bayonets
    const up = known.filter((k) => !(known.includes(OUTDATED[k]!) && !(k === 'guard' && weapon(this.owner, k) === 'gun')));
    const wanted = (kind: string) => {
      const have = soldiers.filter((u) => u.kind === kind).length + learning(kind);
      return have / (most && BEATS[weapon(this.owner, kind)] === most ? 2 : 1);
    };
    // the engines take turns, and all together there are only a few of them
    const engines = ENGINES.reduce((n, kind) => n + soldiers.filter((u) => u.kind === kind).length + learning(kind), 0);
    // while the workshop is busy, everybody else goes on
    const free = buildings.some((b) => b.done && b.type === 'siege_workshop' && !b.queue.length);
    const room = free && (engines + 1) * PER_ENGINE <= soldiers.length - engines;
    const kinds = up.filter((k) => ENGINES.includes(k) === room);
    if (!kinds.length) kinds.push(...up);
    // whoever has wagons is known for them, so they come before the other engines
    kinds.sort((a, b) => wanted(a) - wanted(b) || Number(b === 'wagon') - Number(a === 'wagon') || Number(LATER.includes(a)) - Number(LATER.includes(b)) || (a < b ? -1 : 1));
    const [first] = kinds;
    if (!first) return;
    // no wood for archers: then somebody else who can be paid, as long as it does not get too one-sided
    // engines and cannons are dear, for them it waits
    // and for the first of a kind too, once there are enough others to stand guard
    const waits = TRAINING[this.owner][first]!.building === 'siege_workshop' || (soldiers.length >= ENOUGH && wanted(first) === 0);
    train((waits ? undefined : kinds.find((kind) => this.canPay(kind) && wanted(kind) <= wanted(first) + UNEVEN)) ?? first);
  }

  /** Work for everybody without any, and now and then somebody changes to what is short. */
  private employ(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding, boats: SimUnit[]): void {
    // a boat brings about as much as two citizens
    const workers: Record<Resource, SimUnit[]> = { food: boats.flatMap((u) => (u.gather === null ? [] : [u, u])), wood: [], gold: [], stone: [] };
    for (const u of citizens) {
      const at = sim.deposits.get(u.gather ?? -1);
      if (at) workers[at.resource].push(u);
    }
    const stock = sim.stock[this.owner];
    // the first soldiers, the hero and usually the second age come before the quarry
    const settled = sim.age[this.owner] >= Math.min(2, LAST_AGE[this.owner]) || sim.time >= (this.start + CASTLE.after * 60) * TICKS_PER_SECOND;
    const castle = !this.saving && settled && stock.stone < BUILDINGS[this.owner].keep.cost.stone! && this.wantsCastle(sim, citizens, buildings);
    // twice as much stone lies there then before others take their place
    const enough = (r: Resource) => (castle && r === 'stone' ? 500 : 250) + (this.saving ? (RESEARCH[this.nextAge(sim)]!.cost[r] ?? 0) / 2 : 0);
    const usual = citizens.length >= LEVELS[this.level].scholars ? GROWN : GROWING;
    const shares = castle ? { ...usual, stone: CASTLE.quarry } : usual;
    const need = (r: Resource) => (workers[r].length * (1 + stock[r] / enough(r))) / shares[r];
    const order = () => (Object.keys(shares) as Resource[]).sort((a, b) => need(a) - need(b));
    const idle = citizens.filter((u) => u.state === 'idle' && !u.fixes && !u.jobs.length && u.gather === null && !sim.isCalled(u.id) && !sim.railsAt(u));
    const [short, ...rest] = order();
    const rich = rest.at(-1)!;
    if (!idle.length && sim.time % (6 * TICKS_PER_SECOND) === 0 && need(rich) > 1.5 * need(short!) + 0.4) {
      // fields are only left when there is plenty
      const plenty = stock.food > 2 * enough('food');
      const mover = workers[rich].find((u) => !isBoat(u.kind) && (plenty || sim.deposits.get(u.gather!)?.source !== 'farm') && (u.load?.amount ?? 0) < LIGHT);
      if (mover) idle.push(mover);
    }
    for (const unit of idle) {
      for (const resource of order()) {
        if (!this.gather(sim, unit, resource, citizens, buildings, home)) continue;
        workers[resource].push(unit);
        break;
      }
    }
  }

  /** In the new age the workshop comes before fields and progress, or there would never be enough wood for it. */
  private lacksWorkshop(sim: Sim, buildings: SimBuilding[]): boolean {
    return sim.age[this.owner] >= 2 && !buildings.some((b) => b.type === 'siege_workshop');
  }

  /** One hunter after the other gets a field of his own as soon as there is wood for it. */
  private settleDown(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): void {
    if (sim.time % (5 * TICKS_PER_SECOND) !== 0 || !this.can('farm') || buildings.some((b) => b.type === 'farm' && !b.done)) return;
    if (this.lacksWorkshop(sim, buildings)) return;
    if (buildings.filter((b) => b.type === 'farm').length >= LEVELS[this.level].farms) return;
    const hunter = citizens.find((u) => isDeer(sim.deposits.get(u.gather ?? -1)) && (u.load?.amount ?? 0) < LIGHT);
    if (!hunter || !this.affords(BUILDINGS[this.owner].farm.cost)) return;
    this.pay(BUILDINGS[this.owner].farm.cost);
    this.place(sim, 'farm', hunter, nearest(buildings.filter((b) => b.done && STORES.includes(b.type)), hunter) ?? home, buildings);
  }

  /** Only gold is worth a long way: wood and stone last, and without gold there are no soldiers. */
  protected isInReach(sim: Sim, d: SimDeposit, home: SimBuilding, citizens: number): boolean {
    const far = away(d, home);
    if (far <= GATHER_REACH * SCALE) return true;
    if (d.source !== 'gold' || far > FAR_REACH * SCALE || citizens < LEVELS[this.level].scholars) return false;
    const enemy = this.enemyCentre(sim, home);
    return !enemy || far < away(d, enemy);
  }

  private gather(sim: Sim, unit: SimUnit, resource: Resource, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const stores = buildings.filter((b) => b.done && STORES.includes(b.type));
    const dens = sim.dens();
    const open = (d: SimDeposit) => {
      if (!SOURCES[resource].includes(d.source) || (d.animal && (sim.spared || speciesOf(d.key).bite)) || dens.some((den) => nearDen(den, d))) return false;
      if (d.farm !== null && sim.buildings.get(d.farm)?.owner !== this.owner) return false;
      if (!this.isInReach(sim, d, home, citizens.length) || !sim.sameShore(d, unit)) return false;
      return citizens.filter((u) => u.gather === d.id).length + (this.sent.get(d.id) ?? 0) < GATHERERS[this.owner][d.source] && sim.canGather(unit, d);
    };
    const store = nearest(stores, unit) ?? home;
    const goal = nearest([...sim.deposits.values()].filter(open), store);
    const fields = buildings.filter((b) => b.type === 'farm').length;
    // sheep stand still behind the houses; measured: a field brings twice as much as running after the deer
    const far = !goal || isDeer(goal);
    if (resource === 'food' && far && fields < LEVELS[this.level].farms && this.can('farm')) {
      if (this.pay(BUILDINGS[this.owner].farm.cost)) {
        if (this.place(sim, 'farm', unit, store, buildings)) return true;
      } else if (citizens.filter((u) => ['hunt', 'forage', 'farm'].includes(sim.deposits.get(u.gather ?? -1)?.source ?? '')).length >= FEEDERS) return false; // wood for the field first
    }
    if (!goal) return false;
    sim.issue({ type: 'gather', owner: this.owner, units: [unit.id], deposit: goal.id });
    this.sent.set(goal.id, (this.sent.get(goal.id) ?? 0) + 1);
    return true;
  }

  private readonly isGuard = (u: SimUnit) => ['archer', 'slinger', 'crossbow', 'gunner', 'line', 'rifleman', 'fusilier', 'cyclist'].includes(u.kind);

  /** Where the next guard should stand: first on the gate, then in the towers, then more on the gate. With every wave there are more. */
  private post(sim: Sim, soldiers: SimUnit[], buildings: SimBuilding[]): SimBuilding | undefined {
    const at = (b: SimBuilding) => (b.aboard?.length ?? 0) + soldiers.filter((u) => u.boards === b.id || u.post?.wall === b.id).length;
    const sum = (list: SimBuilding[]) => list.reduce((n, b) => n + at(b), 0);
    const [towers, walls] = [buildings.filter((b) => b.done && (isTower(b.type) || isFortress(b.type))), buildings.filter((b) => b.done && ON_WALL[b.type])];
    if (sum(towers) + sum(walls) >= GUARDS_PER_WAVE * Math.max(this.waves, this.watches)) return undefined;
    const { guards } = LEVELS[this.level];
    const front = sum(walls) < guards ? this.front(sim, buildings) : undefined;
    return (sum(walls) < guards / 2 ? front : undefined) ?? towers.find((b) => at(b) < WATCH) ?? front;
  }

  /** Guards go to their places one at a time, once the first wave has gone. */
  private man(sim: Sim, soldiers: SimUnit[], buildings: SimBuilding[]): void {
    const place = this.post(sim, soldiers, buildings);
    if (!place) return;
    const guard = nearest(soldiers.filter((u) => this.isGuard(u) && !u.boards && !u.post && !this.attackers.has(u.id) && sim.sameShore(u, place)), place);
    if (guard) sim.issue({ type: 'board', owner: this.owner, units: [guard.id], ship: place.id });
  }

  /** The gate, or without one the piece of wall, that is nearest to the enemy. */
  private front(sim: Sim, buildings: SimBuilding[]): SimBuilding | undefined {
    const home = buildings.find((b) => b.type === 'town_center');
    const enemy = home && this.enemyCentre(sim, home);
    const pieces = buildings.filter((b) => b.done && ON_WALL[b.type]);
    const gates = pieces.filter((b) => b.type === 'gate');
    return enemy && nearest(gates.length ? gates : pieces, enemy);
  }

  private enemyCentre(sim: Sim, home: SimBuilding): SimBuilding | undefined {
    return nearest([...sim.buildings.values()].filter((b) => sim.hostile(b.owner, this.owner) && b.type === 'town_center'), home);
  }

  /** All who still stand against it, the nearest first. */
  private others(sim: Sim, from: { x: number; z: number }): Civ[] {
    const distances = new Map<Civ, number>();
    for (const b of sim.buildings.values()) {
      if (!sim.hostile(b.owner, this.owner) || b.type === 'farm' || FORTIFICATIONS.includes(b.type)) continue;
      distances.set(b.owner, Math.min(distances.get(b.owner) ?? Infinity, away(b, from)));
    }
    return [...distances].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).map(([civ]) => civ);
  }

  /** Who is not on the way to an attack helps allies whose village is attacked. Tells against whom. */
  private help(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[], intruders: SimUnit[]): SimUnit[] {
    const allies = sim.pacts.friends(this.owner).slice(1);
    if (!allies.length && !this.helpers.size) return [];
    const signal = this.answer(sim, soldiers, enemies, buildings, intruders, allies);
    if (signal) return signal;
    for (const id of this.helpers) if (!sim.units.has(id)) this.helpers.delete(id);
    const armed = enemies.filter((e) => !isPeaceful(e.kind));
    const calls = allies.map((ally) => [ally, this.intruders(armed.filter((e) => sim.hostile(e.owner, ally)), [...sim.buildings.values()].filter((b) => b.owner === ally), sim)] as const);
    // the own village comes first
    const [ally, trouble] = (intruders.length ? undefined : calls.find(([, foes]) => foes.length >= (this.helpers.size ? 1 : WORTH))) ?? [null, []];
    if (!ally) this.goHome(sim, soldiers, buildings, this.helpers);
    else if (!this.helpers.size) {
      const ready = soldiers.filter((u) => !this.attackers.has(u.id) && !u.post && !u.boards && FIGHTERS[this.owner][u.kind]!.only === undefined && sim.reaches(u, trouble[0]!)).slice(GUARDS_PER_WAVE);
      if (ready.length >= WORTH) {
        for (const u of ready) this.helpers.add(u.id);
        sim.issue({ type: 'aid', owner: this.owner, to: ally });
      }
    }
    return trouble;
  }

  /** Goes where an ally has called to, fights there and stays for a while. Tells against whom, or null when nobody has called. */
  private answer(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[], intruders: SimUnit[], allies: Civ[]): SimUnit[] | null {
    const signal = sim.signals.filter((s) => allies.includes(s.owner) && s.time > this.heard).at(-1);
    if (signal) {
      this.heard = signal.time;
      const { x, z } = signal;
      const ready = intruders.length ? [] : soldiers.filter((u) => !this.attackers.has(u.id) && !u.post && !u.boards && FIGHTERS[this.owner][u.kind]!.only === undefined && sim.sameShore(u, signal)).slice(this.helpers.size ? 0 : GUARDS_PER_WAVE);
      if (ready.length >= WORTH) {
        this.helpers.clear();
        for (const u of ready) this.helpers.add(u.id);
        this.called = { x, z, until: sim.time + CALLED * TICKS_PER_SECOND, last: sim.time + LONGEST * TICKS_PER_SECOND };
        sim.issue({ type: 'move', owner: this.owner, units: ready.map((u) => u.id), targets: ready.map((_, i) => [x + ((i % 5) - 2) * SCALE, z + (Math.floor(i / 5) - 1) * SCALE] as [number, number]), fight: true });
      }
      sim.issue({ type: 'aid', owner: this.owner, to: signal.owner, ...(ready.length >= WORTH ? {} : { sorry: true as const }) });
    }
    if (!this.called) return null;
    const { called } = this;
    const foes = enemies.filter((e) => away(e, called) < MEET * SCALE);
    const fighting = foes.length > 0 || this.sites(sim, called).length > 0;
    const there = soldiers.some((u) => this.helpers.has(u.id) && away(u, called) < MEET * SCALE);
    // as long as there is something to do, but not for ever
    if (fighting && there) called.until = Math.min(called.last, sim.time + STAY * TICKS_PER_SECOND);
    if (sim.time < called.until && !intruders.length) return foes;
    this.called = null;
    this.goHome(sim, soldiers, buildings, this.helpers);
    return [];
  }

  /** Buildings of enemies around the place an ally has pointed at. */
  private sites(sim: Sim, place: { x: number; z: number }): SimBuilding[] {
    return [...sim.buildings.values()].filter((b) => sim.hostile(b.owner, this.owner) && !WALKABLE.includes(b.type) && away(b, place) < MEET * SCALE);
  }

  /** Fields of enemies that would burn now. */
  private fields(sim: Sim): SimBuilding[] {
    if (!LEVELS[this.level].raiders || !this.attackers.size) return [];
    return [...sim.buildings.values()].filter((b) => b.type === 'farm' && sim.hostile(b.owner, this.owner) && sim.wouldBurn(b));
  }

  /** Those of an attack who set the fields on fire: riders if there are any, and only with a blade in the hand. */
  private raiders(soldiers: SimUnit[]): SimUnit[] {
    const rule = (u: SimUnit) => FIGHTERS[this.owner][u.kind]!;
    const able = soldiers.filter((u) => this.attackers.has(u.id) && !isHero(u.kind) && isSoldier(this.owner, u.kind) && rule(u).range <= 1 && !u.post && !u.boards && !this.resting.has(u.id));
    if (able.length < WORTH) return [];
    return able.sort((a, b) => Number(!!rule(b).mounted) - Number(!!rule(a).mounted) || a.id - b.id).slice(0, LEVELS[this.level].raiders);
  }

  private goHome(sim: Sim, soldiers: SimUnit[], buildings: SimBuilding[], who = this.attackers): void {
    // whoever stands in a wall or a hedge fights it out there: at that pace nobody gets away
    const units = soldiers.filter((u) => who.has(u.id) && !u.post && !u.boards && !this.standing.has(u.id)).map((u) => u.id);
    for (const id of [...who]) if (!this.standing.has(id)) who.delete(id);
    if (!units.length || !buildings[0]) return;
    const { x, z } = buildings[0];
    sim.issue({ type: 'move', owner: this.owner, units, targets: units.map((_, i) => [x + ((i % 6) - 3) * SCALE, z + (5 + Math.floor(i / 6)) * SCALE] as [number, number]) });
  }

  /** The badly wounded go to the temple: the hero in the middle of a fight, the others when there is nothing to do. */
  private rest(sim: Sim, soldiers: SimUnit[], buildings: SimBuilding[], intruders: SimUnit[]): void {
    const healers = buildings.filter((b) => b.done && b.type === healerOf(this.owner));
    const going: SimUnit[] = [];
    for (const id of this.resting) if (!sim.units.has(id)) this.resting.delete(id);
    for (const u of soldiers) {
      const part = u.health / FIGHTERS[this.owner][u.kind]!.health;
      const leads = isHero(u.kind);
      const needed = intruders.length > 0 && !leads;
      if (this.resting.has(u.id)) {
        if (part >= WELL || needed || !healers.length) this.resting.delete(u.id);
        else if (u.state === 'idle' && u.foe === null) going.push(u);
      } else if (healers.length && isSoldier(this.owner, u.kind) && !u.post && !u.boards && (leads ? part < HERO_LEAVES : !needed && !this.attackers.has(u.id) && !this.helpers.has(u.id) && part < WOUNDED)) {
        this.resting.add(u.id);
        this.attackers.delete(u.id);
        this.helpers.delete(u.id);
        going.push(u);
      }
    }
    const to = new Map<SimBuilding, SimUnit[]>();
    for (const u of going) {
      const place = nearest(healers.filter((b) => sim.reaches(u, b)), u);
      if (!place) this.resting.delete(u.id);
      else if (Math.max(Math.abs(u.x - place.x) - place.halfX, Math.abs(u.z - place.z) - place.halfZ) > (TEMPLE.reach - 1) * SCALE) to.set(place, [...(to.get(place) ?? []), u]);
    }
    for (const [{ x, z, halfX }, units] of to) {
      sim.issue({ type: 'move', owner: this.owner, units: units.map((u) => u.id), targets: units.map((_, i) => [x + halfX + Math.round((1 + (i % 3) * 0.7) * SCALE), z + ((Math.floor(i / 3) % 4) - 1) * SCALE] as [number, number]) });
    }
  }

  /** Has the next victim hardly anybody left? Then it does not wait until they are more again. */
  private hasChance(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[]): boolean {
    if (this.level === 'easy' || this.apart || !this.waves || this.attackers.size) return false;
    const others = this.others(sim, soldiers[0] ?? { x: 0, z: 0 });
    const next = others[this.waves % Math.max(1, others.length)];
    if (!next) return false;
    const ready = soldiers.filter((u) => !this.helpers.has(u.id) && !this.resting.has(u.id) && !u.post).length;
    const towers = [...sim.buildings.values()].filter((b) => b.owner === next && isTower(b.type) && b.done).length;
    const left = enemies.filter((u) => u.owner === next && !isPeaceful(u.kind)).length;
    return ready >= LEVELS[this.level].wave && ready >= 2 * left + 2 * towers;
  }

  /** So many soldiers it takes to win against this side, in percent of one. */
  private defence(sim: Sim, enemies: SimUnit[], victim: Civ | null): number {
    const towers = [...sim.buildings.values()].filter((b) => b.owner === victim && isTower(b.type) && b.done).length;
    return SURE.soldier * enemies.filter((u) => u.owner === victim && !isPeaceful(u.kind)).length + SURE.tower * towers;
  }

  /** Far stronger than everybody who is left: now it ends this, before they build everything up again. */
  protected isCrushing(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[]): boolean {
    if (this.level === 'easy' || this.apart || !this.waves || soldiers.length < LEVELS.normal.wave) return false;
    const foes = this.others(sim, soldiers[0]!);
    return foes.length > 0 && soldiers.length * 100 >= 2 * foes.reduce((sum, civ) => sum + this.defence(sim, enemies, civ), 0);
  }

  /** The attack goes well: then everybody who has been trained meanwhile follows. */
  protected isWinning(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[]): boolean {
    if (this.level === 'easy' || this.apart || this.victim === null || this.attackers.size < WORTH) return false;
    const there = [...sim.buildings.values()].filter((b) => b.owner === this.victim);
    const fighting = soldiers.filter((u) => this.attackers.has(u.id));
    return fighting.some((u) => there.some((b) => away(b, u) < DANGER * SCALE)) && fighting.length * 100 >= this.defence(sim, enemies, this.victim);
  }

  /** Are the attackers facing far more than they can take on? Whoever came over the water has no way back. */
  private isHopeless(soldiers: SimUnit[], enemies: SimUnit[]): boolean {
    const mine = soldiers.filter((u) => this.attackers.has(u.id));
    if (this.apart || !this.schedule) return false;
    // early enough to get away again
    const armed = enemies.filter((u) => !isPeaceful(u.kind));
    const first = mine.find((u) => armed.some((e) => away(e, u) < DANGER * SCALE)) ?? mine.find((u) => u.state === 'attack');
    if (!first) return false;
    // twice as many count for more than twice the health
    const might = (list: SimUnit[], reach: number) => list.reduce((sum, u) => sum + (away(u, first) < reach * SCALE ? Math.round(Math.sqrt(u.health * FIGHTERS[u.owner][u.kind]!.attack)) : 0), 0);
    // the last ones are still on their way
    return might(armed, DANGER) * 100 > might(mine, 2 * DANGER) * HOPELESS;
  }

  private fuses(sim: Sim): SimBuilding[] {
    return [...sim.buildings.values()].filter((b) => b.fuse && isExplosive(b.type));
  }

  /** Away from burning fuses, whoever lit them. */
  private dodge(sim: Sim, mine: SimUnit[]): void {
    for (const b of this.fuses(sim)) {
      const reach = (BLAST[b.type as 'powder'].reach + 0.8) * SCALE;
      for (const unit of mine) {
        const [dx, dz] = [unit.x - b.x, unit.z - b.z];
        const far = Math.max(1, Math.round(Math.sqrt(dx * dx + dz * dz)));
        if (far >= reach || unit.post || isBoat(unit.kind)) continue;
        const [ax, az] = far > 1 ? [dx, dz] : [SCALE, 0];
        const targets: [number, number][] = [[b.x + Math.round((ax * reach) / far), b.z + Math.round((az * reach) / far)]];
        sim.issue({ type: 'move', owner: this.owner, units: [unit.id], targets });
      }
    }
  }

  /** Kegs of the enemy with his own people around them are a gift for bowmen. */
  private setOff(sim: Sim, mine: SimUnit[], enemies: SimUnit[]): void {
    for (const b of sim.buildings.values()) {
      if (!isExplosive(b.type) || !b.done || b.fuse || !sim.hostile(b.owner, this.owner)) continue;
      const reach = BLAST[b.type].reach * SCALE;
      if (enemies.filter((e) => away(e, b) < reach * 0.8).length < 2 || mine.some((u) => away(u, b) < reach)) continue;
      const archer = nearest(mine.filter((u) => FIGHTERS[this.owner][u.kind]?.weapon === 'arrow' && !u.post && away(u, b) < 9 * SCALE), b);
      if (archer && archer.foe !== b.id) sim.issue({ type: 'attack', owner: this.owner, units: [archer.id], target: b.id });
    }
  }

  /** Does a wall without a gap stand around the enemy, and no siege tower is there yet? */
  private isShutOut(sim: Sim, army: SimUnit[], buildings: SimBuilding[]): boolean {
    if (this.apart || army.some((u) => u.kind === 'siege_tower') || buildings.some((b) => b.queue.includes('siege_tower'))) return false;
    const scout = army.find((u) => this.attackers.has(u.id) && !u.post && FIGHTERS[this.owner][u.kind]!.only === undefined);
    const goal = scout && nearest([...sim.buildings.values()].filter((b) => b.owner === this.victim && b.type === 'town_center'), scout);
    return goal !== undefined && this.attackers.size >= WORTH && !sim.reaches(scout!, goal);
  }

  /** Which piece of the wall or moat this one can do something about. */
  private wayIn(sim: Sim, unit: SimUnit, walls: SimBuilding[]): SimBuilding | undefined {
    const first = nearest(walls.filter((b) => b.type !== 'moat'), unit);
    const moats = walls.filter((b) => b.type === 'moat');
    if (!moats.length || (first && sim.reaches(unit, first))) return first;
    // the others wait until the men on foot have filled it up
    return sim.canAttack(unit, moats[0]!) ? nearest(moats, unit) : first && FIGHTERS[this.owner][unit.kind]!.range > 1 ? first : undefined;
  }

  /** The nearest piece of the wall behind which one gets to the town centre. */
  private wayOver(sim: Sim, tower: SimUnit, walls: SimBuilding[], targets: SimBuilding[]): SimBuilding | undefined {
    const goal = nearest(targets.filter((b) => b.type === 'town_center'), tower);
    if (!goal || sim.reaches(tower, goal)) return undefined;
    return walls.filter((b) => b.type === 'wall').sort((a, b) => away(a, tower) - away(b, tower) || a.id - b.id).slice(0, 40).find((b) => sim.leadsTo(tower, b, goal));
  }

  /** The bridge is the shortest way, so it is worth its wood in quiet times. */
  private mend(sim: Sim, citizens: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[]): void {
    const { broken } = sim;
    if (!broken || sim.time % (5 * TICKS_PER_SECOND) !== 0 || this.saving || !this.can('bridge') || citizens.length < LEVELS[this.level].citizens / 4) return;
    if (enemies.some((e) => !isPeaceful(e.kind) && away(e, broken) < AT_BRIDGE * SCALE)) return;
    const site = buildings.find((b) => b.type === 'bridge');
    if (site ? citizens.some((u) => u.jobs.includes(site.id)) : !sim.canPlace(this.owner, 'bridge', broken.x, broken.z, broken.turns)) return;
    const builders = citizens.filter((u) => !u.jobs.length && sim.sameShore(u, broken)).sort((a, b) => away(a, broken) - away(b, broken) || a.id - b.id).slice(0, 2).map((u) => u.id);
    if (!builders.length) return;
    if (site) sim.issue({ type: 'construct', owner: this.owner, units: builders, building: site.id, queue: false });
    else if (this.pay(BUILDINGS[this.owner].bridge.cost)) sim.issue({ type: 'place', owner: this.owner, building: 'bridge', ...broken, units: builders, queue: false });
  }

  /** Two citizens lay new rails where some were blown up; they work as long as they stand beside the gap. */
  private mendRails(sim: Sim, citizens: SimUnit[], enemies: SimUnit[]): void {
    if (sim.time % (5 * TICKS_PER_SECOND) !== 0) return;
    for (const gap of sim.gapsOf(this.owner)) {
      if (enemies.some((e) => !isPeaceful(e.kind) && away(e, gap) < AT_BRIDGE * SCALE)) continue;
      const isThere = (u: SimUnit) => away(u.target ? { x: u.target[0], z: u.target[1] } : u, gap) < RAIL.hands && u.gather === null;
      if (citizens.some(isThere)) continue;
      const crew = citizens.filter((u) => !u.jobs.length && sim.sameShore(u, gap)).sort((a, b) => away(a, gap) - away(b, gap) || a.id - b.id).slice(0, 2);
      if (crew.length) sim.issue({ type: 'move', owner: this.owner, units: crew.map((u) => u.id), targets: crew.map((_, i) => [Math.round(gap.x), Math.round(gap.z + (i ? -1 : 1) * 0.8 * SCALE)]) });
    }
  }

  /** Before there is powder: a tunnel under the wall at which its soldiers hack, with the way in behind their backs. */
  private undermine(sim: Sim, soldiers: SimUnit[], citizens: SimUnit[], buildings: SimBuilding[]): void {
    const saps = buildings.filter((b) => b.type === 'sap' && !this.isEar(b, buildings));
    for (const sap of saps) {
      if (!sap.done || sap.dig?.lit) continue;
      if (sap.dig && [...sim.buildings.values()].some((b) => sim.hostile(b.owner, this.owner) && Math.abs(b.x - sap.dig!.x) <= b.halfX && Math.abs(b.z - sap.dig!.z) <= b.halfZ)) {
        if (sap.dig.gone >= sap.dig.long) sim.issue({ type: 'light', owner: this.owner, building: sap.id });
        continue;
      }
      // not begun yet, or what stood there is gone in the meantime
      const goal = nearest([...sim.buildings.values()].filter((b) => SAPPED.includes(b.type) && sim.hostile(b.owner, this.owner) && typeof sim.tunnelTo(sap, b) !== 'string'), sap);
      sim.issue(goal ? { type: 'dig', owner: this.owner, building: sap.id, target: goal.id } : { type: 'demolish', owner: this.owner, building: sap.id });
    }
    if (saps.length || sim.age[this.owner] > 1 || this.level === 'easy' || this.saving || !this.can('sap')) return;
    const hacking = soldiers.filter((u) => this.attackers.has(u.id) && u.state === 'attack' && SAPPED.includes(sim.buildings.get(u.foe ?? -1)?.type ?? 'house'));
    if (hacking.length < WORTH) return;
    const wall = nearest(new Set(hacking.map((u) => sim.buildings.get(u.foe!)!)), hacking[0]!)!;
    const free = citizens.filter((u) => !u.jobs.length && sim.sameShore(u, wall));
    const builder = free.length > 1 ? nearest(free, wall) : undefined;
    if (!builder) return;
    const [cx, cz] = [Math.floor(wall.x / SCALE), Math.floor(wall.z / SCALE)];
    const spots: { x: number; z: number }[] = [];
    for (let i = -MINERS.far; i <= MINERS.far; i++) for (let k = -MINERS.far; k <= MINERS.far; k++) {
      const spot = { x: (cx + i + 0.5) * SCALE, z: (cz + k + 0.5) * SCALE };
      if (away(spot, wall) >= MINERS.near * SCALE && sim.canPlace(this.owner, 'sap', spot.x, spot.z, 0) && typeof sim.tunnelTo(spot, wall) !== 'string') spots.push(spot);
    }
    const spot = nearest(spots.filter((s) => sim.sameShore(builder, s)), builder);
    if (spot && this.pay(BUILDINGS[this.owner].sap.cost)) sim.issue({ type: 'place', owner: this.owner, building: 'sap', ...spot, turns: 0, units: [builder.id], queue: false });
  }

  /** Is this shaft there to listen, behind its own walls? */
  private isEar(sap: SimBuilding, buildings: SimBuilding[]): boolean {
    return buildings.some((b) => (ON_WALL[b.type] || isFortress(b.type)) && away(b, sap) - Math.max(b.halfX, b.halfZ) < EAR.near * SCALE);
  }

  /** One shaft behind the gate or beside the castle; when it hears miners, others are sent against them. */
  private listen(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[]): void {
    if (this.level === 'easy' || !this.can('sap') || sim.time % (3 * TICKS_PER_SECOND) !== 0) return;
    const ears = buildings.filter((b) => b.type === 'sap' && this.isEar(b, buildings));
    if (ears.length) {
      const heard = [...sim.buildings.values()].filter((b) => b.dig?.by?.includes(this.owner) && sim.hostile(b.owner, this.owner));
      const free = heard.length ? nearest(ears.filter((b) => b.done && !b.dig), heard[0]!) : undefined;
      if (free && !ears.some((b) => b.dig)) sim.issue({ type: 'counter', owner: this.owner, building: free.id });
      return;
    }
    const { cost } = BUILDINGS[this.owner].sap;
    if (citizens.length < EAR.citizens || this.saving || !this.affords({ wood: cost.wood! + EAR.wood })) return;
    const post = buildings.find((b) => b.done && isFortress(b.type)) ?? this.front(sim, buildings);
    const home = buildings.find((b) => b.type === 'town_center' && b.done);
    if (!post || !home) return;
    const spots: { x: number; z: number }[] = [];
    const [cx, cz] = [Math.floor(post.x / SCALE), Math.floor(post.z / SCALE)];
    // not in the way through the gate, and never on the side of the enemy
    for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) {
      const spot = { type: 'sap' as const, x: (cx + i + 0.5) * SCALE, z: (cz + k + 0.5) * SCALE };
      const gone = away(spot, post) - Math.max(post.halfX, post.halfZ);
      if (gone < 1.5 * SCALE || gone >= (EAR.near - 0.5) * SCALE || away(spot, home) > away(post, home)) continue;
      if (Math.abs(spot.x - post.x) < SCALE || Math.abs(spot.z - post.z) < SCALE) continue;
      if (sim.canPlace(this.owner, 'sap', spot.x, spot.z, 0) && sim.sameShore(home, spot)) spots.push(spot);
    }
    const spot = nearest(spots, post);
    const builder = spot && this.builder(citizens, spot);
    if (builder && this.pay(cost)) sim.issue({ type: 'place', owner: this.owner, building: 'sap', x: spot.x, z: spot.z, turns: 0, units: [builder.id], queue: false });
  }

  /** Ways into tunnels that somebody of the own people has seen, or heard the digging of. */
  private tunnels(sim: Sim, buildings: SimBuilding[]): SimBuilding[] {
    const saps = [...sim.buildings.values()].filter((b) => b.type === 'sap' && sim.hostile(b.owner, this.owner));
    if (this.level === 'easy' || !saps.length) return [];
    const eyes = [...buildings, ...[...sim.units.values()].filter((u) => u.owner === this.owner)];
    return saps.filter((sap) => (sap.dig?.heard && sap.dig.owner === this.owner) || eyes.some((e) => away(e, sap) < MINERS.seen * SCALE));
  }

  /** Where its soldiers hack at a wall, a citizen comes with a petard. */
  private blowUp(sim: Sim, soldiers: SimUnit[], citizens: SimUnit[], buildings: SimBuilding[]): void {
    const petards = buildings.filter((b) => b.type === 'petard');
    for (const b of petards) if (b.done && !b.fuse) sim.issue({ type: 'light', owner: this.owner, building: b.id });
    if (petards.length || sim.age[this.owner] < 2 || this.saving || !this.can('petard')) return;
    const hacking = soldiers.filter((u) => this.attackers.has(u.id) && u.state === 'attack' && ON_WALL[sim.buildings.get(u.foe ?? -1)?.type ?? 'house']);
    if (hacking.length < WORTH) return;
    const crowd = (b: SimBuilding) => hacking.filter((u) => away(u, b) < MEET * SCALE).length;
    const wall = [...new Set(hacking.map((u) => u.foe!))].map((id) => sim.buildings.get(id)!).sort((a, b) => crowd(b) - crowd(a) || a.id - b.id)[0];
    if (!wall) return;
    const free = citizens.filter((u) => !u.jobs.length && sim.sameShore(u, wall));
    const builder = free.length > 1 ? nearest(free, wall) : undefined;
    const [cx, cz] = [Math.round(wall.x / GRID), Math.round(wall.z / GRID)];
    const spots: { x: number; z: number }[] = [];
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) {
      const spot = { x: (cx + i) * GRID, z: (cz + k) * GRID };
      const gap = Math.max(Math.abs(spot.x - wall.x) - wall.halfX, Math.abs(spot.z - wall.z) - wall.halfZ);
      if (gap <= (BLAST.petard.reach / 2) * SCALE && sim.canPlace(this.owner, 'petard', spot.x, spot.z, 0)) spots.push(spot);
    }
    const spot = builder && nearest(spots, builder);
    if (spot && this.pay(BUILDINGS[this.owner].petard.cost)) sim.issue({ type: 'place', owner: this.owner, building: 'petard', ...spot, turns: 0, units: [builder.id], queue: false });
  }

  /** Lets its soldiers stand together in the shape that helps against whoever is near. */
  private drill(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[]): void {
    const armed = enemies.filter((u) => !isPeaceful(u.kind));
    const rule = (u: SimUnit) => FIGHTERS[u.owner][u.kind]!;
    const heavy = (u: SimUnit) => (rule(u).area ?? 0) > 0 || rule(u).weapon === 'cannon';
    const free = soldiers.filter((u) => !u.boards && !u.post && !u.bridge && !this.resting.has(u.id));
    const middle = (list: SimUnit[]) => ({ x: list.reduce((s, u) => s + u.x, 0) / list.length, z: list.reduce((s, u) => s + u.z, 0) / list.length });
    const taken = new Set<number>();
    for (const shape of SHAPES) {
      const able = free.filter((u) => !taken.has(u.id) && canForm(this.owner, u.kind, shape) && (shape !== 'loose' || rule(u).range > 1.5) && (shape !== 'wedge' || !canForm(this.owner, u.kind, 'wall')));
      const formed = able.filter((u) => u.form?.shape === shape);
      // those who are closest to the enemy, and who is with them
      const first = able.map((u) => ({ u, foe: nearest(armed, u) })).filter((p) => p.foe).sort((a, b) => away(a.u, a.foe!) - away(b.u, b.foe!) || a.u.id - b.u.id)[0];
      const foes = first ? armed.filter((e) => away(e, first.u) < DRILL_SIGHT * SCALE) : [];
      const group = first ? able.filter((u) => away(u, first.u) < 4 * SCALE) : [];
      const portion = (test: (u: SimUnit) => boolean) => foes.filter(test).length / Math.max(1, foes.length);
      const [riders, shooters] = [portion((u) => rule(u).mounted === true), portion((u) => !heavy(u) && rule(u).range > 1.5)];
      const engines = foes.some(heavy);
      const close = first ? away(first.u, first.foe!) / SCALE : Infinity;
      const again = formed.length > 0;
      const wanted = foes.length >= 3 && {
        hedge: !engines && riders >= (again ? 0.4 : 0.6) && close < (again ? 8 : 7),
        // for whoever comes running; to walk up to bowmen in it takes too long
        wall: !engines && shooters < (again ? 0.4 : 0.25) && close < (again ? 6 : 4.5),
        wedge: shooters < 0.5 && !foes.some((u) => u.form?.shape === 'hedge'),
        loose: engines,
      }[shape];
      if (!wanted || group.length < DRILL_MEN[shape]) {
        if (again) sim.issue({ type: 'form', owner: this.owner, units: formed.map((u) => u.id), shape: null, toward: [] });
        continue;
      }
      for (const u of group) {
        taken.add(u.id);
        if (shape === 'wall' || shape === 'hedge') this.standing.add(u.id);
      }
      if (group.filter((u) => u.form?.shape === shape).length * 2 >= group.length) continue;
      const [here, there] = [middle(group), middle(foes)];
            const spots = places(shape, group.map((u) => ({ x: u.x / SCALE, z: u.z / SCALE, mounted: rule(u).mounted === true })), { x: here.x / SCALE, z: here.z / SCALE }, { x: there.x - here.x, z: there.z - here.z });
      const units = group.map((u) => u.id);
      sim.issue({ type: 'form', owner: this.owner, units, shape, toward: spots.map((p) => p.toward) });
      // a wedge rides on at once, everybody at the next enemy
      if (shape === 'wedge') for (const u of group) sim.issue({ type: 'attack', owner: this.owner, units: [u.id], target: nearest(foes, u)!.id });
      // no time to march to one's place when riders are here already
      else if (shape === 'hedge' && close < 4) sim.issue({ type: 'stop', owner: this.owner, units });
      else sim.issue({ type: 'move', owner: this.owner, units, targets: spots.map(inSteps), fight: true, together: true });
    }
  }

  private isFoul(sim: Sim, soldiers: SimUnit[]): boolean {
    if (this.level === 'easy') return false;
    if (sim.isStormy) return !sim.isHardy(this.owner);
    const shoots = soldiers.filter((u) => ['gun', 'cannon', 'bomb'].includes(FIGHTERS[this.owner][u.kind]!.weapon)).length;
    return sim.pours && !sim.techs[this.owner].includes('percussion') && shoots * 2 > soldiers.length;
  }

  /** What makes horses and men slow, across the way to the gate and before the pits: wire, or caltrops once the enemy has riders. */
  private hinder(sim: Sim, citizens: SimUnit[], buildings: SimBuilding[], home: SimBuilding): boolean {
    const kinds = ['wire', 'caltrops'] as const;
    if (!LEVELS[this.level].towers || this.apart || citizens.length < 16 || buildings.some((b) => (kinds as readonly string[]).includes(b.type))) return false;
    const riders = [...sim.units.values()].filter((u) => sim.hostile(u.owner, this.owner) && FIGHTERS[u.owner][u.kind]?.mounted).length;
    const type = sim.age[this.owner] >= BUILDINGS[this.owner].wire.age! && this.can('wire') ? 'wire' : this.can('caltrops') && riders >= HINDER.riders ? 'caltrops' : null;
    const gate = buildings.find((b) => b.type === 'towngate' && b.done) ?? this.front(sim, buildings);
    const enemy = type && gate && this.enemyCentre(sim, home);
    if (!type || !gate || !enemy) return false;
    const [dx, dz] = [enemy.x - gate.x, enemy.z - gate.z];
    const flat = Math.abs(dx) >= Math.abs(dz);
    const cell = (n: number) => (Math.floor(n / SCALE) + 0.5) * SCALE;
    const cells = Array.from({ length: HINDER.wide }, (_, i): [number, number] => {
      const [ahead, across] = [HINDER.ahead * SCALE * Math.sign(flat ? dx : dz), (i - (HINDER.wide - 1) / 2) * SCALE];
      return flat ? [cell(gate.x + ahead), cell(gate.z + across)] : [cell(gate.x + across), cell(gate.z + ahead)];
    }).filter(([x, z]) => sim.canPlace(this.owner, type, x, z, 0));
    const builder = cells.length >= HINDER.least ? this.builder(citizens, gate) : undefined;
    const { wood = 0, gold = 0 } = BUILDINGS[this.owner][type].cost;
    const cost = { wood: wood * cells.length, gold: gold * cells.length };
    if (!builder || this.purse.gold < cost.gold + HINDER.spare || this.purse.wood < cost.wood || !this.pay(cost)) return false;
    sim.issue({ type: 'wall', owner: this.owner, units: [builder.id], cells, queue: false, piece: type });
    return true;
  }

  /** Two castles get a secret passage. Then the garrison of one helps the other, or gets away from a castle that falls. */
  private delve(sim: Sim, enemies: SimUnit[], buildings: SimBuilding[]): void {
    if (this.level === 'easy') return;
    const castles = buildings.filter((b) => b.done && isFortress(b.type));
    if (castles.length < 2) return;
    const near = (b: SimBuilding) => enemies.filter((u) => !isPeaceful(u.kind) && away(u, b) < DANGER * SCALE).length;
    for (const castle of castles) {
      const there = castles.find((b) => b.id === castle.passage?.to);
      if (!there) {
        if (!this.saving && !near(castle) && sim.passageFrom(castle) && this.pay(PASSAGE.cost)) return sim.issue({ type: 'passage', owner: this.owner, building: castle.id });
        continue;
      }
      const { passage, aboard = [] } = castle;
      if (!aboard.length || !passage || passage.due || passage.gone < passage.long || (there.aboard?.length ?? 0) >= roomOf(there.type)) continue;
      const falls = (b: SimBuilding) => healthOf(b) * 100 < healthOfType(b.owner, b.type) * 30;
      const [here, over] = [near(castle), near(there)];
      if ((falls(castle) && here >= WORTH && !falls(there)) || (over >= WORTH && !here && !falls(there))) sim.issue({ type: 'through', owner: this.owner, building: castle.id });
    }
  }

  /** When somebody may go out to the enemy's rails again. */
  private nextCut = 0;
  /** A petard beside the rails of the enemy where nobody watches; see blowUp for the fuse. */
  private cutRails(sim: Sim, citizens: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[]): void {
    if (this.level === 'easy' || this.apart || this.saving || sim.time < this.nextCut || sim.time % (10 * TICKS_PER_SECOND) !== 0 || citizens.length < 16 || sim.age[this.owner] < 2 || !this.can('petard') || buildings.some((b) => b.type === 'petard')) return;
    const armed = enemies.filter((u) => !isPeaceful(u.kind));
    const strong = [...sim.buildings.values()].filter((b) => sim.hostile(b.owner, this.owner) && (isTower(b.type) || isFortress(b.type) || b.type === 'town_center'));
    const places = [...sim.buildings.values()].filter((b) => b.line && !b.line.broken && sim.hostile(b.owner, this.owner)).flatMap(({ line }) => {
      const long = longOf(line!.way);
      return Array.from({ length: 9 }, (_, i) => spotOn(line!.way, Math.floor((long * (i + 1)) / 10))).map(([x, z]) => ({ x, z }));
    }).filter((p) => ![...armed, ...strong].some((e) => away(e, p) < CUT.clear * SCALE));
    const home = buildings.find((b) => b.type === 'town_center');
    const place = home && nearest(places, home);
    const builder = place && this.builder(citizens.filter((u) => sim.sameShore(u, place)), place);
    if (!builder) return;
    const [cx, cz] = [Math.round(place.x / GRID), Math.round(place.z / GRID)];
    const spots: { x: number; z: number }[] = [];
    for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
      const spot = { x: (cx + i) * GRID, z: (cz + k) * GRID };
      if (away(spot, place) < RAIL.blast * 0.9 && sim.canPlace(this.owner, 'petard', spot.x, spot.z, 0)) spots.push(spot);
    }
    const spot = nearest(spots, builder);
    if (!spot || !this.pay(BUILDINGS[this.owner].petard.cost)) return;
    this.nextCut = sim.time + CUT.every * TICKS_PER_SECOND;
    sim.issue({ type: 'place', owner: this.owner, building: 'petard', ...spot, turns: 0, units: [builder.id], queue: false });
  }

  private command(sim: Sim, soldiers: SimUnit[], enemies: SimUnit[], buildings: SimBuilding[]): void {
    const plan = LEVELS[this.level];
    const aboard = new Set([...sim.units.values()].flatMap((u) => (u.aboard ?? []).map((p) => p.id)));
    for (const id of this.attackers) if (!sim.units.has(id) && !aboard.has(id)) this.attackers.delete(id);
    const intruders = this.intruders(enemies, buildings, sim);
    const trouble = this.help(sim, soldiers, enemies, buildings, intruders);
    this.rest(sim, soldiers, buildings, intruders);
    // an enemy is about to win with his wonder: nothing else counts
    const wonder = sim.wonderWins ? [...sim.buildings.values()].filter((b) => b.type === 'wonder' && b.done && sim.hostile(b.owner, this.owner)).sort((a, b) => (a.since ?? 0) - (b.since ?? 0) || a.id - b.id)[0] : undefined;
    // nobody sets out in a storm that he does not know from home, nor with wet powder
    const waits = !wonder && this.isFoul(sim, soldiers);
    const chance = this.schedule && !waits && !intruders.length && (wonder !== undefined || this.hasChance(sim, soldiers, enemies));
    if (this.schedule && !waits && (sim.time >= this.nextAttack * TICKS_PER_SECOND || chance) && !intruders.length) {
      // the first wave finds out about the towers, the later ones come in greater number
      const others = this.others(sim, buildings[0] ?? { x: 0, z: 0 });
      const next = wonder?.owner ?? others[this.waves % Math.max(1, others.length)] ?? null;
      const towers = [...sim.buildings.values()].filter((b) => b.owner === next && isTower(b.type)).length;
      const wanted = plan.wave + plan.growth * this.waves + (this.waves ? 2 * towers : 0);
      // gold may have run out: rather go with fewer than wait for ever
      const waited = Math.floor((sim.time / TICKS_PER_SECOND - this.nextAttack) / IMPATIENCE);
      const ready = soldiers.filter((u) => !this.attackers.has(u.id) && !this.helpers.has(u.id) && !this.resting.has(u.id) && !u.post);
      if ((chance && (!wonder || ready.length >= WORTH)) || ready.length >= Math.max(plan.wave / 2, Math.min(plan.army, wanted) - waited)) {
        this.waves++;
        this.victim = next;
        for (const u of ready) this.attackers.add(u.id);
        // some stay behind to guard the village
        if (this.post(sim, soldiers, buildings)) for (const u of ready.filter(this.isGuard).slice(0, GUARDS_PER_WAVE)) this.attackers.delete(u.id);
        this.nextAttack = sim.time / TICKS_PER_SECOND + plan.pause;
      }
    }
    const crushes = this.schedule && !waits && this.isCrushing(sim, soldiers, enemies);
    if (crushes || (this.schedule && !intruders.length && this.isWinning(sim, soldiers, enemies))) {
      const more = soldiers.filter((u) => !this.attackers.has(u.id) && !this.helpers.has(u.id) && !this.resting.has(u.id) && !u.post && (crushes || !this.isGuard(u)));
      for (const u of more) this.attackers.add(u.id);
    }
    const goals = [...sim.buildings.values()].filter((b) => sim.hostile(b.owner, this.owner) && !WALKABLE.includes(b.type));
    const walls = goals.filter((b) => b.type === 'wall' || b.type === 'moat' || isGate(b.type));
    if (this.victim === null || sim.isBeaten(this.victim) || !sim.hostile(this.victim, this.owner)) this.victim = this.others(sim, buildings[0] ?? { x: 0, z: 0 })[0] ?? null;
    const all = goals.filter((b) => !walls.includes(b));
    // peace with everybody, or nothing to be won there: home again
    if (!goals.length) this.goHome(sim, soldiers, buildings);
    else if (this.isHopeless(soldiers, enemies)) {
      this.goHome(sim, soldiers, buildings);
      this.nextAttack = Math.max(this.nextAttack, sim.time / TICKS_PER_SECOND + plan.pause / 2);
    }
    const owned = all.filter((b) => b.owner === this.victim);
    // fields are for the raiders; nobody loses because of them
    const solid = owned.filter((b) => b.type !== 'farm');
    const theirs = solid.length ? solid : owned;
    const targets = wonder && wonder.owner === this.victim ? [wonder] : theirs.length ? theirs : all;
    const orders = new Map<number, number[]>();
    const fuses = this.fuses(sim);
    // the others wait for it in front of the wall
    if (this.attackers.size) for (const u of soldiers) if (u.kind === 'siege_tower') this.attackers.add(u.id);
    // nobody goes on hacking at a wall when a siege tower leads over it
    const over = soldiers.some((u) => u.bridge);
    const fields = this.fields(sim);
    const raiders = fields.length ? this.raiders(soldiers) : [];
    const sites = this.called ? this.sites(sim, this.called) : [];
    const tunnels = this.tunnels(sim, buildings);
    for (const unit of soldiers) {
      if (this.standing.has(unit.id)) continue; // see drill
      if (unit.boards || unit.post || this.resting.has(unit.id)) continue; // guards shoot by themselves, and stay
      if (fuses.some((b) => away(b, unit) < (BLAST[b.type as 'powder'].reach + 2) * SCALE)) continue; // keeps away
      const here = <T extends { x: number; z: number }>(list: T[]) => (this.apart ? list.filter((g) => sim.sameShore(unit, g)) : list);
      const foe = sim.units.get(unit.foe ?? -1);
      const field = raiders.includes(unit) ? nearest(fields.filter((b) => sim.reaches(unit, b)), unit) : undefined;
      // past citizens and houses, but not past soldiers
      if (field && !(foe && !isPeaceful(foe.kind) && away(foe, unit) < NEAR_RAIDER * SCALE)) {
        if (unit.foe !== field.id) orders.set(field.id, [...(orders.get(field.id) ?? []), unit.id]);
        continue;
      }
      if (foe && away(foe, unit) < MEET * SCALE) continue; // busy
      const attacks = this.attackers.has(unit.id);
      const isRam = ['buildings', 'walls'].includes(FIGHTERS[this.owner][unit.kind]?.only ?? '');
      const met = isRam ? undefined : nearest(here(attacks ? enemies : this.helpers.has(unit.id) ? trouble : intruders).filter((e) => !attacks || away(e, unit) < MEET * SCALE), unit);
      let goal: SimUnit | SimBuilding | undefined = met ?? (attacks ? nearest(here(targets), unit) ?? (isRam ? undefined : nearest(here(enemies), unit)) : undefined);
      // a siege tower goes to the wall and stays there as long as it leads over it
if (unit.kind === 'siege_tower') goal = attacks && unit.foe === null ? this.wayOver(sim, unit, here(walls), targets) : undefined;
      if (!goal && !attacks && !isRam && unit.kind !== 'siege_tower') goal = nearest(here(tunnels).filter((b) => sim.reaches(unit, b)), unit);
      if (!goal && this.called && this.helpers.has(unit.id) && !isRam) goal = nearest(sites, unit);
      // shut out: through the wall then
      else if (goal && !sim.reaches(unit, goal)) goal = this.wayIn(sim, unit, here(walls));
      // no sword reaches somebody up there
      if (goal && 'post' in goal && goal.post && FIGHTERS[this.owner][unit.kind]!.range <= 1) goal = sim.buildings.get(goal.post.wall);
      if (!goal || goal.id === unit.foe || (!met && unit.foe !== null && sim.buildings.has(unit.foe) && !(over && walls.some((b) => b.id === unit.foe) && !walls.includes(goal as SimBuilding)))) continue;
      orders.set(goal.id, [...(orders.get(goal.id) ?? []), unit.id]);
    }
    for (const [target, units] of orders) sim.issue({ type: 'attack', owner: this.owner, units, target });
  }
}
