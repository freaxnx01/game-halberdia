import type { Builder, Surface } from './builder';

const PI = Math.PI;

/** Way through a gate, half its width, and where the arch begins and ends. */
type Arch = { half: number; spring: number; crown: number };
/** Points of the right half, from the foot of the arch to its top. Higher than half its width, it is pointed: parts of two bigger circles. */
export function archLine({ half, spring, crown }: Arch, steps = 7): [number, number][] {
  const rise = crown - spring;
  const c = Math.max(0, (rise * rise - half * half) / (2 * half));
  const r = half + c;
  const end = Math.atan2(rise, c);
  // flatter than half a circle: an ellipse
  return Array.from({ length: steps + 1 }, (_, i) => (rise < half ? [half * Math.cos((i * PI) / 2 / steps), spring + rise * Math.sin((i * PI) / 2 / steps)] : [r * Math.cos((i * end) / steps) - c, spring + r * Math.sin((i * end) / steps)]));
}
/** Fills the corners of an opening up to `crown` in a wall that is `deep` to each side, and frames it with dressed stones. */
export function archway(b: Builder, arch: Arch, deep: number, walls: Surface, frame: Surface = 'ashlar'): void {
  const { half, spring } = arch;
  const line = archLine(arch);
  for (const face of [1, -1]) b.at(0, 0, 0, face === 1 ? 0 : PI, () => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [[x0, y0], [x1, y1]] = [line[i]!, line[i + 1]!];
      b.quad(walls, [[x0, y0, deep], [half, y0, deep], [half, y1, deep], [x1, y1, deep]], { shade: 0.98, normal: [0, 0, 1] });
      b.quad(walls, [[-half, y0, deep], [-x0, y0, deep], [-x1, y1, deep], [-half, y1, deep]], { shade: 0.98, normal: [0, 0, 1] });
      b.quad('stone', [[x0, y0, deep], [x1, y1, deep], [x1, y1, 0], [x0, y0, 0]], { shade: 0.5 });
      b.quad('stone', [[-x1, y1, deep], [-x0, y0, deep], [-x0, y0, 0], [-x1, y1, 0]], { shade: 0.5 });
    }
    // the stones of the frame stand out a little, every other one is longer
    line.slice(0, -1).forEach(([x0, y0], i) => {
      const [x1, y1] = line[i + 1]!;
      const [nx, ny] = [y1 - y0, x0 - x1];
      const n = Math.hypot(nx, ny) || 1;
      const out = (i % 2 ? 0.1 : 0.075) / n;
      for (const s of [1, -1]) {
        const p = (x: number, y: number): [number, number, number] => [s * x, y, deep + 0.014];
        const stone = [p(x0, y0), p(x0 + nx * out, y0 + ny * out), p(x1 + nx * out, y1 + ny * out), p(x1, y1)] as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]];
        b.quad(frame, s > 0 ? stone : [stone[1], stone[0], stone[3], stone[2]], { shade: 0.98 + ((i * 3) % 4) * 0.05, normal: [0, 0, 1] });
      }
    });
    for (let y = 0, i = 0; y < spring - 0.02; y += 0.1, i++) for (const s of [1, -1]) {
      const wide = i % 2 ? 0.1 : 0.075;
      b.box(frame, s * (half + wide / 2), y, deep, wide, Math.min(0.092, spring - y), 0.028, 0.98 + ((i * 3) % 4) * 0.05);
    }
  });
}
