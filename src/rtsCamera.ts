import * as THREE from 'three';
import { edgeScroll, groundPan, leftThrough, pushedPan, snapYaw, YAW_STEP } from './cameraMath';

const PITCH = Math.atan(1 / Math.SQRT2); // classic isometric angle
const DISTANCE = 60;
/** The pointer must rest at the border this long (seconds), so that the way to a button does not move the map. */
const REST = 0.12;
/** Q or E held longer than this (seconds) turns on without steps, this fast (radians per second). */
const HELD = 0.3;
const SPIN = 1.6;
/** How fast the keys zoom: by this factor (as exponent) per second. */
const ZOOMING = 1.8;
/** How a game begins, and where one gets back to. */
const USUAL = { yaw: Math.PI / 4, height: 11 };
/** It goes on this long (seconds) when the pointer slips out of the window, for example to a second screen; shorter towards the tabs of the browser. */
const SLIPPED = { aside: 2, up: 0.4 };

/** Windows and lists over the map. */
const OVERLAYS = '#wheel, #panel, #lessons, #tree, #desk, #news, #newsdesk, dialog';

export class RtsCamera {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
  readonly target = new THREE.Vector3();
  /** Visible height of the picture in world units. */
  viewHeight = USUAL.height;
  private wantedHeight = USUAL.height;
  /** How much one can see at once. */
  farthest = 42;
  yaw = USUAL.yaw;
  private wantedYaw = USUAL.yaw;
  private spinning = 0;
  /** Keys that mean something else at the moment. */
  taken: (code: string) => boolean = () => false;
  /** The map is being pushed with the mouse: then the borders do not scroll. */
  held = false;
  /** While the menu is open. */
  private frozen = false;
  /** Where one was before the whole map was shown. */
  private before: { x: number; z: number; height: number } | null = null;
  /** On the way to this place. */
  private bound: { x: number; z: number } | null = null;
  private readonly keys = new Set<string>();
  private pointer: { x: number; y: number } | null = null;
  private resting = 0;
  /** Over a button: near the border it should be pressed, not scroll the map. */
  private onButton = false;
  /** A tile is dragged out of a panel: the browser then takes the pointer away, which is no reason to scroll. */
  private carrying = false;
  private slipped: { right: number; up: number; left: number } | null = null;

