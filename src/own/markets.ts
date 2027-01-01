import type { Builder, Surface } from './builder';
import { cross, turned } from './models';
import { gableRoof, pyramidRoof, type HouseShape } from './parts';

/** Baskets, bales, jugs and loaves on a counter `width` wide. */
function wares(b: Builder, kind: number, width: number, y: number): void {
  const colours: Surface[] = [['berry', 'green', 'carrot'], ['crop', 'stem', 'crop'], ['team', 'cloth', 'team'], ['tile', 'bronze', 'tile']][kind % 4] as Surface[];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * width * 0.31;
    if (kind % 4 === 2) { // folded cloth
      for (let k = 0; k < 3; k++) b.box(colours[(i + k) % 3]!, x, y + k * 0.028, 0, 0.16, 0.026, 0.13, 0.95 + k * 0.08);
    } else if (kind % 4 === 3) { // jugs
      for (const dx of [-0.045, 0.045]) turned(b, colours[i]!, [x + dx, y, dx], [[0, 0.022], [0.04, 0.04], [0.085, 0.022], [0.105, 0.028]], false, 8);
    } else {
      turned(b, 'straw', [x, y, 0], [[0, 0.06], [0.05, 0.078]], false, 10);
      for (let k = 0; k < 5; k++) turned(b, colours[i]!, [x + Math.cos(k * 1.26) * 0.04, y + 0.045, Math.sin(k * 1.26) * 0.04], [[0, 0.016], [0.018, 0.027], [0.036, 0.012]], false, 6);
    }
  }
}

/** Bleached linen, wool dyed with bark, or stripes; faded by sun and rain. */
type Cloth = 'linen' | 'wool' | 'stripes' | 'thatch' | 'open';
const DYES: Record<Exclude<Cloth, 'open'>, [Surface, number][]> = { linen: [['cloth', 0.78], ['cloth', 0.74]], wool: [['earth', 1.5], ['earth', 1.4]], stripes: [['team', 0.72], ['cloth', 0.78]], thatch: [['thatch', 1], ['thatch', 0.94]] };
/** A counter, mostly under a sloping cloth, looking to +z. */
function stall(b: Builder, kind: number, cover: Cloth, width = 0.72): void {
  const [half, back, front] = [width / 2, -0.2, 0.2];
  if (cover === 'open') {
    // only a board on trestles
    for (const x of [-half + 0.08, half - 0.08]) for (const side of [-1, 1]) b.beam('timber', [x, 0, 0.09 + side * 0.11], [x, 0.21, 0.09 - side * 0.03], 0.026);
    b.box('planks', 0, 0.2, 0.09, width, 0.025, 0.26, 1.1);
    return b.at(0, 0, 0.09, 0, () => wares(b, kind, width, 0.225));
  }
  for (const x of [-half, half]) {
    b.beam('timber', [x, 0, back], [x, 0.68, back], 0.03);
    b.beam('timber', [x, 0, front], [x, 0.56, front], 0.03);
    b.beam('timber', [x, 0.57, front], [x, 0.69, back], 0.024);
  }
  b.box('planks', 0, 0.2, 0.09, width, 0.025, 0.24, 1.05);
  b.box('planks', 0, 0.02, 0.17, width - 0.04, 0.18, 0.018, 0.8);
  b.at(0, 0, 0.09, 0, () => wares(b, kind, width, 0.225));
  const count = 7;
  for (let i = 0; i < count; i++) {
    const [x0, x1] = [-half - 0.05 + (i * (width + 0.1)) / count, -half - 0.05 + ((i + 1) * (width + 0.1)) / count];
    const [surface, shade] = DYES[cover][i % 2]!;
    // it sags a little between the posts
    const dip = (k: number) => -0.035 * Math.sin((k / count) * Math.PI);
    const [zb, zf, yb, yf] = [back - 0.05, front - 0.03, 0.7, 0.575];
    const [d0, d1] = [dip(i), dip(i + 1)];
    b.quad(surface, [[x0, yf + d0, zf], [x1, yf + d1, zf], [x1, yb + d1 / 2, zb], [x0, yb + d0 / 2, zb]], { shade: shade * (0.96 + b.random() * 0.08) });
    b.quad(surface, [[x1, yf + d1 - 0.006, zf], [x0, yf + d0 - 0.006, zf], [x0, yb + d0 / 2 - 0.006, zb], [x1, yb + d1 / 2 - 0.006, zb]], { shade: shade * 0.6 });
    // the edge hangs down in front
    b.quad(surface, [[x0, yf + d0 - 0.05, zf + 0.004], [x1, yf + d1 - 0.05, zf + 0.004], [x1, yf + d1, zf], [x0, yf + d0, zf]], { shade: shade * 0.9 });
    b.quad(surface, [[x1, yf + d1 - 0.05, zf], [x0, yf + d0 - 0.05, zf], [x0, yf + d0, zf - 0.004], [x1, yf + d1, zf - 0.004]], { shade: shade * 0.6 });
  }
}

