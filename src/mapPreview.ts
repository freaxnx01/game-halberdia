import { forestMap, thicket } from './forest';
import { seededRandom } from './random';
import { islandsMap } from './islands';
import { randomMap, type RandomMap } from './randomMap';
import { planMap, readPlan, treesOf, fieldsOfPlan, type Land } from './plan';

const SUMMER = { ground: '#5f8a3c', hill: '#ffffff1f', water: '#3f7ea6', river: '#3f7ea6', rock: '#8a8a88', wood: '#a5793f', tree: '#34561f', ford: '#9db7a4', gold: '#ffd34d', stone: '#c4c8cc' };
const DRY = { sand: { ...SUMMER, ground: '#c8a367', hill: '#ffeec42e', tree: '#5f7a34', rock: '#9a8260' }, savanna: { ...SUMMER, ground: '#a8934e', hill: '#ffeec426', tree: '#5f6a2a', rock: '#8d7c5e' } };
const WINTER = { ...SUMMER, ground: '#cfd8df', tree: '#6f7a72', hill: '#ffffff80', water: '#4d6472', river: '#a9cbdc' };
export const BEASTS: Record<string, string> = { deer: '#a8552a', roe: '#d98a4a', sheep: '#f4f0e6', boar: '#3a2c22', giraffe: '#d99a3a', elephant: '#8a8a90', zebra: '#e9e9e9', camel: '#c79a5e', meerkat: '#b58a55', wolf: '#6d7278', fox: '#e0702a', goat: '#d8cfc0', lynx: '#b98a5a', frog: '#7fc23a', fennec: '#f0dcae' };
/** As the camera stands: over the corner, and this flat. */
const [TURN, FLAT] = [Math.SQRT1_2, 1 / Math.sqrt(3)];

/** Draws the random map with this number before it is played. One colour for each side, the own one first. */
export function drawPreview(canvas: HTMLCanvasElement, seed: number, colours: string[], winter: boolean, size: number, kind: string): void {
  const map = (kind === 'islands' ? islandsMap : kind === 'forest' ? forestMap : randomMap)(seed, colours.length, size);
  const trees = kind !== 'forest' ? [] : thicket(map, size, seededRandom(seed)).flatMap((tree) => [[tree.x, tree.z], [-tree.x, -tree.z], ...(colours.length > 2 ? [[-tree.x, tree.z], [tree.x, -tree.z]] : [])].map(([x, z]) => ({ x: x!, z: z! })))
    .filter((t) => [...map.lakes, ...map.rocks].every((o) => Math.hypot(o.x - t.x, o.z - t.z) > o.r + 0.5));
  paintMap(canvas, map, trees, colours, winter, size);
}

/** The same for one that somebody has drawn. */
export function drawPlan(canvas: HTMLCanvasElement, code: string, colours: string[], winter: boolean): void {
  const plan = readPlan(code);
  if (plan) paintMap(canvas, planMap(plan), treesOf(plan), colours, winter, fieldsOfPlan(plan), plan.land);
}

const scaleOf = (canvas: HTMLCanvasElement, size: number) => Math.min(canvas.width, canvas.height / FLAT) / (size * Math.SQRT2);
/** The place on the map below this point of the canvas. */
export function onMap(canvas: HTMLCanvasElement, size: number, px: number, py: number): { x: number; z: number } {
  const scale = scaleOf(canvas, size);
  const [across, down] = [(px - canvas.width / 2) / (TURN * scale), (py - canvas.height / 2) / (TURN * FLAT * scale)];
  return { x: (across + down) / 2, z: (down - across) / 2 };
}

