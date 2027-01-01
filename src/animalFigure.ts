import * as THREE from 'three';
import { beastFigure } from './animals';
import { eagleFigure } from './eagles';
import { LongLegs } from './longlegs';
import { petFigure } from './pets';
import { KINDS, type PetKind } from './petLife';
import { seaFigure } from './seaLife';
import { fishFigure } from './shoals';

/** Any animal of the reference book that stands still for its picture, whatever map is being played. The horse is missing: it belongs to its rider. */
export function animalFigure(kind: string): THREE.Object3D {
  if (kind === 'giraffe' || kind === 'camel') {
    const { mesh } = new LongLegs(kind, 3);
    return mesh;
  }
  if (kind === 'eagle') return eagleFigure();
  if (kind === 'fish') return fishFigure();
  return seaFigure(kind) ?? ((KINDS as readonly string[]).includes(kind) ? petFigure(kind as PetKind) : beastFigure(kind, true));
}
