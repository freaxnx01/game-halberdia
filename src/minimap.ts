import { HOLD, isTouch } from './touch';
import { MOOD } from './season';
import { hasFallen } from './ground';
import { CROSSINGS, HILLS, ROCKS, SOFT_GROUND } from './layout';
import { LAKES } from './lakes';
import type { Point } from './movement';
import { SCALE } from './sim/rules';
import type { Sight } from './sim/sight';

/** Height on the screen of one map unit that leads away from the viewer (sine of the camera's angle). */
const FLAT = 1 / Math.sqrt(3);

/** Place on the small map in map units from its middle, turned and flattened like the picture itself. */
export function toMap(x: number, z: number, yaw: number): { x: number; y: number } {
  return { x: x * Math.cos(yaw) - z * Math.sin(yaw), y: (x * Math.sin(yaw) + z * Math.cos(yaw)) * FLAT };
}

export function toGround(x: number, y: number, yaw: number): Point {
  const away = y / FLAT;
  return { x: x * Math.cos(yaw) + away * Math.sin(yaw), z: away * Math.cos(yaw) - x * Math.sin(yaw) };
}

/** What the camera shows, without the part behind the bottom bar (pixels). */
export function frameOf(target: Point, yaw: number, viewHeight: number, width: number, height: number): { x: number; y: number; width: number; height: number } {
  const middle = toMap(target.x, target.z, yaw);
  const wide = (viewHeight * width) / height;
  return { x: middle.x - wide / 2, y: middle.y - viewHeight / 2, width: wide, height: viewHeight };
}

const ALARM_SECONDS = 5;
/** Blows this close to an alarm, in map units and seconds, belong to the same fight. */
const SAME_PLACE = 9;
const SAME_FIGHT = 12;

/** Places where the player is being attacked. */
export class Alarms {
  private list: { x: number; z: number; since: number; latest: number }[] = [];

  /** False when it only goes on where there is an alarm already. */
  raise(x: number, z: number, now: number): boolean {
    this.list = this.list.filter((a) => now - a.latest < SAME_FIGHT);
    const known = this.list.find((a) => Math.hypot(a.x - x, a.z - z) < SAME_PLACE);
    if (known) known.latest = now;
    else this.list.push({ x, z, since: now, latest: now });
    return !known;
  }

  active(now: number): { x: number; z: number; age: number }[] {
    return this.list.flatMap(({ x, z, since }) => (now - since < ALARM_SECONDS ? [{ x, z, age: now - since }] : []));
  }
}

export interface Dot { x: number; z: number; colour: string; /** Pixels */ size: number }

