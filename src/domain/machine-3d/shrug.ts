// Encogimientos en máquina: de pie entre dos brazos con discos que giran desde atrás.
import { mix } from '../figure-3d/space';
import { type At, beam, facing, tube } from './gear';
import { handle, onPlate, riding } from './rider';
import { type Machine3D, type Motion, both } from './types';

/** Se ve desde atrás para que los discos no tapen las manijas. */
const at: At = facing(0.15, -1);

const SIDE = 0.4;
const PIVOT = [-0.72, 0.85] as const;
const HANDS = 0.86;
const PLATES = 1.24;
const START = (4 * Math.PI) / 180;
const SWEEP = (7 * Math.PI) / 180;

const arm = (d: number, side: number) => at(PIVOT[0] + Math.cos(START) * d, PIVOT[1] + Math.sin(START) * d, side);

const lift: Motion = {
  pieces: [
    ...both((k) => beam(arm(0, SIDE * k), arm(PLATES + 0.05, SIDE * k), 0.055)),
    // Manijas paralelas al cuerpo, por dentro de los brazos.
    ...[-0.09, 0.09].flatMap((d) =>
      both((k) => tube(arm(HANDS + d, SIDE * k), arm(HANDS + d, (SIDE - 0.09) * k), 0.026, 'steel', 'manijas')),
    ),
    ...both((k) =>
      tube(arm(HANDS - 0.1, (SIDE - 0.09) * k), arm(HANDS + 0.1, (SIDE - 0.09) * k), 0.044, 'accent', 'manijas'),
    ),
    ...both((k) => tube(arm(PLATES, SIDE * k), arm(PLATES, (SIDE + 0.3) * k), 0.05, 'steel', 'discos')),
    ...[0.1, 0.155].flatMap((z) =>
      both((k) => ({
        kind: 'disc',
        at: arm(PLATES, (SIDE + z) * k),
        radius: 0.225,
        width: 0.045,
        finish: 'plate',
        part: 'discos',
      })),
    ),
  ],
  travel: [0, 0, 0],
  turn: { pivot: at(...PIVOT), angle: -SWEEP },
};
const hand = riding(lift, handle(lift, 'manijas'));

export const shrug: Machine3D = {
  fixed: [
    ...both((k) => beam(at(-0.76, 0.04, SIDE * k), at(0.7, 0.04, SIDE * k), 0.07)),
    beam(at(-0.72, 0.04, -SIDE), at(-0.72, 0.04, SIDE), 0.07),
    beam(at(0.66, 0.04, -SIDE), at(0.66, 0.04, SIDE), 0.07),
    // Eje de los brazos.
    ...both((k) =>
      beam(at(PIVOT[0], 0.05, (SIDE - 0.07) * k), at(PIVOT[0], PIVOT[1] + 0.04, (SIDE - 0.07) * k), 0.055),
    ),
    tube(at(...PIVOT, -SIDE - 0.05), at(...PIVOT, SIDE + 0.05), 0.045, 'steel'),
    // Descansos donde se apoyan los brazos al terminar.
    ...both((k) => beam(at(0.34, 0.05, SIDE * k), at(0.34, 0.84, SIDE * k), 0.05)),
    ...both((k) => tube(at(0.34, 0.84, SIDE * k), at(0.34, 0.89, SIDE * k), 0.06, 'rubber')),
    { kind: 'block', at: at(0.12, 0.05), size: [0.5, 0.04, 0.62], round: 0.012, finish: 'rubber', part: 'apoyapies' },
  ],
  moving: [lift],
  person: {
    pose: (k) => ({
      hips: at(0.12, 0.965),
      lean: 0,
      shrug: mix(-0.015, 0.075, k),
      leg: onPlate([at(0.16, 0)[0], 0.07, 0.13], 0, [-1, 0, 0.2]),
      arm: { grip: hand(k), elbow: [1, 0, 0.35], thumb: [-1, 0, 0] },
    }),
    held: [],
    cues: { hombros: 'hombros-orejas', codos: 'codos-estirados', espalda: 'cuerpo-derecho' },
  },
  parts: ['manijas', 'apoyapies', 'discos'],
  tips: { manijas: 'manijas-encoger' },
  yaw: 0.65,
  center: [0, 0.86, 0],
  radius: 1.35,
};
