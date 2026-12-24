// Los bancos, soportes y barras fijas de los ejercicios libres.
import { beam, tube } from '../machine-3d/gear';
import { type Piece, type Vec3, both } from '../machine-3d/types';

/** Pata con su base atravesada. */
const foot = (x: number, z: number): Piece[] => [
  beam([x, 0.04, z], [x, 0.35, z], 0.06, 'frame', 'bancoLibre'),
  beam([x, 0.03, z - 0.24], [x, 0.03, z + 0.24], 0.055, 'frame', 'bancoLibre'),
];

export const BENCH = 0.46;

/** Banco plano a lo largo, de `from` a `to`, corrido `z` hacia un lado. */
export const flatBench = (from: number, to: number, z = 0): Piece[] => [
  {
    kind: 'block',
    at: [(from + to) / 2, BENCH - 0.04, z],
    size: [to - from, 0.08, 0.28],
    round: 0.035,
    finish: 'pad',
    part: 'bancoLibre',
  },
  beam([from + 0.15, 0.35, z], [to - 0.15, 0.35, z], 0.06, 'frame', 'bancoLibre'),
  ...[from + 0.18, to - 0.18].flatMap((x) => foot(x, z)),
];

/** Banco plano atravesado, visto de lado a lado. */
export const crossBench = (x: number): Piece[] => [
  {
    kind: 'block',
    at: [x, BENCH - 0.04, 0],
    size: [0.28, 0.08, 1.1],
    round: 0.035,
    finish: 'pad',
    part: 'bancoLibre',
  },
  beam([x, 0.35, -0.4], [x, 0.35, 0.4], 0.06, 'frame', 'bancoLibre'),
  ...both((k) => beam([x, 0.04, 0.36 * k], [x, 0.35, 0.36 * k], 0.06, 'frame', 'bancoLibre')),
  ...both((k) => beam([x - 0.2, 0.03, 0.36 * k], [x + 0.2, 0.03, 0.36 * k], 0.055, 'frame', 'bancoLibre')),
];

/** Banco con el respaldo levantado `rise` radianes; se dobla en `x`. Es donde apoya `onBench`. */
export const inclineBench = (x: number, rise: number): Piece[] => {
  const [sin, cos] = [Math.sin(rise), Math.cos(rise)];
  const back = (along: number, down: number): Vec3 => [
    x + cos * along + sin * down,
    BENCH + sin * along - cos * down,
    0,
  ];
  const prop = back(0.5, 0.09);
  return [
    {
      kind: 'block',
      at: [x - 0.17, BENCH - 0.04, 0],
      size: [0.34, 0.08, 0.28],
      round: 0.035,
      finish: 'pad',
      part: 'bancoLibre',
    },
    {
      kind: 'block',
      at: back(0.44, 0.04),
      size: [0.84, 0.08, 0.28],
      tilt: rise,
      round: 0.035,
      finish: 'pad',
      part: 'bancoLibre',
    },
    beam(back(0.05, 0.1), back(0.72, 0.1), 0.05, 'frame', 'bancoLibre'),
    beam([x - 0.28, 0.34, 0], [x + 0.12, 0.34, 0], 0.06, 'frame', 'bancoLibre'),
    beam(prop, [x + 0.36, 0.06, 0], 0.05, 'frame', 'bancoLibre'),
    beam([x - 0.2, 0.05, 0], [x + 0.4, 0.05, 0], 0.06, 'frame', 'bancoLibre'),
    ...foot(x - 0.2, 0),
    beam([x + 0.4, 0.03, -0.24], [x + 0.4, 0.03, 0.24], 0.055, 'frame', 'bancoLibre'),
  ];
};

/** Banco que baja hacia la cabeza `drop` radianes, con los rodillos que sostienen las piernas. */
export const declineBench = (x: number, y: number, drop: number): Piece[] => {
  const [sin, cos] = [Math.sin(drop), Math.cos(drop)];
  const on = (along: number, down: number, z = 0): Vec3 => [
    x + cos * along - sin * down,
    y - sin * along - cos * down,
    z,
  ];
  const [low, high] = [on(0.95, 0.1), on(0.08, 0.1)];
  return [
    {
      kind: 'block',
      at: on(0.45, 0.04),
      size: [1.2, 0.08, 0.28],
      tilt: -drop,
      round: 0.035,
      finish: 'pad',
      part: 'bancoLibre',
    },
    beam(high, low, 0.06, 'frame', 'bancoLibre'),
    ...both((k) => tube([x - 0.41, y - 0.21, 0.05 * k], [x - 0.41, y - 0.21, 0.24 * k], 0.09, 'pad', 'bancoLibre')),
    beam([x - 0.41, y - 0.21, -0.06], [x - 0.41, y - 0.21, 0.06], 0.04, 'frame', 'bancoLibre'),
    beam([x - 0.41, y - 0.21, 0], [high[0], y - 0.3, 0], 0.045, 'frame', 'bancoLibre'),
    beam([low[0], 0.04, 0], low, 0.06, 'frame', 'bancoLibre'),
    beam([high[0], 0.04, 0], high, 0.06, 'frame', 'bancoLibre'),
    ...[low[0], high[0]].map((at): Piece => beam([at, 0.03, -0.24], [at, 0.03, 0.24], 0.055, 'frame', 'bancoLibre')),
  ];
};

