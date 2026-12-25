// El cuerpo de Progreso: figura neutra de facetas rectas, con los 19 músculos de la app sobre una base oscura.
import type { Patch, Row, Segment } from './mesh';

const torso: Segment = {
  sides: 16,
  mirrored: false,
  rings: [
    { y: 1.6, wide: 0.052, front: 0.05, back: 0.056, z: 0.005 },
    { y: 1.545, wide: 0.058, front: 0.05, back: 0.06 },
    { y: 1.51, wide: 0.1, front: 0.055, back: 0.075 },
    { y: 1.475, wide: 0.165, front: 0.075, back: 0.09 },
    { y: 1.42, wide: 0.19, front: 0.1, back: 0.105 },
    { y: 1.34, wide: 0.186, front: 0.112, back: 0.11 },
    { y: 1.25, wide: 0.166, front: 0.102, back: 0.098 },
    { y: 1.15, wide: 0.142, front: 0.09, back: 0.082 },
    { y: 1.08, wide: 0.136, front: 0.086, back: 0.078 },
    { y: 1.0, wide: 0.152, front: 0.088, back: 0.092 },
    { y: 0.92, wide: 0.17, front: 0.09, back: 0.108 },
    { y: 0.85, wide: 0.166, front: 0.082, back: 0.1 },
    { y: 0.8, wide: 0.135, front: 0.055, back: 0.085 },
    { y: 0.77, wide: 0.07, front: 0.03, back: 0.04 },
  ],
};

const head: Segment = {
  sides: 16,
  mirrored: false,
  plain: true,
  rings: [
    { y: 1.822, wide: 0.02, front: 0.025, back: 0.035, z: -0.006 },
    { y: 1.808, wide: 0.05, front: 0.056, back: 0.07, z: -0.004 },
    { y: 1.77, wide: 0.072, front: 0.08, back: 0.096 },
    { y: 1.725, wide: 0.076, front: 0.088, back: 0.1 },
    { y: 1.685, wide: 0.071, front: 0.084, back: 0.088 },
    { y: 1.645, wide: 0.062, front: 0.084, back: 0.066 },
    { y: 1.61, wide: 0.05, front: 0.083, back: 0.045 },
    { y: 1.588, wide: 0.03, front: 0.074, back: 0.03 },
  ],
};

const arm: Segment = {
  sides: 12,
  mirrored: true,
  rings: [
    { y: 1.495, x: 0.205, wide: 0.03, front: 0.034, back: 0.034 },
    { y: 1.475, x: 0.212, wide: 0.052, front: 0.054, back: 0.054 },
    { y: 1.43, x: 0.222, wide: 0.063, front: 0.064, back: 0.064 },
    { y: 1.37, x: 0.234, wide: 0.058, front: 0.06, back: 0.062 },
    { y: 1.3, x: 0.247, wide: 0.047, front: 0.054, back: 0.056 },
    { y: 1.22, x: 0.262, wide: 0.043, front: 0.052, back: 0.053 },
    { y: 1.15, x: 0.275, wide: 0.037, front: 0.039, back: 0.041 },
    { y: 1.11, x: 0.283, wide: 0.041, front: 0.04, back: 0.038 },
    { y: 1.05, x: 0.294, wide: 0.043, front: 0.041, back: 0.038 },
    { y: 0.97, x: 0.309, z: 0.006, wide: 0.033, front: 0.032, back: 0.031 },
    { y: 0.9, x: 0.321, z: 0.012, wide: 0.024, front: 0.027, back: 0.026 },
    { y: 0.875, x: 0.325, z: 0.014, wide: 0.02, front: 0.027, back: 0.026 },
  ],
};

const leg: Segment = {
  sides: 14,
  mirrored: true,
  rings: [
    { y: 0.95, x: 0.1, wide: 0.062, front: 0.07, back: 0.08 },
    { y: 0.88, x: 0.1, wide: 0.09, front: 0.09, back: 0.098 },
    { y: 0.78, x: 0.103, wide: 0.097, front: 0.099, back: 0.094 },
    { y: 0.68, x: 0.106, wide: 0.09, front: 0.094, back: 0.088 },
    { y: 0.58, x: 0.107, wide: 0.075, front: 0.079, back: 0.073 },
    { y: 0.5, x: 0.107, wide: 0.058, front: 0.062, back: 0.057 },
    { y: 0.45, x: 0.107, wide: 0.054, front: 0.055, back: 0.054 },
    { y: 0.38, x: 0.109, wide: 0.059, front: 0.049, back: 0.071 },
    { y: 0.31, x: 0.11, wide: 0.056, front: 0.045, back: 0.071 },
    { y: 0.22, x: 0.11, wide: 0.043, front: 0.038, back: 0.052 },
    { y: 0.13, x: 0.11, wide: 0.032, front: 0.034, back: 0.038 },
    { y: 0.075, x: 0.111, wide: 0.031, front: 0.034, back: 0.038 },
  ],
};

