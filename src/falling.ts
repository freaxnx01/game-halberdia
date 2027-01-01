import * as THREE from 'three';

const past = (n: number) => n - Math.floor(n);

/**
 * A box of drops, flakes or grains around the place one looks at, the same ones again and again. It grows with the view.
 * How far they have come is counted in shares of the box and added up step by step: worked out from the whole time, every one
 * of them would jump somewhere else as soon as the box changes its size.
 */
export class Falling {
  /** For the shader, together with `PLACE`. */
  readonly uniforms = { uCentre: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector3() }, uMore: { value: new THREE.Vector3() } };

  /** `speed` is that of the slowest ones, `more` what the fastest have on top; both in map units per second. */
  constructor(private readonly speed: THREE.Vector3, private readonly more: THREE.Vector3) {}

  update(target: { x: number; z: number }, viewHeight: number, dt: number): void {
    const { uCentre: { value: centre }, uSize: { value: size }, uDrift: { value: drift }, uMore: { value: more } } = this.uniforms;
    const wide = Math.max(14, viewHeight * 2.6);
    size.set(wide, Math.max(8, viewHeight * 0.7), wide);
    // they stay where they are when the view moves
    drift.x = past(drift.x + (this.speed.x * dt - target.x + centre.x) / size.x);
    drift.y = past(drift.y + (this.speed.y * dt) / size.y);
    drift.z = past(drift.z + (this.speed.z * dt - target.z + centre.z) / size.z);
    more.x += (this.more.x * dt) / size.x;
    more.y += (this.more.y * dt) / size.y;
    more.z += (this.more.z * dt) / size.z;
    centre.set(target.x, 0, target.z);
  }
}

/** Where one of them is: `position` is its seed, `spread` how much of `more` it has, `sway` in map units. */
export const PLACE = `
  uniform vec3 uCentre, uSize, uDrift, uMore;
  vec3 placed(vec3 spread, vec3 sway) {
    return (fract(position + uDrift + uMore * spread + sway / uSize) - vec3(0.5, 0.0, 0.5)) * uSize + uCentre;
  }`;
