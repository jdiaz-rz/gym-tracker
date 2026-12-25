// Las mallas de los dos cuerpos, listas para dibujar. Se calculan una sola vez, cuando se muestran.
import type { Muscle } from '../anatomy';
import type { Sex } from '../profile';
import { PATCHES, SEGMENTS } from './figure';
import { type Mesh, type Patch, type Segment, joined, patchMesh, segmentMesh } from './mesh';
import { HAIR, WOMAN } from './woman';

/** Una parte del cuerpo: un músculo, lo que no se entrena por separado (`rest`), el fondo entre músculos o el pelo. */
export type BodyPart = Mesh & { muscle: Muscle | null; kind: 'muscle' | 'rest' | 'base' | 'hair' };

/** Punto al que mira la cámara y medidas que deben caber. */
export const BODY_VIEW = { center: [0, 0.91, 0], halfHeight: 0.95, halfWidth: 0.4 } as const;

function build({ segments, patches }: { segments: Segment[]; patches: Patch[] }): BodyPart[] {
  const byMuscle = new Map<Muscle | null, Mesh[]>([[null, segments.filter((x) => x.plain).map(segmentMesh)]]);
  for (const patch of patches) byMuscle.set(patch.muscle, [...(byMuscle.get(patch.muscle) ?? []), patchMesh(patch)]);
  return [
    { muscle: null, kind: 'base', ...joined(segments.filter((x) => !x.plain).map(segmentMesh)) },
    ...[...byMuscle].map(([muscle, meshes]): BodyPart => ({
      muscle,
      kind: muscle ? 'muscle' : 'rest',
      ...joined(meshes),
    })),
  ];
}

const made: Partial<Record<Sex, BodyPart[]>> = {};

export function bodyParts(sex: Sex): BodyPart[] {
  return (made[sex] ??=
    sex === 'mujer'
      ? [
          ...build(WOMAN),
          {
            muscle: null,
            kind: 'hair',
            ...joined([...HAIR.patches.map(patchMesh), ...HAIR.segments.map(segmentMesh)]),
          },
        ]
      : build({ segments: SEGMENTS, patches: PATCHES }));
}