/** A cask, some crates and sacks. */
function goods(b: Builder, x: number, z: number): void {
  turned(b, 'planks', [x, 0, z], [[0, 0.075], [0.09, 0.092], [0.18, 0.075]], false, 12);
  turned(b, 'pitch', [x, 0.04, z], [[0, 0.088], [0.015, 0.09]], false, 12);
  b.at(x + 0.21, 0, z + 0.03, 0.3, () => b.box('planks', 0, 0, 0, 0.17, 0.13, 0.15, 1.1));
  b.at(x + 0.2, 0.13, z + 0.03, 0.7, () => b.box('planks', 0, 0, 0, 0.12, 0.09, 0.11, 0.95));
  turned(b, 'stem', [x + 0.07, 0, z + 0.18], [[0, 0.05], [0.05, 0.068], [0.12, 0.055], [0.15, 0.018], [0.18, 0.034]], false, 9);
}

/** Trodden earth, with worn slabs where most people walk. */
function square(b: Builder): void {
  turned(b, 'earth', [0, 0, 0], [[0, 1.24], [0.014, 1.2]], false, 22);
  for (let i = 0; i < 46; i++) {
    const [angle, out] = [i * 2.4, 0.42 + 0.72 * Math.sqrt(b.random())];
    b.at(Math.cos(angle) * out, 0, Math.sin(angle) * out, b.random() * 3, () => b.box('ashlar', 0, 0, 0, 0.14 + b.random() * 0.1, 0.022, 0.11 + b.random() * 0.07, 0.7 + b.random() * 0.25));
  }
}

type Middle = 'cross' | 'fountain' | 'post';
function middle(b: Builder, kind: Middle): void {
  if (kind === 'post') {
    // a carved post with a wreath of shields
    b.box('timber', 0, 0, 0, 0.11, 1.15, 0.11, 0.95);
    pyramidRoof(b, 'planks', 0.1, 1.15, 0.12);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => turned(b, i % 2 ? 'cloth' : 'team', [0, 0.82, 0.06], [[0, 0.12], [0.02, 0.11], [0.03, 0.03]], true, 14));
    return;
  }
  for (let i = 0; i < 3; i++) turned(b, 'ashlar', [0, i * 0.065, 0], [[0, 0.38 - i * 0.09], [0.065, 0.38 - i * 0.09]], false, 8);
  if (kind === 'fountain') {
    turned(b, 'ashlar', [0, 0.19, 0], [[0, 0.2], [0.12, 0.23], [0.15, 0.23]], false, 12);
    turned(b, 'stream', [0, 0.33, 0], [[0, 0.19], [0.014, 0.19]], false, 12);
    turned(b, 'ashlar', [0, 0.33, 0], [[0, 0.04], [0.28, 0.03], [0.3, 0.12], [0.34, 0.13]], false, 12);
    turned(b, 'ore', [0, 0.66, 0], [[0, 0.03], [0.05, 0.04], [0.13, 0.006]], false, 8);
    return;
  }
  turned(b, 'ashlar', [0, 0.19, 0], [[0, 0.075], [0.06, 0.05], [0.72, 0.038], [0.76, 0.085], [0.82, 0.085]], false, 8);
  cross(b, 0, 1.0, 0);
}

interface Style { covers: [Cloth, Cloth, Cloth, Cloth]; middle: Middle }
/** Four stalls around the middle of a square. */
function market(b: Builder, { covers, middle: kind }: Style): void {
  square(b);
  middle(b, kind);
  // two look at the viewer, two to the side, with room between them
  ([[-0.62, -0.8, 0], [0.42, -0.84, 0], [-0.85, 0.28, Math.PI / 2], [0.55, 0.62, 0]] as const).forEach(([x, z, turn], i) =>
    b.at(x, 0.02, z, turn, () => stall(b, i, covers[i]!)));
  goods(b, 0.9, -0.1);
  goods(b, -0.62, 0.92);
  b.at(0.02, 0, 0.98, 0.4, () => handcart(b));
}

