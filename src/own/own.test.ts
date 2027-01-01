import { archLine } from './arches';
import { bakeFigure } from './bakeFigure';
import { FIGURES } from './cities';
import { OWN_FIGURES } from './figures';
import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { Builder } from './builder';
import { OWN_MODELS } from './models';
import { HUBS, MILL_MODELS, MILL_PARTS, MILLS } from './mills';
import { MARKET_MODELS, MARKETS } from './markets';
import { FACTORIES, FACTORY_MODELS } from './factories';
import { STATION_MODELS, STATIONS } from './stations';
import { AIRFIELD_MODELS, AIRFIELDS } from './airfields';
import { GILDED_MODELS } from './gilded';
import { FORT_MODELS, FORTS } from './forts';
import { KEEP_MODELS, KEEPS } from './keeps';
import { BREWERIES, BREWERY_MODELS } from './breweries';
import { SMITHIES, SMITHY_MODELS } from './smithies';
import { SCHOOL_MODELS, SCHOOLS } from './schools';
import { LIGHTHOUSE_MODELS, LIGHTHOUSES, LIGHTS } from './lighthouses';
import { WONDER_MODELS } from './wonders';

const MODELS = { ...OWN_MODELS, ...WONDER_MODELS, ...MILL_MODELS, ...MARKET_MODELS, ...LIGHTHOUSE_MODELS, ...SCHOOL_MODELS, ...FORT_MODELS, ...KEEP_MODELS, ...FACTORY_MODELS, ...STATION_MODELS, ...AIRFIELD_MODELS, ...GILDED_MODELS, ...BREWERY_MODELS, ...SMITHY_MODELS };

function bounds(name: string): THREE.Box3 {
  const builder = new Builder(1);
  MODELS[name]!(builder);
  return new THREE.Box3().setFromObject(builder.build(() => new THREE.MeshBasicMaterial()));
}

