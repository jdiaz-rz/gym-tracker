// Los que se miden por tiempo: posiciones que se sostienen (el dibujo no se mueve) y el paseo, que camina sin parar.
import { FOREARM, PALM, type Pose, REST, UPPER_ARM, onTrunk } from '../figure-3d/rig';
import { add, mix } from '../figure-3d/space';
import type { Machine3D, Piece, Vec3 } from '../machine-3d/types';
import { BAR_HEIGHT } from './back';
import { dumbbells } from './gear';
import { type Body, BACK, DOWN, FRONT, IN, UP, hanging, hipOf, hipsFor, legTo, shoulderOf } from './poses';
import { pullUpBar } from './stands';

/** Del codo a la muñeca, con la mano abierta. */
const TO_WRIST = FOREARM - PALM;
/** Del tobillo a los hombros y a la cadera, con el cuerpo derecho. */
const [TO_SHOULDER, TO_HIP] = [1.35, 0.813];

const TOES: Vec3 = [0.78, 0.2, 0.09];
const rise = Math.asin((UPPER_ARM + 0.045 - TOES[1]) / TO_SHOULDER);
const straight: Body = {
  hips: [TOES[0] - TO_HIP * Math.cos(rise), TOES[1] + TO_HIP * Math.sin(rise), 0],
  lean: Math.PI / 2 - rise,
};
const under = add(shoulderOf(straight), [0, -UPPER_ARM, 0]);

export const plank: Machine3D = {
  fixed: [],
  moving: [],
  still: true,
  person: {
    pose: () => ({
      ...straight,
      nod: -0.12,
      arm: { grip: [under[0] - TO_WRIST, under[1], 0.17], elbow: [1, -1, 0.1], thumb: IN, open: FRONT },
      leg: { ankle: TOES, knee: DOWN, toes: [-0.12, -1, 0], instep: FRONT },
    }),
    held: [],
    openHands: true,
    cues: { espalda: 'cuerpo-derecho', codos: 'codos-plancha', cabeza: 'mirada' },
  },
  parts: [],
  center: [-0.06, 0.26, 0],
  radius: 0.92,
};

/** De lado: se arma de pie y se tumba hacia su izquierda. El borde del pie de abajo queda en el origen. */
const TIP = 1.24;
const EDGE = 0.105;
/** Hacia el piso, visto antes de tumbarse. */
const FLOOR: Vec3 = [0, -Math.cos(TIP), Math.sin(TIP)];
const aside: Body = { hips: [0, 0.9, -EDGE], lean: 0 };
const propped = add(shoulderOf(aside), FLOOR, UPPER_ARM);

export const sidePlank: Machine3D = {
  fixed: [],
  moving: [],
  still: true,
  person: {
    tip: TIP,
    turn: Math.PI / 2,
    pose: () => ({
      ...aside,
      arm: {
        grip: add(propped, FRONT, TO_WRIST),
        elbow: BACK,
        thumb: [0, -Math.sin(TIP), -Math.cos(TIP)],
        open: FRONT,
      },
      rightArm: { grip: [-0.05, 1.0, -EDGE - 0.21], elbow: [0.45, 0, -1], thumb: BACK, open: [-0.5, -1, 0.35] },
      leg: { ankle: [0, 0.085, -EDGE + 0.06], knee: FRONT, toes: FRONT },
      rightLeg: { ankle: [0, 0.085, -EDGE - 0.06], knee: FRONT, toes: FRONT },
    }),
    held: [],
    openHands: true,
    cues: { pelvis: 'cadera-alta', codos: 'codos-plancha', cabeza: 'mirada' },
  },
  parts: [],
  center: [0.8, 0.36, 0],
  radius: 0.94,
};

const boat: Body = { hips: [0, 0.125, 0], lean: -Math.PI / 2, bend: 0.32 };

export const hollowHold: Machine3D = {
  fixed: [],
  moving: [],
  still: true,
  person: {
    pose: () => ({
      ...boat,
      nod: 0.1,
      arm: { grip: onTrunk(boat, [-0.03, 1.435 + 0.55, 0.17]), elbow: DOWN, thumb: UP, open: [0.9, 0.42, 0] },
      leg: { ...legTo(hipOf(boat), [-Math.cos(0.3), Math.sin(0.3), 0], 0.04, UP), toes: [-1, 0.25, 0], instep: UP },
    }),
    held: [],
    openHands: true,
    cues: { espalda: 'espalda-piso', manos: 'manos-atras', pies: 'pies-juntos' },
  },
  parts: [],
  center: [0.06, 0.32, 0],
  radius: 0.98,
};

