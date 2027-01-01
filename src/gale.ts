import * as THREE from 'three';
import { Falling, PLACE } from './falling';

const STREAKS = 1700;
/** Blows from left to right over the screen, and a little towards the viewer. */
const WIND = new THREE.Vector2(0.84, -0.54);
const LOOKS = {
  snow: { veil: 0xe6ecf5, thick: 0.5, streak: 0xffffff, seen: 0.5, fall: -1.8, speed: 13, long: 0.028 },
  sand: { veil: 0xd9bd8c, thick: 0.6, streak: 0xf7e3ba, seen: 0.36, fall: -0.7, speed: 17, long: 0.045 },
};

/** A snowstorm or a sandstorm: grains that fly past almost level, and swathes that hide the land for moments. */
export class Gale {
  private readonly falling: Falling;
  private readonly streaks: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly veil: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(scene: THREE.Scene, kind: 'snow' | 'sand') {
    const look = LOOKS[kind];
    const seeds = new Float32Array(STREAKS * 6);
    const ends = new Float32Array(STREAKS * 2);
    for (let i = 0; i < STREAKS; i++) {
      for (let k = 0; k < 3; k++) seeds[i * 6 + k] = seeds[i * 6 + 3 + k] = Math.random();
      ends[i * 2 + 1] = 1;
    }
    const uniforms = () => ({ uTime: { value: 0 }, uHard: { value: 0 } });
    const wind = new THREE.Vector3(WIND.x * look.speed, look.fall, WIND.y * look.speed);
    this.falling = new Falling(wind.clone().multiplyScalar(0.75), wind.clone().multiplyScalar(0.5));
    this.streaks = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3)).setAttribute('aEnd', new THREE.BufferAttribute(ends, 1)), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...uniforms(), ...this.falling.uniforms, uColour: { value: new THREE.Color(look.streak) }, uWind: { value: wind } },
      vertexShader: `
        attribute float aEnd; uniform float uTime, uHard; uniform vec3 uWind; varying float vSeen;
        ${PLACE}
        void main() {
          vec3 speed = uWind * (0.75 + 0.5 * position.x);
          vec3 at = placed(vec3(position.x), vec3(0.0, sin(uTime * 2.1 + position.z * 50.0) * 0.3, 0.0));
          at -= normalize(speed) * aEnd * uSize.x * ${look.long.toFixed(3)} * (0.4 + position.y);
          vSeen = step(position.z, uHard) * (0.35 + 0.65 * position.x) * (1.0 - aEnd) * ${look.seen.toFixed(2)};
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        }`,
      fragmentShader: 'uniform vec3 uColour; varying float vSeen; void main() { gl_FragColor = vec4(uColour, vSeen); }',
    }));
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { ...uniforms(), uColour: { value: new THREE.Color(look.veil) }, uLight: { value: 1 } },
      vertexShader: 'varying vec2 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xz; gl_Position = projectionMatrix * viewMatrix * at; }',
      fragmentShader: `
        uniform float uTime, uHard, uLight; uniform vec3 uColour; varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          vec2 wind = vec2(${WIND.x}, ${WIND.y});
          // long swathes along the wind, small ones faster than the big ones
          vec2 at = vec2(dot(vAt, wind), dot(vAt, vec2(-wind.y, wind.x)));
          at.y += sin(at.x * 0.18 + uTime * 0.4) * 0.8;
          float swathes = noise(at * vec2(0.09, 0.26) - vec2(uTime * 0.55, 0.0)) * 0.5
            + noise(at * vec2(0.2, 0.7) - vec2(uTime * 1.7, 0.0)) * 0.32 + noise(at * vec2(0.5, 2.1) - vec2(uTime * 5.0, 0.0)) * 0.18;
          gl_FragColor = vec4(uColour * uLight, uHard * ${look.thick.toFixed(2)} * (0.3 + 1.1 * smoothstep(0.25, 0.8, swathes)));
        }`,
    }));
    for (const [i, thing] of [this.veil, this.streaks].entries()) {
      thing.frustumCulled = false;
      thing.renderOrder = 7 + i;
      thing.visible = false;
      scene.add(thing);
    }
  }

  /** `hard` from 0 to 1; `light`: 1 by day, less at night, so that the swathes do not glow. */
  update(hard: number, target: THREE.Vector3, viewHeight: number, dt: number, light: number): void {
    this.streaks.visible = this.veil.visible = hard > 0;
    if (!hard) return;
    this.falling.update(target, viewHeight, dt);
    for (const { material } of [this.streaks, this.veil]) {
      material.uniforms.uTime!.value += dt;
      material.uniforms.uHard!.value = hard;
    }
    this.veil.material.uniforms.uLight!.value = light;
    this.veil.position.set(target.x, 0, target.z);
    this.veil.scale.setScalar(viewHeight * 6);
  }
}
