import { isClean } from './clean';
import { createLink, type Link, type LinkEvents } from './link';
import { openRelay, type Relay, type RelayEvent } from './relay';
import { t } from '../i18n';

/** Why nothing comes of it. */
export type Trouble = 'unreachable' | 'no-room' | 'full' | 'version' | 'connect' | 'rate' | 'bad' | 'refused';

type OpenRelay = (on: (event: RelayEvent) => void) => Relay;
type OpenLink = (on: LinkEvents) => Link;

/** What the two say to each other through the relay, before they are connected. */
type Hail =
  | { say: 'address'; version: string } | { say: 'link'; version: string } & Partial<Card> | { say: 'answer'; sdp: string }
  | { say: 'here'; address: string } | { say: 'offer'; sdp: string } | { say: 'no'; why: 'full' | 'version' | 'refused' } | { say: 'wait' };
/** What a guest shows at the door: `sign` is one of SIGNS, which both see; `pass` came from this host, in this room, and lets the same one in again. */
export interface Card { pass?: string | undefined; sign: number }
const newPass = (): string => [...crypto.getRandomValues(new Uint32Array(6))].map((n) => n.toString(36).padStart(7, '0')).join('');
/** Easy to say aloud. */
export const SIGNS = [t('Fuchs'), t('Bär'), t('Eule'), t('Hase'), t('Adler'), t('Igel'), t('Wolf'), t('Hirsch'), t('Biber'), t('Storch'), t('Ziege'), t('Esel'), t('Luchs'), t('Schwan'), t('Otter'), t('Dachs'), t('Marder'), t('Steinbock'), t('Robbe'), t('Eichhörnchen')];

function parse(text: string): Record<string, unknown> | null {
  try {
    const read: unknown = JSON.parse(text);
    return typeof read === 'object' && read !== null && !Array.isArray(read) ? read as Record<string, unknown> : null;
  } catch { return null; }
}

const KEYS = ['own', 'rival', 'map', 'seed', 'size', 'season', 'time', 'weather', 'year', 'from', 'wonder'];
/** An address that came from somebody else: only what describes a game, and only plain words and numbers. */
export function cleanAddress(address: string): string {
  const from = new URLSearchParams(address);
  const to = new URLSearchParams();
  if (from.get('mode') === 'creative') to.set('mode', 'creative');
  for (const [key, value] of from) if ((KEYS.includes(key) && /^[a-z0-9]{1,20}$/.test(value)) || (key === 'plan' && /^[a-z0-9]{1,6000}(\.[\w-]{1,1000})?$/.test(value)) || (key === 'rules' && /^[a-z0-9]{1,3000}$/.test(value))) to.set(key, value);
  return to.toString();
}

/** The guest needs the same map, which stands in the address, so that is what is asked first. */
export function askAddress(room: string, version: string, open: OpenRelay = openRelay): Promise<string> {
  return new Promise((resolve, reject) => {
    const fail = (why: Trouble) => { clearTimeout(timer); relay.close(); reject(new Error(why)); };
    const timer = setTimeout(() => fail('unreachable'), 10_000);
    const relay = open((event) => {
      if (event.t === 'joined') relay.signal(0, JSON.stringify({ say: 'address', version } satisfies Hail));
      else if (event.t === 'signal') {
        const hail = parse(event.data);
        if (hail?.say === 'no') fail(hail.why === 'version' ? 'version' : 'full');
        else if (hail?.say === 'here' && typeof hail.address === 'string') {
          clearTimeout(timer);
          relay.close();
          resolve(cleanAddress(hail.address));
        }
      } else if (event.t === 'error') fail(event.code === 'taken' ? 'bad' : event.code);
      else if (event.t === 'unreachable' || event.t === 'lost') fail('unreachable');
      else if (event.t === 'closed' || event.t === 'expired') fail('no-room');
    });
    relay.join(room);
  });
}

/** The state of a game is too long for one message. */
const PART = 16_000;
const PARTS = 2000;
const MOST = 20_000_000;

export interface HostEvents { room(code: string): void; /** The other one has the game before them. */ begin(): void; message(raw: Record<string, unknown>): void; lost(): void; trouble(why: Trouble): void; /** Somebody with this sign wants to come in; null: went away again. Without this everybody is let in. */ knock?(sign: number | null): void }

