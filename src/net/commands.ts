import { buildingsOf } from '../guide';
import { SHAPES as FORMATIONS } from '../sim/forms';
import { BUILDINGS, isTurn, TRAINING, type BuildingType, type Civ } from '../sim/rules';
import type { Command } from '../sim/sim';
import type { Deed, Maker } from '../workshop';

type Check = (value: unknown) => boolean;

/** More than anybody can have. */
const MOST = 2000;
const whole: Check = (v) => Number.isInteger(v) && Math.abs(v as number) < 2 ** 31;
const yes: Check = (v) => typeof v === 'boolean';
const oneOf = (...names: string[]): Check => (v) => typeof v === 'string' && names.includes(v);
const between = (from: number, to: number): Check => (v) => whole(v) && (v as number) >= from && (v as number) <= to;
const many = (check: Check): Check => (v) => Array.isArray(v) && v.length <= MOST && v.every(check);
const spot: Check = (v) => Array.isArray(v) && v.length === 2 && v.every(whole);
const orNull = (check: Check): Check => (v) => v === null || check(v);
/** Places may lie between the whole numbers; the simulation rounds them. */
const place: Check = (v) => typeof v === 'number' && Math.abs(v) < 2 ** 31;

const goods = oneOf('food', 'wood', 'gold', 'stone');
const building: Check = (v) => typeof v === 'string' && Object.values(BUILDINGS).some((all) => Object.hasOwn(all, v));
const turns: Check = isTurn;
const kind: Check = (v) => typeof v === 'string' && (v.length < 40 && /^[a-z_0-9]+$/.test(v)) && (Object.values(TRAINING).some((all) => Object.hasOwn(all, v)) || !(v in {}));
const civ: Check = (v) => typeof v === 'string' && Object.hasOwn(BUILDINGS, v);
const maybe = (check: Check): Check => (v) => v === undefined || check(v);

const units = many(whole);
const PIECE: Record<string, Check> = { building, x: whole, z: whole, turns };
const isPiece: Check = (v) => typeof v === 'object' && v !== null && Object.keys(v).length === 4 && Object.entries(PIECE).every(([name, check]) => Object.hasOwn(v, name) && check((v as Record<string, unknown>)[name]));
/** What belongs to each command. The limit of the population is not here: it is settled before the game. */
const SHAPES: Record<Exclude<Command['type'], 'limit' | 'wolves' | 'whole' | 'spare' | 'deed'>, Record<string, Check>> = {
  move: { units, targets: many(spot), fight: maybe(yes), queue: maybe(yes), together: maybe(yes), round: maybe(yes) },
  guard: { units, ward: whole }, convert: { units, target: whole }, sabotage: { units, target: whole }, fix: { units, target: whole }, stance: { units, hold: yes, waits: maybe(yes) }, form: { units, shape: orNull(oneOf(...FORMATIONS)), toward: many((v) => spot(v) && (v as number[]).every(between(-1000, 1000))) }, torches: { units, out: yes }, stop: { units }, explore: { units },
  place: { building, x: whole, z: whole, turns, units, queue: yes, plan: maybe((v) => v === true) },
  wall: { units, cells: many(spot), queue: yes, piece: maybe(oneOf('wall', 'trench', 'palisade', 'rampart', 'stakes', 'caltrops', 'wire', 'moat')), plan: maybe((v) => v === true) },
  stamp: { units, pieces: (v) => Array.isArray(v) && v.length <= 400 && v.every((p) => isPiece(p)) },
  mine: { units }, railgun: { building: whole }, light: { building: whole }, trip: { building: whole, many: between(0, 100) }, serve: { building: whole }, hoist: { building: whole, up: yes }, pour: { building: whole }, dig: { building: whole, target: whole }, counter: { building: whole }, passage: { building: whole }, through: { building: whole }, roll: { building: whole, x: place, z: place },
  special: { hero: whole, x: place, z: place }, demolish: { building: whole },
  construct: { units, building: whole, queue: yes }, attack: { units, target: whole }, board: { units, ship: whole }, unload: { units, x: place, z: place, kind: maybe(kind), all: maybe((v) => v === true) },
  gather: { units, deposit: whole }, leave: { building: whole, kind: maybe(kind), all: maybe((v) => v === true) }, stalk: { units, deposit: whole }, bell: { calm: maybe(yes) }, deliver: { units, building: whole },
  train: { building: whole, kind, count: between(1, 100) }, relocate: { building: whole, x: whole, z: whole, turns }, untrain: { building: whole, kind }, agenda: { kinds: many(kind) },
  rally: { building: whole, x: place, z: place, deposit: orNull(whole), kind: maybe(kind), off: maybe((v) => v === true) }, cancel: { building: whole },
  treaty: { to: civ, kind: oneOf('war', 'truce', 'alliance') }, decline: { to: civ, reason: maybe(oneOf('stronger', 'grudge', 'cold', 'alone')) },
  tribute: { to: civ, resource: goods, amount: between(1, 100_000) }, make: { building: whole, resource: goods },
  market: { deal: oneOf('buy', 'sell'), resource: goods }, trade: { to: civ, give: goods, take: goods }, aid: { to: civ, sorry: maybe((v) => v === true) },
  signal: { x: place, z: place }, kill: { units },
};

