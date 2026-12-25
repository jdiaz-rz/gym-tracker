// Hombro con peso libre.
import { type Pose, reach } from '../figure-3d/rig';
import { mix, mix3 } from '../figure-3d/space';
import type { Held, Machine3D, Person, Vec3 } from '../machine-3d/types';
import { FROM_BEHIND, bent } from './back';
import { press } from './chest';
import { barbell, dumbbells, plate } from './gear';
import { BACK, FRONT, IN, onBench, shoulderOf, standing } from './poses';
import { inclineBench } from './stands';

const STANDING = { fixed: [], moving: [], center: [0, 0.93, 0] as Vec3, radius: 1.06 };
const [x, y] = shoulderOf(standing);

export const barbellOverhead: Machine3D = {
  ...STANDING,
  person: {
    pose: (k) => ({
      ...standing,
      lean: -0.04,
      nod: -0.12 * Math.sin(Math.PI * k),
      arm: {
        // Pasa por delante de la cara y termina encima de la cabeza.
        grip: [mix(-0.15, 0.01, k) - 0.05 * Math.sin(Math.PI * k), mix(y + 0.02, y + 0.585, k), 0.3],
        elbow: [-0.45, -1, 0.2],
        thumb: IN,
      },
    }),
    held: [{ pieces: barbell, by: 'both' }],
    cues: { manos: 'manos-dominada', codos: 'codos-debajo', espalda: 'cuerpo-derecho', pies: 'pies-firmes' },
  },
  parts: ['barraLibre', 'discos'],
  tips: { barraLibre: 'barra-cara' },
  center: [0, 1.12, 0],
  radius: 1.25,
};

const UPRIGHT = 1.3;
const seated = press({
  body: onBench(0.05, UPRIGHT),
  fixed: inclineBench(0.05, UPRIGHT),
  held: dumbbells,
  top: [-0.02, 0.6, 0.2],
  low: [-0.04, 0.1, 0.42],
  elbow: [-0.3, -1, 0.4],
  codos: 'codos-debajo',
  tips: { bancoLibre: 'banco-derecho' },
  center: [-0.04, 0.82, 0],
  radius: 1.08,
});
/** Sube al empezar, como en todos los que se empujan hacia arriba. */
export const dumbbellOverhead: Machine3D = {
  ...seated,
  person: {
    ...seated.person!,
    pose: (k) => seated.person!.pose(1 - k),
    cues: { manos: 'manos-frente', codos: 'codos-debajo', espalda: 'espalda-banco', pies: 'pies-firmes' },
  },
};

const raiseCues: Person['cues'] = { codos: 'codos-doblados', espalda: 'sin-balanceo' };

export const lateralRaise: Machine3D = {
  ...STANDING,
  person: {
    pose: (k) => {
      const up = mix(0.2, 1.52, k);
      return {
        ...standing,
        arm: {
          grip: reach([x, y, 0.2], [-0.12, -Math.cos(up), Math.sin(up)], 0.2, BACK),
          elbow: BACK,
          thumb: FRONT,
        },
      };
    },
    held: dumbbells,
    cues: { ...raiseCues, hombros: 'hombros-lados' },
  },
  parts: ['mancuernas'],
  radius: 1.1,
};

/** Del frente de los muslos hasta la altura de los hombros, con las manos a `side` del centro. */
const frontal =
  (side: number, thumb: Vec3) =>
  (k: number): Pose => {
    const up = mix(0.3, 1.57, k);
    return {
      ...standing,
      arm: {
        grip: [x - Math.sin(up) * 0.6, y - Math.cos(up) * 0.6, side],
        elbow: [Math.cos(up) * 0.5, -Math.sin(up) * 0.5, 1],
        thumb,
      },
    };
  };
const frontCues: Person['cues'] = { ...raiseCues, hombros: 'hombros-frente' };

export const frontRaise: Machine3D = {
  ...STANDING,
  person: { pose: frontal(0.2, IN), held: dumbbells, cues: frontCues },
  parts: ['mancuernas'],
};

export const plateRaise: Machine3D = {
  ...STANDING,
  person: { pose: frontal(0.19, [-1, 1, 0]), held: [plate as Held], cues: frontCues },
  parts: ['discoLibre'],
};

const over = bent(1.28, 0.79, -0.26);
const [ox, oy] = shoulderOf(over);

export const rearFly: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => {
      const open = mix(0.05, 1.42, k);
      return {
        ...over,
        arm: {
          grip: [ox - 0.06, oy - Math.cos(open) * 0.58, 0.2 + Math.sin(open) * 0.58],
          elbow: mix3([0.6, 0.2, 1], [0.35, 1, 0], k),
          thumb: FRONT,
        },
      };
    },
    held: dumbbells,
    cues: { espalda: 'espalda-plana', codos: 'codos-doblados', rodillas: 'rodillas-suaves' },
  },
  parts: ['mancuernas'],
  yaw: FROM_BEHIND + 0.35,
  center: [-0.1, 0.62, -0.04],
  radius: 0.85,
};
