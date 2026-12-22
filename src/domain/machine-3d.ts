// Máquinas en 3D: cada una es una lista de piezas sencillas (tubos, cojines, discos) y un movimiento.
// Medidas en metros: x hacia adelante, y hacia arriba, z hacia los lados. Sin nada de 3D aquí: solo datos.
import type { PresetSetting } from './machine';

export type Vec3 = readonly [number, number, number];

export type Finish = 'frame' | 'steel' | 'pad' | 'plate' | 'rubber' | 'accent';

export const PARTS = ['respaldo', 'asiento', 'plataforma', 'discos', 'seguros'] as const;
export type PartId = (typeof PARTS)[number];

/** Pieza que se puede señalar y el ajuste de la máquina que le corresponde, si tiene. */
export const PART_SETTING: Partial<Record<PartId, PresetSetting>> = { respaldo: 'Respaldo', asiento: 'Asiento' };

type Shape =
  /** Bloque con bordes redondeados, centrado en `at` y girado `tilt` radianes en el plano x-y. */
  | { kind: 'block'; at: Vec3; size: Vec3; tilt?: number; round?: number }
  /** Tubo de un punto a otro: redondo, o cuadrado con `square`. `width` es el grosor total. */
  | { kind: 'tube'; from: Vec3; to: Vec3; width: number; square?: boolean }
  /** Disco de pesas con el eje hacia los lados. */
  | { kind: 'disc'; at: Vec3; radius: number; width: number };

export type Piece = Shape & { finish: Finish; part?: PartId };

export type Machine3D = {
  /** Lo que no se mueve. */
  fixed: Piece[];
  /** Lo que se mueve junto, y hasta dónde va desde su posición inicial. */
  moving: { pieces: Piece[]; travel: Vec3 };
  parts: PartId[];
  /** Punto al que mira la cámara y radio de lo que debe caber. */
  center: Vec3;
  radius: number;
};

/** La misma pieza a los dos lados. */
const both = (make: (side: 1 | -1) => Piece): Piece[] => [make(1), make(-1)];

const DIAG = Math.SQRT1_2;

/** Punto de la guía a 45°: `s` metros subiendo por ella y `n` separado hacia arriba. */
const rail = (s: number, n: number, z: number): Vec3 => [0.42 + DIAG * (s - n), 0.3 + DIAG * (s + n), z];

/** Dónde está la plataforma con las piernas estiradas y cuánto baja por la guía. */
const PRESS_TOP = 0.66;
const PRESS_TRAVEL = 0.4;
const RECLINE = (40 * Math.PI) / 180;

/** Punto del respaldo a `d` metros de la cadera. */
const back = (d: number, z = 0): Vec3 => [-0.27 - Math.cos(RECLINE) * d, 0.37 + Math.sin(RECLINE) * d, z];

const legPress45: Machine3D = {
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
      to: [-0.02, 0.4, 0.32 * k],
      width: 0.035,
      finish: 'steel',
    })),
    ...both((k) => ({
      kind: 'tube',
      from: [-0.02, 0.4, 0.32 * k],
      to: [0.02, 0.52, 0.32 * k],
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
  moving: {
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
  parts: ['respaldo', 'asiento', 'plataforma', 'discos', 'seguros'],
  center: [0.3, 0.72, 0],
  radius: 1.45,
};

const MODELS: Record<string, Machine3D> = { 'prensa.45': legPress45 };

/** Modelo de una variante de fábrica, o null si todavía no tiene. */
export function machine3D(variantId: string): Machine3D | null {
  return Object.hasOwn(MODELS, variantId) ? MODELS[variantId] : null;
}

export const MODELED_VARIANTS = Object.keys(MODELS);
