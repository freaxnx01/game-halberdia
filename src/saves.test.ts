import { describe, expect, test } from 'vitest';
import { Saves } from './saves';
import type { Vault } from './vault';

function vault(works = true): Vault & { texts: Map<string, string>; works: boolean } {
  const texts = new Map<string, string>();
  return {
    texts, works,
    get: async (k) => texts.get(k) ?? null,
    async set(k, v) { if (this.works) texts.set(k, v); return this.works; },
    remove: async (k) => texts.delete(k),
  };
}

function memory(limit = Infinity): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(), key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null, removeItem: (k) => { data.delete(k); },
    setItem: (k, v) => {
      if ([...data].reduce((n, [key, value]) => n + (key === k ? 0 : value.length), v.length) > limit) throw new Error('QuotaExceededError');
      data.set(k, v);
    },
  };
}

describe('saved games', () => {
  test('are listed with the newest first and can be read again', () => {
    const saves = new Saves<{ n: number }>(memory());
    const first = saves.put('Erste', 'vor dem Angriff', { n: 1 }, 1000);
    saves.put('Zweite', '', { n: 2 }, 2000);
    expect(saves.list().map((s) => s.name)).toEqual(['Zweite', 'Erste']);
    expect(saves.get(first!)).toEqual({ n: 1 });
  });

  test('can be replaced and deleted', () => {
    const saves = new Saves<{ n: number }>(memory());
    const id = saves.put('Partie', '', { n: 1 }, 1000)!;
    expect(saves.put('Partie', '', { n: 2 }, 2000, id)).toBe(id);
    expect(saves.list()).toHaveLength(1);
    expect(saves.get(id)).toEqual({ n: 2 });
    saves.remove(id);
    expect([saves.list(), saves.get(id)]).toEqual([[], null]);
  });

  test('a full or forbidden storage loses nothing that is there already', () => {
    const saves = new Saves<string>(memory(400));
    const id = saves.put('Klein', '', 'x', 1000)!;
    expect(saves.put('Gross', '', 'y'.repeat(500), 2000)).toBeNull();
    expect(saves.put('Klein', '', 'y'.repeat(500), 2000, id)).toBeNull();
    expect(saves.list().map((s) => s.name)).toEqual(['Klein']);
    expect(saves.get(id)).toBe('x');
    expect(new Saves<string>(null).list()).toEqual([]);
    expect(new Saves<string>(null).put('a', '', 'x', 1)).toBeNull();
  });

  test('saves itself in one place, and keeps the game before that as well', () => {
    const saves = new Saves<string>(memory());
    saves.put('Eigene', '', 'mine', 500);
    expect(saves.last()).toBeNull();
    saves.keep('eins', 'a', 1000, true);
    saves.keep('eins', 'b', 1100, false);
    expect(saves.list().map((s) => s.name)).toEqual(['Automatisch', 'Eigene']);
    saves.keep('zwei', 'c', 1200, true);
    expect(saves.list().map((s) => [s.name, s.details])).toEqual([['Automatisch', 'zwei'], ['Automatisch, Partie davor', 'eins'], ['Eigene', '']]);
    expect(saves.get(saves.list()[1]!.id)).toBe('b');
    expect(saves.last()).toMatchObject({ details: 'zwei' });
    saves.keep('drei', 'd', 1300, true);
    expect(saves.list().map((s) => s.details)).toEqual(['drei', 'zwei', '']);
    saves.forget();
    expect(saves.last()).toBeNull();
    expect(saves.list().map((s) => s.details)).toEqual(['zwei', '']);
  });

  test('without room the last one stays, and nobody complains', () => {
    const saves = new Saves<string>(memory(700));
    expect(saves.keep('eins', 'a', 1000, true)).toBe(true);
    expect(saves.keep('zwei', 'c'.repeat(900), 1200, true)).toBe(false);
    expect(saves.last()).toMatchObject({ details: 'eins' });
    expect(saves.get(saves.last()!.id)).toBe('a');
  });

  test('broken data is ignored', () => {
    const storage = memory();
    storage.setItem('rts.saves', '{oops');
    expect(new Saves(storage).list()).toEqual([]);
  });
});

describe('with a vault', () => {
  test('a named game goes there, also when the storage has no room for it', async () => {
    const [storage, big] = [memory(300), vault()];
    const saves = new Saves<string>(storage, big);
    const id = (await saves.save('Gross', 'x', 'y'.repeat(5000), 1000))!;
    expect(await saves.open(id)).toBe('y'.repeat(5000));
    expect(storage.getItem(`rts.save.${id}`)).toBeNull();
    expect(await saves.save('Gross', 'x', 'z', 2000, id)).toBe(id);
    expect([await saves.open(id), saves.list().length]).toEqual(['z', 1]);
    saves.remove(id);
    expect([saves.list(), big.texts.size]).toEqual([[], 0]);
  });

  test('without one that works, the storage does', async () => {
    const saves = new Saves<string>(memory(300), vault(false));
    const id = (await saves.save('Klein', '', 'a', 1000))!;
    expect(await saves.open(id)).toBe('a');
    expect(await saves.save('Gross', '', 'y'.repeat(5000), 2000)).toBeNull();
    expect(await saves.save('Klein', '', 'b', 3000, id)).toBe(id);
    expect(await saves.open(id)).toBe('b');
  });

  test('older games move there, except those that saved themselves, and none is lost', async () => {
    const [storage, big] = [memory(), vault(false)];
    const before = new Saves<string>(storage);
    const id = before.put('Alt', '', 'old', 1000)!;
    before.keep('eins', 'auto', 2000, true);
    const saves = new Saves<string>(storage, big);
    await saves.settle();
    expect([before.get(id), await saves.open(id)]).toEqual(['old', 'old']);
    big.works = true;
    await saves.settle();
    expect([before.get(id), await saves.open(id), before.get('auto')]).toEqual([null, 'old', 'auto']);
    expect(big.texts.size).toBe(1);
  });

  test('two games in the same moment do not get in the way of each other', async () => {
    const saves = new Saves<string>(memory(), vault());
    const ids = [saves.put('a', '', '1', 1000), saves.put('b', '', '2', 1000)];
    saves.remove(ids[0]!);
    const third = await saves.save('c', '', '3', 1000);
    expect(new Set([ids[1], third]).size).toBe(2);
    expect(saves.get(ids[1]!)).toBe('2');
  });
});
