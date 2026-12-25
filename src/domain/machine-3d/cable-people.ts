// Quien usa la polea: de frente a la columna, de espaldas o de lado. Cada uno dice por dónde van sus manos, mirando
// hacia -x como todos, y la columna se acomoda alrededor.
import { type Arm, type Pose, onTrunk, reach } from '../figure-3d/rig';
import { add, mix, mix3 } from '../figure-3d/space';
import { bent } from '../free-3d/back';
import {
  type Body,
  BACK,
  FRONT,
  IN,
  OUT,
  UP,
  feet,
  mirror,
  neutral,
  onToes,
  shoulderOf,
  standing,
  through,
} from '../free-3d/poses';
import type { Grip } from './gear';
import { sweep } from './hold';
import { kneeling } from './rider';
import type { Person, Vec3 } from './types';

export type Puller = {
  /** Cuánto se voltea la persona: `TOWARD` mira a la columna, `AWAY` le da la espalda, `BESIDE` la tiene a su izquierda. */
  turn: number;
  /** Qué tan lejos está la columna, y cuánto se corre hacia un lado. */
  away: number;
  aside?: number;
  grip: Grip;
  /** El punto medio entre las manos, o la mano que trabaja. */
  hand: (k: number) => Vec3;
  half?: (k: number) => number;
  /** Hacia dónde va lo que se agarra, si no va de lado a lado. */
  along?: Vec3;
  person: Omit<Person, 'turn'>;
  /** Hasta dónde llega el cuerpo del lado contrario a la columna. */
  ahead?: number;
  yaw?: number;
};

const TOWARD = Math.PI;
const AWAY = 0;
const BESIDE = Math.PI / 2;

/** La mano izquierda a `half` del medio. */
const beside = ([x, y, z]: Vec3, half: number): Vec3 => [x, y, z + half];

/** Un pie adelante y otro atrás, para no irse con el cable. */
const staggered = (front: number, back: number): Pick<Pose, 'leg' | 'rightLeg'> => ({
  leg: { ankle: [front, 0.085, 0.12], knee: [-1, 0, 0.1], toes: [-1, 0, 0.1] },
  rightLeg: onToes(back, -0.12, 0.5, [-1, 0, 0]),
});

type TwoHands = Omit<Puller, 'person' | 'half' | 'hand'> & {
  body: Body & Omit<Pose, 'arm' | 'hips' | 'lean'>;
  /** Hacia dónde va el brazo y cuánto se dobla el codo. */
  arm: (k: number) => { dir: Vec3; angle: number };
  elbow: Vec3;
  half: number | ((k: number) => number);
  thumb: Vec3 | 'neutral';
  cues: Person['cues'];
};

/** Las dos manos en el agarre y el cuerpo quieto: solo se mueven los brazos. */
function twoHands({ body, arm, elbow, half, thumb, cues, ...rest }: TwoHands): Puller {
  const wide = typeof half === 'number' ? () => half : half;
  const hand = (k: number): Vec3 => {
    const { dir, angle } = arm(k);
    const [x, y] = reach(shoulderOf(body), dir, angle, elbow);
    return [x, y, 0];
  };
  return {
    ...rest,
    hand,
    half: wide,
    person: {
      pose: (k) => {
        const { dir, angle } = arm(k);
        const up = thumb === 'neutral' ? neutral(dir, angle, elbow) : thumb;
        return { ...body, arm: { grip: beside(hand(k), wide(k)), elbow, thumb: up } };
      },
      held: [],
      cues,
    },
  };
}

const slightly = { ...standing, hips: [0.06, 0.885, 0] as Vec3, lean: 0.14, leg: feet(0.14) };

