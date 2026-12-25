// Remo en T con apoyo de pecho: dos brazos con discos giran desde atrás de los pies; se jalan hacia el pecho.
import { type At, beam, facing, tube } from './gear';
import { mix } from '../figure-3d/space';
import { PALMS_DOWN, handle, onPlate, riding } from './rider';
import { type Machine3D, type Motion, type Person, type Piece, both } from './types';

/** El frente es hacia donde apunta la cabeza. Se ve desde atrás para que los discos no tapen el apoyo ni las manijas. */
const at: At = facing(0.2, -1);

const SIDE = 0.25;
const PIVOT = [-0.75, 0.22] as const;
/** Del eje a las manos y a los discos. */
const HANDS = 1.4;
const PLATES = 1.78;
const START = (11 * Math.PI) / 180;
const SWEEP = (16 * Math.PI) / 180;

const arm = (d: number, side: number, off = 0) =>
  at(
    PIVOT[0] + Math.cos(START) * d - Math.sin(START) * off,
    PIVOT[1] + Math.sin(START) * d + Math.cos(START) * off,
    side,
  );

const fixed: Piece[] = [
  // Base.
  beam(at(-0.8, 0.04), at(1.1, 0.04), 0.08),
  beam(at(1.08, 0.04, -0.34), at(1.08, 0.04, 0.34), 0.08),
  beam(at(-0.78, 0.04, -0.34), at(-0.78, 0.04, 0.34), 0.08),
  // Eje de los brazos.
  ...both((k) => beam(at(PIVOT[0], 0.05, 0.16 * k), at(PIVOT[0], PIVOT[1] + 0.04, 0.16 * k), 0.055)),
  tube(at(...PIVOT, -SIDE - 0.05), at(...PIVOT, SIDE + 0.05), 0.045, 'steel'),
  // Descansos donde se apoyan los brazos al terminar.
  beam(at(0.32, 0.04, -SIDE), at(0.32, 0.04, SIDE), 0.06),
  ...both((k) => beam(at(0.32, 0.05, SIDE * k), at(0.32, 0.36, SIDE * k), 0.05)),
  ...both((k) => tube(at(0.32, 0.36, SIDE * k), at(0.32, 0.395, SIDE * k), 0.06, 'rubber')),
  // Plataforma de los pies.
  { kind: 'block', at: at(-0.46, 0.12), size: [0.36, 0.035, 0.42], round: 0.012, finish: 'steel', part: 'apoyapies' },
  { kind: 'block', at: at(-0.46, 0.142), size: [0.32, 0.012, 0.38], round: 0.005, finish: 'rubber', part: 'apoyapies' },
  // Apoyo del pecho, que sube y baja por su poste.
  beam(at(0.62, 0.05), at(0.62, 0.55), 0.08),
  beam(at(0.62, 0.5), at(0.62, 0.77), 0.055, 'steel', 'pechera'),
  tube(at(0.62, 0.5, 0.04), at(0.62, 0.5, 0.1), 0.028, 'steel', 'pechera'),
  tube(at(0.62, 0.5, 0.09), at(0.62, 0.5, 0.13), 0.05, 'accent', 'pechera'),
  {
    kind: 'block',
    at: at(0.57, 0.84),
    size: [0.52, 0.09, 0.26],
    tilt: -Math.PI / 4,
    round: 0.035,
    finish: 'pad',
    part: 'pechera',
  },
];

const arms: Piece[] = [
  ...both((k) => beam(arm(0, SIDE * k), arm(PLATES + 0.05, SIDE * k), 0.055)),
  beam(arm(0.12, -SIDE), arm(0.12, SIDE), 0.05),
  // Manijas, por fuera de los brazos.
  ...both((k) => tube(arm(HANDS, SIDE * k), arm(HANDS, (SIDE + 0.19) * k), 0.042, 'accent', 'manijas')),
  // Ejes y discos.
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
];

const lift: Motion = { pieces: arms, travel: [0, 0, 0], turn: { pivot: at(...PIVOT), angle: -SWEEP } };
const hand = riding(lift, handle(lift, 'manijas'));

/** De pie en la plataforma, con el pecho acostado en el apoyo. */
const rower: Person = {
  pose: (k) => ({
    hips: at(0.15, 0.665),
    lean: Math.PI / 4,
    nod: mix(-0.1, -0.35, k),
    leg: onPlate([at(-0.44, 0)[0], 0.148, 0.13], 0, [-1, 0.2, 0.1]),
    arm: { grip: hand(k), elbow: [0.5, 1, 0.5], thumb: PALMS_DOWN },
  }),
  held: [],
  cues: { codos: 'codos-remo', espalda: 'pecho-apoyado', cabeza: 'mirada' },
};

export const tRow: Machine3D = {
  fixed,
  moving: [lift],
  person: rower,
  parts: ['pechera', 'manijas', 'apoyapies', 'discos'],
  tips: { manijas: 'manijas-jalar', pechera: 'pechera-remo' },
  yaw: 0.65,
  center: [0, 0.66, 0],
  radius: 1.25,
};
