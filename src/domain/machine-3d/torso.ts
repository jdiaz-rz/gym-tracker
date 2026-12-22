// Máquinas de placas en las que se trabaja el torso sentado: extensión lumbar, crunch abdominal y pullover.
import { adjustableSeat, beam, facing } from './gear';
import { lever } from './lever';
import { type Machine3D, type Piece, both } from './types';

const at = facing(0.42, -1);

/** Base con su travesaño de adelante. */
const base = (front: number): Piece[] => [
  beam(at(-0.45, 0.04), at(front, 0.04), 0.08),
  beam(at(front - 0.02, 0.04, -0.32), at(front - 0.02, 0.04, 0.32), 0.08),
];

const seat = (f: number): Piece[] => [
  beam(at(f, 0.05), at(f, 0.46), 0.08),
  { kind: 'block', at: at(f, 0.5), size: [0.4, 0.08, 0.38], round: 0.035, finish: 'pad', part: 'asiento' },
];

/** Plataforma inclinada para los pies. */
const footrest = (f: number): Piece[] => [
  beam(at(f, 0.05), at(f, 0.17), 0.06),
  {
    kind: 'block',
    at: at(f, 0.19),
    size: [0.26, 0.03, 0.5],
    tilt: -0.45,
    round: 0.01,
    finish: 'rubber',
    part: 'apoyapies',
  },
];

const backrest = (f: number, y: number, length: number, tilt: number): Piece => ({
  kind: 'block',
  at: at(f, y),
  size: [0.09, length, 0.34],
  tilt,
  round: 0.035,
  finish: 'pad',
  part: 'respaldo',
});

/** Extensión lumbar: el rodillo va detrás de la espalda y se empuja hacia atrás. */
function backExtension(): Machine3D {
  const work = lever({
    at,
    joint: [0.54, 0.66],
    from: 60,
    to: 110,
    reach: 0.52,
    off: 0.16,
    tip: 'rodillo',
    brace: [-0.22, -0.18],
  });
  return {
    ...work,
    fixed: [...work.fixed, ...base(1.2), beam(at(0.32, 0.05), at(0.32, 0.48), 0.07), ...seat(0.64), ...footrest(1.08)],
    parts: ['rodillo', 'eje', 'asiento', 'apoyapies', 'placas', 'pasador'],
    tips: { rodillo: 'rodillo-espalda', eje: 'eje-cadera' },
    center: [-0.06, 0.74, 0],
    radius: 1.22,
  };
}

/** Crunch: el rodillo va en el pecho y el torso se dobla hacia adelante. */
function crunch(): Machine3D {
  const work = lever({
    at,
    joint: [0.52, 0.76],
    from: 94,
    to: 46,
    reach: 0.38,
    off: -0.2,
    tip: 'rodillo',
    brace: [-0.24, -0.1],
  });
  return {
    ...work,
    fixed: [
      ...work.fixed,
      ...base(1.2),
      beam(at(0.28, 0.05), at(0.28, 0.98), 0.07),
      backrest(0.355, 0.8, 0.48, -0.08),
      ...seat(0.62),
      ...footrest(1.08),
    ],
    parts: ['rodillo', 'eje', 'respaldo', 'asiento', 'apoyapies', 'placas', 'pasador'],
    tips: { rodillo: 'rodillo-pecho', eje: 'eje-cintura' },
    center: [-0.06, 0.74, 0],
    radius: 1.22,
  };
}

/** Pullover: la barra pasa por encima de la cabeza y baja hasta el abdomen. */
function pullover(): Machine3D {
  const work = lever({
    at,
    joint: [0.44, 1.14],
    from: 112,
    to: -42,
    reach: 0.56,
    tip: 'manijas',
    side: 0.36,
    brace: [0, -0.84],
    top: 1.7,
    rise: 0.42,
  });
  return {
    ...work,
    fixed: [
      ...work.fixed,
      ...base(1),
      beam(at(0.44, 0.04, -0.36), at(0.44, 0.04, 0.36), 0.06),
      ...both((k) => beam(at(0.44, 0.05, 0.32 * k), at(0.44, 0.3, 0.32 * k), 0.05)),
      beam(at(0.24, 0.05), at(0.24, 1.15), 0.07),
      backrest(0.33, 0.92, 0.7, -0.08),
      ...adjustableSeat(at, 0.62),
    ],
    parts: ['manijas', 'eje', 'asiento', 'respaldo', 'placas', 'pasador'],
    tips: { manijas: 'manijas-bajar', eje: 'eje-hombro', asiento: 'asiento-eje' },
    center: [0, 0.86, 0],
    radius: 1.3,
  };
}

export const TORSO_MODELS: Record<string, Machine3D> = {
  'extension-lumbar.maquina': backExtension(),
  'curl-abdomen.maquina': crunch(),
  'pull-over.maquina': pullover(),
};