/** Extensión de tríceps: el brazo pegado al cuerpo y solo se estira el codo. */
export const pushdown = (grip: Extract<Grip, 'cuerda' | 'barra' | 'barra-v'>): Puller =>
  twoHands({
    turn: TOWARD,
    away: 0.72,
    grip,
    yaw: -0.25,
    body: slightly,
    arm: (k) => ({ dir: [-0.05, -1, 0], angle: mix(1.8, 0.14, k) }),
    elbow: BACK,
    // Al final la cuerda se abre.
    half: { cuerda: (k: number) => mix(0.06, 0.15, k), barra: 0.2, 'barra-v': 0.155 }[grip],
    thumb: grip === 'cuerda' ? 'neutral' : IN,
    cues: { codos: 'codos-quietos', espalda: 'sin-balanceo', hombros: 'hombros-abajo' },
  });

/** De espaldas a la polea alta y echado hacia adelante. */
export const leaningExtension = twoHands({
  turn: AWAY,
  away: 0.8,
  ahead: 0.7,
  grip: 'cuerda',
  body: { hips: [0.08, 0.83, 0], lean: 0.55, nod: -0.3, ...staggered(-0.24, 0.3) },
  arm: (k) => ({ dir: [-0.85, 0.6, 0], angle: mix(2, 0.14, k) }),
  elbow: FRONT,
  half: (k) => mix(0.09, 0.13, k),
  thumb: 'neutral',
  cues: { codos: 'codos-juntos', espalda: 'sin-balanceo', pies: 'pies-firmes' },
});

export const overheadExtension = twoHands({
  turn: AWAY,
  away: 0.95,
  grip: 'cuerda',
  body: { hips: [0, 0.84, 0], lean: 0.12, ...staggered(-0.22, 0.26) },
  arm: (k) => ({ dir: [-0.16, 1, 0], angle: mix(2.05, 0.14, k) }),
  elbow: FRONT,
  half: (k) => mix(0.09, 0.13, k),
  thumb: 'neutral',
  cues: { codos: 'codos-juntos', espalda: 'sin-balanceo', pies: 'pies-firmes' },
});

export const hammerCurl = twoHands({
  turn: TOWARD,
  away: 0.75,
  grip: 'cuerda',
  yaw: 0.3,
  body: standing,
  arm: (k) => ({ dir: [mix(-0.04, -0.12, k), -1, 0], angle: mix(0.3, 2.1, k) }),
  elbow: BACK,
  half: 0.1,
  thumb: 'neutral',
  cues: { codos: 'codos-quietos', espalda: 'sin-balanceo', manos: 'manos-martillo' },
});

export const curl = twoHands({
  turn: TOWARD,
  away: 0.75,
  grip: 'barra',
  yaw: 0.3,
  body: standing,
  arm: (k) => ({ dir: [mix(-0.04, -0.12, k), -1, 0], angle: mix(0.36, 2.1, k) }),
  elbow: BACK,
  half: 0.22,
  thumb: OUT,
  cues: { codos: 'codos-quietos', espalda: 'sin-balanceo', manos: 'manos-hombros' },
});

/** Los brazos casi estirados bajan en arco hasta los muslos. */
export const pullOver = twoHands({
  turn: TOWARD,
  away: 1.35,
  grip: 'barra',
  body: { ...slightly, hips: [0.12, 0.87, 0], lean: 0.38 },
  arm: (k) => ({ dir: sweep([-0.9, 0.42, 0], [0.12, -1, 0], k, 1), angle: 0.25 }),
  elbow: [0.6, 0.5, 0.6],
  half: 0.2,
  thumb: IN,
  cues: { codos: 'codos-doblados', espalda: 'espalda-derecha', hombros: 'hombros-abajo' },
});

const faceHand = (k: number): Vec3 => [through(k, -0.6, -0.35, -0.13), mix(1.48, 1.61, k), 0];
const faceHalf = (k: number) => mix(0.07, 0.22, k);
/** La cuerda llega a la cara y se abre, con los codos altos. */
export const facePull: Puller = {
  turn: TOWARD,
  away: 1.3,
  grip: 'cuerda',
  hand: faceHand,
  half: faceHalf,
  person: {
    pose: (k) => ({
      ...standing,
      ...staggered(-0.18, 0.2),
      hips: [0, 0.86, 0],
      lean: mix(0.02, -0.08, k),
      arm: { grip: beside(faceHand(k), faceHalf(k)), elbow: [0.35, 0.05, 1], thumb: mix3(UP, BACK, k * 0.7) },
    }),
    held: [],
    cues: { codos: 'codos-altos', manos: 'manos-cara', espalda: 'sin-balanceo' },
  },
};

