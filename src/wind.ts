import type * as THREE from 'three';

/** Seconds the wind has been blowing; the shaders of the flags read it. It stands still with the game. */
export const WIND = { value: 0 };

/** Still water in a ditch: murky patches and a few glints that wander slowly, the same across all pieces. */
export function ripples(material: THREE.MeshLambertMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = WIND;
    shader.vertexShader = 'varying vec2 vPool;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 pool = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        pool = instanceMatrix * pool;
      #endif
      vPool = (modelMatrix * pool).xz;`);
    shader.fragmentShader = `uniform float uWind;
      varying vec2 vPool;
      float poolHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float poolNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(poolHash(i), poolHash(i + vec2(1, 0)), f.x), mix(poolHash(i + vec2(0, 1)), poolHash(i + 1.0), f.x), f.y);
      }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float murk = poolNoise(vPool * 1.3 + uWind * 0.05);
        diffuseColor.rgb *= 0.72 + 0.55 * murk;
        float wave = poolNoise(vec2(vPool.x * 5.0 + vPool.y, vPool.y * 14.0 - vPool.x * 3.0) + uWind * vec2(0.35, 0.2));
        diffuseColor.rgb += vec3(0.1, 0.13, 0.13) * smoothstep(0.6, 1.0, wave) * (0.4 + murk);`);
  };
  material.customProgramCacheKey = () => 'ripples';
}

/** Lets a cloth wave: its texture begins at the pole, so what is far along the texture moves most. */
export function waves(material: THREE.MeshLambertMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = WIND;
    shader.vertexShader = 'uniform float uWind;\n' + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        // both layers of the cloth go the same way
        vec3 across = normal * (normal.x * 0.37 + normal.z < 0.0 ? -1.0 : 1.0);
        vec4 pole = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          pole = instanceMatrix * pole;
        #endif
        pole = modelMatrix * pole;
        float own = pole.x * 1.7 + pole.z * 2.3;
        float loose = uv.x;
        float gust = 0.7 + 0.3 * sin(uWind * 0.6 + own);
        float first = uWind * 3.1 - loose * 4.6 + own;
        float second = uWind * 4.9 - loose * 8.0 + own * 1.7;
        objectNormal += cross(vec3(0.0, 1.0, 0.0), across) * loose * gust * (cos(first) * 0.55 + cos(second) * 0.25);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed += across * loose * gust * (sin(first) * 0.036 + sin(second) * 0.012);
        transformed.y -= loose * loose * (1.0 - gust) * 0.05;`);
  };
  material.customProgramCacheKey = () => 'wind';
}