  constructor(private readonly mapRadius: number) {
    addEventListener('keydown', (e) => {
      if (this.frozen) return;
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !this.taken(e.code)) this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'KeyQ') this.rotate(-1);
      if (e.code === 'KeyE') this.rotate(1);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.slipped = null; });
    addEventListener('dragstart', () => { this.carrying = true; this.pointer = this.slipped = null; });
    addEventListener('pointermove', (e) => {
      this.carrying = false;
      this.pointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
      this.onButton = e.target instanceof Element && e.target.closest(`button, #minimap, ${OVERLAYS}`) !== null;
      this.slipped = null;
    }); // a finger at the border does not scroll
    document.addEventListener('pointerleave', (e) => {
      this.pointer = null;
      if (e.pointerType === 'touch' || this.carrying) return;
      const way = leftThrough(e.clientX, e.clientY, innerWidth, innerHeight);
      this.slipped = { ...way, left: way.up > 0 ? SLIPPED.up : SLIPPED.aside };
    });
    addEventListener('wheel', (e) => {
      // what lies over the map is scrolled itself
      if (!this.frozen && !(e.target instanceof Element && e.target.closest(OVERLAYS))) this.zoom(Math.exp(e.deltaY * 0.0012));
    }, { passive: true });
    this.apply();
  }

  freeze(on: boolean): void {
    this.frozen = on;
    this.keys.clear();
  }

  /** For saved games. */
  save(): { x: number; z: number; height: number; yaw: number } {
    return { x: this.target.x, z: this.target.z, height: this.wantedHeight, yaw: this.wantedYaw };
  }

  restore({ x, z, height, yaw }: { x: number; z: number; height: number; yaw: number }): void {
    this.yaw = this.wantedYaw = yaw;
    this.jump(x, z, height);
  }

  rotate(steps: number): void {
    this.wantedYaw = snapYaw(this.wantedYaw + steps * YAW_STEP);
  }

  /** Turns by any angle, at once: led by the mouse or by fingers. */
  turn(angle: number): void {
    if (this.frozen) return;
    this.yaw += angle;
    this.wantedYaw += angle;
  }

  get isTurned(): boolean {
    return Math.cos(this.wantedYaw - USUAL.yaw) < 0.9999;
  }

  /** Back to the usual direction and distance; the place stays. */
  reset(): void {
    // the shorter way round
    this.wantedYaw = this.yaw + Math.atan2(Math.sin(USUAL.yaw - this.yaw), Math.cos(USUAL.yaw - this.yaw));
    this.wantedHeight = USUAL.height;
    this.before = null;
  }

  /** The whole map with its edge; once more leads back to where one was. */
  overview(): void {
    if (this.frozen) return;
    if (this.before) {
      this.bound = this.before;
      this.wantedHeight = this.before.height;
      this.before = null;
      return;
    }
    this.before = { x: this.target.x, z: this.target.z, height: Math.min(this.wantedHeight, this.farthest) };
    this.bound = { x: 0, z: 0 };
    this.wantedHeight = Math.max(this.farthest, this.mapRadius * 1.9);
  }

  zoom(factor: number): void {
    // from the whole map one comes closer little by little
    this.wantedHeight = THREE.MathUtils.clamp(this.wantedHeight * factor, 4, Math.max(this.farthest, this.wantedHeight));
    if (this.wantedHeight <= this.farthest) this.before = null;
  }

  /** A finger pushes the picture; it stays under the finger. */
  push(dx: number, dy: number): void {
    if (this.frozen) return;
    const pan = pushedPan(this.yaw, dx, dy, this.viewHeight / innerHeight, Math.sin(PITCH));
    this.bound = null;
    const limit = this.mapRadius;
    this.target.x = THREE.MathUtils.clamp(this.target.x + pan.x, -limit, limit);
    this.target.z = THREE.MathUtils.clamp(this.target.z + pan.z, -limit, limit);
    this.apply();
  }

  /** Jump without easing (start position, screenshots). */
  jump(x: number, z: number, viewHeight: number): void {
    this.target.set(x, 0, z);
    this.bound = null;
    this.viewHeight = this.wantedHeight = viewHeight;
    this.apply();
  }

  /** Centre on a place, the zoom stays. */
  centre(x: number, z: number): void {
    this.jump(x, z, this.viewHeight);
  }

  update(dt: number): void {
    if (this.frozen) return;
    const down = (...codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    let right = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
    const zooming = down('ShiftLeft', 'ShiftRight') === 1; // then the arrows zoom
    let up = down('KeyW', zooming ? '' : 'ArrowUp') - down('KeyS', zooming ? '' : 'ArrowDown');
    const closer = down('PageUp', zooming ? 'ArrowUp' : '') - down('PageDown', zooming ? 'ArrowDown' : '');
    if (closer) this.zoom(Math.exp(-closer * ZOOMING * dt));
    if (this.held) this.slipped = null;
    else if (this.slipped && document.hasFocus()) {
      right = this.slipped.right || right;
      up = this.slipped.up || up;
      if ((this.slipped.left -= dt) <= 0) this.slipped = null;
    } else if (this.pointer && !this.onButton && document.hasFocus()) {
      const edge = edgeScroll(this.pointer.x, this.pointer.y, innerWidth, innerHeight);
      this.resting = edge.right || edge.up ? this.resting + dt : 0;
      if (this.resting > REST) {
        right = edge.right || right;
        up = edge.up || up;
      }
    }
    const spin = down('KeyE') - down('KeyQ');
    this.spinning = spin ? this.spinning + dt : 0;
    if (this.spinning > HELD) this.turn(spin * SPIN * dt);
    const pan = groundPan(this.yaw, right, up);
    const speed = this.viewHeight * 1.1 * dt;
    const limit = this.mapRadius;
    this.target.x = THREE.MathUtils.clamp(this.target.x + pan.x * speed, -limit, limit);
    this.target.z = THREE.MathUtils.clamp(this.target.z + pan.z * speed, -limit, limit);
    const ease = 1 - Math.exp(-12 * dt);
    if (right || up) this.bound = null;
    if (this.bound) {
      this.target.x += (this.bound.x - this.target.x) * ease;
      this.target.z += (this.bound.z - this.target.z) * ease;
      if (Math.hypot(this.bound.x - this.target.x, this.bound.z - this.target.z) < 0.01) this.bound = null;
    }
    this.viewHeight += (this.wantedHeight - this.viewHeight) * ease;
    this.yaw += (this.wantedYaw - this.yaw) * ease;
    this.apply();
  }

  private apply(): void {
    const half = this.viewHeight / 2;
    const aspect = innerWidth / innerHeight;
    Object.assign(this.camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * Math.cos(PITCH) * DISTANCE,
      Math.sin(PITCH) * DISTANCE,
      this.target.z + Math.cos(this.yaw) * Math.cos(PITCH) * DISTANCE,
    );
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
}
