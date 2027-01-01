import { expect, test } from 'vitest';
import hudText from './hud.ts?raw';
import { forFingers, Gestures, hand as pointing, type Fingers, isPhone } from './touch';

function hand(leads = false) {
  const log: string[] = [];
  const n = (v: number) => Math.round(v * 100) / 100;
  const on: Fingers = {
    tap: (x, y) => log.push(`tap ${x} ${y}`), push: (dx, dy) => log.push(`push ${n(dx)} ${n(dy)}`), pinch: (f) => log.push(`pinch ${n(f)}`), twist: (a) => log.push(`twist ${n(a)}`),
    leads: () => leads, lead: (x, y, phase) => log.push(`${phase} ${x} ${y}`), frame: (x0, y0, x1, y1, phase) => log.push(`${phase} frame ${x0} ${y0} ${x1} ${y1}`),
  };
  return { log, g: new Gestures(on) };
}

test('a short touch is a tap, also when the finger trembles', () => {
  const { log, g } = hand();
  g.down(1, 50, 50); g.move(1, 54, 52); g.up(1, 54, 52, 100);
  g.down(1, 200, 50); g.up(1, 200, 50, 500);
  expect(log).toEqual(['tap 54 52', 'tap 200 50']);
});

test('a finger that moves pushes the map', () => {
  const { log, g } = hand();
  g.down(1, 50, 50); g.move(1, 70, 50); g.move(1, 80, 45); g.up(1, 80, 45, 100);
  expect(log).toEqual(['push 20 0', 'push 10 -5']);
  expect(g.hold()).toBe(false);
});

test('two fingers zoom and push, and do not tap at the end', () => {
  const { log, g } = hand();
  g.down(1, 100, 100); g.down(2, 200, 100); g.move(2, 300, 100); g.up(1, 100, 100, 50); g.move(2, 320, 100); g.up(2, 320, 100, 60);
  expect(log[0]).toBe('pinch 2');
  expect(log[1]).toBe('push 50 0');
  expect(log.some((l) => l.startsWith('tap'))).toBe(false);
});

test('two fingers that go round each other turn the map', () => {
  const { log, g } = hand();
  g.down(1, 100, 100); g.down(2, 200, 100); g.move(2, 100, 200); g.move(2, 100, 200);
  expect(log.filter((l) => l.startsWith('twist'))).toEqual(['twist 1.57']);
});

test('held still first, it draws a frame', () => {
  const { log, g } = hand();
  g.down(1, 10, 10);
  expect(g.hold()).toBe(true);
  g.move(1, 90, 60); g.up(1, 90, 60, 900);
  expect(log).toEqual(['draw frame 10 10 10 10', 'draw frame 10 10 90 60', 'end frame 10 10 90 60']);
});

test('while something is being placed one finger leads it, a second one gives that up', () => {
  const { log, g } = hand(true);
  g.down(1, 10, 10); g.move(1, 20, 20); g.up(1, 20, 20, 50);
  expect(log).toEqual(['start 10 10', 'move 20 20', 'end 20 20']);
  g.down(1, 10, 10); g.down(2, 50, 10);
  expect(log.at(-1)).toBe('stop 10 10');
});

test('texts speak of fingers when there are fingers, and only then', () => {
  const text = 'Umschalt: fünf auf einmal, Rechtsklick: eine weniger. Zäh.';
  expect(forFingers(text)).toBe(text);
  pointing.on = true;
  try {
    expect(forFingers(text)).toBe('Länger drücken: eine weniger. Zäh.');
    expect(forFingers('Danach Ziel anklicken, oder Strg + Rechtsklick. Umschalt: Wegpunkt.')).toBe('Danach Ziel antippen.');
    expect(forFingers('Truppen wählen, Rechtsklick auf den Turm: besetzen')).toBe('Truppen wählen, tippen auf den Turm: besetzen');
    expect(forFingers('<button id="getout" title="Taste U">Aussteigen</button>')).toBe('<button id="getout">Aussteigen</button>');
    // nothing about a mouse or a keyboard is left anywhere
    for (const line of hudText.split('\n').filter((l) => /['`>]/.test(l))) expect(forFingers(line.replace(/ data-key-name="[^"]*"/g, ''))).not.toMatch(/Rechtsklick|Umschalt|Strg|Taste [A-Z]\b/);
  } finally { pointing.on = false; }
});

test('phones are told apart from tablets and from small windows', () => {
  expect([[390, 844], [932, 430]].map(([w, h]) => isPhone(w!, h!, true))).toEqual([true, true]);
  expect([[1280, 800], [800, 1280], [960, 600]].map(([w, h]) => isPhone(w!, h!, true))).toEqual([false, false, false]);
  expect(isPhone(390, 844, false)).toBe(false);
});
