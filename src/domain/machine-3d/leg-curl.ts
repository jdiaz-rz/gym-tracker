// Extensión de cuádriceps y curl femoral (sentado y acostado): una palanca gira a la altura de la rodilla y el
// rodillo empuja el tobillo por delante (extensión) o por detrás (curl).
import { type At, STACK, beam, facing, stackLift, tower, tube, wheel } from './gear';
import { type Machine3D, type PartTip, type Piece, type Vec3, both } from './types';

type Point = readonly [front: number, height: number];

const TOP = 1.5;
/** De la rodilla al tobillo, y cuánto se separa el rodillo del centro de la pierna. */
const SHIN = 0.38;
const OFF = 0.1;
/** A qué lado quedan los brazos de la palanca: por fuera de las piernas. */
const SIDE = 0.28;
const RISE = 0.36;

type Lever = {
  at: At;
  knee: Point;
  /** Hacia dónde apunta la pierna al empezar y al terminar, en grados: 0 al frente, -90 hacia abajo. */
  from: number;
  to: number;
  /** El rodillo va por delante de la pierna (1, extensión) o por detrás. */
  front: 1 | -1;
};

/** La palanca con su rodillo, las placas y el cable que las une. */
function lever({
  at,
  knee: [f, y],
  from,
  to,
  front,
}: Lever): Pick<Machine3D, 'moving' | 'cables'> & { fixed: Piece[] } {
  const a = (from * Math.PI) / 180;
  const [df, dy] = [Math.cos(a), Math.sin(a)];
  /** Punto a `k` del camino entre la rodilla y el rodillo. */
  const along = (k: number, side: number): Vec3 =>
    at(f + (df * SHIN - dy * OFF * front) * k, y + (dy * SHIN + df * OFF * front) * k, side);
  const arm: Piece[] = [
    ...both((k) => beam(at(f, y, SIDE * k), along(0.62, SIDE * k), 0.05)),
    ...both((k) => beam(along(0.55, SIDE * k), along(1, SIDE * k), 0.034, 'steel', 'rodillo')),
    ...both((k) => tube(along(0.55, (SIDE + 0.02) * k), along(0.55, (SIDE + 0.06) * k), 0.036, 'accent', 'rodillo')),
    tube(along(1, -SIDE), along(1, SIDE), 0.028, 'steel', 'rodillo'),
    ...both((k) => tube(along(1, 0.02 * k), along(1, 0.22 * k), 0.12, 'pad', 'rodillo')),
  ];
  const stack = stackLift(at, RISE, TOP, 1);
  const low = 0.13;
  return {
    fixed: [
      ...tower(at, TOP),
      beam(at(-0.45, TOP), at(0.08, TOP), 0.06),
      wheel(at, 0, TOP - 0.1),
      wheel(at, 0, low + 0.02),
      wheel(at, f - 0.29, low + 0.02),
      // Lo que sostiene la palanca a cada lado, y el eje que se alinea con la rodilla.
      ...both((k) => beam(at(f - 0.24, y - 0.16, 0.24 * k), at(f, y, 0.24 * k), 0.045)),
      beam(at(f - 0.24, y - 0.16, -0.26), at(f - 0.24, y - 0.16, 0.26), 0.05),
      ...both((k) => tube(at(f, y, 0.22 * k), at(f, y, (SIDE + 0.04) * k), 0.045, 'steel', 'eje')),
      ...both((k) => tube(at(f, y, (SIDE + 0.03) * k), at(f, y, (SIDE + 0.055) * k), 0.085, 'accent', 'eje')),
    ],
    moving: [
      { pieces: arm, travel: [0, 0, 0], turn: { pivot: at(f, y), angle: (-(to - from) * Math.PI) / 180 } },
      stack.motion,
    ],
    cables: [
      stack.cable,
      { from: { at: at(STACK, TOP - 0.05) }, to: { at: at(0, TOP - 0.05) } },
      { from: { at: at(0.05, TOP - 0.1) }, to: { at: at(0.05, low) } },
      { from: { at: at(0, low - 0.03) }, to: { at: at(f - 0.29, low - 0.03) } },
      { from: { at: at(f - 0.24, low) }, to: { at: at(f - 0.24, y - 0.16) } },
    ],
  };
}

/** Agarradera a cada lado, a la altura `y`. */
const grips = (at: At, f: number, y: number, base: number): Piece[] => [
  beam(at(f, base, -0.27), at(f, base, 0.27), 0.035, 'frame', 'agarraderas'),
  ...both((k) => tube(at(f, base, 0.27 * k), at(f, y, 0.27 * k), 0.028, 'steel', 'agarraderas')),
  ...both((k) => tube(at(f - 0.03, y, 0.27 * k), at(f + 0.12, y, 0.27 * k), 0.04, 'accent', 'agarraderas')),
];

