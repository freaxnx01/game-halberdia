import { t } from '../i18n';
import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import { TICKS_PER_SECOND, type Civ } from '../sim/rules';
import type { Sim } from '../sim/sim';
import type { Trouble } from './engine';
import { ScriptHost, type Goal, type Knob, type Stage } from './host';

export type Note = { time: number } & (
  | { kind: 'say' | 'log'; text: string }
  | { kind: 'talk'; side: Civ; text: string }
  | { kind: 'goal'; text: string; state: Goal['state'] }
  | { kind: 'trouble'; text: string; line: number }
  | { kind: 'check'; text: string; right: boolean }
  | { kind: 'end'; text: string; won: boolean });
/** Somebody who plays a side by himself. */
export interface Player { think(sim: Sim): void }
const MOST = 500;

/** Plays a game with the script without showing it, as fast as it goes. */
export class DryRun {
  readonly notes: Note[] = [];
  /** How often the hooks of a line were called, and when first. */
  readonly fired = new Map<string, { line: number; name: string; times: number; first: number }>();
  /** All there are, also those that were never called. */
  readonly made = new Map<string, { line: number; name: string }>();
  private readonly host: ScriptHost;
  over = false;
  private open = new Set<string>();
  private knobs: readonly Knob[] = [];
  private readonly began: number;

  constructor(quick: QuickJSWASMModule, text: string, readonly sim: Sim, private readonly players: Player[], stage: Pick<Stage, 'own' | 'sides' | 'home' | 'can' | 'areas'>) {
    this.began = sim.time;
    const note = (one: Record<string, unknown>) => { if (this.notes.length < MOST) this.notes.push({ time: this.seconds, ...one } as Note); };
    this.host = new ScriptHost(quick, '', text, sim, {
      ...stage,
      say: (said) => note({ kind: 'say', text: said }),
      talk: (side, said) => note({ kind: 'talk', side, text: said }),
      goals: (all, news) => {
        if (news) note({ kind: 'goal', text: news.text, state: news.state });
        // a new one, or an old one that begins again
        for (const g of all) if (g.state === 'open' && !this.open.has(`${g.name}|${g.text}`)) note({ kind: 'goal', text: g.text, state: 'open' });
        this.open = new Set(all.filter((g) => g.state === 'open').map((g) => `${g.name}|${g.text}`));
      },
      knobs: (all) => { this.knobs = all; },
      end: (won, said) => { note({ kind: 'end', text: said, won }); this.over = true; },
      trouble: ({ message, line }: Trouble) => {
        // the same mistake again and again is one
        if (!this.notes.some((n) => n.kind === 'trouble' && n.text === message && n.line === line)) note({ kind: 'trouble', text: message, line });
      },
      test: {
        made: (line, name) => { this.made.set(`${line}|${name}`, { line, name }); },
        fired: (line, name) => {
          const key = `${line}|${name}`;
          const known = this.fired.get(key);
          if (known) known.times++;
          else this.fired.set(key, { line, name, times: 1, first: this.seconds });
        },
        checked: (said, right) => note({ kind: 'check', text: said, right }),
        log: (said) => note({ kind: 'log', text: said }),
      },
    });
  }

  get seconds(): number { return this.sim.time / TICKS_PER_SECOND; }

  /** Goes on for some ticks. */
  go(ticks: number): void {
    for (let i = 0; i < ticks && !this.over; i++) {
      for (const player of this.players) player.think(this.sim);
      this.sim.tick();
      // nobody is there to press the buttons
      if (this.sim.time === this.began + TICKS_PER_SECOND) for (const { id, name, runs } of this.knobs) if (!runs) {
        this.notes.push({ time: this.seconds, kind: 'log', text: t`Knopf „${name}“ gedrückt` });
        this.host.press(id);
      }
      this.host.step(this.sim.takeEvents());
      // nothing more will come
      if (this.host.isStopped) this.over = true;
    }
  }

  dispose(): void { if (!this.done) this.host.dispose(); this.done = true; }
  private done = false;
}