const palm: Segment = {
  sides: 10,
  mirrored: true,
  plain: true,
  rings: [
    { y: 0.9, x: 0.321, z: 0.012, wide: 0.019, front: 0.024, back: 0.023 },
    { y: 0.87, x: 0.325, z: 0.014, wide: 0.02, front: 0.034, back: 0.032 },
    { y: 0.83, x: 0.329, z: 0.016, wide: 0.02, front: 0.04, back: 0.037 },
    { y: 0.8, x: 0.33, z: 0.017, wide: 0.017, front: 0.039, back: 0.037 },
    { y: 0.792, x: 0.33, z: 0.017, wide: 0.01, front: 0.032, back: 0.03 },
  ],
};

/** Un dedo, un poco doblado hacia el muslo. */
const finger = (z: number, top: number, long: number, thick: number): Segment => ({
  sides: 7,
  mirrored: true,
  plain: true,
  rings: [0, 0.3, 0.68, 0.94, 1].map((k) => {
    const size = thick * [1, 1.05, 0.95, 0.72, 0.3][Math.round(k * 4.2)];
    return { y: top - long * k, x: 0.331 - 0.014 * k * k, z, wide: size, front: size, back: size };
  }),
});

const thumb: Segment = {
  sides: 7,
  mirrored: true,
  plain: true,
  rings: [
    { y: 0.875, x: 0.32, z: 0.036, wide: 0.011, front: 0.011, back: 0.014 },
    { y: 0.84, x: 0.317, z: 0.056, wide: 0.0125, front: 0.0125, back: 0.0125 },
    { y: 0.805, x: 0.315, z: 0.066, wide: 0.0105, front: 0.0105, back: 0.0105 },
    { y: 0.783, x: 0.314, z: 0.069, wide: 0.008, front: 0.008, back: 0.008 },
    { y: 0.777, x: 0.314, z: 0.069, wide: 0.003, front: 0.003, back: 0.003 },
  ],
};

const foot: Segment = {
  sides: 16,
  mirrored: true,
  plain: true,
  rings: [
    { y: 0.105, x: 0.111, wide: 0.031, front: 0.034, back: 0.037 },
    { y: 0.082, x: 0.112, wide: 0.036, front: 0.055, back: 0.044 },
    { y: 0.06, x: 0.115, wide: 0.039, front: 0.095, back: 0.05 },
    { y: 0.036, x: 0.119, wide: 0.045, front: 0.148, back: 0.055 },
    { y: 0.014, x: 0.121, wide: 0.05, front: 0.178, back: 0.057 },
    { y: 0, x: 0.121, wide: 0.047, front: 0.172, back: 0.053 },
  ],
};

/** La mano abierta. */
export const HAND: Segment[] = [
  palm,
  thumb,
  finger(0.045, 0.805, 0.078, 0.0098),
  finger(0.025, 0.803, 0.09, 0.0102),
  finger(0.005, 0.804, 0.084, 0.0098),
  finger(-0.013, 0.808, 0.066, 0.0086),
];

/** Los tramos grandes; con ellos y otra mano se arma la persona de los ejercicios. */
export const LIMBS = { torso, arm, leg, head, foot };

export const SEGMENTS: Segment[] = [...Object.values(LIMBS), ...HAND];

const on =
  (segment: Segment) =>
  (muscle: Patch['muscle'], height: number, ...rows: Row[]): Patch => ({ muscle, on: segment, height, rows });

