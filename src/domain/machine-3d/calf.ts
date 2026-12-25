// Pantorrilla de pie (placas y hombreras) y sentado (discos y rodillo sobre los muslos).
import { type At, base, beam, facing, overCable, stackLift, tower, tube } from './gear';
import { type Point, arc } from './lever';
import { mix } from '../figure-3d/space';
import { PALMS_DOWN, SEAT_GAP, handle, onStep, riding } from './rider';
import { towardStack } from './toward';
import { type Machine3D, type Motion, type PartId, type Piece, both } from './types';

const step = (at: At, f: number, y: number): Piece[] => [
  beam(at(f, 0.05, -0.2), at(f, y - 0.03, -0.2), 0.05, 'frame', 'escalon'),
  beam(at(f, 0.05, 0.2), at(f, y - 0.03, 0.2), 0.05, 'frame', 'escalon'),
  { kind: 'block', at: at(f, y), size: [0.13, 0.05, 0.5], round: 0.015, finish: 'rubber', part: 'escalon' },
];

function standing(): Machine3D {
  const at = facing(0.3, -1);
  const top = 2.15;
  const start: Point = [0.6, 1.72];
  const { pivot, sweep } = arc(start, [0.6, 1.855], 0.56, 1);
  const stack = stackLift(at, 0.18, top, 1);
  const rope = overCable(at, top, -0.06, 0.2);
  const machine: Machine3D = {
    fixed: [
      ...tower(at, top),
      ...base(at, 0.95),
      ...rope.pieces,
      ...both((k) => beam(at(pivot[0], 0.05, 0.1 * k), at(pivot[0], pivot[1] + 0.04, 0.1 * k), 0.06)),
      beam(at(pivot[0], 0.04, -0.14), at(pivot[0], 0.04, 0.14), 0.06),
      tube(at(...pivot, -0.24), at(...pivot, 0.24), 0.05, 'steel'),
      ...step(at, 0.54, 0.17),
    ],
    moving: [
      {
        pieces: [
          ...both((k) => beam(at(...pivot, 0.19 * k), at(start[0] + 0.08, start[1], 0.19 * k), 0.05)),
          ...both((k) => ({
            kind: 'block',
            at: at(start[0], start[1] - 0.05, 0.17 * k),
            size: [0.3, 0.09, 0.13],
            round: 0.04,
            finish: 'pad',
            part: 'hombreras',
          })),
          // Manijas al frente de los hombros.
          ...both((k) =>
            tube(at(0.36, start[1], 0.19 * k), at(0.36, start[1] - 0.2, 0.19 * k), 0.03, 'steel', 'manijas'),
          ),
          ...both((k) =>
            tube(at(0.36, start[1] - 0.07, 0.19 * k), at(0.36, start[1] - 0.2, 0.19 * k), 0.044, 'accent', 'manijas'),
          ),
        ],
        travel: [0, 0, 0],
        turn: { pivot: at(...pivot), angle: -sweep },
      },
      stack.motion,
    ],
    cables: [stack.cable, ...rope.cables],
    parts: ['hombreras', 'escalon', 'manijas', 'placas', 'pasador'],
    center: [0.05, 1.05, 0],
    radius: 1.42,
  };
  return towardStack(machine, at, ([yoke], p) => {
    const hand = riding(yoke, handle(yoke, 'manijas'));
    return {
      pose: (k) => {
        const leg = onStep(p(0.52, 0.195, 0.11), mix(-0.35, 0.75, k), [-1, 0, 0.1]);
        // Piernas estiradas: la cadera sube lo mismo que el talón, y los hombros van derecho hacia arriba.
        const hips = p(mix(0.64, 0.59, k), leg.ankle[1] + 0.808);
        return {
          hips,
          lean: Math.asin((hips[0] - p(0.6, 0)[0]) / 0.535),
          leg,
          arm: { grip: hand(k), elbow: [0, -1, 0.4], thumb: [0, 1, 0] },
        };
      },
      held: [],
      cues: { pies: 'talon-abajo', rodillas: 'rodillas-casi-rectas', espalda: 'cuerpo-derecho' },
    };
  });
}

