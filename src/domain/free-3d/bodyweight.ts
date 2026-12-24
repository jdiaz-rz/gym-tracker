// Los que se hacen con el peso del cuerpo y no dan rango.
import { type Pose, REST, onTrunk } from '../figure-3d/rig';
import { mix } from '../figure-3d/space';
import type { Machine3D, Vec3 } from '../machine-3d/types';
import { BAR_HEIGHT } from './back';
import { type Body, DOWN, FRONT, IN, UP, hipOf, hipsFor, legTo } from './poses';
import { dipBars, pullUpBar } from './stands';

/** Del tobillo a los hombros, con el cuerpo derecho. */
const BODY = 1.35;
const ANKLE: Vec3 = [0.78, 0.2, 0.09];

export const pushUp: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => {
      const rise = Math.asin((mix(0.59, 0.235, k) - ANKLE[1]) / BODY);
      return {
        hips: [ANKLE[0] - 0.813 * Math.cos(rise), ANKLE[1] + 0.813 * Math.sin(rise), 0],
        lean: Math.PI / 2 - rise,
        nod: -0.15,
        arm: { grip: [-0.5, 0.035, 0.3], elbow: [1, 0.35, 0.75], thumb: IN, open: FRONT },
        leg: { ankle: ANKLE, knee: DOWN, toes: [-0.12, -1, 0], instep: FRONT },
      };
    },
    held: [],
    openHands: true,
    cues: { codos: 'codos-flexion', espalda: 'cuerpo-derecho', cabeza: 'mirada' },
  },
  parts: [],
  center: [-0.16, 0.29, 0],
  radius: 0.84,
};

export const crunch: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k): Pose => {
      const body: Body = { hips: [0, 0.125, 0], lean: -Math.PI / 2, bend: 0.62 * k };
      const [x, y] = onTrunk(body, [0.01, 1.67, 0]);
      return {
        ...body,
        nod: 0.12,
        arm: { grip: [x, y, 0.13], elbow: [0.35, 0.1, 1], thumb: [1, 0, 0] },
        leg: { ankle: [-0.48, 0.085, 0.12], knee: UP, toes: [-1, 0, 0.1] },
      };
    },
    held: [],
    cues: { espalda: 'espalda-despega', manos: 'manos-cabeza', pies: 'pies-firmes' },
  },
  parts: [],
  center: [0.1, 0.26, 0],
  radius: 0.8,
};

/** Subir las piernas derechas al frente, con la cadera apenas enrollada. */
const raising =
  (at: (k: number) => Vec3, arm: Pose['arm']) =>
  (k: number): Pose => {
    const lean = mix(0, -0.22, k);
    const hips = hipsFor({ lean }, REST.hombro, at(k));
    const body: Body = { lean, hips: [hips[0], hips[1], 0] };
    const up = mix(0.04, 1.5, k);
    return { ...body, bend: 0.1 * k, arm, leg: legTo(hipOf(body), [-Math.sin(up), -Math.cos(up), 0], 0.12) };
  };
const cues = { rodillas: 'piernas-suben', espalda: 'sin-balanceo', hombros: 'hombros-abajo' } as const;

export const hangingRaise: Machine3D = {
  fixed: pullUpBar(BAR_HEIGHT),
  moving: [],
  person: {
    pose: raising(() => [0.02, BAR_HEIGHT - 0.585, 0.2], { grip: [0, BAR_HEIGHT, 0.3], elbow: [0.3, 0, 1], thumb: IN }),
    held: [],
    cues,
  },
  parts: ['barraFija'],
  center: [-0.1, 1.09, 0],
  radius: 1.42,
};

export const parallelRaise: Machine3D = {
  fixed: dipBars(1.15, 0.28),
  moving: [],
  person: {
    pose: raising(() => [-0.01, 1.15 + 0.595, 0.2], { grip: [0, 1.15, 0.28], elbow: [1, 0, 0.3], thumb: FRONT }),
    held: [],
    cues,
  },
  parts: ['paralelas'],
  center: [-0.1, 1.05, 0],
  radius: 1.24,
};
