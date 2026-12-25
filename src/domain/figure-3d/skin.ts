// La piel de la persona: el mismo cuerpo de Progreso, con las manos cerradas y cada punto amarrado a su articulación.
import type { Muscle } from '../anatomy';
import { HAND, LIMBS, PATCHES } from '../body-3d/figure';
import { type Mesh, type Patch, type Segment, patchMesh, segmentMesh } from '../body-3d/mesh';
import { HAIR, moved, womanLimbs } from '../body-3d/woman';
import type { Sex } from '../profile';
import { type Joint, NARROWER, jointIndex } from './rig';

/** Parte del cuerpo que se puede señalar en un ejercicio. */
export const ZONES = ['cabeza', 'manos', 'codos', 'hombros', 'espalda', 'pelvis', 'rodillas', 'pies'] as const;
export type Zone = (typeof ZONES)[number];

export type Skin = {
  /** Tres números por punto, con la persona de pie mirando hacia -x. */
  points: number[];
  /** Por punto: su articulación, cuánto la sigue, su sombra (0 en el surco), su músculo y su zona. */
  joints: number[];
  weights: number[];
  shades: number[];
  muscles: (Muscle | 'base' | 'piel' | 'pelo')[];
  zones: (Zone | null)[];
};

const fist: Segment = {
  sides: 12,
  mirrored: true,
  plain: true,
  rings: [
    { y: 0.905, x: 0.32, z: 0.012, wide: 0.021, front: 0.026, back: 0.025 },
    { y: 0.875, x: 0.326, z: 0.014, wide: 0.03, front: 0.038, back: 0.036 },
    { y: 0.845, x: 0.331, z: 0.015, wide: 0.036, front: 0.044, back: 0.043 },
    { y: 0.815, x: 0.333, z: 0.015, wide: 0.034, front: 0.043, back: 0.042 },
    { y: 0.795, x: 0.333, z: 0.015, wide: 0.022, front: 0.032, back: 0.031 },
  ],
};
const closedThumb: Segment = {
  sides: 7,
  mirrored: true,
  plain: true,
  rings: [
    { y: 0.885, x: 0.31, z: 0.036, wide: 0.012, front: 0.014, back: 0.014 },
    { y: 0.85, x: 0.297, z: 0.048, wide: 0.014, front: 0.013, back: 0.014 },
    { y: 0.82, x: 0.296, z: 0.044, wide: 0.012, front: 0.011, back: 0.012 },
    { y: 0.806, x: 0.3, z: 0.04, wide: 0.005, front: 0.005, back: 0.005 },
  ],
};

type Limb = keyof typeof LIMBS | 'hand';
type Form = {
  limbs: typeof LIMBS;
  patches: Patch[];
  hands: Record<'fist' | 'open', Segment[]>;
  hair?: typeof HAIR;
};

/** La mano más pequeña, alrededor del centro de lo que agarra. */
const GRIP = [0.333, 0.836] as const;
const smaller = (s: Segment) => moved(s, 0.9, GRIP, [GRIP[0] - NARROWER, GRIP[1]]);
const FORMS: Record<Sex, () => Form> = {
  hombre: () => ({ limbs: LIMBS, patches: PATCHES, hands: { fist: [fist, closedThumb], open: HAND } }),
  mujer: () => ({
    ...womanLimbs(NARROWER),
    hands: { fist: [fist, closedThumb].map(smaller), open: HAND.map(smaller) },
    hair: HAIR,
  }),
};

/** De 0 a 1 mientras `y` baja de `top` a `low`, sin quiebres. */
function falling(y: number, top: number, low: number): number {
  const k = Math.min(1, Math.max(0, (top - y) / (top - low)));
  return k * k * (3 - 2 * k);
}