function seated(): Machine3D {
  const at = facing(0.1, -1);
  const pivot: Point = [0.82, 0.5];
  const pad: Point = [0.1, 0.75];
  /** Punto a `k` del camino entre el eje y el rodillo. */
  const along = (k: number, side: number) =>
    at(pivot[0] + (pad[0] - pivot[0]) * k, pivot[1] + (pad[1] - pivot[1]) * k, side);
  const plates = 0.42;
  const roller = 'rodillo' satisfies PartId;
  const press: Motion = {
    pieces: [
      beam(along(0, 0), along(1, 0), 0.06),
      tube(along(1, -0.24), along(1, 0.24), 0.028, 'steel', roller),
      ...both((k) => tube(along(1, 0.04 * k), along(1, 0.23 * k), 0.12, 'pad', roller)),
      // Manijas delante de las rodillas.
      tube(along(0.78, 0), at(0.16, 0.98), 0.034, 'steel', 'manijas'),
      tube(at(0.16, 0.98, -0.18), at(0.16, 0.98, 0.18), 0.042, 'accent', 'manijas'),
      tube(along(plates, -0.26), along(plates, 0.26), 0.05, 'steel', 'discos'),
      ...[0.12, 0.175].flatMap((z) =>
        both((k) => ({
          kind: 'disc',
          at: along(plates, z * k),
          radius: 0.18,
          width: 0.045,
          finish: 'plate',
          part: 'discos',
        })),
      ),
    ],
    travel: [0, 0, 0],
    // El rodillo queda del lado de quien se sienta: subir es girar hacia él.
    turn: { pivot: at(...pivot), angle: (6 * Math.PI) / 180 },
  };
  const hand = riding(press, at(0.16, 0.98, 0.13));
  return {
    fixed: [
      beam(at(-0.6, 0.04), at(0.95, 0.04), 0.08),
      beam(at(-0.58, 0.04, -0.28), at(-0.58, 0.04, 0.28), 0.08),
      beam(at(0.82, 0.04, -0.28), at(0.82, 0.04, 0.28), 0.08),
      ...both((k) => beam(at(0.82, 0.05, 0.1 * k), at(0.82, 0.54, 0.1 * k), 0.055)),
      tube(at(...pivot, -0.14), at(...pivot, 0.14), 0.045, 'steel'),
      ...step(at, 0.24, 0.16),
      beam(at(-0.34, 0.05), at(-0.34, 0.44), 0.08),
      { kind: 'block', at: at(-0.32, 0.48), size: [0.4, 0.08, 0.36], round: 0.035, finish: 'pad', part: 'asiento' },
    ],
    moving: [press],
    person: {
      pose: (k) => ({
        hips: at(-0.33, 0.52 + SEAT_GAP),
        lean: 0.05,
        leg: onStep(at(0.27, 0.185, 0.12), mix(-0.3, 0.6, k), [-0.6, 1, 0]),
        arm: { grip: hand(k), elbow: [0.4, -1, 0.5], thumb: PALMS_DOWN },
      }),
      held: [],
      cues: { pies: 'talon-abajo', rodillas: 'rodillas-rodillo', espalda: 'cuerpo-derecho' },
    },
    parts: ['rodillo', 'escalon', 'asiento', 'manijas', 'discos'],
    tips: { rodillo: 'rodillo-rodillas' },
    // Desde atrás, para que los discos no tapen el rodillo ni el escalón.
    yaw: 0.65,
    center: [0.05, 0.62, 0],
    radius: 1.05,
  };
}

export const CALF_MODELS: Record<string, Machine3D> = {
  'pantorrilla-pie.maquina': standing(),
  'pantorrilla-sentado.maquina': seated(),
};
