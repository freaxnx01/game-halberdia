import { expect, test, vi } from 'vitest';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?season=winter' } }); });
import { bakeFigure } from './bakeFigure';
import { OWN_FIGURES } from './figures';
import { Sculptor } from './sculptor';
// everything that holds for the figures in summer holds for them in winter as well
import './figures.test';

const plain = (name: string) => { const s = new Sculptor(); OWN_FIGURES[name]!.sculpt(s); return (s.body.position.length + s.team.position.length) / 3; };
const baked = (name: string) => bakeFigure(name).parts.reduce((n, p) => n + p.uv.length / 2, 0);

test('people wear something warm in winter, engines and ships do not', () => {
  for (const name of ['citizen_england', 'archer_france', 'cavalry_habsburg', 'infantry_swiss']) expect(baked(name), name).toBeGreaterThan(plain(name));
  for (const name of ['ram_swiss', 'transport_saxons', 'berserker_vikings']) expect(baked(name), name).toBe(plain(name));
});