const over = bent(0.95, 0.79, -0.22);
const [ox, oy, oz] = shoulderOf(over);
const [bx, by] = onTrunk(over, [0.02, 1.13, 0.25]);
const alongside: Vec3 = [bx - ox, by - oy, 0.25 - oz];
const kicked = (k: number) => reach([ox, oy, oz], alongside, mix(1.5, 0.12, k), UP);
export const kickback: Puller = {
  turn: TOWARD,
  away: 1.15,
  aside: 0.22,
  grip: 'manija',
  hand: (k) => mirror(kicked(k)),
  yaw: -0.2,
  person: {
    pose: (k) => ({
      ...over,
      // Trabaja el brazo que se ve; la otra mano se apoya en el muslo.
      arm: { grip: [-0.12, 0.61, 0.2], elbow: [0.4, 0, 1], thumb: [-0.6, 0, -1] },
      rightArm: { grip: mirror(kicked(k)), elbow: UP, thumb: OUT },
    }),
    held: [],
    cues: { codos: 'codos-costilla', espalda: 'espalda-plana', hombros: 'hombros-abajo' },
  },
};

const [sx, sy, sz] = shoulderOf(standing);
const RELAXED: Arm = { grip: [-0.02, 0.84, 0.31], elbow: [1, 0, 0.35], thumb: FRONT };
/** El brazo derecho, casi estirado, desde el hombro hacia `dir`. */
const rightReach = (dir: Vec3): Vec3 => add([sx, sy, -sz], dir);

const raised = (k: number) => rightReach(sweep([-0.32, -1, 0.02], [-0.1, 0.02, -1], k, 0.585));
/** De lado a la columna: el cable pasa por delante y sube el brazo de afuera. */
export const lateralRaise: Puller = {
  turn: BESIDE,
  away: 0.75,
  aside: 0.2,
  ahead: 0.75,
  grip: 'manija',
  hand: raised,
  along: FRONT,
  yaw: -0.3,
  person: {
    pose: (k) => ({ ...standing, arm: RELAXED, rightArm: { grip: raised(k), elbow: [1, -0.2, 0], thumb: FRONT } }),
    held: [],
    cues: { codos: 'codos-doblados', hombros: 'hombros-lados', espalda: 'sin-balanceo' },
  },
};

const lifted = (k: number): Vec3 => {
  const up = mix(0.15, 1.57, k);
  return [sx - Math.sin(up) * 0.595, sy - Math.cos(up) * 0.595, 0.22];
};
/** De espaldas a la columna, con el cable al lado de la pierna. */
export const frontRaise: Puller = {
  turn: AWAY,
  away: 0.75,
  aside: 0.32,
  ahead: 0.65,
  grip: 'manija',
  hand: lifted,
  person: {
    pose: (k) => ({
      ...standing,
      arm: { grip: lifted(k), elbow: [0.5 * k, -0.5, 1], thumb: IN },
      rightArm: { grip: [-0.02, 0.84, -0.31], elbow: [1, 0, -0.35], thumb: FRONT },
    }),
    held: [],
    cues: { codos: 'codos-doblados', hombros: 'hombros-frente', espalda: 'sin-balanceo' },
  },
};

