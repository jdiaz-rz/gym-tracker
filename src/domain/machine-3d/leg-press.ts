// Prensa de piernas a 45°.
import { onPlate } from './rider';
import { towardStack } from './toward';
import { type Machine3D, type Vec3, both, moved } from './types';

const DIAG = Math.SQRT1_2;

/** Punto de la guía a 45°: `s` metros subiendo por ella y `n` separado hacia arriba. */
const rail = (s: number, n: number, z: number): Vec3 => [0.42 + DIAG * (s - n), 0.3 + DIAG * (s + n), z];

/** Dónde está la plataforma con las piernas estiradas y cuánto baja por la guía. */
const PRESS_TOP = 0.61;
const PRESS_TRAVEL = 0.4;
const RECLINE = (40 * Math.PI) / 180;

/** Punto del respaldo a `d` metros de la cadera. */
const back = (d: number, z = 0): Vec3 => [-0.27 - Math.cos(RECLINE) * d, 0.37 + Math.sin(RECLINE) * d, z];

const machine: Machine3D = {
  fixed: [
    // Base en el piso.
    ...both((k) => ({
      kind: 'tube',
      from: [0.3, 0.04, 0.3 * k],
      to: [1.62, 0.04, 0.3 * k],
      width: 0.07,
      square: true,
      finish: 'frame',
    })),
    { kind: 'tube', from: [-0.98, 0.04, 0], to: [0.42, 0.04, 0], width: 0.08, square: true, finish: 'frame' },
    { kind: 'tube', from: [-0.95, 0.04, -0.32], to: [-0.95, 0.04, 0.32], width: 0.07, square: true, finish: 'frame' },
    { kind: 'tube', from: [0.42, 0.04, -0.33], to: [0.42, 0.04, 0.33], width: 0.07, square: true, finish: 'frame' },
    { kind: 'tube', from: [1.5, 0.04, -0.33], to: [1.5, 0.04, 0.33], width: 0.07, square: true, finish: 'frame' },
    // Guías a 45° y la estructura que las sostiene.
    ...both((k) => ({
      kind: 'tube',
      from: rail(0, 0, 0.3 * k),
      to: rail(1.62, 0, 0.3 * k),
      width: 0.045,
      finish: 'steel',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: rail(-0.05, -0.1, 0.3 * k),
      to: rail(1.66, -0.1, 0.3 * k),
      width: 0.07,
      square: true,
      finish: 'frame',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: rail(0, 0.02, 0.3 * k),
      to: rail(0, -0.12, 0.3 * k),
      width: 0.06,
      square: true,
      finish: 'frame',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: rail(1.62, 0.02, 0.3 * k),
      to: rail(1.62, -0.12, 0.3 * k),
      width: 0.06,
      square: true,
      finish: 'frame',
    })),
    {
      kind: 'tube',
      from: rail(1.62, -0.1, -0.3),
      to: rail(1.62, -0.1, 0.3),
      width: 0.07,
      square: true,
      finish: 'frame',
    },
    ...both((k) => ({
      kind: 'tube',
      from: [0.49, 0.05, 0.3 * k],
      to: [0.49, 0.24, 0.3 * k],
      width: 0.07,
      square: true,
      finish: 'frame',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: [1.5, 0.05, 0.3 * k],
      to: [1.5, 1.22, 0.3 * k],
      width: 0.07,
      square: true,
      finish: 'frame',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: [1.48, 0.1, 0.3 * k],
      to: [1, 0.72, 0.3 * k],
      width: 0.05,
      square: true,
      finish: 'frame',
    })),
    // Topes de goma al final de la guía.
    ...both((k) => ({
      kind: 'tube',
      from: rail(0.02, 0, 0.3 * k),
      to: rail(0.08, 0, 0.3 * k),
      width: 0.075,
      finish: 'rubber',
    })),
    // Asiento y respaldo.
    { kind: 'tube', from: [-0.08, 0.05, 0], to: [-0.08, 0.27, 0], width: 0.08, square: true, finish: 'frame' },
    {
      kind: 'block',
      at: [-0.06, 0.32, 0],
      size: [0.42, 0.09, 0.46],
      tilt: 0.16,
      round: 0.035,
      finish: 'pad',
      part: 'asiento',
    },
    {
      kind: 'block',
      at: back(0.42),
      size: [0.78, 0.1, 0.48],
      tilt: -RECLINE,
      round: 0.04,
      finish: 'pad',
      part: 'respaldo',
    },
    {
      kind: 'block',
      at: [back(0.92)[0], back(0.92)[1], 0],
      size: [0.19, 0.11, 0.3],
      tilt: -RECLINE,
      round: 0.04,
      finish: 'pad',
      part: 'respaldo',
    },
    { kind: 'tube', from: [-0.3, 0.27, 0], to: [-0.98, 0.84, 0], width: 0.06, square: true, finish: 'frame' },
    {
      kind: 'tube',
      from: [-0.7, 0.05, 0],
      to: [-0.7, 0.58, 0],
      width: 0.06,
      square: true,
      finish: 'steel',
      part: 'respaldo',
    },
    {
      kind: 'tube',
      from: [-0.7, 0.36, 0.02],
      to: [-0.7, 0.36, 0.12],
      width: 0.045,
      finish: 'accent',
      part: 'respaldo',
    },
    // Manijas a los lados del asiento.
    { kind: 'tube', from: [-0.08, 0.2, -0.32], to: [-0.08, 0.2, 0.32], width: 0.04, finish: 'steel' },
    ...both((k) => ({
      kind: 'tube',
      from: [-0.08, 0.2, 0.32 * k],
      to: [-0.14, 0.4, 0.32 * k],
      width: 0.035,
      finish: 'steel',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: [-0.14, 0.4, 0.32 * k],
      to: [-0.1, 0.52, 0.32 * k],
      width: 0.05,
      finish: 'rubber',
    })),
    // Palancas de seguridad.
    ...both((k) => ({
      kind: 'tube',
      from: [0.42, 0.24, 0.33 * k],
      to: [0.42, 0.24, 0.42 * k],
      width: 0.05,
      finish: 'steel',
      part: 'seguros',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: [0.42, 0.24, 0.41 * k],
      to: [0.27, 0.52, 0.41 * k],
      width: 0.03,
      finish: 'steel',
      part: 'seguros',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: [0.29, 0.48, 0.41 * k],
      to: [0.23, 0.6, 0.41 * k],
      width: 0.048,
      finish: 'accent',
      part: 'seguros',
    })),
  ],
  moving: [
    {
      travel: [-DIAG * PRESS_TRAVEL, -DIAG * PRESS_TRAVEL, 0],
      pieces: [
        {
          kind: 'block',
          at: rail(PRESS_TOP, 0.37, 0),
          size: [0.04, 0.6, 0.66],
          tilt: Math.PI / 4,
          round: 0.015,
          finish: 'steel',
          part: 'plataforma',
        },
        {
          kind: 'block',
          at: rail(PRESS_TOP - 0.024, 0.37, 0),
          size: [0.012, 0.54, 0.6],
          tilt: Math.PI / 4,
          round: 0.005,
          finish: 'rubber',
          part: 'plataforma',
        },
        // Carro: rueda por las guías y sostiene la plataforma.
        ...both((k) => ({
          kind: 'tube',
          from: rail(PRESS_TOP, 0.08, 0.22 * k),
          to: rail(PRESS_TOP + 0.62, 0.08, 0.22 * k),
          width: 0.06,
          square: true,
          finish: 'frame',
        })),
        ...both((k) => ({
          kind: 'tube',
          from: rail(PRESS_TOP + 0.02, 0.6, 0.22 * k),
          to: rail(PRESS_TOP + 0.6, 0.1, 0.22 * k),
          width: 0.05,
          square: true,
          finish: 'frame',
        })),
        {
          kind: 'tube',
          from: rail(PRESS_TOP + 0.6, 0.08, -0.25),
          to: rail(PRESS_TOP + 0.6, 0.08, 0.25),
          width: 0.06,
          square: true,
          finish: 'frame',
        },
        ...[0.08, 0.54].flatMap((s) =>
          both((k) => ({
            kind: 'tube',
            from: rail(PRESS_TOP + s - 0.06, 0, 0.3 * k),
            to: rail(PRESS_TOP + s + 0.06, 0, 0.3 * k),
            width: 0.085,
            finish: 'rubber',
          })),
        ),
        // Ejes y discos.
        {
          kind: 'tube',
          from: rail(PRESS_TOP + 0.32, 0.2, -0.6),
          to: rail(PRESS_TOP + 0.32, 0.2, 0.6),
          width: 0.05,
          finish: 'steel',
          part: 'discos',
        },
        ...[0.4, 0.455].flatMap((z) =>
          both((k) => ({
            kind: 'disc',
            at: rail(PRESS_TOP + 0.32, 0.2, z * k),
            radius: 0.225,
            width: 0.045,
            finish: 'plate',
            part: 'discos',
          })),
        ),
      ],
    },
  ],
  parts: ['respaldo', 'asiento', 'plataforma', 'discos', 'seguros'],
  tips: { plataforma: 'plataforma-baja' },
  center: [0.3, 0.72, 0],
  radius: 1.45,
};

/** Recostado, con los pies en la plataforma que baja hacia él. */
export const legPress45: Machine3D = towardStack(
  machine,
  (f, y, side = 0) => [f, y, side],
  ([sled], p) => ({
    pose: (k) => ({
      hips: p(-0.1, 0.455),
      lean: RECLINE - Math.PI / 2,
      leg: onPlate(moved(sled, p(...rail(PRESS_TOP - 0.03, 0.33, 0.15)), k), (3 * Math.PI) / 4, [-0.5, 1, 0.2]),
      arm: { grip: p(-0.12, 0.46, 0.32), elbow: [1, 0, 0.5], thumb: [-0.3, 0.95, 0] },
    }),
    held: [],
    cues: { rodillas: 'rodillas-sin-trabar', espalda: 'espalda-pegada', pies: 'pies-completos' },
  }),
);