/** A qué articulación sigue un punto de un tramo, según su altura y qué tan afuera está. */
function follow(on: Limb, y: number, out: number): [Joint, number] {
  // El borde del pecho y de la espalda acompaña un poco al brazo; la parte de arriba del hombro no lo sigue del todo.
  if (on === 'torso' && y > 1.3 && y < 1.5 && out > 0.1)
    return ['hombro', 0.35 * (1 - falling(out, 0.19, 0.1)) * (1 - falling(y, 1.36, 1.3)) * falling(y, 1.5, 1.47)];
  if (on === 'torso') return y > 1.4 ? ['cuello', 1 - falling(y, 1.6, 1.53)] : ['cintura', 1 - falling(y, 1.18, 0.98)];
  if (on === 'head') return ['cuello', 1];
  if (on === 'foot') return ['tobillo', 1];
  if (on === 'hand') return ['muneca', 1];
  if (on === 'arm') {
    if (y > 1.25) return ['hombro', 0.45 + 0.55 * falling(y, 1.49, 1.35)];
    return y > 1.03 ? ['codo', falling(y, 1.165, 1.065)] : ['muneca', falling(y, 1.03, 0.9)];
  }
  if (y > 0.7) return ['cadera', 1];
  return y > 0.25 ? ['rodilla', falling(y, 0.535, 0.405)] : ['tobillo', falling(y, 0.14, 0.07)];
}

/** `x` hacia la izquierda de la persona y `z` hacia el frente, como se dibuja el cuerpo. */
function zoneAt(on: Limb, y: number, z: number): Zone | null {
  if (on === 'hand') return 'manos';
  if (on === 'head') return 'cabeza';
  if (on === 'foot') return 'pies';
  if (on === 'arm') return Math.abs(y - 1.115) < 0.06 ? 'codos' : y > 1.33 ? 'hombros' : null;
  if (on === 'leg') return Math.abs(y - 0.47) < 0.065 ? 'rodillas' : null;
  if (on !== 'torso') return null;
  if (y < 1.03 && y > 0.78) return 'pelvis';
  return z < -0.03 && y < 1.5 ? 'espalda' : null;
}

const skins = new Map<string, Skin>();

/** La de cada cuerpo, con las manos cerradas o abiertas. Se calcula una sola vez, la primera que se muestra. */
export function personSkin(hands: 'fist' | 'open' = 'fist', sex: Sex = 'hombre'): Skin {
  const known = skins.get(sex + hands);
  if (known) return known;
  const { limbs, patches, hair, hands: made } = FORMS[sex]();
  const out: Skin = { points: [], joints: [], weights: [], shades: [], muscles: [], zones: [] };
  const wear = (on: Limb, mesh: Mesh, muscle: Skin['muscles'][number]) => {
    mesh.shades.forEach((shade, i) => {
      const [x, y, z] = mesh.triangles.slice(i * 3, i * 3 + 3);
      const [joint, weight] = follow(on, y, Math.abs(x));
      // Del cuerpo de Progreso (mira hacia +z) a la persona que mira hacia -x.
      out.points.push(-z, y, x);
      out.joints.push(jointIndex(joint, x < 0 && joint !== 'cintura' && joint !== 'cuello'));
      out.weights.push(weight);
      out.shades.push(shade);
      out.muscles.push(muscle);
      out.zones.push(zoneAt(on, y, z));
    });
  };
  for (const name of ['torso', 'arm', 'leg'] as const) wear(name, segmentMesh(limbs[name]), 'base');
  for (const name of ['head', 'foot'] as const) wear(name, segmentMesh(limbs[name]), 'piel');
  for (const s of made[hands]) wear('hand', segmentMesh(s), 'piel');
  const nameOf = (on: Segment) => (on === limbs.torso ? 'torso' : on === limbs.arm ? 'arm' : 'leg');
  for (const p of patches) wear(nameOf(p.on), patchMesh(p), p.muscle ?? 'piel');
  for (const p of hair?.patches ?? []) wear('head', patchMesh(p), 'pelo');
  for (const s of hair?.segments ?? []) wear('head', segmentMesh(s), 'pelo');
  skins.set(sex + hands, out);
  return out;
}