/** Sentado: el asiento termina justo antes de la rodilla. */
function seated(move: Pick<Lever, 'from' | 'to' | 'front'>, roller: PartTip, thighPad: boolean): Machine3D {
  const at = facing(0.42, -1);
  const seat = 0.6;
  const knee: Point = [0.88, seat + 0.06];
  const hip = 0.4;
  const under = seat - 0.12;
  const work = lever({ at, knee, ...move });
  const holder: Piece[] = [
    ...both((k) => tube(at(0.68, under + 0.02, 0.24 * k), at(0.74, seat + 0.21, 0.24 * k), 0.034, 'steel', 'muslera')),
    tube(at(0.74, seat + 0.21, -0.25), at(0.74, seat + 0.21, 0.25), 0.028, 'steel', 'muslera'),
    ...both((k) => tube(at(0.74, seat + 0.21, 0.02 * k), at(0.74, seat + 0.21, 0.21 * k), 0.11, 'pad', 'muslera')),
    ...both((k) => tube(at(0.7, seat + 0.05, 0.26 * k), at(0.7, seat + 0.05, 0.3 * k), 0.036, 'accent', 'muslera')),
  ];
  return {
    ...work,
    fixed: [
      ...work.fixed,
      beam(at(-0.45, 0.04), at(0.86, 0.04), 0.08),
      beam(at(0.84, 0.04, -0.3), at(0.84, 0.04, 0.3), 0.08),
      beam(at(0.49, 0.05), at(0.49, under), 0.08),
      beam(at(hip - 0.2, under), at(0.66, under), 0.06),
      {
        kind: 'block',
        at: at(0.6, seat - 0.045),
        size: [0.42, 0.09, 0.4],
        tilt: -0.05,
        round: 0.035,
        finish: 'pad',
        part: 'asiento',
      },
      // Respaldo, que se acerca o se aleja sobre su soporte.
      beam(at(hip - 0.15, under), at(hip - 0.19, seat + 0.42), 0.05, 'steel', 'respaldo'),
      tube(at(hip - 0.15, under, 0.03), at(hip - 0.15, under, 0.09), 0.028, 'steel', 'respaldo'),
      tube(at(hip - 0.15, under, 0.08), at(hip - 0.15, under, 0.12), 0.05, 'accent', 'respaldo'),
      {
        kind: 'block',
        at: at(hip - 0.1, seat + 0.33),
        size: [0.09, 0.64, 0.36],
        tilt: -0.12,
        round: 0.035,
        finish: 'pad',
        part: 'respaldo',
      },
      ...grips(at, hip + 0.06, seat + 0.05, under),
      ...(thighPad ? holder : []),
    ],
    parts: [
      'rodillo',
      'eje',
      'respaldo',
      'asiento',
      ...(thighPad ? (['muslera'] as const) : []),
      'agarraderas',
      'placas',
      'pasador',
    ],
    tips: { rodillo: roller, respaldo: 'respaldo-rodilla' },
    center: [0, 0.75, 0],
    radius: 1.2,
  };
}

/** Acostado boca abajo, con la cabeza hacia las placas. */
function lying(): Machine3D {
  const at = facing(0.55, -1);
  const knee: Point = [1.16, 0.66];
  const work = lever({ at, knee, from: -4, to: 112, front: 1 });
  const pad = { kind: 'block', round: 0.035, finish: 'pad', part: 'camilla' } as const;
  return {
    ...work,
    fixed: [
      ...work.fixed,
      beam(at(-0.45, 0.04), at(1.14, 0.04), 0.08),
      beam(at(1.12, 0.04, -0.3), at(1.12, 0.04, 0.3), 0.08),
      ...[0.3, 0.77].map((f) => beam(at(f, 0.05), at(f, 0.54), 0.07)),
      beam(at(0.2, 0.52), at(0.94, 0.52), 0.06),
      // Dos cojines en punta: la cadera queda un poco más alta y no se despega.
      { ...pad, at: at(0.43, 0.6), size: [0.66, 0.09, 0.4], tilt: -0.08 },
      { ...pad, at: at(0.93, 0.6), size: [0.34, 0.09, 0.4], tilt: 0.14 },
      ...grips(at, 0.24, 0.42, 0.5),
    ],
    parts: ['rodillo', 'eje', 'camilla', 'agarraderas', 'placas', 'pasador'],
    tips: { rodillo: 'rodillo-talon' },
    center: [0, 0.75, 0],
    radius: 1.25,
  };
}

export const LEG_CURL_MODELS: Record<string, Machine3D> = {
  'extension-cuadriceps.maquina': seated({ from: -98, to: -4, front: 1 }, 'rodillo-empeine', false),
  'curl-femoral-sentado.maquina': seated({ from: 2, to: -100, front: -1 }, 'rodillo-talon', true),
  'curl-femoral-tumbado.maquina': lying(),
};