/** Los músculos sobre unos tramos: los de esta figura o los de otra con las mismas alturas. */
export function patchesOn(limbs: Record<'torso' | 'arm' | 'leg', Segment>): Patch[] {
  const [body, upper, lower] = [on(limbs.torso), on(limbs.arm), on(limbs.leg)];
  return [
    // Cuello y torso, de frente.
    body(null, 0.012, [1.6, 66, 104], [1.56, 40, 78], [1.515, 10, 44], [1.497, 6, 26]),
    body(
      'pecho',
      0.034,
      [1.482, 12, 52],
      [1.458, 4, 68],
      [1.415, 3, 78],
      [1.365, 3, 78],
      [1.32, 4, 67],
      [1.284, 14, 42],
    ),
    body('abdomen', 0.016, [1.275, 3, 24], [1.262, 3, 33], [1.218, 3, 35]),
    body('abdomen', 0.016, [1.212, 3, 36], [1.155, 3, 37]),
    body('abdomen', 0.016, [1.149, 3, 37], [1.09, 3, 36]),
    body('abdomen', 0.016, [1.084, 3, 36], [1.0, 3, 34], [0.93, 3, 24], [0.865, 3, 9]),
    body('oblicuos', 0.014, [1.292, 54, 72], [1.274, 50, 80], [1.258, 48, 70]),
    body('oblicuos', 0.014, [1.254, 46, 74], [1.236, 42, 84], [1.218, 42, 72]),
    body('oblicuos', 0.014, [1.214, 42, 78], [1.196, 40, 90], [1.178, 41, 78]),
    body('oblicuos', 0.016, [1.174, 41, 90], [1.12, 41, 100], [1.06, 40, 98], [1.015, 38, 64]),
    // Torso, de espalda.
    body(
      'trapecio',
      0.014,
      [1.56, 88, 177],
      [1.515, 62, 177],
      [1.48, 92, 177],
      [1.43, 140, 177],
      [1.3, 158, 177],
      [1.18, 171, 177],
    ),
    body('espalda_media', 0.021, [1.445, 106, 134], [1.375, 103, 148], [1.33, 118, 153], [1.29, 142, 153]),
    body(
      'dorsal',
      0.025,
      [1.385, 82, 98],
      [1.31, 80, 130],
      [1.27, 82, 157],
      [1.2, 86, 167],
      [1.12, 100, 165],
      [1.04, 126, 154],
    ),
    body('lumbar', 0.015, [1.165, 170, 177], [1.1, 167, 177], [1.03, 158, 177], [0.985, 148, 176]),
    body('gluteo', 0.039, [1.005, 130, 148], [0.965, 110, 166], [0.9, 101, 177], [0.845, 104, 177], [0.795, 126, 166]),
    body('abductores', 0.017, [1.035, 72, 112], [0.98, 58, 112], [0.92, 60, 99], [0.86, 74, 96]),
    // Brazo.
    upper('deltoide_anterior', 0.019, [1.488, -20, 40], [1.44, -46, 38], [1.38, -30, 42], [1.315, 22, 54]),
    upper('deltoide_lateral', 0.022, [1.49, 46, 132], [1.44, 43, 130], [1.38, 47, 126], [1.29, 66, 104]),
    upper('deltoide_posterior', 0.019, [1.488, 138, 200], [1.44, 135, 222], [1.38, 131, 208], [1.32, 118, 156]),
    upper('biceps', 0.019, [1.34, -36, 14], [1.29, -58, 44], [1.22, -60, 52], [1.165, -34, 34]),
    upper('biceps', 0.01, [1.27, 64, 94], [1.21, 60, 100], [1.15, 56, 88]),
    upper('triceps', 0.019, [1.335, 130, 176], [1.28, 110, 177], [1.22, 106, 177], [1.16, 124, 172]),
    upper('triceps', 0.019, [1.345, 183, 226], [1.28, 183, 262], [1.2, 183, 258], [1.15, 190, 232]),
    upper('antebrazo', 0.013, [1.145, 40, 92], [1.09, 20, 98], [1.02, 16, 92], [0.92, 22, 70]),
    upper('antebrazo', 0.013, [1.12, -70, 2], [1.06, -84, 12], [0.99, -76, 9], [0.92, -46, 8]),
    upper('antebrazo', 0.011, [1.12, 112, 226], [1.06, 105, 262], [0.99, 101, 256], [0.92, 90, 226]),
    // Pierna.
    lower('cuadriceps', 0.02, [0.92, 12, 34], [0.84, -8, 36], [0.72, -20, 32], [0.61, -16, 25], [0.525, -8, 14]),
    lower('cuadriceps', 0.02, [0.88, 48, 70], [0.78, 38, 94], [0.66, 34, 98], [0.56, 27, 82], [0.49, 38, 66]),
    lower('cuadriceps', 0.021, [0.71, -44, -26], [0.62, -74, -22], [0.55, -84, -18], [0.485, -66, -28]),
    lower('aductores', 0.014, [0.875, -48, 2], [0.8, -88, -14], [0.72, -96, -26], [0.62, -94, -76]),
    lower('isquios', 0.02, [0.84, 122, 166], [0.73, 102, 176], [0.6, 100, 176], [0.52, 98, 158], [0.465, 104, 132]),
    lower('isquios', 0.02, [0.84, 188, 232], [0.73, 184, 256], [0.6, 184, 262], [0.52, 202, 264], [0.465, 228, 258]),
    lower(null, 0.012, [0.522, -22, 22], [0.475, -40, 40], [0.42, -20, 20]),
    lower('pantorrilla', 0.02, [0.46, 134, 168], [0.4, 100, 176], [0.33, 97, 176], [0.255, 126, 170]),
    lower('pantorrilla', 0.022, [0.46, 190, 228], [0.4, 184, 262], [0.32, 184, 268], [0.235, 190, 236]),
    lower('pantorrilla', 0.009, [0.265, 136, 222], [0.2, 120, 238], [0.11, 164, 196]),
    lower(null, 0.014, [0.43, 16, 58], [0.35, 4, 84], [0.24, 4, 78], [0.12, 8, 36]),
  ];
}

export const PATCHES: Patch[] = patchesOn(LIMBS);
