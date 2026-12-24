// Pierna con peso libre.
import { type Pose, onTrunk } from '../figure-3d/rig';
import { mix } from '../figure-3d/space';
import type { Machine3D, Vec3 } from '../machine-3d/types';
import { barbell } from './gear';

/** Dónde va la barra en la espalda de pie: sobre los trapecios, no sobre el cuello. */
const ON_BACK: Vec3 = [0.128, 1.462, 0];
/** La barra baja derecha sobre la mitad del pie. */
const MIDFOOT = -0.05;

function squat(k: number): Pose {
  const lean = mix(0.09, 0.78, k);
  const trunk = { lean, bend: -0.08 * k };
  const y = mix(0.885, 0.4, k);
  const [barX] = onTrunk({ ...trunk, hips: [0, y, 0] }, ON_BACK);
  const hips: Vec3 = [MIDFOOT - barX, y, 0];
  const bar = onTrunk({ ...trunk, hips }, ON_BACK);
  return {
    ...trunk,
    hips,
    nod: -0.4 * k,
    arm: { grip: [bar[0], bar[1], 0.36], elbow: [0.5, -1, 0.1], thumb: [0, 0, -1] },
    leg: { ankle: [0, 0.085, 0.19], knee: [-1, 0, 0.5], toes: [-1, 0, 0.45] },
  };
}

export const barbellSquat: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: squat,
    held: [{ pieces: barbell, by: 'both' }],
    cues: { rodillas: 'rodillas-punta', espalda: 'espalda-derecha', pies: 'talones' },
  },
  parts: ['barraLibre', 'discos'],
  tips: { barraLibre: 'barra-trapecios' },
  center: [0, 0.92, 0],
  radius: 1.2,
};
