import { expect, test, vi } from 'vitest';
import { carryOver, NEW_HOST, readLoad, type Load } from './carry';
import { emptyPlan, writePlan } from './plan';
import { OwnMaps } from './ownMaps';
import { Saves } from './saves';
import type { Vault } from './vault';

function browser(room = Infinity) {
  const [kept, texts] = [new Map<string, string>(), new Map<string, string>()];
  const storage = {
    getItem: (k: string) => kept.get(k) ?? null, removeItem: (k: string) => void kept.delete(k),
    setItem: (k: string, v: string) => { if (v.length > room) throw new Error('full'); kept.set(k, v); },
  } as unknown as Storage;
  const vault: Vault = { get: async (k) => texts.get(k) ?? null, set: async (k, v) => (texts.set(k, v), true), remove: async (k) => texts.delete(k) };
  return { kept, texts, storage, vault, saves: new Saves<object>(storage, vault), maps: new OwnMaps(storage) };
}
const game = (time: number) => ({ format: 1, sim: { time } });
async function old() {
  const b = browser();
  await b.saves.save('Burg', '12 Minuten', game(1), 1000);
  b.saves.keep('Wikinger', game(2), 2000, true);
  b.maps.put('Fjord', writePlan(emptyPlan('small', 2)));
  b.storage.setItem('rts.language', 'en');
  return b;
}
const packed = (b: ReturnType<typeof browser>): Load => readLoad({ kind: 'rts-load', kept: Object.fromEntries(b.kept), texts: Object.fromEntries(b.texts) })!;
const move = async (from: Load | null, to: ReturnType<typeof browser>, host = NEW_HOST) => { const ask = vi.fn(async () => from); return { again: await carryOver(to.storage, to.vault, ask, host, true), ask }; };

test('on the first visit at the new address everything is there again, and the game goes on where it was', async () => {
  const [from, to] = [await old(), browser()];
  expect((await move(packed(from), to)).again).toBe(true);
  expect(to.saves.list()).toEqual(from.saves.list());
  expect(to.saves.last()!.details).toBe('Wikinger');
  for (const { id } of to.saves.list()) expect(await to.saves.open(id)).toEqual(await from.saves.open(id));
  expect(to.maps.list()).toEqual(from.maps.list());
  expect(to.kept.get('rts.language')).toBe('en');
  // and that was it
  const second = await move(packed(from), to);
  expect([second.again, second.ask.mock.calls.length]).toEqual([false, 0]);
});

test('who has already played at the new address loses nothing', async () => {
  const [from, to] = [await old(), browser()];
  await to.saves.save('Neu', '3 Minuten', game(3), 3000);
  to.storage.setItem('rts.language', 'de');
  await move(packed(from), to);
  expect(to.saves.list().map((s) => s.name)).toEqual(['Neu', 'Automatisch', 'Burg']);
  for (const { id } of to.saves.list()) expect(await to.saves.open(id)).not.toBeNull();
  expect(to.maps.list()).toHaveLength(1);
  expect(to.kept.get('rts.language')).toBe('de');
});

test('without an answer it asks again next time, but not for ever', async () => {
  const to = browser();
  for (let i = 0; i < 3; i++) expect((await move(null, to)).ask).toHaveBeenCalledTimes(1);
  expect((await move(null, to)).ask).not.toHaveBeenCalled();
});

test('without room it does not claim that everything has arrived', async () => {
  const [from, to] = [await old(), browser(20)];
  expect((await move(packed(from), to)).again).toBe(false);
  expect(to.kept.get('rts.moved')).toBe('1');
});

test('nobody else is asked, and somebody with nothing just begins', async () => {
  expect((await move(null, browser(), 'localhost')).ask).not.toHaveBeenCalled();
  expect((await move(packed(browser()), browser())).again).toBe(false);
  expect(readLoad({ kind: 'other' })).toBeNull();
  expect(readLoad({ kind: 'rts-load', kept: { 'rts.a': 1, other: 'x', 'rts.b': 'y' } })).toEqual({ kept: { 'rts.b': 'y' }, texts: {} });
});