/** Asiento con el apoyo inclinado para los brazos; el apoyo pasa por `top` y baja `slope` radianes hacia el frente. */
export const preacherBench = (top: Vec3, slope: number): Piece[] => {
  const [sin, cos] = [Math.sin(slope), Math.cos(slope)];
  const pad = (along: number, down: number): Vec3 => [
    top[0] - cos * along + sin * down,
    top[1] - sin * along - cos * down,
    0,
  ];
  const post = pad(0.16, 0.09)[0];
  return [
    {
      kind: 'block',
      at: pad(0.17, 0.035),
      size: [0.36, 0.07, 0.56],
      tilt: slope,
      round: 0.03,
      finish: 'pad',
      part: 'apoyoBrazos',
    },
    beam([post, 0.04, 0], pad(0.16, 0.08), 0.06, 'frame', 'apoyoBrazos'),
    {
      kind: 'block',
      at: [0.04, BENCH - 0.04, 0],
      size: [0.34, 0.08, 0.34],
      round: 0.035,
      finish: 'pad',
      part: 'bancoLibre',
    },
    beam([0.04, 0.04, 0], [0.04, BENCH - 0.07, 0], 0.06, 'frame', 'bancoLibre'),
    beam([post, 0.05, 0], [0.04, 0.05, 0], 0.06, 'frame', 'bancoLibre'),
    beam([post, 0.03, -0.26], [post, 0.03, 0.26], 0.055, 'frame', 'bancoLibre'),
    beam([0.04, 0.03, -0.26], [0.04, 0.03, 0.26], 0.055, 'frame', 'bancoLibre'),
  ];
};

/** Barra alta para colgarse. */
export const pullUpBar = (y: number): Piece[] => [
  tube([0, y, -0.68], [0, y, 0.68], 0.032, 'steel', 'barraFija'),
  ...both((k) => beam([0, 0.04, 0.7 * k], [0, y + 0.04, 0.7 * k], 0.06, 'frame', 'barraFija')),
  ...both((k) => beam([-0.4, 0.03, 0.7 * k], [0.4, 0.03, 0.7 * k], 0.06, 'frame', 'barraFija')),
];

/** Dos barras paralelas a lo largo, a `z` del centro. */
export const dipBars = (y: number, z: number): Piece[] => [
  ...both((k) => tube([-0.32, y, z * k], [0.42, y, z * k], 0.036, 'steel', 'paralelas')),
  ...both((k) => beam([0.4, 0.04, z * k], [0.4, y, z * k], 0.06, 'frame', 'paralelas')),
  ...both((k) => beam([-0.35, 0.03, z * k], [0.62, 0.03, z * k], 0.06, 'frame', 'paralelas')),
  beam([0.6, 0.03, -z], [0.6, 0.03, z], 0.06, 'frame', 'paralelas'),
];

/** Dos postes con sus ganchos, donde descansa la barra a la altura `y`. Los ganchos miran hacia la persona. */
export const uprights = (x: number, y: number): Piece[] => [
  ...both((k) => beam([x, 0.04, 0.56 * k], [x, y + 0.06, 0.56 * k], 0.06, 'frame', 'soportes')),
  ...both((k) => beam([x - 0.28, 0.03, 0.56 * k], [x + 0.28, 0.03, 0.56 * k], 0.06, 'frame', 'soportes')),
  ...both((k) => beam([x - 0.02, y - 0.03, 0.56 * k], [x - 0.12, y - 0.03, 0.56 * k], 0.035, 'accent', 'soportes')),
  ...both((k) => beam([x - 0.12, y - 0.04, 0.56 * k], [x - 0.12, y + 0.02, 0.56 * k], 0.03, 'accent', 'soportes')),
  beam([x, 0.03, -0.56], [x, 0.03, 0.56], 0.06, 'frame', 'soportes'),
];