/** Keeps the room open, so that somebody whose connection broke can come back with the same code. */
export class Host {
  private relay!: Relay;
  private link: Link | null = null;
  /** Whose answer to our offer is awaited, null when none is. */
  private guest: number | null = null;
  private isOpen = false;
  private done = false;
  private hasRoom = false;
  /** Lets in whoever was here last; good for one time and for this room. */
  private pass: string | null = null;
  private asking: number | null = null;

  constructor(private readonly game: { version: string; address: string; state(): unknown }, private readonly on: HostEvents, private readonly openRelay_: OpenRelay = openRelay, private readonly openLink: OpenLink = createLink) {
    this.openRoom();
  }

  /** A new code, when the old one no longer works: a room is open for an hour. */
  openRoom(): void {
    this.relay?.close();
    this.forget();
    this.pass = null;
    this.guest = null;
    if (!this.isOpen) this.part(); // numbers in the next room belong to others
    this.relay = this.openRelay_((event) => this.hear(event));
    this.relay.create(4);
  }

  send(message: object): void {
    if (this.isOpen) this.link?.send(JSON.stringify(message));
  }

  close(): void {
    this.done = true;
    this.relay.close();
    this.link?.close();
  }

  private hear(event: RelayEvent): void {
    if (this.done) return;
    if (event.t === 'created') { this.hasRoom = true; this.on.room(event.room); }
    else if (event.t === 'left') { if (this.asking === event.peer) this.forget(); }
    else if (event.t === 'signal') this.answer(event.from, parse(event.data));
    else if (event.t === 'error') this.on.trouble(event.code === 'taken' ? 'bad' : event.code);
    else if (['unreachable', 'lost', 'expired'].includes(event.t)) {
      this.hasRoom = false;
      // while the two play the relay is not needed
      if (!this.isOpen) this.on.trouble('unreachable');
    }
  }

  /** Nobody waits at the door any more. */
  private forget(): void {
    if (this.asking === null) return;
    this.asking = null;
    this.on.knock?.(null);
  }

  /** Lets in whoever knocked, or not. */
  admit(yes: boolean): void {
    const { asking } = this;
    this.asking = null;
    if (asking === null || this.done) return;
    if (!yes) return this.relay.signal(asking, JSON.stringify({ say: 'no', why: 'refused' } satisfies Hail));
    this.connect(asking);
  }

  private answer(from: number, hail: Record<string, unknown> | null): void {
    const say = (what: Hail) => this.relay.signal(from, JSON.stringify(what));
    if (hail?.say === 'answer') {
      if (from !== this.guest || typeof hail.sdp !== 'string') return;
      this.guest = null;
      this.link?.accept(hail.sdp).catch(() => this.drop());
      return;
    }
    if (hail?.say !== 'address' && hail?.say !== 'link') return;
    if (hail.version !== this.game.version) return say({ say: 'no', why: 'version' });
    if (this.isOpen) return say({ say: 'no', why: 'full' });
    if (hail.say === 'address') return say({ say: 'here', address: this.game.address });
    // nobody pushes out somebody who is just coming in; an attempt that fails ends by itself
    if ((this.link && this.guest !== from) || (this.asking !== null && this.asking !== from)) return say({ say: 'no', why: 'full' });
    if (this.on.knock && !(this.pass && hail.pass === this.pass)) {
      if (this.asking !== null) return;
      this.asking = from;
      const sign = Number.isInteger(hail.sign) ? Math.abs(hail.sign as number) % SIGNS.length : 0;
      this.on.knock(sign);
      return say({ say: 'wait' });
    }
    this.connect(from);
  }