function handcart(b: Builder): void {
  b.box('planks', 0, 0.12, 0, 0.36, 0.03, 0.2);
  for (const z of [-0.1, 0.1]) {
    b.box('planks', 0, 0.15, z, 0.36, 0.05, 0.016, 0.9);
    b.beam('timber', [0.16, 0.14, z], [0.42, 0.1, z], 0.02);
    turned(b, 'timber', [-0.04, 0.1, z + (z > 0 ? 0.02 : -0.04)], [[0, 0.1], [0.02, 0.1]], true, 12);
  }
  for (const x of [-0.1, 0.03]) turned(b, 'crop', [x, 0.15, 0], [[0, 0.06], [0.05, 0.07], [0.1, 0.03]], false, 8);
}

/** Later: a hall on posts, open all around, with rooms for the council above, and stalls beside it. */
function marketHall(b: Builder, walls: Surface, cover: Surface): void {
  square(b);
  b.at(0, 0, -0.42, 0, () => {
    const [length, depth, open] = [1.9, 1.0, 0.56];
    for (let i = 0; i < 5; i++) for (const z of [-depth / 2 + 0.07, depth / 2 - 0.07]) {
      const x = -length / 2 + 0.07 + (i * (length - 0.14)) / 4;
      b.box('ashlar', x, 0, z, 0.13, 0.08, 0.13);
      b.box('ashlar', x, 0.08, z, 0.09, open - 0.08, 0.09, 1.05);
      if (i < 4) for (const [from, to] of [[0, 0.13], [1, 0.87]] as const) b.beam('timber', [x + from * 0.44, open - 0.13, z], [x + to * 0.44, open, z], 0.035);
    }
    b.box('timber', 0, open, 0, length + 0.06, 0.06, depth + 0.06, 0.85);
    const shape: HouseShape = { length, depth, base: open + 0.06, wall: 0.42, roof: 0.46, cover, walls, overhang: 0.07 };
    b.box(walls, 0, open + 0.06, 0, length, 0.42, depth);
    for (const end of [1, -1]) {
      const [x, y, h] = [(end * length) / 2, open + 0.48, depth / 2];
      b.triangle(walls, end > 0 ? [[x, y, h], [x, y, -h], [x, y + 0.46, 0]] : [[x, y, -h], [x, y, h], [x, y + 0.46, 0]]);
    }
    gableRoof(b, shape);
    for (const side of [1, -1]) b.at(0, 0, 0, side > 0 ? 0 : Math.PI, () => {
      for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) {
        b.box('ashlar', x, open + 0.13, depth / 2, 0.17, 0.27, 0.02, 1.1);
        b.box('dark', x, open + 0.16, depth / 2 + 0.006, 0.12, 0.21, 0.02);
      }
    });
    // the bell that opens the market
    b.box(walls, 0, open + 0.9, 0, 0.2, 0.26, 0.2);
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.at(0, 0, 0, turn, () => b.box('dark', 0, open + 1.0, 0.1, 0.09, 0.12, 0.008));
    pyramidRoof(b, cover, 0.13, open + 1.16, 0.24);
  });
  b.at(-0.6, 0.02, 0.66, 0, () => stall(b, 0, 'stripes'));
  b.at(0.38, 0.02, 0.7, 0, () => stall(b, 2, 'linen'));
  goods(b, 0.95, 0.45);
  b.at(0, 0, -0.42, 0, () => { goods(b, -0.5, -0.1); goods(b, 0.3, 0); });
}

export const MARKET_MODELS: Record<string, (b: Builder) => void> = {
  market: (b) => market(b, { covers: ['linen', 'stripes', 'wool', 'open'], middle: 'cross' }),
  market_bazaar: (b) => market(b, { covers: ['stripes', 'linen', 'stripes', 'open'], middle: 'fountain' }),
  market_norse: (b) => market(b, { covers: ['thatch', 'wool', 'stripes', 'open'], middle: 'post' }),
  market_hall: (b) => marketHall(b, 'plaster', 'tile'),
  market_hall_brick: (b) => marketHall(b, 'brick', 'slate'),
  market_hall_stone: (b) => marketHall(b, 'ashlar', 'slate'),
  market_hall_red: (b) => marketHall(b, 'falu', 'shingle'),
};
/** Square of each side, and its market hall in the later ages. */
export const MARKETS: Record<string, [early: string, later?: string]> = {
  england: ['market', 'market_hall_brick'], france: ['market', 'market_hall_stone'], swiss: ['market', 'market_hall'], habsburg: ['market', 'market_hall'],
  scots: ['market', 'market_hall_stone'], sweden: ['market', 'market_hall_red'], poland: ['market', 'market_hall_brick'], hussites: ['market', 'market_hall'],
  ottomans: ['market_bazaar'], vikings: ['market_norse'], saxons: ['market_norse'], picts: ['market_norse'], irish: ['market_norse'],
};
