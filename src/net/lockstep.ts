import type { Civ } from '../sim/rules';
import type { Command, Sim } from '../sim/sim';
import { readCommand } from './commands';

/** An order is carried out this many ticks later, in both browsers: long enough for it to get there. */
export const DELAY = 3;
/** So often the two compare whether they still have the same game. */
export const COMPARE = 20;

/** What one side does in one tick; mostly nothing. */
export interface Turn { t: 'turn'; at: number; commands: Command[]; /** Of the simulation at the time this was sent. */ sum?: number }

/** So many orders in one tick are more than anybody can give. */
const MOST = 500;

/**
 * Two browsers calculate the same game: only the orders travel between them. A tick waits until it is known what the
 * other side does in it, so neither runs ahead.
 */
export class Lockstep {
  private at = 0;
  private mine: Command[] = [];
  private readonly own = new Map<number, Command[]>();
  private readonly theirs = new Map<number, Command[]>();
  private readonly sums = new Map<number, number>();
  private readonly told = new Map<number, number>();
  private isSplit = false;
  private readonly straight: Sim['issue'];

  constructor(private readonly sim: Sim, private readonly me: Civ, private readonly other: Civ, private readonly first: boolean, private readonly send: (turn: Turn) => void, private readonly split: () => void, /** Both build the same village, in the creative mode. */ private readonly together = false) {
    this.straight = sim.issue.bind(sim);
    sim.issue = (command) => { if ('owner' in command && command.owner === this.me) this.mine.push(command); };
    for (let i = 0; i < DELAY; i++) {
      this.own.set(i, []);
      this.theirs.set(i, []);
    }
  }

  /** Is it known what the other side does next? */
  get ready(): boolean {
    return this.theirs.has(this.at);
  }

  receive(raw: unknown): void {
    const turn = raw as Partial<Turn> | null;
    // it can only be the one after the last
    if (!turn || typeof turn !== 'object' || !Number.isInteger(turn.at) || turn.at !== this.at + this.theirs.size || !Array.isArray(turn.commands)) return;
    this.theirs.set(turn.at, turn.commands.slice(0, MOST).flatMap((raw) => readCommand(raw, this.other, this.together ? (this.first ? 1 : 0) : undefined) ?? []));
    if (Number.isInteger(turn.sum)) this.compare(turn.at - DELAY, turn.sum!, this.told, this.sums);
  }

  /** One tick of the game; only when it is `ready`. */
  step(): void {
    const turn: Turn = { t: 'turn', at: this.at + DELAY, commands: this.mine.splice(0, MOST) };
    if (this.at % COMPARE === 0) {
      turn.sum = this.sim.checksum();
      this.compare(this.at, turn.sum, this.sums, this.told);
    }
    this.own.set(turn.at, turn.commands);
    this.send(turn);
    // the same order in both browsers
    const [own, theirs] = [this.own.get(this.at)!, this.theirs.get(this.at)!];
    for (const command of this.first ? [...own, ...theirs] : [...theirs, ...own]) this.straight(command);
    this.own.delete(this.at);
    this.theirs.delete(this.at);
    this.at++;
    this.sim.tick();
  }

  /** The simulation takes orders at once again. */
  end(): void {
    this.sim.issue = this.straight;
  }

  private compare(at: number, sum: number, here: Map<number, number>, there: Map<number, number>): void {
    const known = there.get(at);
    if (known === undefined) {
      here.set(at, sum);
      return;
    }
    there.delete(at);
    if (known === sum || this.isSplit) return;
    this.isSplit = true;
    this.split();
  }
}
