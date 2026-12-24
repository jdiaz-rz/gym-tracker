// Espalda y trapecio con peso libre.
import { type Pose, REST, onTrunk } from '../figure-3d/rig';
import { mix, mix3 } from '../figure-3d/space';
import { tube } from '../machine-3d/gear';
import type { Machine3D, Piece, Vec3 } from '../machine-3d/types';
import { lying, lyingShoulder, underBody } from './chest';
import { barbell, dumbbell, dumbbellAt, dumbbells } from './gear';
import { type Body, FRONT, IN, balanced, feet, hanging, hipOf, hipsFor, legTo, shoulderOf, standing } from './poses';
import { BENCH, flatBench, pullUpBar } from './stands';

/** Desde atrás, para que se vea la espalda. */
export const FROM_BEHIND = 2.4;

export const BAR_HEIGHT = 2.25;

export const pullUp: Machine3D = {
  fixed: pullUpBar(BAR_HEIGHT),
  moving: [],
  person: {
    pose: (k) => {
      const trunk = { lean: mix(-0.02, -0.18, k), bend: -0.05 * k };
      const hips = hipsFor(trunk, REST.hombro, [mix(0.02, 0.2, k), mix(BAR_HEIGHT - 0.57, BAR_HEIGHT - 0.15, k), 0.2]);
      const body: Body = { ...trunk, hips: [hips[0], hips[1], 0] };
      return {
        ...body,
        nod: -0.1 * k,
        arm: { grip: [0, BAR_HEIGHT, 0.38], elbow: [0.25, -1, 0.5], thumb: IN },
        leg: legTo(hipOf(body), [-0.12, -1, 0], 1.1),
      };
    },
    held: [],
    cues: { manos: 'manos-dominada', codos: 'codos-dominada', espalda: 'sin-balanceo' },
  },
  parts: ['barraFija'],
  yaw: FROM_BEHIND,
  center: [0, 1.15, 0],
  radius: 1.46,
};

/** Doblado hacia adelante desde la cadera, con las rodillas sueltas. */
export const bent = (lean: number, height: number, shoulderX: number): Body & Pick<Pose, 'nod' | 'leg'> => ({
  lean,
  hips: balanced({ lean }, height, REST.hombro, shoulderX),
  nod: -0.35,
  leg: feet(0.17),
});

const rowing = bent(1.02, 0.79, -0.24);

export const barbellRow: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => ({
      ...rowing,
      arm: {
        ...hanging(rowing, -0.23, 0.3),
        grip: mix3(hanging(rowing, -0.23, 0.3).grip, onTrunk(rowing, [-0.16, 1.16, 0.3]), k),
        elbow: [0.6, 1, 0.45],
      },
    }),
    held: [{ pieces: barbell, by: 'both' }],
    cues: { espalda: 'espalda-plana', codos: 'codos-remo', manos: 'manos-abdomen' },
  },
  parts: ['barraLibre', 'discos'],
  center: [0, 0.65, 0],
  radius: 0.95,
};

/** Apoyado en el banco con la rodilla y la mano derechas; trabaja el brazo izquierdo. */
export const kneeling = (lean: number) => {
  const body: Body = { lean, hips: [0.12, 0.87, 0] };
  const [x] = shoulderOf(body);
  return {
    ...body,
    nod: -0.25,
    leg: { ankle: [0.16, 0.085, 0.2], knee: [-1, 0, 0.1], toes: [-1, 0, 0.12] },
    rightLeg: { ankle: [0.32, BENCH + 0.06, -0.17], knee: [-1, -0.3, 0], toes: [1, 0, 0], instep: [0, -1, 0] },
    rightArm: { grip: [x - 0.1, BENCH + 0.05, -0.2], elbow: [0.5, 0.3, -1], thumb: [0, 0, 1] },
  } satisfies Omit<Pose, 'arm'>;
};
export const sideBench = flatBench(-0.85, 0.5, -0.19);

const oneArm = kneeling(1.25);

export const dumbbellRow: Machine3D = {
  fixed: sideBench,
  moving: [],
  person: {
    pose: (k) => ({
      ...oneArm,
      arm: {
        grip: mix3(hanging(oneArm, shoulderOf(oneArm)[0] - 0.02, 0.23).grip, onTrunk(oneArm, [-0.08, 1.12, 0.25]), k),
        elbow: [0.35, 1, 0.12],
        thumb: FRONT,
      },
    }),
    held: [{ pieces: dumbbell, by: 'left' }],
    cues: { espalda: 'espalda-plana', codos: 'codos-remo', hombros: 'hombros-abajo' },
  },
  parts: ['mancuernas', 'bancoLibre'],
  center: [-0.14, 0.59, -0.05],
  radius: 0.86,
};

