/**
 * Our end of the small relay that turns a room code into a connection. Taken over from Rhyflitzer (relayclient.js);
 * the contract is docs/relay-protocol.md there. The relay only passes on strings, and is not trusted: whatever comes
 * out of here has to be checked by whoever uses it.
 */
export const RELAY = 'wss://relay.freaxnx01.ch/';
export const GAME = 'freax-rts';
export const PREFIX = 'RTS';
/** Characters per message. */
const MOST = 16_000;
const FRAME = 20_000;
/** Until then it has to answer. */
const OPEN_MS = 5000;
const ROOM = /^[A-Z]{3}-[0-9]{4}$/;
const ERRORS = ['bad', 'no-room', 'full', 'rate', 'taken'] as const;

export type RelayEvent =
  | { t: 'created'; room: string } | { t: 'joined'; peer: number } | { t: 'guest'; peer: number } | { t: 'left'; peer: number }
  | { t: 'signal'; from: number; data: string } | { t: 'closed' } | { t: 'expired' } | { t: 'error'; code: (typeof ERRORS)[number] }
  /** Our own: it never answered, or it went away. */
  | { t: 'unreachable' } | { t: 'lost' };

/** What somebody typed as a code: also in small letters, without the dash, or only the four digits. */
export function readRoom(text: string | null | undefined): string | null {
  const packed = (text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digits = packed.startsWith(PREFIX) ? packed.slice(PREFIX.length) : packed;
  return /^[0-9]{4}$/.test(digits) ? `${PREFIX}-${digits}` : null;
}

const isPeer = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

export function readFrame(raw: unknown): RelayEvent | null {
  if (typeof raw !== 'string' || !raw.length || raw.length > FRAME) return null;
  let f: Record<string, unknown>;
  try { f = JSON.parse(raw); } catch { return null; }
  if (typeof f !== 'object' || f === null) return null;
  switch (f.t) {
    case 'created': return typeof f.room === 'string' && ROOM.test(f.room) ? { t: 'created', room: f.room } : null;
    case 'joined': case 'guest': case 'left': return isPeer(f.peer) ? { t: f.t, peer: f.peer } : null;
    case 'signal': return isPeer(f.from) && typeof f.data === 'string' && f.data.length > 0 && f.data.length <= MOST ? { t: 'signal', from: f.from, data: f.data } : null;
    case 'closed': case 'expired': return { t: f.t };
    case 'error': { const code = ERRORS.find((c) => c === f.code); return code ? { t: 'error', code } : null; }
    default: return null;
  }
}

export interface Relay { create(guests: number): void; join(room: string): void; signal(to: number, data: string): void; close(): void }

export function openRelay(on: (event: RelayEvent) => void, make = () => new WebSocket(RELAY)): Relay {
  const socket = make();
  const queued: string[] = [];
  let [opened, done] = [false, false];
  const finish = (t?: 'unreachable' | 'lost') => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    try { socket.close(); } catch { /* gone already */ }
    if (t) on({ t });
  };
  const timer = setTimeout(() => finish('unreachable'), OPEN_MS);
  const send = (frame: object) => {
    if (done) return;
    const text = JSON.stringify(frame);
    if (opened) socket.send(text);
    else queued.push(text);
  };
  socket.addEventListener('open', () => {
    if (done) return;
    clearTimeout(timer);
    opened = true;
    for (const text of queued.splice(0)) socket.send(text);
  });
  socket.addEventListener('message', (e) => {
    const event = done ? null : readFrame(e.data);
    if (event) on(event);
  });
  socket.addEventListener('error', () => { if (!opened) finish('unreachable'); });
  socket.addEventListener('close', () => finish(opened ? 'lost' : 'unreachable'));
  return {
    create: (max) => send({ t: 'create', v: 1, game: GAME, prefix: PREFIX, max }),
    join: (room) => send({ t: 'join', v: 1, game: GAME, room }),
    signal: (to, data) => { if (data.length <= MOST) send({ t: 'signal', to, data }); },
    close: () => finish(),
  };
}
