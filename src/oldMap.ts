import * as THREE from 'three';
import { MAP_SIZE } from './layout';
import { seededRandom } from './random';

/** What lies beyond the edge of the map: the parchment of an old map with what one told of far lands, or nothing at all. */
export const EDGES = ['plain', 'old'] as const;
export type Edge = (typeof EDGES)[number];
const KEY = 'rts.edge';
export const readEdge = (stored: string | null): Edge => (stored === 'plain' ? 'plain' : 'old');
export function edge(): Edge {
  try { return readEdge(localStorage.getItem(KEY)); } catch { return 'old'; }
}
export function rememberEdge(wanted: Edge): void {
  try { localStorage.setItem(KEY, wanted); } catch { /* only for this visit */ }
}

/** Parchment in the sun, in the last light and under the moon. */
export const PARCHMENT = { day: 0xffffff, evening: 0xc9a899, night: 0x4a5270 };
const INK = '#4a2f1a';
/** Free strip between the ground and the frame, and how wide the frame is. */
const [GAP, FRAME] = [0.35, 1.1];
const HALF = MAP_SIZE / 2;

type Pen = CanvasRenderingContext2D;
function sheet(width: number, height: number, draw: (pen: Pen) => void): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const pen = canvas.getContext('2d')!;
  pen.strokeStyle = pen.fillStyle = INK;
  pen.lineCap = pen.lineJoin = 'round';
  draw(pen);
  const made = new THREE.CanvasTexture(canvas);
  made.colorSpace = THREE.SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}

/** Fibres and stains; everything that leaves on one side comes back on the other. */
function parchment(): THREE.CanvasTexture {
  const size = 1024;
  const random = seededRandom(1492);
  const made = sheet(size, size, (pen) => {
    pen.fillStyle = '#c6a878';
    pen.fillRect(0, 0, size, size);
    for (let i = 0; i < 150; i++) {
      const [x, y, r] = [random() * size, random() * size, 40 + random() * 190];
      const tone = random() < 0.5 ? '96,66,30' : '236,214,168';
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
        if (x + dx + r < 0 || x + dx - r > size || y + dy + r < 0 || y + dy - r > size) continue;
        const spot = pen.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        spot.addColorStop(0, `rgba(${tone},.11)`);
        spot.addColorStop(1, `rgba(${tone},0)`);
        pen.fillStyle = spot;
        pen.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 2600; i++) {
      const [x, y, turn, long] = [random() * size, random() * size, random() * 7, 3 + random() * 13];
      pen.strokeStyle = random() < 0.6 ? 'rgba(90,60,28,.1)' : 'rgba(244,226,186,.14)';
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long);
      pen.stroke();
    }
  });
  made.wrapS = made.wrapT = THREE.RepeatWrapping;
  return made;
}

/** One dark and one light field between lines, as degrees are marked along the edge of a chart. */
const degrees = () => {
  const made = sheet(128, 64, (pen) => {
    pen.globalAlpha = 0.82;
    pen.fillRect(0, 2, 128, 5);
    pen.fillRect(0, 57, 128, 5);
    pen.fillRect(0, 20, 128, 2);
    pen.fillRect(0, 42, 128, 2);
    pen.fillRect(0, 22, 64, 20);
  });
  made.wrapS = THREE.RepeatWrapping;
  return made;
};
const corner = () => sheet(64, 64, (pen) => {
  pen.globalAlpha = 0.82;
  pen.lineWidth = 5;
  pen.strokeRect(4.5, 4.5, 55, 55);
  pen.beginPath();
  for (let i = 0; i < 16; i++) {
    const [r, a] = [i % 2 ? 7 : i % 4 ? 13 : 22, (i * Math.PI) / 8];
    pen.lineTo(32 + Math.sin(a) * r, 32 - Math.cos(a) * r);
  }
  pen.fill();
});

