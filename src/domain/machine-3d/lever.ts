// Palanca que comparten las máquinas de placas que giran a los lados del cuerpo: en la rodilla, la cadera, el
// hombro o el codo.
import { type At, beam, floorCable, stackLift, tower, tube } from './gear';
import { type Machine3D, type Piece, type Vec3, both } from './types';

export type Point = readonly [front: number, height: number];

export type Lever = {
  at: At;
  /** Dónde queda la articulación, y con ella el eje. */
  joint: Point;
  /** Hacia dónde apunta la palanca al empezar y al terminar, en grados: 0 al frente, 90 hacia arriba. */
  from: number;
  to: number;
  /** Del eje a la punta, y cuánto se corre la punta: positivo es a la izquierda de hacia donde apunta. */
  reach: number;
  off?: number;
  /** Lo que va en la punta. */
  tip: 'rodillo' | 'manijas';
  /** A qué lado quedan los brazos de la palanca. */
  side?: number;
  /** Travesaño que la sostiene, contado desde el eje. */
  brace?: Point;
  /** Altura de la torre de placas, y cuánto suben las placas. */
  top?: number;
  rise?: number;
};

/** La palanca con lo que lleva en la punta, las placas y el cable que las une. */
export function lever({
  at,
  joint: [f, y],
  from,
  to,
  reach,
  off = 0,
  tip,
  side = 0.28,
  brace = [-0.24, -0.16],
  top = 1.5,
  rise = 0.36,
}: Lever): Pick<Machine3D, 'moving' | 'cables'> & { fixed: Piece[] } {
  const a = (from * Math.PI) / 180;
  const [df, dy] = [Math.cos(a), Math.sin(a)];
  /** Punto a `k` del camino entre el eje y la punta. */
  const along = (k: number, s: number): Vec3 => at(f + (df * reach - dy * off) * k, y + (dy * reach + df * off) * k, s);
  const end: Piece[] =
    tip === 'rodillo'
      ? [
          ...both((k) => beam(along(0.55, side * k), along(1, side * k), 0.034, 'steel', 'rodillo')),
          ...both((k) =>
            tube(along(0.55, (side + 0.02) * k), along(0.55, (side + 0.06) * k), 0.036, 'accent', 'rodillo'),
          ),
          tube(along(1, -side), along(1, side), 0.028, 'steel', 'rodillo'),
          ...both((k) => tube(along(1, 0.02 * k), along(1, 0.22 * k), 0.12, 'pad', 'rodillo')),
        ]
      : [
          ...both((k) => beam(along(0.55, side * k), along(1, side * k), 0.04)),
          tube(along(1, -side), along(1, side), 0.03, 'steel', 'manijas'),
          ...both((k) => tube(along(1, 0.06 * k), along(1, 0.2 * k), 0.044, 'accent', 'manijas')),
        ];
  const [bf, by] = [f + brace[0], y + brace[1]];
  const stack = stackLift(at, rise, top, 1);
  const rope = floorCable(at, top, bf, by);
  return {
    fixed: [
      ...tower(at, top),
      ...rope.pieces,
      // Lo que sostiene la palanca a cada lado, y el eje que se alinea con la articulación.
      ...both((k) => beam(at(bf, by, (side - 0.04) * k), at(f, y, (side - 0.04) * k), 0.045)),
      beam(at(bf, by, -side + 0.02), at(bf, by, side - 0.02), 0.05),
      ...both((k) => tube(at(f, y, (side - 0.06) * k), at(f, y, (side + 0.04) * k), 0.045, 'steel', 'eje')),
      ...both((k) => tube(at(f, y, (side + 0.03) * k), at(f, y, (side + 0.055) * k), 0.085, 'accent', 'eje')),
    ],
    moving: [
      {
        pieces: [...both((k) => beam(at(f, y, side * k), along(0.62, side * k), 0.05)), ...end],
        travel: [0, 0, 0],
        turn: { pivot: at(f, y), angle: (-(to - from) * Math.PI) / 180 },
      },
      stack.motion,
    ],
    cables: [stack.cable, ...rope.cables],
  };
}

/**
 * Brazo de largo `arm` que lleva las manos de `start` a `end` en curva: dónde va su eje y cuánto gira, en
 * radianes. `side` es de qué lado del recorrido queda el eje: 1 a la izquierda de hacia donde van las manos.
 */
export function arc(start: Point, end: Point, arm: number, side: 1 | -1): { pivot: Point; sweep: number } {
  const [df, dy] = [end[0] - start[0], end[1] - start[1]];
  const stroke = Math.hypot(df, dy);
  const reach = Math.sqrt(arm ** 2 - (stroke / 2) ** 2);
  return {
    pivot: [
      (start[0] + end[0]) / 2 - (dy / stroke) * reach * side,
      (start[1] + end[1]) / 2 + (df / stroke) * reach * side,
    ],
    sweep: 2 * Math.asin(stroke / 2 / arm) * side,
  };
}
