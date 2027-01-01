import { beforeEach, expect, test, vi } from 'vitest';
import { RtsCamera } from './rtsCamera';

const heard = new Map<string, (e: unknown) => void>();
beforeEach(() => {
  heard.clear();
  const listen = (name: string, does: (e: unknown) => void) => { heard.set(name, does); };
  vi.stubGlobal('addEventListener', listen);
  vi.stubGlobal('document', { addEventListener: listen, hasFocus: () => true });
  vi.stubGlobal('innerWidth', 1600);
  vi.stubGlobal('innerHeight', 900);
});
const press = (...codes: string[]) => { for (const code of codes) heard.get('keydown')!({ code }); };
const live = (view: RtsCamera, seconds: number) => { for (let i = 0; i < seconds * 60; i++) view.update(1 / 60); };

test('Shift and an arrow, or the page keys, zoom without moving the map', () => {
  for (const [closer, farther] of [[['ShiftLeft', 'ArrowUp'], ['ShiftLeft', 'ArrowDown']], [['PageUp'], ['PageDown']]] as const) {
    const near = new RtsCamera(40);
    press(...closer);
    live(near, 0.5);
    expect(near.viewHeight).toBeLessThan(8);
    expect([near.target.x, near.target.z]).toEqual([0, 0]);
    const far = new RtsCamera(40);
    press(...farther);
    live(far, 4);
    expect(far.viewHeight).toBeCloseTo(far.farthest);
  }
});

test('an arrow alone still moves the map', () => {
  const view = new RtsCamera(40);
  press('ArrowUp');
  live(view, 0.5);
  expect(view.viewHeight).toBeCloseTo(11);
  expect(Math.hypot(view.target.x, view.target.z)).toBeGreaterThan(1);
});

test('the whole map is shown, and once more leads back', () => {
  const view = new RtsCamera(40);
  view.jump(-20, 15, 12);
  view.overview();
  live(view, 2);
  expect(view.viewHeight).toBeCloseTo(76);
  expect(view.target.x).toBeCloseTo(0, 1);
  view.overview();
  live(view, 2);
  expect(view.viewHeight).toBeCloseTo(12);
  expect(view.target.x).toBeCloseTo(-20, 1);
});

test('from the whole map the wheel comes closer little by little, but never goes farther', () => {
  const view = new RtsCamera(40);
  view.overview();
  view.zoom(0.9);
  live(view, 2);
  expect(view.viewHeight).toBeCloseTo(76 * 0.9);
  view.zoom(5);
  live(view, 2);
  expect(view.viewHeight).toBeCloseTo(76 * 0.9);
});