/** A line that a hand has drawn. */
function stroke(pen: Pen, points: readonly (readonly [number, number])[], width = 3, closed = false): void {
  pen.lineWidth = width;
  pen.beginPath();
  points.forEach(([x, y], i) => {
    if (!i) return pen.moveTo(x, y);
    const [px, py] = points[i - 1]!;
    pen.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    if (i === points.length - 1) pen.lineTo(x, y);
  });
  if (closed) pen.closePath();
  pen.stroke();
}
/** The sheet lies flat and is seen from the corner: drawn like this, things stand upright for the viewer. `side`: text runs down to the right (1) or up to the right (-1). */
function upright(pen: Pen, side: 1 | -1, x: number, y: number, draw: () => void): void {
  pen.save();
  pen.translate(x, y);
  pen.transform(0.58, -0.58 * side, side, 1, 0, 0);
  draw();
  pen.restore();
}
/** Mountains as mole hills with the shade on one side. */
function mountain(pen: Pen, high: number, random: () => number): void {
  const wide = high * (0.62 + random() * 0.2);
  const lean = (random() - 0.5) * wide * 0.3;
  const veil = pen.createLinearGradient(0, -high, 0, 0);
  veil.addColorStop(0, 'rgba(212,186,138,1)');
  veil.addColorStop(0.6, 'rgba(204,176,126,.95)');
  veil.addColorStop(1, 'rgba(198,168,120,0)');
  pen.fillStyle = veil;
  pen.beginPath();
  pen.moveTo(-wide, 0);
  pen.bezierCurveTo(-wide * 0.62, -high * 0.2, -wide * 0.38 + lean, -high * 0.98, lean, -high);
  pen.bezierCurveTo(wide * 0.36 + lean, -high * 0.96, wide * 0.55, -high * 0.24, wide, 0);
  pen.fill();
  pen.lineWidth = 3.4;
  pen.stroke();
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    const [px, py] = [lean + wide * (0.12 + t * 0.56), -high * (0.93 - t * 0.78)];
    stroke(pen, [[px, py], [px - wide * 0.03, py + high * 0.1], [px - wide * 0.12, Math.min(-2, py + high * (0.2 + random() * 0.14))]], 1.8);
  }
}
function tree(pen: Pen, high: number): void {
  stroke(pen, [[0, 0], [0, -high * 0.4]], 3);
  pen.lineWidth = 2.4;
  pen.beginPath();
  for (const [dx, dy, r] of [[-0.2, 0.55, 0.2], [0.2, 0.55, 0.2], [0, 0.8, 0.23]] as const) {
    pen.moveTo((dx + r) * high, -dy * high);
    pen.arc(dx * high, -dy * high, r * high, 0, 7);
  }
  pen.fillStyle = 'rgba(190,160,108,.95)';
  pen.fill();
  pen.stroke();
  for (const dx of [0.08, 0.2, 0.3]) stroke(pen, [[dx * high, -0.68 * high], [(dx + 0.03) * high, -0.5 * high]], 1.6);
}
function waves(pen: Pen, x: number, y: number, wide: number, high: number, many: number, random: () => number): void {
  for (let i = 0; i < many; i++) {
    const [wx, wy, w] = [x + random() * wide, y + random() * high, 16 + random() * 16];
    stroke(pen, [[wx - w, wy], [wx - w * 0.6, wy - 6], [wx - w * 0.2, wy], [wx + w * 0.2, wy + 1], [wx + w * 0.6, wy - 6], [wx + w, wy]], 1.9);
  }
}
/** A serpent whose back comes out of the water three times. */
function serpent(pen: Pen, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.fillStyle = 'rgba(196,166,112,.95)';
  for (const [cx, r] of [[72, 27], [140, 23], [200, 16]] as const) {
    pen.beginPath();
    pen.arc(cx, 0, r, Math.PI, 0);
    pen.arc(cx, 0, r * 0.5, 0, Math.PI, true);
    pen.closePath();
    pen.fill();
    pen.lineWidth = 3;
    pen.stroke();
    for (let i = 1; i < 7; i++) {
      const a = Math.PI + (i * Math.PI) / 7;
      stroke(pen, [[cx + Math.cos(a) * r, Math.sin(a) * r], [cx + Math.cos(a + 0.12) * (r + 7), Math.sin(a + 0.12) * (r + 7)]], 2.2);
      stroke(pen, [[cx + Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62], [cx + Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82]], 1.3);
    }
  }
  // neck and head, looking back at the ships
  pen.beginPath();
  pen.moveTo(8, 0);
  pen.bezierCurveTo(2, -22, 24, -34, 8, -56);
  pen.bezierCurveTo(-2, -62, -20, -56, -36, -47);
  pen.lineTo(-20, -45);
  pen.lineTo(-33, -38);
  pen.bezierCurveTo(-18, -36, -8, -42, -4, -40);
  pen.bezierCurveTo(4, -28, -18, -20, -14, 0);
  pen.closePath();
  pen.fill();
  pen.lineWidth = 3;
  pen.stroke();
  pen.beginPath();
  pen.arc(-9, -51, 2.6, 0, 7);
  pen.fillStyle = INK;
  pen.fill();
  stroke(pen, [[6, -57], [16, -68], [13, -54]], 2.6);
  stroke(pen, [[-34, -42], [-46, -42], [-53, -47]], 2);
  // the fluke of its tail
  stroke(pen, [[232, 0], [236, -16], [226, -31], [241, -24], [255, -32], [245, -14], [246, 0]], 3);
  for (const wx of [-24, 34, 104, 168, 226]) stroke(pen, [[wx - 16, 4], [wx - 8, -1], [wx, 4], [wx + 8, 8], [wx + 16, 4]], 2.2);
  pen.restore();
}
function ship(pen: Pen, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  pen.fillStyle = 'rgba(222,198,150,.95)';
  pen.lineWidth = 3;
  const shape = (points: readonly (readonly [number, number])[], round: boolean) => {
    pen.beginPath();
    if (round) {
      const [a, b, c, d] = points as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]];
      pen.moveTo(...a);
      pen.quadraticCurveTo((a[0] + b[0]) / 2 + 13, (a[1] + b[1]) / 2, ...b);
      pen.lineTo(...c);
      pen.quadraticCurveTo((c[0] + d[0]) / 2 + 13, (c[1] + d[1]) / 2, ...d);
    } else for (const point of points) pen.lineTo(...point);
    pen.closePath();
    pen.fill();
    pen.stroke();
  };
  for (const [mx, top] of [[-26, -74], [8, -96], [40, -66]] as const) stroke(pen, [[mx, -14], [mx, top]], 3);
  shape([[-40, -66], [-42, -32], [-14, -32], [-14, -66]], true);
  shape([[-12, -88], [-15, -32], [26, -32], [24, -88]], true);
  shape([[30, -58], [29, -30], [50, -30], [50, -58]], true);
  shape([[-58, -26], [-42, -26], [-40, -15], [34, -15], [38, -30], [62, -32], [52, 4], [-42, 4]], false);
  for (const yy of [-8, -2]) stroke(pen, [[-46, yy], [54, yy]], 1.5);
  for (const [mx, top] of [[-26, -74], [8, -96], [40, -66]] as const) stroke(pen, [[mx, top], [mx - 9, top - 3], [mx - 18, top + 2], [mx - 8, top + 5], [mx, top + 6]], 2);
  for (const wx of [-60, -28, 4, 36, 66]) stroke(pen, [[wx - 16, 9], [wx - 8, 4], [wx, 9], [wx + 8, 13], [wx + 16, 9]], 2.2);
  pen.restore();
}
/** Thirty-two winds, the main ones as stars, half of every point in shade. */
function rose(pen: Pen, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.lineWidth = 2.4;
  for (const r of [0.62, 0.68, 0.98]) { pen.beginPath(); pen.arc(0, 0, size * r, 0, 7); pen.stroke(); }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    stroke(pen, [[Math.sin(a) * size * 0.68, -Math.cos(a) * size * 0.68], [Math.sin(a) * size * (i % 2 ? 0.75 : 0.98), -Math.cos(a) * size * (i % 2 ? 0.75 : 0.98)]], 1.6);
  }
  for (const [turn, long, wide] of [[Math.PI / 4, 0.68, 0.13], [0, 0.95, 0.16]] as const) for (let i = 0; i < 4; i++) {
    pen.save();
    pen.rotate(turn + (i * Math.PI) / 2);
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.lineTo(side * wide * size, -wide * size);
      pen.lineTo(0, -long * size);
      pen.closePath();
      pen.fillStyle = side < 0 ? '#d9bf8e' : INK;
      pen.fill();
      pen.stroke();
    }
    pen.restore();
  }
  pen.restore();
}
function title(pen: Pen, words: string, x: number, y: number, size: number): void {
  pen.font = `italic ${size}px "Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", Georgia, serif`;
  pen.textAlign = 'center';
  (pen as unknown as { letterSpacing: string }).letterSpacing = `${Math.round(size * 0.16)}px`;
  pen.fillText(words, x, y);
}

