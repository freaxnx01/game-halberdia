import { PIECES } from './sculptor';
import { describe, expect, test } from 'vitest';
import * as THREE from 'three';
import { bakeFigure } from './bakeFigure';
import { OWN_FIGURES } from './figures';
import { GEAR_JOINT, HILT, humanPose } from './motions';
import { HUMAN, poseMatrices, type BoneSpec } from './skeleton';

describe('skeleton', () => {
  const elbow = new THREE.Vector3(0.23, 1.14, 0);
  test('positive swing brings a hanging arm forward', () => {
    expect(elbow.clone().applyMatrix4(poseMatrices(HUMAN, { turn: { armL: [90, 0, 0] } }).get('armL')!).z).toBeGreaterThan(0.2);
  });
  test('positive tilt lifts the left arm sideways', () => {
    expect(elbow.clone().applyMatrix4(poseMatrices(HUMAN, { turn: { armL: [0, 0, 90] } }).get('armL')!).x).toBeGreaterThan(0.4);
  });
  test('children follow their parents', () => {
    const hand = new THREE.Vector3(0.23, 0.88, 0).applyMatrix4(poseMatrices(HUMAN, { turn: { hips: [0, 180, 0] } }).get('handL')!);
    expect(hand.x).toBeCloseTo(-0.23);
  });
});

test('a great sword is held with both hands, whatever he does with it', () => {
  const bones: BoneSpec[] = [...HUMAN, ['gear', 'chest', GEAR_JOINT]];
  for (const motion of ['idle', 'walk', 'attack'] as const) {
    for (let t = 0; t <= 1; t += 0.05) {
      const pose = poseMatrices(bones, humanPose('greatsword', motion, t));
      for (const [hand, x, along] of [['handR', -0.23, HILT.right], ['handL', 0.23, HILT.left]] as const) {
        const palm = new THREE.Vector3(x, 0.84, 0.01).applyMatrix4(pose.get(hand)!);
        const grip = new THREE.Vector3(HILT.at[0], HILT.at[1], along).applyMatrix4(pose.get('gear')!);
        expect(palm.distanceTo(grip), `${motion} ${t.toFixed(2)} ${hand}`).toBeLessThan(0.05);
      }
    }
  }
});

test('the women of every people, with the same movements as the men, so that both share one clock', () => {
  const men = Object.keys(OWN_FIGURES).filter((name) => name.startsWith('citizen_'));
  for (const man of men) {
    const woman = man.replace('citizen', 'woman');
    expect(bakeFigure(woman).clips, woman).toEqual(bakeFigure(man).clips);
  }
  expect(men.length).toBe(13);
});

test('who cuts up an animal or picks berries kneels: lower than standing, and only citizens do', () => {
  const { parts, clips } = bakeFigure('citizen_england');
  const top = (frame: number) => {
    const size = parts[0]!.uv.length / 2;
    let most = 0;
    for (let i = 0; i < size; i++) if (!parts[0]!.piece![i]) most = Math.max(most, parts[0]!.positions[(frame * size + i) * 4 + 1]!);
    return most;
  };
  for (const clip of [clips.kneel!, clips.gather!]) for (let f = clip.start; f <= clip.end; f++) expect(top(f)).toBeLessThan(top(clips.idle!.start) * 0.78);
  expect(bakeFigure('archer_england').clips.kneel).toBeUndefined();
  expect(bakeFigure('archer_england').clips.gather).toBeUndefined();
});

describe.each(Object.keys(OWN_FIGURES))('%s', (name) => {
  const { parts, clips } = bakeFigure(name);
  const { mounted, fighting, machine, crew } = OWN_FIGURES[name]!;
  const frameBox = (frame: number) => {
    const box = new THREE.Box3();
    for (const { positions, uv, piece } of parts) {
      const size = uv.length / 2;
      // of the tools the axe is enough, and loads are gone when he falls
      for (let i = 0; i < size; i++) if ((piece?.[i] ?? 0) < 2 || piece![i]! >= PIECES.indexOf('horse')) box.expandByPoint(new THREE.Vector3().fromArray(positions, (frame * size + i) * 4));
    }
    return box;
  };

  test('all numbers are finite and every triangle points to a vertex', () => {
    for (const part of parts) {
      const size = part.uv.length / 2;
      expect(part.positions.every(Number.isFinite)).toBe(true);
      expect(part.colour.length).toBe(size * 3);
      for (const lod of part.lods) expect(Math.max(...lod)).toBeLessThan(size);
      expect(part.lods[3]!.length).toBeLessThan(part.lods[0]!.length);
    }
  });

  test('stands on the ground in every frame', () => {
    for (let frame = 0; frame <= clips.death!.end; frame++) expect(frameBox(frame).min.y).toBeCloseTo(0.006, 2);
  });

  test('ends up lying down', () => {
    expect(frameBox(clips.idle!.start).max.y).toBeGreaterThan(mounted ? 2.2 : crew === 'maxim' ? 1.4 : 1.7);
    // the barrels of these guns go on pointing at the sky
    expect(frameBox(clips.death!.end).max.y).toBeLessThan(/^(skygun|howitzer)/.test(name) ? 2.4 : ['balloon', 'plane', 'airship'].includes(machine ?? '') ? 5 : mounted ? 1.3 : machine === 'cog' || machine === 'warship' || machine === 'galley' ? 4 : machine ? 2 : fighting === 'cannon' ? 1.3 : 0.9); // the gun stays, engines fall on their side
  });

  test('loops without a jump', () => {
    for (const clip of [clips.idle!, clips.walk!]) {
      for (const { positions, uv } of parts) {
        const size = uv.length / 2;
        const move = (f: number, g: number) => {
          let most = 0;
          for (let i = 0; i < size; i++) {
            const [p, q] = [f, g].map((k) => new THREE.Vector3().fromArray(positions, (k * size + i) * 4));
            most = Math.max(most, p!.distanceTo(q!));
          }
          return most;
        };
        const usual = Math.max(...Array.from({ length: clip.end - clip.start }, (_, k) => move(clip.start + k, clip.start + k + 1)));
        expect(move(clip.end, clip.start)).toBeLessThanOrEqual(usual * 1.1);
      }
    }
  });
});

test('a burst gun is the same gun with a shorter barrel that is wide open at the end', () => {
  for (const name of ['cannon_england', 'cannon_france', 'fieldgun_swiss', 'horsegun_france']) {
    if (!OWN_FIGURES[name]) continue;
    const front = (wanted: string) => {
      const { parts } = bakeFigure(wanted);
      const positions = parts[0]!.positions.subarray(0, parts[0]!.uv.length * 2); // the first frame
      let [z, wide] = [-Infinity, 0];
      for (let i = 0; i < positions.length; i += 4) if (positions[i + 1]! > 0.6) z = Math.max(z, positions[i + 2]!);
      for (let i = 0; i < positions.length; i += 4) if (positions[i + 2]! > z - 0.15 && positions[i + 1]! > 0.6) wide = Math.max(wide, positions[i + 1]!);
      return { z, wide };
    };
    expect(front(`burst_${name}`).z).toBeLessThan(front(name).z);
    expect(front(`burst_${name}`).wide).toBeGreaterThan(front(name).wide);
  }
});
