// Las mallas del cuerpo, listas para dibujar. Se calculan una sola vez, cuando se muestra.
import type { Muscle } from '../anatomy';
import { PATCHES, SEGMENTS } from './figure';
import { patchMesh, segmentMesh } from './mesh';

/** Triángulos (nueve números cada uno) de una parte; `muscle` null es lo que no se entrena por separado. */
export type BodyPart = { muscle: Muscle | null; base: boolean; triangles: number[] };

/** Punto al que mira la cámara y medidas que deben caber. */
export const BODY_VIEW = { center: [0, 0.91, 0], halfHeight: 0.95, halfWidth: 0.4 } as const;

let parts: BodyPart[] | undefined;

export function bodyParts(): BodyPart[] {
  if (parts) return parts;
  const byMuscle = new Map<Muscle | null, number[]>();
  for (const patch of PATCHES) byMuscle.set(patch.muscle, [...(byMuscle.get(patch.muscle) ?? []), ...patchMesh(patch)]);
  parts = [
    { muscle: null, base: true, triangles: SEGMENTS.flatMap(segmentMesh) },
    ...[...byMuscle].map(([muscle, triangles]) => ({ muscle, base: false, triangles })),
  ];
  return parts;
}