const hung: Body = { lean: 0, hips: [0.02, hipsFor({ lean: 0 }, REST.hombro, [0, BAR_HEIGHT - 0.585, 0])[1], 0] };

export const deadHang: Machine3D = {
  fixed: pullUpBar(BAR_HEIGHT),
  moving: [],
  still: true,
  person: {
    pose: () => ({
      ...hung,
      arm: { grip: [0, BAR_HEIGHT, 0.3], elbow: [0.3, 0, 1], thumb: IN },
      leg: legTo(hipOf(hung), [-0.03, -1, 0], 0.1),
    }),
    held: [],
    cues: { manos: 'manos-colgado', hombros: 'hombros-abajo' },
  },
  parts: ['barraFija'],
  center: [0, 1.13, 0],
  radius: 1.42,
};

const wall: Piece[] = [
  { kind: 'block', at: [0.47, 0.76, 0], size: [0.07, 1.52, 1.0], round: 0.01, finish: 'frame', part: 'pared' },
];
const seated: Body = { hips: [0.3, 0.47, 0], lean: 0 };

export const wallSit: Machine3D = {
  fixed: wall,
  moving: [],
  still: true,
  person: {
    pose: () => ({
      ...seated,
      arm: {
        grip: add(shoulderOf(seated), [-0.02, -(UPPER_ARM + TO_WRIST) * 0.99, 0.06]),
        elbow: [1, 0, 0.35],
        thumb: FRONT,
        open: DOWN,
      },
      leg: { ankle: [-0.13, 0.085, 0.13], knee: [-1, 1, 0.05], toes: [-1, 0, 0.12] },
    }),
    held: [],
    openHands: true,
    cues: { rodillas: 'rodillas-pared', espalda: 'espalda-pared', manos: 'manos-sueltas' },
  },
  parts: ['pared'],
  center: [0.1, 0.74, 0],
  radius: 1.02,
};

const STRIDE = 0.19;
/** Qué parte del paso va el pie apoyado. */
const STANCE = 0.6;
const smooth = (x: number) => x * x * (3 - 2 * x);

/** Un pie a lo largo del paso (0 a 1): pisa adelante, se queda atrás, se despega del talón y vuelve adelante. */
function step(p: number, z: number): Pose['leg'] {
  const down = p < STANCE;
  const s = down ? p / STANCE : (p - STANCE) / (1 - STANCE);
  const x = down ? mix(-STRIDE, STRIDE, s) : mix(STRIDE, -STRIDE, smooth(s));
  const pitch = 0.7 * (down ? smooth(Math.max(0, (s - 0.6) / 0.4)) : 1 - smooth(Math.min(1, s / 0.8)));
  const lift = 0.02 * Math.min(1, pitch / 0.3) + (down ? 0 : 0.05 * Math.sin(Math.PI * s));
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  return {
    ankle: [x - 0.14 + 0.14 * cos - 0.07 * sin, 0.015 + 0.14 * sin + 0.07 * cos + lift, z],
    knee: FRONT,
    toes: [-cos, -sin, 0],
  };
}

export const farmerWalk: Machine3D = {
  fixed: [],
  moving: [],
  loop: 1.3,
  person: {
    pose: (k) => {
      const body: Body = { hips: [0, 0.862 + 0.01 * Math.cos(4 * Math.PI * (k - 0.3)), 0], lean: 0.03 };
      const other = step((k + 0.5) % 1, -0.1);
      return {
        ...body,
        arm: hanging(body, shoulderOf(body)[0], 0.33, FRONT),
        leg: step(k % 1, 0.1),
        rightLeg: other,
      };
    },
    held: dumbbells,
    cues: { hombros: 'hombros-abajo', espalda: 'espalda-caminar', pies: 'pies-pasos' },
  },
  parts: ['mancuernas'],
  center: [0, 0.86, 0],
  radius: 1.04,
};
