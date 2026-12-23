// Las mallas del cuerpo, listas para dibujar. Se calculan una sola vez, cuando se muestra.
import type { Muscle } from '../anatomy';
import { PATCHES, SEGMENTS } from './figure';
import { type Mesh, joined, patchMesh, segmentMesh } from './mesh';

/** Una parte del cuerpo; `muscle` null es lo que no se entrena por separado, y `base`, el fondo entre músculos. */
export type BodyPart = Mesh & {
  muscle: Muscle | null;
  base: boolean;
  /** Si está, las caras comparten puntos (tres por cara) y la superficie se ve lisa, no por facetas. */
  corners?: number[];
};

/** Punto al que mira la cámara y medidas que deben caber. */
export const BODY_VIEW = { center: [0, 0.91, 0], halfHeight: 0.95, halfWidth: 0.4 } as const;

let parts: BodyPart[] | undefined;

export function bodyParts(): BodyPart[] {
  if (parts) return parts;
  const byMuscle = new Map<Muscle | null, Mesh[]>([[null, SEGMENTS.filter((x) => x.plain).map(segmentMesh)]]);
  for (const patch of PATCHES) byMuscle.set(patch.muscle, [...(byMuscle.get(patch.muscle) ?? []), patchMesh(patch)]);
  parts = [
    { muscle: null, base: true, ...joined(SEGMENTS.filter((x) => !x.plain).map(segmentMesh)) },
    ...[...byMuscle].map(([muscle, meshes]) => ({ muscle, base: false, ...joined(meshes) })),
  ];
  return parts;
}
