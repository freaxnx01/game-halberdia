import { TICKS_PER_SECOND, type Civ } from './rules';

/** How two sides stand to each other. */
export type Relation = 'war' | 'truce' | 'alliance';
export type Treaty = Exclude<Relation, 'war'>;
/** A truce ends by itself, an alliance only when somebody breaks it. */
export interface Pact { between: [Civ, Civ]; kind: Treaty; until: number | null }
export interface Offer { from: Civ; to: Civ; kind: Treaty; made: number }

/** How long there is peace, and how long an offer waits for an answer. */
export const TRUCE = 300 * TICKS_PER_SECOND;
export const PATIENCE = 60 * TICKS_PER_SECOND;

/** Give a hundred and get this many of something else; nobody sells below `keep`. `thanks`: counts like a gift of so much. */
export const TRADE = { give: 100, truce: 60, alliance: 80, keep: 150, thanks: 15 };

/** All that the sides have agreed on, asked for, given to each other and broken. Whole numbers only, ready for JSON. */
export class Pacts {
  private pacts: Pact[] = [];
  offers: Offer[] = [];
  /** `from|to`: what one side has given to the other altogether, and how often it broke its word. */
  private given: Record<string, number> = {};
  private breaches: Record<string, number> = {};

  save() {
    const { pacts, offers, given, breaches } = this;
    return { pacts, offers, given, breaches };
  }

  restore(saved: ReturnType<Pacts['save']>): void {
    Object.assign(this, saved);
  }

  /** Nothing has ever happened: then it does not have to be saved. */
  get isEmpty(): boolean {
    return !this.pacts.length && !this.offers.length && !Object.keys(this.given).length && !Object.keys(this.breaches).length;
  }

  find(a: Civ, b: Civ): Pact | undefined {
    return this.pacts.find(({ between: [x, y] }) => (x === a && y === b) || (x === b && y === a));
  }

  relation(a: Civ, b: Civ): Relation {
    return this.find(a, b)?.kind ?? 'war';
  }

  hostile(a: Civ, b: Civ): boolean {
    return a !== b && (!this.pacts.length || !this.find(a, b));
  }

  /** Oneself and all allies. */
  friends(civ: Civ): Civ[] {
    return [civ, ...this.pacts.flatMap(({ kind, between: [a, b] }) => (kind !== 'alliance' ? [] : a === civ ? [b] : b === civ ? [a] : []))];
  }

  offer(from: Civ, to: Civ): Offer | undefined {
    return this.offers.find((o) => o.from === from && o.to === to);
  }

  /** Asks for a treaty; when the other side has asked for the same one, it is made. */
  ask(from: Civ, to: Civ, kind: Treaty, now: number): 'made' | 'asked' | null {
    const old = this.relation(from, to);
    if (from === to || old === kind || old === 'alliance') return null;
    if (this.offer(to, from)?.kind === kind) {
      this.forget(from, to);
      this.pacts = this.pacts.filter((p) => p !== this.find(from, to));
      this.pacts.push({ between: [from, to], kind, until: kind === 'truce' ? now + TRUCE : null });
      return 'made';
    }
    if (this.offer(from, to)?.kind === kind) return null;
    this.offers = this.offers.filter((o) => o.from !== from || o.to !== to);
    this.offers.push({ from, to, kind, made: now });
    return 'asked';
  }

  /** Takes back or turns down whatever the two have offered each other. */
  forget(a: Civ, b: Civ): void {
    this.offers = this.offers.filter((o) => !((o.from === a && o.to === b) || (o.from === b && o.to === a)));
  }

  /** War from now on; whoever does that is remembered for it. */
  breakOff(by: Civ, other: Civ): boolean {
    const pact = this.find(by, other);
    if (!pact) return false;
    this.pacts = this.pacts.filter((p) => p !== pact);
    this.forget(by, other);
    this.breaches[`${by}|${other}`] = this.broken(by, other) + 1;
    return true;
  }

  give(from: Civ, to: Civ, amount: number): void {
    this.given[`${from}|${to}`] = this.gifts(from, to) + amount;
  }
  gifts(from: Civ, to: Civ): number {
    return this.given[`${from}|${to}`] ?? 0;
  }
  broken(by: Civ, other: Civ): number {
    return this.breaches[`${by}|${other}`] ?? 0;
  }

  /** Truces that are over now. */
  expire(now: number): Pact[] {
    this.offers = this.offers.filter((o) => now - o.made < PATIENCE);
    const over = this.pacts.filter((p) => p.until !== null && p.until <= now);
    if (over.length) this.pacts = this.pacts.filter((p) => !over.includes(p));
    return over;
  }
}
