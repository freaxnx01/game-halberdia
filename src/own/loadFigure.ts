import * as THREE from 'three';
import { loadTexture, textured } from '../assets';
import type { UnitFrames } from '../unitFrames';
import { bakeFigure } from './bakeFigure';

export async function loadOwnFigure(name: string): Promise<UnitFrames> {
  const map = await loadTexture(textured() ? 'figure.png' : '#f0f0f0');
  const { parts, clips } = bakeFigure(name);
  return {
    clips, base: new THREE.Matrix4(),
    parts: parts.map((part) => {
      const material = new THREE.MeshLambertMaterial({ map, vertexColors: true });
      if (part.team) material.userData.playerColour = 'tint';
      if (part.flag) material.userData.playerColour = 'ensign';
      return {
        positions: part.positions, normals: part.normals, material,
        uv: new THREE.BufferAttribute(part.uv, 2), colour: new THREE.BufferAttribute(part.colour, 3),
        ...(part.piece ? { piece: new THREE.BufferAttribute(part.piece, 1) } : {}),
        lods: part.lods.map((lod) => new THREE.BufferAttribute(lod, 1)),
      };
    }),
  };
}