  private connect(from: number): void {
    const say = (what: Hail) => this.relay.signal(from, JSON.stringify(what));
    this.link?.close();
    this.guest = from;
    this.pass = null;
    const link = this.openLink({
      open: () => {
        if (this.link !== link) return;
        this.isOpen = true;
        if (this.on.knock) this.send({ t: 'pass', pass: (this.pass = newPass()) });
        const text = JSON.stringify(this.game.state());
        const of = Math.ceil(text.length / PART);
        for (let i = 0; i < of; i++) this.send({ t: 'part', i, of, text: text.slice(i * PART, (i + 1) * PART) });
      },
      message: (text) => {
        const message = this.link === link ? parse(text) : null;
        if (message?.t === 'loaded') this.on.begin();
        else if (message) this.on.message(message);
      },
      closed: (ever) => { if (this.link === link) this.drop(ever); },
    });
    this.link = link;
    link.offer().then((sdp) => { if (this.link === link) say({ say: 'offer', sdp }); }, () => this.drop());
  }

  private drop(ever = false): void {
    this.link = null;
    this.isOpen = false;
    if (this.done) return;
    if (!this.hasRoom) this.openRoom();
    if (ever) this.on.lost();
    else this.on.trouble('connect');
  }

  /** Lets go of the other one, who may come back. */
  part(): void {
    const { link } = this;
    this.link = null;
    this.isOpen = false;
    link?.close();
  }
}

export interface GuestEvents { state(raw: unknown): void; message(raw: Record<string, unknown>): void; lost(): void; trouble(why: Trouble): void; /** The host is asked whether to let us in. */ waits?(): void; /** With this one comes in again. */ pass?(pass: string): void }

export class Guest {
  private readonly relay: Relay;
  private readonly link: Link;
  private readonly parts: string[] = [];
  private expected = 0;
  private received = 0;
  private isConnected = false;
  private done = false;

  constructor(room: string, version: string, private readonly on: GuestEvents, open: OpenRelay = openRelay, openLink: OpenLink = createLink, card?: Card) {
    this.link = openLink({
      open: () => { this.isConnected = true; this.relay.close(); },
      message: (text) => this.read(parse(text)),
      closed: (ever) => { if (!this.done) { this.done = true; if (ever) on.lost(); else on.trouble('connect'); } },
    });
    this.relay = open((event) => {
      if (this.done || this.isConnected) return;
      if (event.t === 'joined') this.relay.signal(0, JSON.stringify({ say: 'link', version, ...card } satisfies Hail));
      else if (event.t === 'signal') {
        const hail = parse(event.data);
        if (hail?.say === 'no') this.fail(hail.why === 'version' || hail.why === 'refused' ? hail.why : 'full');
        else if (hail?.say === 'wait') on.waits?.();
        else if (hail?.say === 'offer' && typeof hail.sdp === 'string') this.link.answer(hail.sdp).then((sdp) => this.relay.signal(0, JSON.stringify({ say: 'answer', sdp } satisfies Hail)), () => this.fail('connect'));
      } else if (event.t === 'error') this.fail(event.code === 'taken' ? 'bad' : event.code);
      else if (event.t === 'unreachable' || event.t === 'lost') this.fail('unreachable');
      else if (event.t === 'closed' || event.t === 'expired') this.fail('no-room');
    });
    this.relay.join(room);
  }

  /** The game of the host stands; now it can go on. */
  loaded(): void {
    this.send({ t: 'loaded' });
  }

  send(message: object): void {
    if (!this.done) this.link.send(JSON.stringify(message));
  }

  close(): void {
    this.done = true;
    this.relay.close();
    this.link.close();
  }

  private fail(why: Trouble): void {
    if (this.done) return;
    this.close();
    this.on.trouble(why);
  }

  private read(message: Record<string, unknown> | null): void {
    if (!message || this.done) return;
    if (message.t === 'pass') return typeof message.pass === 'string' && message.pass.length <= 64 ? this.on.pass?.(message.pass) : undefined;
    if (message.t !== 'part') return this.on.message(message);
    const { i, of, text } = message;
    if (!this.parts.length) this.expected = Number.isInteger(of) ? of as number : 0;
    if (i !== this.parts.length || of !== this.expected || this.expected < 1 || this.expected > PARTS || typeof text !== 'string' || text.length > PART || (this.received += text.length) > MOST) return this.fail('bad');
    this.parts.push(text);
    if (this.parts.length < this.expected) return;
    let state: unknown = null;
    try { state = JSON.parse(this.parts.splice(0).join('')); } catch { return this.fail('bad'); }
    // it is shown on this page
    if (!isClean(state)) return this.fail('bad');
    this.on.state(state);
  }
}
