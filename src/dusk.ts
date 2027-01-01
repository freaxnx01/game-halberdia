/** Lamps behind the windows are not lit all at once, but house by house. */

/** How late it is for the lamps, 0 to 1; the shaders of the windows read it. */
export const LAMPS = { value: 1 };
export const lampHour = (dark: number): number => Math.min(1, Math.max(0, (dark - 10) / 50));

const [ACROSS, ALONG, LAST, TAKES] = [0.371, 0.733, 0.86, 0.14];
/** How bright the lamps of the house at this place are, 0 to 1. */
export function litAt(x: number, z: number, hour = LAMPS.value): number {
  const turn = x * ACROSS + z * ALONG;
  const t = Math.min(1, Math.max(0, (hour - (turn - Math.floor(turn)) * LAST) / TAKES));
  return t * t * (3 - 2 * t);
}
/** The same in a shader, for the place of the whole thing. */
export const LIT = {
  vertex: `
        vec4 lampPlace = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          lampPlace = instanceMatrix * lampPlace;
        #endif
        lampPlace = modelMatrix * lampPlace;
        vLit = smoothstep(0.0, ${TAKES}, uLamps - fract(lampPlace.x * ${ACROSS} + lampPlace.z * ${ALONG}) * ${LAST});`,
  /** Where this window is; what looks up is the mouth of a chimney. */
  pane: `
        vec4 paneAt = vec4(transformed, 1.0);
        vec3 paneUp = objectNormal;
        #ifdef USE_INSTANCING
          paneAt = instanceMatrix * paneAt;
          paneUp = mat3(instanceMatrix) * paneUp;
        #endif
        vPane = vec3((modelMatrix * paneAt).xyz);
        if (normalize(mat3(modelMatrix) * paneUp).y > 0.7) vPane.y = -100.0;`,
  /** Behind one there is a fire, behind the next a single candle. */
  candles: `
        if (vPane.y < -50.0) totalEmissiveRadiance *= vec3(0.1, 0.03, 0.01);
        else {
          float burns = 0.5 + 0.5 * sin(vPane.x * 2.3 + sin(vPane.z * 1.9) * 1.7) * sin(vPane.z * 2.7 + vPane.y * 1.3 + sin(vPane.x * 1.4) * 1.9);
          totalEmissiveRadiance *= mix(vec3(0.34, 0.2, 0.1), vec3(0.92, 0.86, 0.78), burns * burns);
        }`,
};
