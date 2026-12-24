// Bíceps con peso libre.
import { type Pose, REST, onTrunk, reach } from '../figure-3d/rig';
import { mix, mix3 } from '../figure-3d/space';
import type { Machine3D, Vec3 } from '../machine-3d/types';
import { dumbbell } from './gear';

const standing = {
  hips: [0, 0.895, 0],
  lean: 0,
  leg: { ankle: [0, 0.085, 0.13], knee: [-1, 0, 0.2], toes: [-1, 0, 0.25] },
} satisfies Omit<Pose, 'arm'>;

const BACK: Vec3 = [1, 0, 0];
const shoulder = onTrunk(standing, REST.hombro);

export const dumbbellCurl: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => ({
      ...standing,
      arm: {
        // El codo se queda al lado del cuerpo; las palmas pasan de mirarse a mirar arriba.
        grip: reach(shoulder, mix3([0.04, -1, 0.2], [-0.1, -1, 0.16], k), mix(0.12, 2.3, k), BACK),
        elbow: BACK,
        thumb: mix3([-1, 0, 0.1], [0, 0, 1], Math.min(1, k * 2)),
      },
    }),
    held: [
      { pieces: dumbbell, by: 'left' },
      { pieces: dumbbell, by: 'right' },
    ],
    cues: { codos: 'codos-quietos', espalda: 'sin-balanceo', manos: 'palmas-arriba' },
  },
  parts: ['mancuernas'],
  center: [0, 0.93, 0],
  radius: 1.04,
};
