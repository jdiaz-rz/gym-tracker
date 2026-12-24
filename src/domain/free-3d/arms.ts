// Bíceps con peso libre.
import { type Arm, reach } from '../figure-3d/rig';
import { add, mix, mix3 } from '../figure-3d/space';
import type { Held, Machine3D, Person, Piece, Vec3 } from '../machine-3d/types';
import { barbell, dumbbell, dumbbells, ezBar } from './gear';
import { BACK, OUT, neutral, onBench, shoulderOf, standing } from './poses';
import { inclineBench, preacherBench } from './stands';

const shoulder = shoulderOf(standing);
const STANDING = { fixed: [], moving: [], center: [0, 0.93, 0] as Vec3, radius: 1.04 };
const cues: Person['cues'] = { codos: 'codos-quietos', espalda: 'sin-balanceo' };

/** Las palmas pasan de mirarse a mirar arriba. */
const turning = (k: number): Vec3 => mix3([-1, 0, 0.1], OUT, Math.min(1, k * 2));

export const dumbbellCurl: Machine3D = {
  ...STANDING,
  person: {
    pose: (k) => ({
      ...standing,
      arm: {
        // El codo se queda al lado del cuerpo.
        grip: reach(shoulder, mix3([0.04, -1, 0.2], [-0.1, -1, 0.16], k), mix(0.12, 2.3, k), BACK),
        elbow: BACK,
        thumb: turning(k),
      },
    }),
    held: dumbbells,
    cues: { ...cues, manos: 'palmas-arriba' },
  },
  parts: ['mancuernas'],
};

export const hammerCurl: Machine3D = {
  ...STANDING,
  person: {
    pose: (k) => {
      const dir = mix3([0.04, -1, 0.24], [-0.08, -1, 0.2], k);
      const angle = mix(0.12, 2.2, k);
      return {
        ...standing,
        arm: { grip: reach(shoulder, dir, angle, BACK), elbow: BACK, thumb: neutral(dir, angle, BACK) },
      };
    },
    held: dumbbells,
    cues: { ...cues, manos: 'manos-martillo' },
  },
  parts: ['mancuernas'],
};

/** Las dos manos en una barra, a `side` del centro. */
const barCurl = (pieces: Piece[], side: number): Machine3D => ({
  ...STANDING,
  person: {
    pose: (k) => {
      const [x, y] = reach(shoulder, mix3([-0.04, -1, 0.12], [-0.12, -1, 0.12], k), mix(0.36, 2.2, k), BACK);
      return { ...standing, arm: { grip: [x, y, side], elbow: [1, 0, 0.1], thumb: OUT } };
    },
    held: [{ pieces, by: 'both' }],
    cues: { ...cues, manos: 'manos-hombros' },
  },
  parts: ['barraLibre', 'discos'],
});

export const barbellCurl: Machine3D = { ...barCurl(barbell, 0.24), radius: 1.12 };
export const ezCurl = barCurl(ezBar, 0.15);

const RECLINE = 0.95;
const reclined = onBench(0, RECLINE);

export const inclineCurl: Machine3D = {
  fixed: inclineBench(0, RECLINE),
  moving: [],
  person: {
    pose: (k) => ({
      ...reclined,
      arm: {
        grip: reach(shoulderOf(reclined), [0.03, -1, 0.22], mix(0.1, 2.2, k), BACK),
        elbow: BACK,
        thumb: turning(k),
      },
    }),
    held: dumbbells,
    cues: { codos: 'codos-colgados', espalda: 'espalda-banco', manos: 'palmas-arriba' },
  },
  parts: ['mancuernas', 'bancoLibre'],
  tips: { bancoLibre: 'banco-inclinado' },
  center: [0, 0.7, 0],
  radius: 0.95,
};

// Predicador: el brazo baja por el apoyo y solo se dobla el codo.
const SLOPE = 0.66;
const ALONG: Vec3 = [-Math.cos(SLOPE), -Math.sin(SLOPE), 0];
const UNDER: Vec3 = [Math.sin(SLOPE), -Math.cos(SLOPE), 0];
const sitting = {
  hips: [0.04, 0.59, 0] as Vec3,
  lean: 0.16,
  nod: 0.1,
  leg: { ankle: [-0.36, 0.085, 0.24] as Vec3, knee: [-0.6, 1, 0.12] as Vec3, toes: [-1, 0, 0.2] as Vec3 },
};
const seatShoulder = shoulderOf(sitting);
const padTop = add(add([seatShoulder[0], seatShoulder[1], 0], ALONG, 0.17), UNDER, 0.05);

/** El brazo sobre el apoyo, con el codo doblado `angle` radianes y la mano a `side` del centro. */
const onPad = (angle: number, side: number, right = 1): Arm => {
  const [x, y] = reach(seatShoulder, ALONG, angle, UNDER);
  return { grip: [x, y, side * right], elbow: UNDER, thumb: [0, 0, right] };
};

const preacher = (held: Held, side: number, single: boolean): Machine3D => ({
  fixed: preacherBench(padTop, SLOPE),
  moving: [],
  person: {
    pose: (k) => ({
      ...sitting,
      arm: onPad(mix(0.2, 2.05, k), side),
      rightArm: single ? onPad(0.3, 0.17, -1) : undefined,
    }),
    held: [held],
    cues: { codos: 'codos-apoyados', espalda: 'sin-balanceo', manos: 'manos-hombros' },
  },
  parts: [single ? 'mancuernas' : 'barraLibre', ...(single ? [] : (['discos'] as const)), 'apoyoBrazos', 'bancoLibre'],
  center: [-0.16, 0.7, 0],
  radius: 0.94,
});

export const ezPreacher = preacher({ pieces: ezBar, by: 'both' }, 0.15, false);
const onePreacher = preacher({ pieces: dumbbell, by: 'left' }, 0.18, true);
export const dumbbellPreacher: Machine3D = {
  ...onePreacher,
  person: { ...onePreacher.person!, cues: { codos: 'codos-apoyados', espalda: 'sin-balanceo' } },
};
