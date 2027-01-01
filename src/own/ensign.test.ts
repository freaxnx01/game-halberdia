import { expect, test } from 'vitest';
import { bakeFigure } from './bakeFigure';
import { OWN_FIGURES } from './figures';

const CARRIERS = ['wagon_hussites', 'galley_ottomans', 'liner_england', 'vasa_sweden', 'siege_tower_france'];

test('wagons, big ships and siege towers fly the flag of their side, with its whole picture on both faces', () => {
  for (const name of CARRIERS) {
    const flag = bakeFigure(name, true).parts.find((p) => p.flag)!;
    expect(flag, name).toBeDefined();
    expect(flag.team).toBe(false);
    const [us, vs] = [0, 1].map((k) => Array.from(flag.uv).filter((_, i) => i % 2 === k));
    for (const list of [us!, vs!]) expect([Math.min(...list), Math.max(...list)], name).toEqual([0, 1]);
    expect(flag.lods[3]!.length * 2, name).toBe(flag.lods[0]!.length);
    // the picture stands upright: its upper edge is above the lower one everywhere
    const y = (i: number) => flag.positions[i * 4 + 1]!;
    for (const u of new Set(us)) {
      const at = us!.flatMap((v, i) => (v === u ? [i] : []));
      expect(Math.min(...at.filter((i) => vs![i] === 1).map(y)), name).toBeGreaterThan(Math.max(...at.filter((i) => vs![i] === 0).map(y)));
    }
  }
});

test('nobody else has to draw an empty flag', () => {
  for (const name of Object.keys(OWN_FIGURES).filter((n) => /^(hero|citizen|pikeman|ram)_/.test(n)).slice(0, 12)) expect(bakeFigure(name, true).parts.length, name).toBe(2);
});
