import * as THREE from 'three';

export interface Subject { object: THREE.Object3D; centre: THREE.Vector3; radius: number; /** Its shape says how big it is: the picture can be cut to it. */ solid?: boolean }

export function subjectOf(object: THREE.Object3D): Subject {
  const box = new THREE.Box3().setFromObject(object);
  const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
  const { x, y, z } = box.getSize(new THREE.Vector3());
  // the pictures are wide: what is as slim as a tower needs more room above and below
  return { object, solid: true, centre: center, radius: radius * (y > 2 * Math.max(x, z) ? 0.98 : 0.72) };
}

/** Warm and quiet, brighter behind the middle. */
function backdrop(): THREE.Texture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [140, 85];
  const pen = canvas.getContext('2d')!;
  const light = pen.createRadialGradient(70, 38, 4, 70, 42, 88);
  light.addColorStop(0, '#a39478');
  light.addColorStop(1, '#51463a');
  pen.fillStyle = light;
  pen.fillRect(0, 0, 140, 85);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Space left free on each side of a whole picture, as a part of it. */
const MARGIN = 0.09;
const SIDES = 0.13;
/**
 * Moves and widens the camera until everything is in the picture, in the middle and away from the border. It looks at what is really
 * drawn: figures get their shape on the graphics card, so their boxes say nothing.
 */
function fit(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.OrthographicCamera, aspect: number): void {
  const [w, h] = [Math.round(160 * aspect), 160];
  const target = new THREE.WebGLRenderTarget(w, h);
  const pixels = new Uint8Array(w * h * 4);
  const background = scene.background;
  scene.background = null;
  const clear = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  // the second look is closer and so more exact
  for (let look = 0; look < 2; look++) {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    let [x0, x1, y0, y1] = [w, -1, h, -1];
    for (let i = 0; i < w * h; i++) if (pixels[i * 4 + 3]! > 20) {
      const [x, y] = [i % w, Math.floor(i / w)];
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
    if (x1 < 0) break;
    const [wide, high] = [camera.right - camera.left, camera.top - camera.bottom];
    const [cx, cy] = [camera.left + (wide * (x0 + x1 + 1)) / 2 / w, camera.bottom + (high * (y0 + y1 + 1)) / 2 / h];
    const half = Math.max((high * (y1 - y0 + 1)) / h, (wide * (x1 - x0 + 1)) / w / aspect) / 2 / (1 - 2 * MARGIN);
    Object.assign(camera, { left: cx - half * aspect, right: cx + half * aspect, top: cy + half, bottom: cy - half });
    camera.updateProjectionMatrix();
  }
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(clear);
  scene.background = background;
  target.dispose();
}

/** Sides of the picture for places as wide as `aspect`, seen by a camera with these axes, so that no corner touches the border. */
export function frameOf(object: THREE.Object3D, right: THREE.Vector3, up: THREE.Vector3, centre: THREE.Vector3, aspect: number): { left: number; right: number; top: number; bottom: number } | null {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  const v = new THREE.Vector3();
  object.updateWorldMatrix(true, true);
  object.traverseVisible((o) => {
    const at = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry.getAttribute('position') : undefined;
    for (let i = 0; at && i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).sub(centre);
      const [x, y] = [v.dot(right), v.dot(up)];
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    }
  });
  if (!(x1 > x0) || !(y1 > y0)) return null;
  // some places are narrower than the picture and cut its sides
  const half = Math.max((y1 - y0) / 2 / (1 - 2 * MARGIN), (x1 - x0) / 2 / aspect / (1 - 2 * SIDES));
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return { left: cx - half * aspect, right: cx + half * aspect, top: cy + half, bottom: cy - half };
}

/** One picture; `pose` puts the model into the right position just before. */
export interface Shot { key: string; pose?: () => void; subject: Subject }

/** Small pictures for the command field, taken from the models themselves. `whole`: all of it, in the middle, instead of what is typical. */
export function takePortraits(renderer: THREE.WebGLRenderer, subjects: Map<string, Subject>, size?: [number, number], whole = false): Map<string, string> {
  return takeShots(renderer, [...subjects].map(([key, subject]) => ({ key, subject })), size, whole);
}

/** All on one sheet, because waiting for the graphics card and changing the size of its picture take much longer than drawing. */
export function takeShots(renderer: THREE.WebGLRenderer, shots: Shot[], [width, height] = [184, 100], whole = false): Map<string, string> {
  const pictures = new Map<string, string>();
  if (!shots.length) return pictures;
  const before = renderer.getSize(new THREE.Vector2());
  const ratio = renderer.getPixelRatio();
  const across = Math.max(1, Math.min(shots.length, Math.floor(1500 / width)));
  const high = Math.ceil(shots.length / across) * height;
  renderer.setPixelRatio(1);
  renderer.setSize(across * width, high, false);
  renderer.setScissorTest(true);
  const scene = new THREE.Scene();
  scene.background = backdrop();
  const sun = new THREE.DirectionalLight(0xfff0d2, 3);
  sun.position.set(-2, 5, 4);
  scene.add(sun, new THREE.HemisphereLight(0xe8efff, 0x6a6440, 2.2));
  const placeOf = (i: number) => [(i % across) * width, Math.floor(i / across) * height] as const;
  shots.forEach(({ pose, subject: { object, centre, radius, solid } }, i) => {
    const r = whole ? radius * 2.5 : radius;
    const camera = new THREE.OrthographicCamera((-r * width) / height, (r * width) / height, r, -r, 0.1, 100);
    camera.position.copy(centre).add(new THREE.Vector3(20, 16, 20));
    camera.lookAt(centre);
    pose?.();
    const home = object.parent;
    scene.add(object);
    const frame = solid && !whole ? frameOf(object, new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), centre, width / height) : null;
    if (frame) {
      Object.assign(camera, frame);
      camera.updateProjectionMatrix();
    }
    if (whole) fit(renderer, scene, camera, width / height);
    const [x, y] = placeOf(i);
    // counted from below
    renderer.setViewport(x, high - y - height, width, height);
    renderer.setScissor(x, high - y - height, width, height);
    renderer.render(scene, camera);
    scene.remove(object);
    home?.add(object);
  });
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [across * width, high];
  sheet.getContext('2d', { willReadFrequently: true })!.drawImage(renderer.domElement, 0, 0);
  const one = document.createElement('canvas');
  [one.width, one.height] = [width, height];
  const pen = one.getContext('2d', { willReadFrequently: true })!;
  shots.forEach(({ key }, i) => {
    const [x, y] = placeOf(i);
    pen.drawImage(sheet, x, y, width, height, 0, 0, width, height);
    pictures.set(key, one.toDataURL('image/png'));
  });
  (scene.background as THREE.Texture).dispose();
  renderer.setScissorTest(false);
  renderer.setPixelRatio(ratio);
  renderer.setSize(before.x, before.y);
  return pictures;
}
