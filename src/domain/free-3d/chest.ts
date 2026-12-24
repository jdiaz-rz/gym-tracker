// Pecho con peso libre.
import { type Pose, onTrunk, REST } from '../figure-3d/rig';
import { mix } from '../figure-3d/space';
import type { Machine3D } from '../machine-3d/types';
import { BENCH, barbell, flatBench, uprights } from './gear';

/** Acostado boca arriba en el banco, con los pies en el piso. */
const lying = {
  hips: [-0.25, BENCH + 0.135, 0],
  lean: -Math.PI / 2,
  leg: { ankle: [-0.66, 0.085, 0.2], knee: [-0.6, 1, 0.12], toes: [-1, 0, 0.2] },
} satisfies Omit<Pose, 'arm'>;

const shoulder = onTrunk(lying, REST.hombro);
const HANDS = 0.4;
/** La barra con los brazos estirados, encima de los hombros. */
const TOP = shoulder[1] + 0.565;
const CHEST = BENCH + 0.3;

export const benchPress: Machine3D = {
  fixed: [...flatBench(-0.42, 0.78), ...uprights(shoulder[0] + 0.2, TOP - 0.08)],
  moving: [],
  person: {
    pose: (k) => ({
      ...lying,
      arm: {
        grip: [shoulder[0] - mix(0.01, 0.13, k), mix(TOP, CHEST, k), HANDS],
        elbow: [-0.55, -1, 0.15],
        thumb: [0, 0, -1],
      },
    }),
    held: [{ pieces: barbell, by: 'both' }],
    cues: { codos: 'codos-45', espalda: 'omoplatos', pies: 'pies-firmes' },
  },
  parts: ['barraLibre', 'discos', 'bancoLibre', 'soportes'],
  tips: { barraLibre: 'barra-pecho' },
  center: [0.02, 0.68, 0],
  radius: 1.12,
};
