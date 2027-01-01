import { expect, test } from 'vitest';
import type { Link, LinkEvents } from './link';
import { askAddress, cleanAddress, Host, Guest, type Trouble } from './room';
import { readFrame, readRoom, type Relay, type RelayEvent } from './relay';

/** A relay and connections that live in this test. */
function net() {
  const rooms = new Map<string, { host: (e: RelayEvent) => void; guests: Map<number, (e: RelayEvent) => void> }>();
  let [next, wires] = [1, 0];
  const offers = new Map<string, LinkEvents>();
  const soon = (what: () => void) => void Promise.resolve().then(what);
  const relay = (on: (e: RelayEvent) => void): Relay => {
    let [room, peer] = ['', 0];
    return {
      create: () => { room = `RTS-${String(1000 + rooms.size)}`; rooms.set(room, { host: on, guests: new Map() }); soon(() => on({ t: 'created', room })); },
      join: (wanted) => {
        const found = rooms.get(wanted);
        if (!found) return soon(() => on({ t: 'error', code: 'no-room' }));
        [room, peer] = [wanted, next++];
        found.guests.set(peer, on);
        soon(() => { on({ t: 'joined', peer }); found.host({ t: 'guest', peer }); });
      },
      signal: (to, data) => soon(() => (peer ? rooms.get(room)?.host({ t: 'signal', from: peer, data }) : rooms.get(room)?.guests.get(to)?.({ t: 'signal', from: 0, data }))),
      close: () => { if (peer) rooms.get(room)?.guests.delete(peer); else rooms.delete(room); },
    };
  };
  const link = (on: LinkEvents): Link => {
    let other: LinkEvents | null = null;
    const me = on;
    let name = '';
    return {
      offer: async () => { name = `offer${wires++}`; offers.set(name, me); return name; },
      answer: async (sdp) => { other = offers.get(sdp)!; const back = `answer${wires++}`; offers.set(back, me); return back; },
      accept: async (sdp) => { other = offers.get(sdp)!; soon(() => { me.open(); other!.open(); }); },
      send: (text) => soon(() => other?.message(text)),
      close: () => soon(() => other?.closed(true)),
    };
  };
  return { relay, link, rooms };
}
const settle = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); };

test('codes may be typed in many ways', () => {
  for (const text of ['RTS-4827', 'rts 4827', 'rts4827', '4827', ' 48 27 ']) expect(readRoom(text)).toBe('RTS-4827');
  for (const text of ['', null, 'RHY-4827', '482', '48277', 'host']) expect(readRoom(text)).toBeNull();
});

test('what the relay says is checked', () => {
  expect(readFrame('{"t":"created","room":"RTS-1234","ttl":3600}')).toEqual({ t: 'created', room: 'RTS-1234' });
  expect(readFrame('{"t":"signal","from":0,"data":"x","more":1}')).toEqual({ t: 'signal', from: 0, data: 'x' });
  for (const odd of ['', 'x', 'null', '[]', '{"t":"created","room":"<b>"}', '{"t":"signal","from":-1,"data":"x"}', '{"t":"constructor"}', '{"t":"error","code":"?"}', 7]) expect(readFrame(odd)).toBeNull();
});

test('of an address only what describes a game is taken', () => {
  expect(cleanAddress('own=england&rival=france&map=forest&seed=3&size=medium&season=winter')).toBe('own=england&rival=france&map=forest&seed=3&size=medium&season=winter');
  expect(cleanAddress('own=england&rival=france&look=//evil.example&mode=practice&net=host&daily=1&map=<b>')).toBe('own=england&rival=france');
  expect(cleanAddress('own=england&mode=creative')).toBe('mode=creative&own=england');
  expect(cleanAddress('own=england&rules=sf6k07')).toContain('rules=sf6k07');
  expect(cleanAddress('own=england&rules=<b>')).toBe('own=england');
});