const [WIDE, HIGH] = [2048, 640];
type Thing = readonly [x: number, y: number, size: number];
/** What is nearer to the viewer covers what is behind it. */
const range = (pen: Pen, side: 1 | -1, all: Thing[], draw: (size: number) => void) =>
  all.sort((a, b) => a[0] * side + a[1] - b[0] * side - b[1]).forEach(([x, y, size]) => upright(pen, side, x, y, () => draw(size)));
/** One drawing for each side of the map, as it is read from the usual place of the viewer. */
const SIDES: ((pen: Pen) => void)[] = [
  // below on the left
  (pen) => {
    const random = seededRandom(7);
    title(pen, 'Terra incognita', 1040, 190, 122);
    const hills: Thing[] = Array.from({ length: 9 }, (_, i) => [330 + (i % 5) * 92 + random() * 26, 330 + Math.floor(i / 5) * 120 + random() * 40, 105 + random() * 65]);
    range(pen, 1, hills, (size) => mountain(pen, size, random));
    const wood: Thing[] = Array.from({ length: 24 }, (_, i) => [960 + (i % 8) * 88 + random() * 44, 350 + Math.floor(i / 8) * 84 + random() * 36, 62 + random() * 14]);
    range(pen, 1, wood, (size) => tree(pen, size));
  },
  // below on the right
  (pen) => {
    const random = seededRandom(9);
    title(pen, 'Hic sunt dracones', 1040, 190, 108);
    upright(pen, -1, 830, 352, () => serpent(pen, 0, 0, 1.6));
    upright(pen, -1, 460, 380, () => waves(pen, -150, -60, 300, 170, 11, random));
    upright(pen, -1, 1500, 360, () => waves(pen, -170, -70, 340, 190, 12, random));
  },
  // above on the left
  (pen) => {
    const random = seededRandom(21);
    title(pen, 'Mare tenebrosum', 1000, 560, 104);
    upright(pen, -1, 560, 360, () => ship(pen, 0, 0, 1.75));
    upright(pen, -1, 1430, 330, () => ship(pen, 0, 0, 1.25));
    upright(pen, -1, 1000, 330, () => waves(pen, -170, -70, 340, 170, 12, random));
    upright(pen, -1, 1750, 330, () => waves(pen, -90, -60, 180, 140, 6, random));
    upright(pen, -1, 270, 420, () => waves(pen, -90, -60, 180, 120, 6, random));
  },
  // above on the right
  (pen) => {
    const random = seededRandom(33);
    title(pen, 'Montes ignoti', 1000, 560, 108);
    const hills: Thing[] = Array.from({ length: 15 }, (_, i) => [440 + i * 78 + random() * 30, 250 + (i % 3) * 70 + random() * 20, 105 + random() * 80]);
    range(pen, 1, hills, (size) => mountain(pen, size, random));
    const wood: Thing[] = Array.from({ length: 7 }, (_, i) => [1690 + (i % 3) * 76 + random() * 26, 360 + Math.floor(i / 3) * 72 + random() * 20, 60]);
    range(pen, 1, wood, (size) => tree(pen, size));
  },
];

