import * as THREE from 'three';
import { BANNERS, ownBanners, PATTERNS, placesOf, readBanner, TINCTURES, writeBanner, type Banner } from './banner';
import { CHARGES } from './charges';
import type { Civ } from './sim/rules';

const paths = new Map<number, Path2D>();
const pathOf = (charge: number) => {
  if (!paths.has(charge)) paths.set(charge, new Path2D(CHARGES[charge]![2]));
  return paths.get(charge)!;
};

function outline(pen: CanvasRenderingContext2D, w: number, h: number): void {
  pen.beginPath();
  pen.moveTo(0, 0);
  pen.lineTo(w, 0);
  pen.lineTo(w, h * 0.45);
  pen.bezierCurveTo(w, h * 0.75, w * 0.72, h * 0.92, w / 2, h);
  pen.bezierCurveTo(w * 0.28, h * 0.92, 0, h * 0.75, 0, h * 0.45);
  pen.closePath();
}

export function paint(canvas: HTMLCanvasElement, banner: Banner, as: 'flag' | 'shield' = 'flag'): void {
  const { width: w, height: h } = canvas;
  const pen = canvas.getContext('2d')!;
  const colour = (n: number) => TINCTURES[n]!.colour;
  pen.clearRect(0, 0, w, h);
  pen.save();
  if (as === 'shield') { outline(pen, w, h); pen.clip(); }
  pen.fillStyle = colour(banner.first);
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = colour(banner.second);
  PATTERNS[banner.pattern]!.draw(pen, w, h);
  for (const { x, y, size } of placesOf(banner, w, h)) {
    pen.save();
    pen.translate(x - size / 2, y - size / 2);
    pen.scale(size / 512, size / 512);
    pen.fillStyle = colour(banner.ink);
    pen.strokeStyle = TINCTURES[banner.ink]!.light ? '#0006' : '#fff6';
    pen.lineWidth = 14;
    pen.lineJoin = 'round';
    pen.stroke(pathOf(banner.charge));
    pen.fill(pathOf(banner.charge));
    pen.restore();
  }
  pen.restore();
}

const pictures = new Map<string, string>();
/** For the page, as the address of a picture. */
export function pictureOfBanner(banner: Banner, as: 'flag' | 'shield', w: number, h: number): string {
  const key = `${writeBanner(banner)}|${as}|${w}|${h}`;
  let picture = pictures.get(key);
  if (!picture) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    paint(canvas, banner, as);
    pictures.set(key, picture = canvas.toDataURL());
  }
  return picture;
}

const cloths = new Map<Civ, { banner: Banner; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }>();
function clothOf(civ: Civ) {
  let cloth = cloths.get(civ);
  if (!cloth) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 384, height: 256 });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    cloths.set(civ, cloth = { banner: BANNERS[civ].banner, canvas, texture });
    paint(canvas, cloth.banner);
  }
  return cloth;
}
/** The same picture on every flag of a side. */
export const bannerTexture = (civ: Civ): THREE.Texture => clothOf(civ).texture;
export const bannerOf = (civ: Civ): Banner => clothOf(civ).banner;
/** From now on all flags of this side show it. */
export function raise(civ: Civ, banner: Banner): void {
  const cloth = clothOf(civ);
  cloth.banner = banner;
  paint(cloth.canvas, banner);
  cloth.texture.needsUpdate = true;
}
/** What the player has made for this people. */
export function raiseOwn(civ: Civ): void {
  const own = readBanner(ownBanners()[civ]);
  if (own) raise(civ, own);
}