async function together(bad?: unknown) {
  const { relay, link, rooms } = net();
  const log: string[] = [];
  const state: unknown = bad ?? { units: 'x'.repeat(50_000), note: 'oak:+12' };
  const host = new Host({ version: 'v1', address: 'own=england&rival=france&map=forest', state: () => state }, { room: (code) => log.push(`room ${code}`), begin: () => log.push('begin'), message: (m) => log.push(`host ${JSON.stringify(m)}`), lost: () => log.push('host lost'), trouble: (t) => log.push(`host ${t}`) }, relay, link);
  await settle();
  const code = [...rooms.keys()][0]!;
  const guest = (version = 'v1') => new Guest(code, version, { state: (s) => log.push(`state ${JSON.stringify(s) === JSON.stringify(state)}`), message: (m) => log.push(`guest ${JSON.stringify(m)}`), lost: () => log.push('guest lost'), trouble: (t: Trouble) => log.push(`guest ${t}`) }, relay, link);
  return { host, guest, log, code, relay, rooms };
}

test('the guest gets the address, then the whole game, and both begin', async () => {
  const { host, guest, log, code, relay } = await together();
  expect(await askAddress(code, 'v1', relay)).toBe('own=england&rival=france&map=forest');
  const g = guest();
  await settle();
  expect(log).toEqual([`room ${code}`, 'state true']);
  g.loaded();
  await settle();
  expect(log.at(-1)).toBe('begin');
  host.send({ t: 'pause', on: true });
  g.send({ t: 'bye' });
  await settle();
  expect(log.slice(-2).sort()).toEqual(['guest {"t":"pause","on":true}', 'host {"t":"bye"}']);
});

test('whoever was thrown out comes back with the same code', async () => {
  const { guest, log } = await together();
  const first = guest();
  await settle();
  first.loaded();
  await settle();
  first.close();
  await settle();
  expect(log.at(-1)).toBe('host lost');
  const second = guest();
  await settle();
  second.loaded();
  await settle();
  expect(log.slice(-2)).toEqual(['state true', 'begin']);
});

test('a game that carries foreign code is refused', async () => {
  const { guest, log } = await together({ game: { stock: { food: '<img src=x onerror=alert(1)>' } } });
  guest();
  await settle();
  expect(log.filter((l) => l.startsWith('state'))).toEqual([]);
  expect(log).toContain('guest bad');
});

test('nobody pushes out somebody who is just coming in', async () => {
  const { guest, log } = await together();
  const first = guest();
  await settle();
  guest(); // before the first one has loaded
  await settle();
  first.loaded();
  await settle();
  expect(log).toContain('guest full');
  expect(log.at(-1)).toBe('begin');
});

test('a third one finds the room taken, and another version is told', async () => {
  const { guest, log, code, relay } = await together();
  await expect(askAddress(code, 'v2', relay)).rejects.toThrow('version');
  await expect(askAddress('RTS-9999', 'v1', relay)).rejects.toThrow('no-room');
  const first = guest();
  await settle();
  first.loaded();
  await settle();
  guest();
  await settle();
  expect(log.at(-1)).toBe('guest full');
  expect(log.filter((l) => l === 'begin').length).toBe(1);
});

