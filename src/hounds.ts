import * as THREE from 'three';
import { groundHeight } from './ground';
import { dogShape } from './pets';

interface Master { id: number; x: number; z: number; heading: number; walks: boolean }
interface Hound { x: number; z: number; heading: number; pace: number; speed: number; rests: number; coat: THREE.Color }
/** More than that nobody trains. */
const LIMIT = 60;
const place = new THREE.Matrix4();
const part = new THREE.Matrix4();
const pose = new THREE.Euler(0, 0, 0, 'YXZ');

/** Where the dog of a scout wants to be: ahead and from side to side while he walks, at his heel when he stands. */
export function heel({ x, z, heading, walks, id }: Master, time: number): [x: number, z: number] {
  const [ahead, aside] = walks ? [0.55, 0.42 * Math.sin(time * 1.1 + id)] : [0.12, 0.3];
  return [x + Math.sin(heading) * ahead + Math.cos(heading) * aside, z + Math.cos(heading) * ahead - Math.sin(heading) * aside];
}

/** The dogs that go with the scouts. They are only seen; the simulation knows nothing of them. */
export class Hounds {
  private readonly shape = dogShape();
  private readonly hounds = new Map<number, Hound>();
  private readonly body: THREE.InstancedMesh;
  private readonly head: THREE.InstancedMesh;
  private readonly leg: THREE.InstancedMesh;
  private time = 0;

  constructor(scene: THREE.Scene) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (geometry: THREE.BufferGeometry, count: number) => {
      const made = new THREE.InstancedMesh(geometry, material, count);
      made.setColorAt(0, new THREE.Color(0xffffff)); // must be there before the first picture
      made.castShadow = made.receiveShadow = true;
      made.frustumCulled = false;
      made.count = 0;
      scene.add(made);
      return made;
    };
    [this.body, this.head, this.leg] = [mesh(this.shape.body, LIMIT), mesh(this.shape.head, LIMIT), mesh(this.shape.leg, LIMIT * 4)];
  }

  whereabouts(): { x: number; z: number }[] { return [...this.hounds.values()]; }

  update(dt: number, masters: Master[]): void {
    this.time += dt;
    const ids = new Set(masters.map((m) => m.id));
    for (const id of this.hounds.keys()) if (!ids.has(id)) this.hounds.delete(id);
    const shown = masters.slice(0, LIMIT);
    shown.forEach((master, i) => {
      const [wx, wz] = heel(master, this.time);
      let hound = this.hounds.get(master.id);
      // far behind: he has been out of sight for a while
      if (!hound || Math.hypot(hound.x - wx, hound.z - wz) > 4) {
        hound = { x: wx, z: wz, heading: master.heading, pace: 0, speed: 0, rests: 0, coat: new THREE.Color(this.shape.coats[master.id % this.shape.coats.length]!) };
        this.hounds.set(master.id, hound);
      }
      this.follow(hound, wx, wz, dt, master.walks);
      this.draw(hound, i);
    });
    const { length } = shown;
    [this.body.count, this.head.count, this.leg.count] = [length, length, length * 4];
    for (const mesh of [this.body, this.head, this.leg]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private follow(hound: Hound, wx: number, wz: number, dt: number, walks: boolean): void {
    const [dx, dz] = [wx - hound.x, wz - hound.z];
    const away = Math.hypot(dx, dz);
    // a little slack, or it would twitch on the spot
    const wanted = away < (walks || hound.speed > 0.1 ? 0.05 : 0.25) ? 0 : Math.min(2.4, away * 2.6);
    hound.speed += (wanted - hound.speed) * Math.min(1, dt * 8);
    if (wanted === 0 && hound.speed < 0.05) hound.speed = 0;
    if (away > 0.001 && hound.speed > 0) {
      const step = Math.min(away, hound.speed * dt);
      hound.x += (dx / away) * step;
      hound.z += (dz / away) * step;
      const turn = Math.atan2(dx, dz) - hound.heading;
      hound.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
    }
    hound.pace += hound.speed * dt * 17;
    hound.rests = hound.speed > 0 ? 0 : hound.rests + dt;
  }

  private draw(hound: Hound, i: number): void {
    const { legs, hip, neck } = this.shape;
    const sits = Math.min(1, Math.max(0, (hound.rests - 1) * 3));
    const moves = Math.min(1, hound.speed);
    const y = groundHeight(hound.x, hound.z) + 0.02 * moves * Math.abs(Math.sin(hound.pace / 2));
    place.makeRotationFromEuler(pose.set(-0.55 * sits, hound.heading, 0)).setPosition(hound.x, y, hound.z);
    if (sits) place.multiply(part.makeTranslation(0, -legs[0]![1] * 0.55 * sits - hip * 0.12 * sits, 0));
    this.body.setMatrixAt(i, place);
    // nose to the ground now and then while it searches
    const sniffs = moves > 0.3 && Math.sin(this.time * 0.9 + i * 2) > 0.3 ? 0.55 : 0;
    this.head.setMatrixAt(i, part.makeRotationX(sniffs + 0.5 * sits).setPosition(...neck).premultiply(place));
    legs.forEach(([x, z, phase], k) => this.leg.setMatrixAt(i * 4 + k,
      part.makeRotationX(Math.sin(hound.pace + phase) * 0.7 * moves + (z < 0 ? sits * -1.1 : sits * 0.55)).setPosition(x, hip, z).premultiply(place)));
    this.body.setColorAt(i, hound.coat);
    this.head.setColorAt(i, hound.coat);
    for (let k = 0; k < 4; k++) this.leg.setColorAt(i * 4 + k, hound.coat);
  }
}