type At = { x: number; z: number };
export function paintMap(canvas: HTMLCanvasElement, map: RandomMap, trees: At[], colours: string[], winter: boolean, size: number, land: Land = 'green', brush?: { zones: (At & { r: number })[]; spots: At[]; r: number; colour: string; beasts: { name: string; x: number; z: number }[] }): void {
  const tone = land !== 'green' ? DRY[land] : winter ? WINTER : SUMMER;
  const c = canvas.getContext('2d')!;
  const scale = scaleOf(canvas, size);
  c.resetTransform();
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(TURN * scale, TURN * FLAT * scale, -TURN * scale, TURN * FLAT * scale, canvas.width / 2, canvas.height / 2);
  const round = (colour: string, x: number, z: number, r: number) => {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, z, r, 0, 7);
    c.fill();
  };
  c.beginPath();
  c.rect(-size / 2, -size / 2, size, size);
  c.fillStyle = tone.ground;
  c.fill();
  c.save();
  c.clip();
  for (const { x, z, top, foot } of map.hills) for (const r of [foot, (foot + top) / 2, top]) round(tone.hill, x, z, r);
  for (const { kind, x, z, r } of map.soft ?? []) round(kind === 'mire' ? '#5d5a2c' : tone.water, x, z, r);
  for (const { x, z, r } of [...map.lakes, ...map.strait]) round(tone.water, x, z, r);
  for (const { x, z, r } of map.river) round(tone.river, x, z, r);
  for (const { kind, x, z, long, wide } of map.crossings) {
    c.fillStyle = kind === 'bridge' ? tone.wood : winter ? tone.river : tone.ford;
    c.fillRect(x - long / 2, z - wide / 2, long, wide);
  }
  for (const [part, colour] of [[1, tone.rock], [0.45, '#eef2f5']] as const) for (const { x, z, r } of map.rocks) round(colour, x, z, r * part);
  for (const { x, z } of trees) round(tone.tree, x, z, 0.75);
  c.restore();
  if (brush) for (const { x, z } of map.shoals) for (const [dx, dz] of [[-0.45, 0.25], [0.4, -0.35], [0.35, 0.5]] as const) round('#d9f3fa', x + dx, z + dz, 0.32);
  for (const { name, x, z } of brush?.beasts ?? []) round('#0006', x + 0.12, z + 0.12, 0.5), round(BEASTS[name]!, x, z, 0.42);
  // where neither water nor mountains can be
  if (brush) for (const { x, z } of map.villages) {
    c.setLineDash([0.9, 0.9]);
    c.strokeStyle = '#ffffff66';
    c.lineWidth = 0.2;
    c.beginPath();
    c.arc(x, z, 10, 0, 7);
    c.stroke();
    c.setLineDash([]);
  }
  for (const { x, z, r } of brush?.zones ?? []) {
    Object.assign(c, { strokeStyle: '#ffd98a', lineWidth: 2.5 / scale });
    c.beginPath();
    c.arc(x, z, r, 0, 7);
    c.stroke();
  }
  for (const { ore, x, z } of map.mines) round(tone[ore], x, z, 0.9);
  // as big as on a small map, so that one finds them
  const dot = Math.max(1, size / 80);
  map.villages.slice(0, colours.length).forEach(({ x, z }, i) => {
    round('#1b1712', x, z, 4.4 * dot);
    round(colours[i]!, x, z, 3.7 * dot);
    if (!brush) { if (i === 0) round('#fff', x, z, 1.4 * dot); return; }
    // upright, not lying on the map
    const { e, f } = c.getTransform().translate(x, z);
    c.save();
    c.resetTransform();
    Object.assign(c, { font: `700 ${30 * dot}px sans-serif`, textAlign: 'center', textBaseline: 'middle', fillStyle: '#fff' });
    Object.assign(c, { lineWidth: 5, lineJoin: 'round', strokeStyle: '#1b1712cc' });
    c.strokeText(String(i + 1), e, f + 1);
    c.fillText(String(i + 1), e, f + 1);
    c.restore();
  });
  for (const [i, { x, z }] of (brush?.spots ?? []).entries()) {
    c.strokeStyle = brush!.colour;
    c.globalAlpha = i ? 0.45 : 1;
    c.lineWidth = 2.5 / scale;
    c.beginPath();
    c.arc(x, z, brush!.r, 0, 7);
    c.stroke();
  }
  c.globalAlpha = 1;
}
