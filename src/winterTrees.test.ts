import { afterEach, describe, expect, it, vi } from 'vitest';

async function surfacesOf(search: string, name: string): Promise<{ surfaces: string[]; triangles: number; top: number }> {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  const { OWN_MODELS } = await import('./own/models');
  const { Builder } = await import('./own/builder');
  const builder = new Builder(5);
  OWN_MODELS[name]!(builder);
  const lists = [...builder.buffers.values()].map((b) => b.position);
  return {
    surfaces: [...builder.buffers.keys()].sort(),
    triangles: lists.reduce((sum, list) => sum + list.length / 9, 0),
    top: Math.max(...lists.flatMap((list) => Array.from(list).filter((_, i) => i % 3 === 1))),
  };
}
afterEach(() => vi.unstubAllGlobals());

describe('trees in winter', () => {
  it.each(['tree_round', 'tree_wide', 'bush'])('%s has lost its leaves', async (name) => {
    expect((await surfacesOf('?season=summer', name)).surfaces).toContain('leaves');
    expect((await surfacesOf('?season=winter', name)).surfaces).toEqual(['bark']);
  });

  it('only firs stay green, with a little snow', async () => {
    expect((await surfacesOf('?season=winter', 'tree_tall')).surfaces).toEqual(['bark', 'fir', 'snow']);
  });

  it.each(['tree_round', 'tree_tall', 'tree_wide', 'bush'])('%s is about as high as in summer, and not much more to draw', async (name) => {
    const [summer, winter] = [await surfacesOf('?season=summer', name), await surfacesOf('?season=winter', name)];
    expect(winter.top / summer.top).toBeGreaterThan(0.7);
    expect(winter.top / summer.top).toBeLessThan(1.35);
    expect(winter.triangles).toBeLessThan(900);
  });
});
