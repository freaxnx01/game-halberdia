import * as THREE from 'three';

const SHOWN = 0.32;
/** A strong shower has a flash about this often (seconds, at least and at most). */
const REST = [7, 19] as const;

/** From when on a flash is bright, and how it dies away: two beats. 0 to 1. */
export function brightness(age: number): number {
  if (age < 0 || age >= SHOWN) return 0;
  return age < 0.09 ? 1 - age * 4 : age < 0.13 ? 0.25 : 0.85 * (1 - (age - 0.13) / (SHOWN - 0.13));
}

/** Whether there is thunder in a shower: settled once for each, when it begins. */
export class Showers {
  private thunder: boolean | null = null;
  /** `share`: so many of all showers have thunder, from 0 to 1. */
  constructor(private readonly share: number) {}
  thunders(hard: number, chance: () => number = Math.random): boolean {
    if (hard <= 0) this.thunder = null;
    else this.thunder ??= chance() < this.share;
    return hard > 0.55 && this.thunder === true;
  }
}
/** Where it strikes: most flashes stay in the clouds or come down somewhere, few hit a tree. */
export const boltFor = (chance: number): 'tree' | 'ground' | 'clouds' => (chance < 0.2 ? 'tree' : chance < 0.6 ? 'ground' : 'clouds');

/** Lightning far or near, only to look at and to hear: it hurts nobody. */
export class Storm {
  private readonly bolt: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private age = SHOWN;
  private wait = 3;
  private inClouds = false;
  private readonly showers: Showers;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** `thunder` is called with the place and the seconds until it is heard. */
  constructor(scene: THREE.Scene, private readonly thunder: (x: number, z: number, delay: number) => void, private readonly tree: (x: number, z: number) => { x: number; z: number; high: number } | null = () => null, share = 1 / 3) {
    this.showers = new Showers(share);
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe4ecff, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }));
    this.bolt.visible = false;
    this.bolt.frustumCulled = false;
    this.bolt.renderOrder = 6;
    scene.add(this.bolt);
  }

  /** How much brighter everything is right now, 0 to 1. */
  update(hard: number, dt: number, around: { x: number; z: number }, height: number, camera: THREE.Camera): number {
    this.age += dt;
    if (this.showers.thunders(hard) && (this.wait -= dt) <= 0) {
      this.wait = REST[0] + Math.random() * (REST[1] - REST[0]);
      const [turn, far] = [Math.random() * 2 * Math.PI, height * (0.25 + Math.random() * 0.7)];
      const [x, z] = [around.x + Math.cos(turn) * far, around.z + Math.sin(turn) * far];
      const kind = boltFor(Math.random());
      if (kind === 'clouds') {
        [this.age, this.inClouds] = [0, true];
        this.thunder(x, z, 0.6 + (far / height) * 1.6);
        return this.calm ? 0 : brightness(0) * 0.6;
      }
      const tree = kind === 'tree' ? this.tree(x, z) : null;
      this.strike(tree?.x ?? x, tree?.z ?? z, far / height, camera, tree?.high);
    }
    const light = this.calm ? 0 : brightness(this.age) * (this.inClouds ? 0.6 : 1);
    this.bolt.visible = light > 0 && !this.inClouds;
    this.bolt.material.opacity = light;
    return light;
  }

  strike(x: number, z: number, far: number, camera: THREE.Camera, high = 0): void {
    [this.age, this.inClouds] = [0, false];
    this.draw(x, high, z, new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0));
    this.thunder(x, z, 0.25 + far * 1.2);
  }

  /** A jagged ribbon that faces the viewer, with a few branches. */
  private draw(x: number, y: number, z: number, right: THREE.Vector3): void {
    const corners: number[] = [];
    const ribbon = (from: THREE.Vector3, to: THREE.Vector3, width: number, steps: number, branches: boolean) => {
      let last = from.clone();
      for (let i = 1; i <= steps; i++) {
        const next = from.clone().lerp(to, i / steps);
        if (i < steps) next.addScaledVector(right, (Math.random() - 0.5) * (branches ? 0.9 : 0.35)).add(new THREE.Vector3(0, (Math.random() - 0.5) * (branches ? 0.35 : 0.12), 0));
        const [w0, w1] = [width * (1 - ((i - 1) / steps) * 0.6), width * (1 - (i / steps) * 0.6)];
        const [a, b] = [last.clone().addScaledVector(right, -w0), last.clone().addScaledVector(right, w0)];
        const [c, d] = [next.clone().addScaledVector(right, w1), next.clone().addScaledVector(right, -w1)];
        for (const p of [a, b, c, a, c, d]) corners.push(p.x, p.y, p.z);
        if (branches && Math.random() < 0.2) ribbon(next, next.clone().addScaledVector(right, (Math.random() - 0.5) * 5).add(new THREE.Vector3(0, -1 - Math.random() * 2, 0)), w1 * 0.55, 9, false);
        last = next;
      }
    };
    ribbon(new THREE.Vector3(x, y, z).addScaledVector(right, (Math.random() - 0.5) * 5).add(new THREE.Vector3(0, 22, 0)), new THREE.Vector3(x, y, z), 0.055, 44, true);
    this.bolt.geometry.dispose();
    this.bolt.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  }
}