describe('builder', () => {
  test.each(['box', 'beam'])('every face of a %s looks outwards and matches its winding', (kind) => {
    const builder = new Builder(1);
    if (kind === 'box') builder.box('stone', 0, -0.5, 0, 1, 1, 1);
    else builder.beam('stone', [-0.4, -0.3, -0.2], [0.4, 0.3, 0.2], 0.1);
    const { position, normal } = builder.buffers.get('stone')!;
    for (let i = 0; i < position.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((k) => new THREE.Vector3().fromArray(position, i + k)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
      const n = new THREE.Vector3().fromArray(normal, i);
      expect(a.clone().add(b).add(c).dot(n)).toBeGreaterThan(0);
      expect(b.clone().sub(a).cross(c.clone().sub(a)).normalize().dot(n)).toBeCloseTo(1);
    }
  });
});

describe('own models', () => {
  test.each(Object.keys(MODELS))('%s is finite, stands on the ground and faces match their normals', (name) => {
    const builder = new Builder(1);
    MODELS[name]!(builder);
    for (const [surface, { position, normal, uv, colour }] of builder.buffers) {
      for (const list of [position, normal, uv, colour]) expect(list.every(Number.isFinite)).toBe(true);
      expect(uv.length / 2).toBe(position.length / 3);
      if (surface === 'leaves') continue; // leaf cards are lit like a ball on purpose
      for (let i = 0; i < position.length; i += 9) {
        const [a, b, c] = [0, 3, 6].map((k) => new THREE.Vector3().fromArray(position, i + k)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
        const face = b.clone().sub(a).cross(c.clone().sub(a));
        if (face.length() < 1e-8) continue;
        expect(face.normalize().dot(new THREE.Vector3().fromArray(normal, i))).toBeGreaterThan(0.3);
      }
    }
    const box = bounds(name);
    expect(box.min.y).toBeGreaterThan(['dock', 'bridge', 'bridge_broken'].includes(name) ? -0.8 : -0.3); // its piles go down to the bed of the lake
    expect(box.min.y).toBeLessThan(0.08); // wheels stand on rails
  });

  test('wall pieces close without gaps', () => {
    const straight = bounds('wall_straight');
    expect(straight.max.z).toBeGreaterThanOrEqual(0.5);
    expect(straight.max.z).toBeLessThan(0.51);
    const gate = bounds('wall_gate');
    expect(gate.min.z).toBeCloseTo(-1, 1);
    expect(gate.max.z).toBeCloseTo(1, 1);
  });
});

test('every side has its mills, and what turns is round about its middle', () => {
  for (const { wind, water, modern = wind } of Object.values(MILLS)) for (const name of [wind, water, modern]) expect(MODELS[name]).toBeDefined();
  for (const name of [...Object.values(FORTS), ...Object.values(KEEPS), ...Object.values(FACTORIES), ...Object.values(STATIONS), ...Object.values(AIRFIELDS), ...Object.values(SMITHIES)]) expect(MODELS[name]).toBeDefined();
  for (const names of Object.values(SCHOOLS)) for (const name of names) expect(MODELS[name!]).toBeDefined();
  for (const names of Object.values(LIGHTHOUSES)) for (const name of names) expect([MODELS[name!], LIGHTS[name!]]).not.toContain(undefined);
  for (const names of Object.values(BREWERIES)) for (const name of names) expect(MODELS[name!]).toBeDefined();
  for (const names of Object.values(MARKETS)) for (const name of names) expect(MODELS[name!]).toBeDefined();
  for (const { part } of Object.values(HUBS)) {
    const b = new Builder(1);
    MILL_PARTS[part]!(b);
    const { min, max } = new THREE.Box3().setFromObject(b.build(() => new THREE.MeshBasicMaterial()));
    expect(min.x + max.x).toBeCloseTo(0, 0);
    expect(min.y + max.y).toBeCloseTo(0, 0);
    for (const { position, normal } of b.buffers.values()) for (let i = 0; i < position.length; i += 9) {
      const [p, q, r] = [0, 3, 6].map((k) => new THREE.Vector3().fromArray(position, i + k)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
      const face = q.clone().sub(p).cross(r.clone().sub(p));
      if (face.length() > 1e-8) expect(face.normalize().dot(new THREE.Vector3().fromArray(normal, i))).toBeGreaterThan(0.3);
    }
  }
});

test('an arch that is higher than half its width is pointed, and both kinds close at the top', () => {
  for (const [spring, pointed] of [[0.2, true], [0.5, false]] as const) {
    const line = archLine({ half: 0.36, spring, crown: 0.74 });
    expect(line[0]![0]).toBeCloseTo(0.36);
    expect(line.at(-1)![0]).toBeCloseTo(0);
    expect(line.at(-1)![1]).toBeCloseTo(0.74);
    const [[x0, y0], [x1, y1]] = line.slice(-2) as [[number, number], [number, number]];
    expect((y1 - y0) / (x0 - x1) > 0.4).toBe(pointed);
  }
});

test('figures of fountains and statues stand still, and look like the soldiers when they rest', () => {
  for (const { figure } of Object.values(FIGURES)) expect(OWN_FIGURES[figure]).toBeDefined();
  const [still, all] = [bakeFigure('guard_swiss', true), bakeFigure('guard_swiss')];
  expect(still.parts[0]!.positions).toEqual(all.parts[0]!.positions.slice(0, still.parts[0]!.positions.length));
});

test('only those who can stand in a shield wall or a hedge of pikes know how to', () => {
  const braces = (name: string) => 'brace' in bakeFigure(name).clips;
  expect(['infantry_vikings', 'shieldmaid_vikings', 'pikeman_saxons', 'pikeman_swiss', 'line_france'].map(braces)).toEqual([true, true, true, true, true]);
  expect(['archer_vikings', 'berserker_vikings', 'cavalry_france', 'citizen_swiss'].map(braces)).toEqual([false, false, false, false]);
});