/** Lies around the map like the sheet it is drawn on. Made when it is wanted for the first time. */
export class OldMap {
  private group: THREE.Group | null = null;
  private readonly tint = new THREE.Color();
  private readonly inks: THREE.MeshBasicMaterial[] = [];

  constructor(private readonly scene: THREE.Scene) {}

  show(on: boolean): void {
    if (on && !this.group) this.scene.add(this.group = this.make());
    if (this.group) this.group.visible = on;
  }

  /** How bright it is outside. */
  shade(colour: THREE.Color): void {
    this.tint.copy(colour);
    for (const ink of this.inks) ink.color.copy(colour);
  }

  private lay(map: THREE.Texture, geometry: THREE.BufferGeometry, height: number): THREE.Mesh {
    const material = new THREE.MeshBasicMaterial({ map, color: this.tint, ...(height > -0.02 && { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) });
    this.inks.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = height;
    return mesh;
  }

  private make(): THREE.Group {
    const group = new THREE.Group();
    const square = (half: number) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]) => new THREE.Vector2(x, y));
    const whole = new THREE.Shape(square(HALF + 130));
    // open in the middle, because the lakes lie deeper
    whole.holes.push(new THREE.Path(square(HALF - 0.5)));
    const skin = parchment();
    skin.repeat.setScalar(1 / 34);
    group.add(this.lay(skin, new THREE.ShapeGeometry(whole).rotateX(-Math.PI / 2), -0.02));

    const long = MAP_SIZE + 2 * GAP;
    const [scale, stone] = [degrees(), corner()];
    scale.repeat.x = Math.round(long / 4);
    const far = HALF + GAP + FRAME / 2;
    const flat = (wide: number, high: number) => new THREE.PlaneGeometry(wide, high).rotateX(-Math.PI / 2);
    for (let side = 0; side < 4; side++) {
      const strip = this.lay(scale, flat(long, FRAME), -0.012);
      strip.rotation.y = (side * Math.PI) / 2;
      strip.position.set(Math.sin(strip.rotation.y) * far, -0.012, Math.cos(strip.rotation.y) * far);
      const knot = this.lay(stone, flat(FRAME, FRAME), -0.012);
      knot.position.set(side % 2 ? far : -far, -0.012, side > 1 ? far : -far);
      group.add(strip, knot);
    }

    // on a large map the drawings do not grow without end
    const wide = Math.min(MAP_SIZE, 84);
    const high = (wide * HIGH) / WIDE;
    const away = HALF + GAP + FRAME + 0.6 + high / 2;
    ([[0, away, 0], [away, 0, 1], [-away, 0, 1], [0, -away, 0]] as const).forEach(([x, z, turn], i) => {
      const drawing = this.lay(sheet(WIDE, HIGH, SIDES[i]!), flat(wide, high), -0.012);
      drawing.rotation.y = (turn * Math.PI) / 2;
      drawing.position.set(x, -0.012, z);
      group.add(drawing);
    });
    // upright for the viewer, beyond the corner on the right
    const star = this.lay(sheet(512, 512, (pen) => rose(pen, 256, 256, 250)), flat(high * 0.8, high * 0.8), -0.012);
    star.position.set(away - high * 0.1, -0.012, high * 0.1 - away);
    star.rotation.y = Math.PI / 4;
    group.add(star);
    return group;
  }
}
