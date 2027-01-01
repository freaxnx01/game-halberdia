import type { Civ } from '../sim/rules';
import type { Sim } from '../sim/sim';
import { Lockstep } from './lockstep';
import { Guest, Host, type Trouble } from './room';
import { readRoom } from './relay';
import { t } from '../i18n';

/** ?net=host opens a room, ?net=RTS-1234 goes into one. */
const wanted = new URLSearchParams(globalThis.location?.search ?? '').get('net');
export const ROOM = readRoom(wanted);
export const isHost = wanted === 'host';
/** Both need the same version; the name of the built file tells. */
export const VERSION = new URL(import.meta.url).pathname.split('/').pop()!.split('?')[0]!;

export const TROUBLES: Record<Trouble, string> = {
  unreachable: t('Der Vermittler ist gerade nicht erreichbar. Bist Du mit dem Internet verbunden?'),
  'no-room': t('Diesen Raum gibt es nicht. Stimmt der Code, und ist die andere Seite noch da?'),
  full: t('In diesem Raum wird schon zu zweit gespielt. Falls Du gerade herausgefallen bist, versuche es in einer halben Minute nochmals.'),
  version: t('Ihr habt verschiedene Versionen des Spiels. Ladet beide die Seite neu.'),
  connect: t('Die beiden Geräte finden keinen direkten Weg zueinander. Manche Firmen- und Mobilnetze lassen das nicht zu; im selben WLAN klappt es am besten.'),
  rate: t('Zu viele Versuche. Warte eine Minute.'),
  refused: t('Die andere Seite hat Dich nicht hereingelassen. Sag ihr Dein Zeichen und versuche es nochmals.'),
  bad: t('Das hat nicht geklappt. Versuche es nochmals.'),
};

/** `sending`: the other one is getting the game, which must not change meanwhile. */
export type PairState = 'waiting' | 'sending' | 'playing' | 'lost';
export interface PairEvents {
  /** The room has this code now. */
  room(code: string): void;
  begin(): void;
  /** The connection is gone; the host waits for the other one to come back. */
  lost(): void;
  trouble(why: Trouble): void;
  paused(on: boolean, byOther: boolean): void;
  /** The other one has given up. */
  resigned(): void;
  /** Somebody with this sign wants to come in, see SIGNS; null: no longer. */
  knock(sign: number | null): void;
  /** What the flags of the other one look like; whatever they sent. */
  banner?(code: unknown): void;
  /** The two games are no longer the same. */
  split(): void;
}

/** A game between two people, seen from one of them. */
export class Pair {
  state: PairState = 'waiting';
  private lockstep: Lockstep | null = null;
  private end: Host | Guest | null = null;
  private readonly held = { mine: false, theirs: false };
  code = ROOM ?? '';

  constructor(private readonly sim: Sim, private readonly me: Civ, private readonly other: Civ, private readonly on: PairEvents, /** Both build the same village; whoever waits builds on meanwhile. */ readonly together = false) {}

  host(address: string, state: () => unknown): void {
    const send = () => {
      const now = state();
      this.state = 'sending';
      this.sim.issue = () => undefined;
      return now;
    };
    this.end = new Host({ version: VERSION, address, state: send }, {
      room: (code) => { this.code = code; this.on.room(code); },
      begin: () => this.begin(true),
      message: (raw) => this.hear(raw),
      knock: (sign) => this.on.knock(sign),
      lost: () => this.lose(),
      trouble: (why) => { this.free(); this.on.trouble(why); },
    });
  }

  /** The guest has set up the game that came from the host. */
  join(guest: Guest): void {
    this.end = guest;
    this.begin(false);
    guest.loaded();
  }

  /** Does the clock stand still? */
  get waits(): boolean {
    return this.held.mine || this.held.theirs || this.state === 'sending' || (!this.together && this.state !== 'playing');
  }

  get isPaused(): boolean {
    return this.held.mine || this.held.theirs;
  }

  /** One tick of the game, if the other side is as far. */
  step(): boolean {
    if (!this.lockstep?.ready) return false;
    this.lockstep.step();
    return true;
  }

  /** Whoever goes on, goes on for both. */
  pause(on: boolean): void {
    this.held.mine = on;
    if (!on) this.held.theirs = false;
    this.end?.send({ t: 'pause', on });
    this.on.paused(this.isPaused, false);
  }

  /** So the other one sees the same flags. */
  showBanner(code: string): void { this.end?.send({ t: 'banner', code }); }

  admit(yes: boolean): void { if (this.end instanceof Host) this.end.admit(yes); }

  retry(): void {
    if (this.end instanceof Host) this.end.openRoom();
  }

  /** Leaves; the other one has won if it was given up. */
  leave(resign: boolean): void {
    if (resign) this.end?.send({ t: 'bye' });
    this.free();
    const { end } = this;
    // the last word has to get through first
    setTimeout(() => end?.close(), resign ? 300 : 0);
    this.end = null;
  }

  hear(raw: Record<string, unknown>): void {
    if (raw.t === 'turn') this.lockstep?.receive(raw);
    else if (raw.t === 'pause') {
      this.held.theirs = raw.on === true;
      if (raw.on !== true) this.held.mine = false;
      this.on.paused(this.isPaused, true);
    } else if (raw.t === 'banner') this.on.banner?.(raw.code);
    else if (raw.t === 'bye' && this.state === 'playing') this.on.resigned();
  }

  lose(): void {
    if (this.state !== 'playing' && this.state !== 'sending') return;
    this.held.mine = this.held.theirs = false;
    this.free();
    this.state = 'lost';
    this.on.lost();
  }

  /** Orders are carried out at once again. */
  private free(): void {
    if (this.state === 'sending') this.state = 'waiting';
    this.lockstep = null;
    // back to that of the class
    delete (this.sim as Partial<Pick<Sim, 'issue'>>).issue;
  }

  private begin(first: boolean): void {
    this.free();
    this.lockstep = new Lockstep(this.sim, this.me, this.other, first, (turn) => this.end?.send(turn), () => {
      this.on.split();
      // the game of the host counts: the guest gets it afresh
      if (this.end instanceof Host) { this.end.part(); this.lose(); }
    }, this.together);
    this.state = 'playing';
    this.on.begin();
  }
}

/** In a hidden tab the browser draws no pictures, and the clock of the game would stand still for the other one as well. A worker goes on. */
export function keepAwake(tick: () => void): void {
  const worker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 100)'], { type: 'text/javascript' })));
  worker.onmessage = () => { if (document.hidden) tick(); };
}