test('nobody comes in, or gets to see the address of the host, before the host says yes', async () => {
  const { relay, link, rooms } = net();
  const log: string[] = [];
  const host = new Host({ version: 'v1', address: '', state: () => ({}) }, { room: () => undefined, begin: () => undefined, message: () => undefined, lost: () => log.push('lost'), trouble: (t) => log.push(`host ${t}`), knock: (sign) => log.push(`knock ${sign}`) }, relay, (on) => { log.push('link'); return link(on); });
  await settle();
  const code = [...rooms.keys()][0]!;
  const passes: string[] = [];
  const guest = (pass: string | undefined, sign: number) => new Guest(code, 'v1', { state: () => log.push(`in ${sign}`), message: () => undefined, lost: () => undefined, trouble: (t) => log.push(`guest ${t}`), waits: () => log.push(`waits ${sign}`), pass: (given) => passes.push(given) }, relay, link, { pass, sign });
  guest('stranger', 3);
  await settle();
  expect(log.splice(0)).toEqual(['knock 3', 'waits 3']);
  guest('second', 4);
  await settle();
  expect(log.splice(0)).toEqual(['guest full']);
  host.admit(false);
  await settle();
  expect(log.splice(0)).toEqual(['guest refused']);
  const friend = guest('friend', 5);
  await settle();
  host.admit(true);
  await settle();
  expect(log.splice(0)).toEqual(['knock 5', 'waits 5', 'link', 'in 5']);
  // comes back after the connection broke: is known
  friend.close();
  await settle();
  log.length = 0;
  expect(passes).toHaveLength(1);
  expect(passes[0]).toMatch(/^[a-z0-9]{20,64}$/);
  const again = guest(passes[0], 5);
  await settle();
  expect(log.splice(0)).toEqual(['link', 'in 5']);
  // what one makes up oneself opens nothing, and neither does a pass that was used
  again.close();
  await settle();
  log.length = 0;
  for (const made of ['friend', passes[0]]) {
    guest(made, 6);
    await settle();
    expect(log.splice(0)).toEqual(['knock 6', 'waits 6']);
    host.admit(false);
    await settle();
    log.length = 0;
  }
  // and in a new room everybody is asked again
  host.openRoom();
  await settle();
  const other = [...rooms.keys()].at(-1)!;
  new Guest(other, 'v1', { state: () => log.push('in'), message: () => undefined, lost: () => undefined, trouble: () => undefined }, relay, link, { pass: passes[1], sign: 7 });
  await settle();
  expect(log).toEqual(['knock 7']);
});

test('an admission counts for one room only: the same number in the next room is somebody else', async () => {
  const { link } = net();
  const sent: string[] = [];
  const accepted: string[] = [];
  let hear: (e: RelayEvent) => void = () => undefined;
  const relay = (on: (e: RelayEvent) => void): Relay => { hear = on; return { create: () => on({ t: 'created', room: 'RTS-1234' }), join: () => undefined, signal: (_, data) => sent.push(data), close: () => undefined }; };
  const host = new Host({ version: 'v1', address: '', state: () => ({}) }, { room: () => undefined, begin: () => undefined, message: () => undefined, lost: () => undefined, trouble: () => undefined, knock: () => undefined }, relay, (on) => ({ ...link(on), accept: async (sdp) => { accepted.push(sdp); } }));
  const from = (peer: number, hail: object) => hear({ t: 'signal', from: peer, data: JSON.stringify(hail) });
  from(1, { say: 'link', version: 'v1', sign: 1 });
  host.admit(true);
  await settle();
  host.openRoom();
  from(1, { say: 'answer', sdp: 'stranger' });
  expect(accepted).toEqual([]);
  from(1, { say: 'link', version: 'v1', sign: 2 });
  host.admit(true);
  await settle();
  from(1, { say: 'answer', sdp: 'friend' });
  from(1, { say: 'answer', sdp: 'twice' });
  expect(accepted).toEqual(['friend']);
});

test('who goes away again while waiting is no longer announced', async () => {
  const { relay, link, rooms } = net();
  const log: unknown[] = [];
  const events: ((e: RelayEvent) => void)[] = [];
  const host = new Host({ version: 'v1', address: '', state: () => ({}) }, { room: () => undefined, begin: () => undefined, message: () => undefined, lost: () => undefined, trouble: () => undefined, knock: (sign) => log.push(sign) }, (on) => { events.push(on); return relay(on); }, link);
  await settle();
  new Guest([...rooms.keys()][0]!, 'v1', { state: () => undefined, message: () => undefined, lost: () => undefined, trouble: () => undefined }, relay, link, { pass: 'a', sign: 7 });
  await settle();
  events[0]!({ t: 'left', peer: 1 });
  host.admit(true);
  await settle();
  expect(log).toEqual([7, null]);
});