/** The whole map in the corner of the bar: ground and deposits are drawn once, everything that moves again and again. */
export class Minimap {
  private readonly context: CanvasRenderingContext2D;
  private readonly ground = document.createElement('canvas');
  /** One pixel per cell of the fog. */
  private readonly fog = document.createElement('canvas');
  private groundKey = '';
  /** Pixels per map unit. */
  private readonly scale: number;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly mapSize: number,
    private readonly yaw: () => number,
    on: { /** `first`: pressed just now, otherwise dragged. */ look(at: Point, first: boolean, e: PointerEvent): void; order(at: Point, e: PointerEvent): void },
  ) {
    const ratio = Math.min(devicePixelRatio, 2);
    for (const c of [canvas, this.ground]) {
      c.width = canvas.clientWidth * ratio;
      c.height = canvas.clientHeight * ratio;
    }
    this.context = canvas.getContext('2d')!;
    // fits when seen over the corner, the usual view
    this.scale = Math.min(canvas.width, canvas.height / FLAT) / (mapSize * Math.SQRT2);
    const at = (e: PointerEvent): Point => {
      const box = canvas.getBoundingClientRect();
      const point = toGround(((e.clientX - box.left) * ratio - canvas.width / 2) / this.scale, ((e.clientY - box.top) * ratio - canvas.height / 2) / this.scale, this.yaw());
      const limit = mapSize / 2;
      return { x: Math.max(-limit, Math.min(limit, point.x)), z: Math.max(-limit, Math.min(limit, point.z)) };
    };
    let dragging = false;
    // fingers have no right button: held still, they give the order
    let held = 0;
    let from: { x: number; y: number } | null = null;
    const isStill = (e: PointerEvent) => from !== null && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2) on.order(at(e), e);
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      // a click that gives an order must not move the map with the next twitch of the hand
      dragging = !canvas.classList.contains('aiming');
      if (!isTouch(e) || !dragging) return on.look(at(e), true, e);
      from = { x: e.clientX, y: e.clientY };
      clearTimeout(held);
      held = window.setTimeout(() => {
        from = null;
        dragging = false;
        navigator.vibrate?.(15);
        on.order(at(e), e);
      }, HOLD);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging || !(e.buttons & 1) || isStill(e)) return;
      clearTimeout(held);
      from = null;
      on.look(at(e), false, e);
    });
    canvas.addEventListener('pointerup', (e) => {
      clearTimeout(held);
      if (from) on.look(at(e), true, e);
      from = null;
    });
    canvas.addEventListener('pointercancel', () => { clearTimeout(held); from = null; });
  }

  /** `deposits` is only asked when the ground has to be drawn again; `version` tells that they have changed. */
  draw(deposits: () => Dot[], version: number, dots: Dot[], frame: ReturnType<typeof frameOf>, alarms: { x: number; z: number; age: number; colour?: string }[], sight: Sight | null): void {
    const { context: c, canvas, scale } = this;
    const key = `${this.yaw().toFixed(3)}|${version}|${CROSSINGS.map(hasFallen).join()}`;
    if (key !== this.groundKey) {
      this.groundKey = key;
      this.drawGround(deposits());
    }
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(this.ground, 0, 0);
    if (sight) this.drawFog(sight);
    this.dots(c, dots);
    c.strokeStyle = '#ffe9a8';
    c.lineWidth = canvas.width / canvas.clientWidth;
    c.strokeRect(canvas.width / 2 + frame.x * scale, canvas.height / 2 + frame.y * scale, frame.width * scale, frame.height * scale);
    for (const alarm of alarms) {
      const { x, y } = toMap(alarm.x, alarm.z, this.yaw());
      c.strokeStyle = alarm.age % 0.5 < 0.25 ? '#ffffff' : alarm.colour ?? '#ff3b20';
      c.lineWidth = scale;
      c.beginPath();
      c.arc(canvas.width / 2 + x * scale, canvas.height / 2 + y * scale, scale * (2.5 + 6 * (1 - (alarm.age % 1))), 0, 7);
      c.stroke();
    }
  }

  private drawFog({ side, known, seen }: Sight): void {
    const { fog, context: c, canvas, scale } = this;
    if (fog.width !== side) fog.width = fog.height = side;
    const f = fog.getContext('2d')!;
    const image = f.createImageData(side, side);
    for (let i = 0; i < known.length; i++) image.data.set(known[i] ? [40, 44, 48, seen[i] ? 0 : 130] : [104, 111, 116, 255], i * 4);
    f.putImageData(image, 0, 0);
    // lay it on the turned and flattened ground
    const [cell, half] = [this.mapSize / side, this.mapSize / 2];
    const [o, a, b] = [toMap(-half, -half, this.yaw()), toMap(cell, 0, this.yaw()), toMap(0, cell, this.yaw())];
    c.setTransform(a.x * scale, a.y * scale, b.x * scale, b.y * scale, canvas.width / 2 + o.x * scale, canvas.height / 2 + o.y * scale);
    c.drawImage(fog, 0, 0);
    c.resetTransform();
  }

  private drawGround(deposits: Dot[]): void {
    const c = this.ground.getContext('2d')!;
    const half = this.mapSize / 2;
    c.clearRect(0, 0, this.ground.width, this.ground.height);
    const edge = new Path2D();
    for (const [x, z] of [[-half, -half], [half, -half], [half, half], [-half, half]] as const) {
      const p = toMap(x, z, this.yaw());
      edge.lineTo(this.ground.width / 2 + p.x * this.scale, this.ground.height / 2 + p.y * this.scale);
    }
    edge.closePath();
    c.fillStyle = MOOD.map;
    c.fill(edge);
    for (const hill of HILLS) this.drawHill(c, hill.x / SCALE, hill.z / SCALE, [hill.r, (hill.r + hill.top) / 2, hill.top].map((r) => r / SCALE));
    // nothing sticks out over the edge
    c.save();
    c.clip(edge);
    for (const { kind, x, z, r } of SOFT_GROUND) {
      c.fillStyle = kind === 'mire' ? '#5d5a2c' : MOOD.lake;
      this.oval(c, x / SCALE, z / SCALE, r / SCALE);
    }
    for (const { ice, x, z, r } of LAKES) {
      c.fillStyle = ice ? '#c3d8e4' : MOOD.lake;
      this.oval(c, x, z, r);
    }
    for (const { kind, x, z, long, wide } of CROSSINGS) {
      c.fillStyle = kind === 'bridge' ? '#a5793f' : '#9db7a4';
      const [turned, far, broad] = [wide > long, Math.max(long, wide), Math.min(long, wide)];
      for (let along = -far / 2; along <= far / 2; along += 0.4) if (kind === 'ford' || !hasFallen({ x, z }) || Math.abs(along) > 1.5) this.oval(c, x + (turned ? 0 : along), z + (turned ? along : 0), broad / 2.4);
    }
    for (const [part, colour] of [[1, MOOD.rock], [0.45, '#eef2f5']] as const) {
      c.fillStyle = colour;
      for (const { x, z, r } of ROCKS) this.oval(c, x / SCALE, z / SCALE, (r / SCALE) * part);
    }
    c.restore();
    this.dots(c, deposits);
  }

  /** Brighter the higher it gets. */
  private drawHill(c: CanvasRenderingContext2D, x: number, z: number, radii: number[]): void {
    c.fillStyle = MOOD.hill;
    for (const r of radii) this.oval(c, x, z, r);
  }

  /** A circle on the ground. */
  private oval(c: CanvasRenderingContext2D, x: number, z: number, r: number): void {
    const p = toMap(x, z, this.yaw());
    c.beginPath();
    c.ellipse(this.ground.width / 2 + p.x * this.scale, this.ground.height / 2 + p.y * this.scale, r * this.scale, r * this.scale * FLAT, 0, 0, 7);
    c.fill();
  }

  private dots(c: CanvasRenderingContext2D, dots: Dot[]): void {
    const ratio = this.canvas.width / this.canvas.clientWidth;
    for (const { x, z, colour, size } of dots) {
      const p = toMap(x, z, this.yaw());
      const s = size * ratio;
      c.fillStyle = colour;
      c.fillRect(this.canvas.width / 2 + p.x * this.scale - s / 2, this.canvas.height / 2 + p.y * this.scale - s / 2, s, s);
    }
  }
}