/** Dónde se apoya la punta de la barra y a qué distancia van las manos. */
const PIVOT: Vec3 = [1.25, 0.05, 0];
const GRIP = 1.56;

const landmineBar: Piece[] = [
  tube([0, 0, -0.42], [0, 0, 1.24], 0.03, 'steel', 'barraLibre'),
  tube([0, 0, -0.44], [0, 0, -0.18], 0.048, 'steel', 'barraLibre'),
  tube([0, 0, 1.22], [0, 0, GRIP], 0.048, 'steel', 'barraLibre'),
  ...[-0.24, -0.29].map((z): Piece => ({
    kind: 'disc',
    at: [0, 0, z],
    radius: 0.19,
    width: 0.045,
    finish: 'plate',
    part: 'discos',
  })),
];

/** El agarre en V que abraza la barra por debajo. */
const vHandle: Piece[] = [
  ...[-0.075, 0.075].map((z) => tube([-0.07, 0, z], [0.07, 0, z], 0.03, 'accent', 'barraLibre')),
  tube([0.06, -0.01, -0.075], [0.06, -0.01, 0.075], 0.026, 'accent', 'barraLibre'),
];

const landmining = bent(1, 0.8, -0.22);

export const landmineRow: Machine3D = {
  fixed: [
    {
      kind: 'block',
      at: [PIVOT[0] + 0.03, 0.035, 0],
      size: [0.24, 0.07, 0.24],
      round: 0.02,
      finish: 'frame',
      part: 'puntaFija',
    },
    {
      kind: 'tube',
      from: [PIVOT[0], 0.05, -0.05],
      to: [PIVOT[0], 0.05, 0.05],
      width: 0.09,
      finish: 'accent',
      part: 'puntaFija',
    },
  ],
  moving: [],
  person: {
    pose: (k) => {
      const turn = Math.asin((mix(0.5, 0.79, k) - PIVOT[1]) / GRIP);
      return {
        ...landmining,
        leg: feet(0.24),
        arm: {
          grip: [PIVOT[0] - Math.cos(turn) * GRIP, PIVOT[1] + Math.sin(turn) * GRIP, 0.075],
          elbow: [0.6, 1, 0.25],
          thumb: FRONT,
        },
      };
    },
    held: [
      { pieces: landmineBar, by: 'both', aim: { to: PIVOT } },
      { pieces: vHandle, by: 'both' },
    ],
    cues: { espalda: 'espalda-plana', codos: 'codos-remo', manos: 'manos-abdomen' },
  },
  parts: ['barraLibre', 'discos', 'puntaFija'],
  center: [0.24, 0.62, 0],
  radius: 0.98,
};

export const pullover: Machine3D = {
  fixed: underBody,
  moving: [],
  person: {
    pose: (k) => {
      const back = mix(-0.08, 1.35, k);
      const [x, y] = lyingShoulder;
      return {
        ...lying,
        arm: {
          grip: [x + Math.sin(back) * 0.57, y + Math.cos(back) * 0.57, 0.045],
          elbow: [-Math.cos(back) * 0.4, Math.sin(back) * 0.4, 1],
          thumb: [Math.cos(back), -Math.sin(back), 0],
        },
      };
    },
    held: [{ pieces: dumbbellAt(-0.09), by: 'both', aim: 'forearms' }],
    cues: { codos: 'codos-doblados', espalda: 'espalda-banco', pies: 'pies-firmes' },
  },
  parts: ['mancuernas', 'bancoLibre'],
  center: [0.08, 0.62, 0],
  radius: 1,
};

/** Hombros a las orejas, con los brazos estirados. */
const shrugging = (k: number): Body & Pick<Pose, 'leg'> => ({ ...standing, shrug: mix(-0.01, 0.075, k) });
const cues = { hombros: 'hombros-orejas', codos: 'codos-estirados', cabeza: 'mirada' } as const;

export const barbellShrug: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => ({ ...shrugging(k), arm: hanging(shrugging(k), -0.15, 0.27) }),
    held: [{ pieces: barbell, by: 'both' }],
    cues,
  },
  parts: ['barraLibre', 'discos'],
  yaw: FROM_BEHIND,
  center: [0, 0.93, 0],
  radius: 1.15,
};

export const dumbbellShrug: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => ({ ...shrugging(k), arm: hanging(shrugging(k), 0, 0.33, FRONT) }),
    held: dumbbells,
    cues,
  },
  parts: ['mancuernas'],
  yaw: FROM_BEHIND,
  center: [0, 0.93, 0],
  radius: 1.04,
};
