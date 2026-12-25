// Quien usa la máquina Smith. La barra solo sube y baja, siempre en x = 0: el cuerpo se acomoda debajo de ella y su
// altura sale de la pose.
import { type Pose, onTrunk } from '../figure-3d/rig';
import { mix } from '../figure-3d/space';
import { FRONT, IN, type Trunk, hipsFor, onBench, onToes, shoulderOf } from '../free-3d/poses';
import { onStep } from './rider';
import type { Cue, Person, Vec3 } from './types';

type Lifter = { bar: (k: number) => number; hands: number; person: Person };

/** Empujar la barra acostado o sentado en un banco. `top` y `low`: qué tan arriba del hombro va la barra. */
function press(
  hip: number,
  rise: number,
  hands: number,
  [from, to]: readonly [number, number],
  elbow: Vec3,
  manos: Cue,
  codos: Cue,
): Lifter & { hip: number } {
  const body = onBench(hip, rise);
  const shoulder = shoulderOf(body)[1];
  const bar = (k: number) => shoulder + mix(from, to, k);
  return {
    hip,
    hands,
    bar,
    person: {
      pose: (k) => ({ ...body, arm: { grip: [0, bar(k), hands], elbow, thumb: IN } }),
      held: [],
      cues: { manos, codos, espalda: rise > 1 ? 'espalda-banco' : 'omoplatos', pies: 'pies-firmes' },
    },
  };
}

export const flat = press(-0.51, 0, 0.36, [0.545, 0.165], [-0.55, -1, 0.15], 'manos-empuje', 'codos-45');
export const close = press(-0.51, 0, 0.2, [0.58, 0.165], [-1, -0.7, 0.12], 'manos-cerrado', 'codos-cerca');
export const incline = press(-0.35, 0.6, 0.36, [0.565, 0.14], [-0.35, -1, 0.15], 'manos-empuje', 'codos-45');
export const overhead = press(0.16, 1.4, 0.34, [0.07, 0.55], [-0.3, -1, 0.4], 'manos-dominada', 'codos-debajo');

/** Dónde va la barra en la espalda: sobre los trapecios, no sobre el cuello. */
const ON_BACK: Vec3 = [0.128, 1.462, 0];

/** Con la barra en la espalda: el cuerpo se corre para que ella quede en su línea. */
function carrying(rest: (k: number) => Trunk & { height: number } & Omit<Pose, 'arm' | 'hips'>): Omit<
  Lifter,
  'person'
> & {
  pose: Person['pose'];
} {
  const hands = 0.36;
  const place = (k: number) => {
    const { height, ...pose } = rest(k);
    const hips: Vec3 = [hipsFor(pose, ON_BACK, [0, 0, 0])[0], height, 0];
    return { ...pose, hips };
  };
  const bar = (k: number) => onTrunk(place(k), ON_BACK)[1];
  return {
    hands,
    bar,
    pose: (k) => ({ ...place(k), arm: { grip: [0, bar(k), hands], elbow: [0.5, -1, 0.1], thumb: IN } }),
  };
}

const squatting = carrying((k) => ({
  lean: mix(0.09, 0.72, k),
  bend: -0.08 * k,
  nod: -0.4 * k,
  height: mix(0.885, 0.42, k),
  leg: { ankle: [0.02, 0.085, 0.19], knee: [-1, 0, 0.5], toes: [-1, 0, 0.45] },
}));
export const squat: Lifter = {
  ...squatting,
  person: {
    pose: squatting.pose,
    held: [],
    cues: { rodillas: 'rodillas-punta', espalda: 'espalda-derecha', pies: 'talones' },
  },
};

/** Un pie adelante y el otro atrás; la pierna de adelante es la izquierda. */
const split = (front: number, back: Pose['leg'], high: number, low: number) =>
  carrying((k) => ({
    lean: mix(0.05, 0.14, k),
    height: mix(high, low, k),
    leg: { ankle: [front, 0.085, 0.1], knee: [-1, 0, 0.05], toes: FRONT },
    rightLeg: back,
  }));

const lunging = split(-0.47, onToes(0.23, -0.1, 0.95, [-0.4, -1, 0]), 0.76, 0.52);
export const lunge: Lifter = {
  ...lunging,
  person: {
    pose: lunging.pose,
    held: [],
    cues: { rodillas: 'rodilla-adelante', espalda: 'cuerpo-derecho', pies: 'pies-zancada' },
  },
};

const onBenchFoot: Pose['leg'] = {
  ankle: [0.47, 0.49, -0.1],
  knee: [-0.5, -1, 0],
  toes: [1, 0, 0],
  instep: [0, -1, 0],
};
const splitting = split(-0.37, onBenchFoot, 0.8, 0.5);
export const bulgarian: Lifter = {
  ...splitting,
  person: {
    pose: splitting.pose,
    held: [],
    cues: { rodillas: 'rodilla-adelante', espalda: 'cuerpo-derecho', pies: 'pie-atras' },
  },
};

const raising = carrying((k) => {
  const leg = onStep([-0.17, 0.11, 0.11], mix(-0.3, 0.75, k), [-1, 0, 0.1]);
  return { lean: mix(0.1, 0.04, k), height: leg.ankle[1] + 0.8, leg };
});
export const calf: Lifter = {
  ...raising,
  person: {
    pose: raising.pose,
    held: [],
    cues: { pies: 'talon-abajo', rodillas: 'rodillas-casi-rectas', espalda: 'cuerpo-derecho' },
  },
};

/** Dónde queda la barra sobre la cadera, y el borde del banco en la espalda. */
const ON_HIPS: Vec3 = [-0.17, 0.93, 0];
const EDGE = 0.43;

function thrusting(k: number) {
  const trunk = { lean: mix(-0.95, -Math.PI / 2, k) };
  // Los omóplatos giran sobre el borde del banco, y la barra se queda en su línea.
  const [, y] = hipsFor(trunk, [0.12, 1.33, 0], [0, EDGE, 0]);
  const [x] = hipsFor(trunk, ON_HIPS, [0, 0, 0]);
  return { ...trunk, hips: [x, y, 0] as Vec3 };
}
const onHips = (k: number) => onTrunk(thrusting(k), ON_HIPS)[1];
export const hipThrust: Lifter = {
  hands: 0.4,
  bar: onHips,
  person: {
    pose: (k) => {
      const body = thrusting(k);
      return {
        ...body,
        nod: 0.45,
        arm: { grip: [0, onHips(k), 0.4], elbow: [0.8, 0.1, 0.8], thumb: IN },
        leg: { ankle: [-0.36, 0.085, 0.17], knee: [-0.4, 1, 0.1], toes: [-1, 0, 0.25] },
      };
    },
    held: [],
    cues: { pelvis: 'cadera-sube', rodillas: 'rodillas-90', cabeza: 'mirada' },
  },
};
