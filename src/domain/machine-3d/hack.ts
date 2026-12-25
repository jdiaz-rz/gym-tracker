// Sentadilla hack: el respaldo baja y sube con la persona por dos guías inclinadas; los pies no se mueven.
import { beam, tube } from './gear';
import { BACK_GAP, handle, onPlate, riding } from './rider';
import { type Machine3D, type Motion, type Person, type Piece, type Vec3, both } from './types';

const TILT = (50 * Math.PI) / 180;
const [COS, SIN] = [Math.cos(TILT), Math.sin(TILT)];

/** Punto de la guía: `s` metros subiendo por ella y `n` separado hacia quien la usa. */
const rail = (s: number, n: number, z = 0): Vec3 => [-0.3 + COS * s - SIN * n, 0.12 + SIN * s + COS * n, z];

const RAIL = 0.3;
/** Cuánto baja el respaldo. */
const TRAVEL = 0.42;
/** Inclinación de la plataforma: la punta de los pies queda más alta que el talón. */
const SLOPE = (30 * Math.PI) / 180;

const pad = { kind: 'block', tilt: TILT, round: 0.035, finish: 'pad' } as const;
const platform = { kind: 'block', tilt: -SLOPE, part: 'plataforma' } as const;

const fixed: Piece[] = [
  // Base, poste de atrás y tirantes.
  ...both((k) => beam([-0.76, 0.04, RAIL * k], [1.06, 0.04, RAIL * k], 0.07)),
  beam([-0.72, 0.04, -0.36], [-0.72, 0.04, 0.36], 0.07),
  beam([1, 0.04, -0.36], [1, 0.04, 0.36], 0.07),
  ...both((k) => beam([1, 0.05, RAIL * k], [1, 1.5, RAIL * k], 0.07)),
  ...both((k) => beam([0.98, 0.1, RAIL * k], rail(1.05, -0.12, RAIL * k), 0.05)),
  // Guías y lo que las sostiene.
  ...both((k) => tube(rail(0.24, 0, RAIL * k), rail(1.96, 0, RAIL * k), 0.045, 'steel')),
  ...both((k) => beam(rail(0.12, -0.1, RAIL * k), rail(2, -0.1, RAIL * k), 0.07)),
  ...[0.24, 1.96].flatMap((s) => both((k) => beam(rail(s, 0.02, RAIL * k), rail(s, -0.12, RAIL * k), 0.06))),
  beam(rail(1.96, -0.1, -RAIL), rail(1.96, -0.1, RAIL), 0.07),
  // Topes de goma al final de la guía.
  ...both((k) => tube(rail(0.27, 0, RAIL * k), rail(0.33, 0, RAIL * k), 0.075, 'rubber')),
  // Plataforma de los pies.
  { ...platform, at: [-0.5, 0.36, 0], size: [0.62, 0.035, 0.76], round: 0.012, finish: 'steel' },
  { ...platform, at: [-0.49, 0.38, 0], size: [0.56, 0.012, 0.7], round: 0.005, finish: 'rubber' },
  ...both((k) => beam([-0.68, 0.05, 0.24 * k], [-0.68, 0.43, 0.24 * k], 0.055)),
  ...both((k) => beam([-0.34, 0.05, 0.24 * k], [-0.34, 0.23, 0.24 * k], 0.055)),
];

/** Lo mismo, pero contado desde el carro. */
const car = (s: number, n: number, z = 0) => rail(s + 0.07, n, z);

const sled: Piece[] = [
  // Carro: rueda por las guías y sostiene el respaldo.
  ...both((k) => beam(car(0.88, 0.04, 0.15 * k), car(1.72, 0.04, 0.15 * k), 0.055)),
  ...[0.95, 1.64].map((s) => beam(car(s, 0.03, -RAIL), car(s, 0.03, RAIL), 0.05)),
  ...[0.95, 1.64].flatMap((s) =>
    both((k) => tube(car(s - 0.06, 0, RAIL * k), car(s + 0.06, 0, RAIL * k), 0.085, 'rubber')),
  ),
  { ...pad, at: car(1.28, 0.115), size: [0.84, 0.09, 0.36], part: 'respaldo' },
  // Hombreras.
  ...both((k) => ({ ...pad, at: car(1.54, 0.25, 0.14 * k), size: [0.1, 0.22, 0.13], part: 'hombreras' as const })),
  // Agarraderas, junto a los hombros.
  ...both((k) => tube(car(1.64, 0.03, 0.25 * k), car(1.64, 0.2, 0.25 * k), 0.03, 'steel', 'agarraderas')),
  ...both((k) => tube(car(1.64, 0.18, 0.25 * k), car(1.64, 0.33, 0.25 * k), 0.042, 'accent', 'agarraderas')),
  // Seguros, a la altura de la cadera.
  ...both((k) => tube(car(1.05, 0.04, 0.15 * k), car(1.05, 0.04, 0.25 * k), 0.036, 'steel', 'seguros')),
  ...both((k) => tube(car(1.05, 0.04, 0.25 * k), car(1.1, 0.24, 0.25 * k), 0.028, 'steel', 'seguros')),
  ...both((k) => tube(car(1.09, 0.2, 0.25 * k), car(1.12, 0.32, 0.25 * k), 0.046, 'accent', 'seguros')),
  // Ejes y discos, por detrás de las guías.
  tube(car(1.32, -0.06, -0.62), car(1.32, -0.06, 0.62), 0.05, 'steel', 'discos'),
  ...both((k) => beam(car(1.32, -0.06, 0.15 * k), car(1.32, 0.04, 0.15 * k), 0.05)),
  ...[0.42, 0.475].flatMap((z) =>
    both((k) => ({
      kind: 'disc',
      at: car(1.32, -0.06, z * k),
      radius: 0.225,
      width: 0.045,
      finish: 'plate',
      part: 'discos',
    })),
  ),
];

const ride: Motion = { pieces: sled, travel: [-COS * TRAVEL, -SIN * TRAVEL, 0] };
const hips = riding(ride, car(0.89, 0.16 + BACK_GAP));
const hand = riding(ride, handle(ride, 'agarraderas'));

/** Recostado en el respaldo, con los hombros bajo las hombreras. */
const squatter: Person = {
  pose: (k) => ({
    hips: hips(k),
    lean: TILT - Math.PI / 2,
    leg: onPlate([-0.45, 0.36, 0.16], SLOPE, [-1, 0.6, 0.2]),
    arm: { grip: hand(k), elbow: [-0.5, -1, 0.5], thumb: [-SIN, COS, 0] },
  }),
  held: [],
  cues: { rodillas: 'rodillas-punta', espalda: 'espalda-pegada', pies: 'pies-completos' },
};

export const hackSquat: Machine3D = {
  fixed,
  moving: [ride],
  person: squatter,
  parts: ['plataforma', 'respaldo', 'hombreras', 'agarraderas', 'seguros', 'discos'],
  tips: { plataforma: 'plataforma-quieta', respaldo: 'respaldo-contigo' },
  center: [0.14, 0.8, 0],
  radius: 1.32,
};