const opened = (k: number) => rightReach(sweep([-0.8, 0, 0.62], [-0.05, 0, -1], k, 0.585));
/** De lado a la columna: el brazo de afuera se abre a la altura del hombro. */
export const rearFly: Puller = {
  turn: BESIDE,
  away: 0.95,
  aside: 0.4,
  ahead: 0.75,
  grip: 'manija',
  hand: opened,
  along: UP,
  yaw: -0.3,
  person: {
    pose: (k) => ({ ...standing, arm: RELAXED, rightArm: { grip: opened(k), elbow: [0.4, -0.5, -0.6], thumb: UP } }),
    held: [],
    cues: { codos: 'codos-doblados', hombros: 'hombros-orejas', espalda: 'sin-balanceo' },
  },
};

const crunched = (k: number) => ({ hips: [0.06, 0.5, 0] as Vec3, lean: mix(0.05, 0.22, k), bend: mix(0, 1, k) });
const byHead = (k: number) => onTrunk(crunched(k), [-0.17, 1.58, 0]);
/** De rodillas, con la cuerda a los lados de la cabeza. */
export const crunch: Puller = {
  turn: TOWARD,
  away: 1.1,
  grip: 'cuerda',
  hand: byHead,
  half: () => 0.12,
  yaw: 0.3,
  person: {
    pose: (k) => ({
      ...crunched(k),
      nod: 0.25 * k,
      leg: kneeling([-0.02, 0.075, 0.12]),
      arm: { grip: beside(byHead(k), 0.12), elbow: [-0.3, -1, 0.5], thumb: UP },
    }),
    held: [],
    cues: { espalda: 'espalda-enrolla', pelvis: 'cadera-quieta', manos: 'manos-quietas' },
  },
};

const chopped = (k: number): Vec3 => [
  through(k, -0.3, -0.5, -0.46),
  through(k, 1.68, 1.3, 0.99),
  through(k, 0.3, 0.02, -0.24),
];
/** Las dos manos bajan en diagonal, del hombro de la columna a la cadera contraria, y el torso gira con ellas. */
export const woodchop: Puller = {
  turn: BESIDE,
  away: 0.95,
  aside: 0.5,
  ahead: 0.45,
  grip: 'manija',
  hand: chopped,
  along: FRONT,
  yaw: -0.3,
  person: {
    pose: (k) => {
      const [x, y, z] = chopped(k);
      const grip = (forward: number): Vec3 => [x - forward, y, z];
      return {
        hips: [0.02, mix(0.88, 0.84, k), 0],
        lean: mix(0.02, 0.24, k),
        twist: mix(0.75, -0.75, k),
        leg: feet(0.24, 0.35),
        arm: { grip: grip(0.04), elbow: [0, -1, 0.5], thumb: FRONT },
        rightArm: { grip: grip(-0.04), elbow: [0, -1, -0.5], thumb: FRONT },
      };
    },
    held: [],
    cues: { espalda: 'torso-gira', codos: 'codos-estirados', pies: 'pies-firmes' },
  },
};

/** En la mitad de dos columnas: los brazos cierran en arco hacia el frente, con el codo siempre igual. */
function closing(from: Vec3, to: Vec3, elbow: Vec3): Puller {
  const body = { hips: [0.04, 0.85, 0] as Vec3, lean: 0.12, ...staggered(-0.2, 0.26) };
  const hand = (k: number) => add(shoulderOf(body), sweep(from, to, k, 0.57));
  const along: Vec3 = [-0.7, 1, 0];
  return {
    turn: BESIDE,
    away: 1.45,
    aside: 0.1,
    grip: 'manija',
    hand,
    along,
    yaw: -0.4,
    person: {
      pose: (k) => ({ ...body, arm: { grip: hand(k), elbow, thumb: along } }),
      held: [],
      cues: { codos: 'codos-doblados', espalda: 'pecho-arriba', pies: 'pies-firmes' },
    },
  };
}
export const highCross = closing([0.05, 0.25, 1], [-0.75, -0.75, -0.28], [0.6, 0.3, 1]);
export const lowCross = closing([-0.05, -0.8, 0.8], [-1, 0.05, -0.3], [0.5, -0.3, 1]);
export const fly = closing([0.05, -0.05, 1], [-1, -0.05, -0.3], [0.6, -0.4, 1]);