const name: Check = (v) => typeof v === 'string' && /^[a-z_0-9]{1,40}$/.test(v) && !(v in {});
const DEEDS: Record<Deed['do'], Record<string, Check>> = {
  build: { building, cells: many(spot), turns }, castle: { x: whole, z: whole }, people: { kind: name, spots: many(spot) },
  plant: { name, x: whole, z: whole }, adorn: { name, x: whole, z: whole, turns }, pave: { cells: many(spot) }, move: { id: whole, x: whole, z: whole, turns }, remove: { ids: units }, age: {}, undo: {}, redo: {},
};

/** A fresh copy with only what belongs there, or null. */
function copyOf(from: Record<string, unknown>, shape: Record<string, Check>): Record<string, unknown> | null {
  const copy: Record<string, unknown> = {};
  for (const [name, check] of Object.entries(shape)) {
    const value = Object.hasOwn(from, name) ? from[name] : undefined;
    if (!check(value)) return null;
    if (value !== undefined) copy[name] = value;
  }
  return copy;
}

/** What this side can build at all. The own buttons offer nothing else, and there is no model for anything else. */
const canRaise = (owner: Civ, type: unknown): boolean => type === undefined || buildingsOf(owner).includes(type as BuildingType);

/** What came from the other browser, if it is an order of that side; built afresh, so that nothing unknown travels along. `maker`: who the other one is in the creative mode. */
export function readCommand(raw: unknown, owner: Civ, maker?: Maker): Command | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const from = raw as Record<string, unknown>;
  if (typeof from.type !== 'string' || from.owner !== owner) return null;
  if (from.type === 'deed') {
    const deed = from.deed as Record<string, unknown> | null | undefined;
    if (maker === undefined || from.by !== maker || typeof deed !== 'object' || deed === null || typeof deed.do !== 'string' || !Object.hasOwn(DEEDS, deed.do)) return null;
    const copy = copyOf(deed, { ...DEEDS[deed.do as Deed['do']], fresh: maybe(yes) });
    if (!canRaise(owner, copy?.building)) return null;
    return copy && { type: 'deed', owner, by: maker, deed: { do: deed.do, ...copy } as Deed };
  }
  if (!Object.hasOwn(SHAPES, from.type)) return null;
  const copy = copyOf(from, SHAPES[from.type as keyof typeof SHAPES]);
  if (from.type === 'stamp' && !(copy?.pieces as { building: unknown }[] | undefined)?.every((p) => canRaise(owner, p.building))) return null;
  if (from.type === 'place' ? !canRaise(owner, copy?.building) : from.type === 'wall' && !canRaise(owner, copy?.piece)) return null;
  return copy && { type: from.type, owner, ...copy } as unknown as Command;
}
