// Máquinas de placas para brazos, hombros y espalda en las que se trabaja sentado: jalón, remo, fondos,
// tríceps sobre la cabeza y elevaciones laterales.
import { type At, adjustableSeat, backrest, base, beam, facing, overCable, stackLift, tower, tube } from './gear';
import { type Point, arc, lever } from './lever';
import { mix } from '../figure-3d/space';
import { reach } from '../figure-3d/rig';
import { type Body, shoulderOf } from '../free-3d/poses';
import { BACK_GAP, PALMS_DOWN, SEAT_GAP, feetAhead, handle, onPlate, riding } from './rider';
import { towardStack } from './toward';
import { type Machine3D, type Motion, type Piece, type Vec3, both } from './types';

/** Dos brazos paralelos que giran juntos y llevan las manijas de `start` a `end`. */
function swing(at: At, start: Point, end: Point, arm: number, side: number): { motion: Motion; pivot: Point } {
  // El eje queda detrás del recorrido (jalar o empujar hacia abajo) o debajo (jalar hacia atrás).
  const { pivot, sweep } = arc(start, end, arm, -1);
  return {
    pivot,
    motion: {
      pieces: [
        ...both((k) => beam(at(...pivot, side * k), at(...start, side * k), 0.055)),
        ...both((k) =>
          tube(at(...start, (side + 0.03) * k), at(...start, (side - 0.16) * k), 0.042, 'accent', 'manijas'),
        ),
      ],
      travel: [0, 0, 0],
      turn: { pivot: at(...pivot), angle: -sweep },
    },
  };
}

/** Eje de los dos brazos y el poste que lo sostiene. */
const shaft = (at: At, pivot: Point, side: number): Piece[] => [
  beam(at(pivot[0], 0.05), at(...pivot), 0.07),
  tube(at(...pivot, -side - 0.05), at(...pivot, side + 0.05), 0.05, 'steel'),
];

/** Jalón: como el de polea, pero las manijas van en dos brazos. */
function pulldown(): Machine3D {
  const at = facing(0.42, -1);
  const top = 1.95;
  const side = 0.38;
  const { motion, pivot } = swing(at, [0.84, 1.74], [0.86, 1.16], 0.78, side);
  const stack = stackLift(at, 0.4, top, 1);
  const rope = overCable(at, top, 0, 0.2);
  const machine: Machine3D = {
    fixed: [
      ...tower(at, top),
      ...base(at, 1.15),
      ...rope.pieces,
      ...shaft(at, pivot, side),
      beam(at(0.5, 0.05), at(0.5, 0.5), 0.08),
      beam(at(0.5, 0.4), at(0.5, 0.72), 0.055, 'steel', 'rodillo'),
      tube(at(0.5, 0.45, 0.04), at(0.5, 0.45, 0.1), 0.028, 'steel', 'rodillo'),
      tube(at(0.5, 0.45, 0.09), at(0.5, 0.45, 0.13), 0.05, 'accent', 'rodillo'),
      tube(at(0.54, 0.7, -0.28), at(0.54, 0.7, 0.28), 0.03, 'steel', 'rodillo'),
      ...both((k) => tube(at(0.54, 0.7, 0.06 * k), at(0.54, 0.7, 0.27 * k), 0.13, 'pad', 'rodillo')),
      beam(at(0.88, 0.05), at(0.88, 0.42), 0.08),
      { kind: 'block', at: at(0.88, 0.46), size: [0.36, 0.08, 0.36], round: 0.035, finish: 'pad', part: 'asiento' },
    ],
    moving: [motion, stack.motion],
    cables: [stack.cable, ...rope.cables],
    parts: ['manijas', 'rodillo', 'asiento', 'placas', 'pasador'],
    tips: { manijas: 'manijas-pecho', rodillo: 'rodillo-muslos' },
    center: [0.05, 0.98, 0],
    radius: 1.38,
  };
  return towardStack(machine, at, ([arms], p) => {
    const hand = riding(arms, handle(arms, 'manijas'));
    return {
      pose: (k) => {
        const body: Body = { hips: p(0.93, 0.5 + SEAT_GAP), lean: mix(-0.02, -0.14, k), shrug: mix(0.05, 0, k) };
        return {
          ...body,
          leg: feetAhead(body, 0.4, 0.15),
          arm: { grip: hand(k), elbow: [0.15, -1, 0.5], thumb: PALMS_DOWN },
        };
      },
      held: [],
      cues: {
        manos: 'manos-dominada',
        codos: 'codos-costilla-abajo',
        espalda: 'pecho-arriba',
        hombros: 'hombros-abajo',
      },
    };
  });
}

/** Remo: de frente a las placas, con el pecho apoyado. */
function row(): Machine3D {
  const at = facing(0.45, -1);
  const top = 1.6;
  const side = 0.34;
  const { motion, pivot } = swing(at, [0.4, 1.02], [0.8, 1.0], 0.72, side);
  const stack = stackLift(at, 0.38, top, 1);
  const rope = overCable(at, top, 0, 0.2);
  const machine: Machine3D = {
    fixed: [
      ...tower(at, top),
      ...base(at, 1.25),
      ...rope.pieces,
      ...shaft(at, pivot, side),
      // Apoyo del pecho, que se acerca o se aleja.
      beam(at(0.64, 0.05), at(0.64, 0.86), 0.07),
      beam(at(0.6, 0.84), at(0.74, 0.84), 0.045, 'steel', 'pechera'),
      tube(at(0.62, 0.84, 0.03), at(0.62, 0.84, 0.1), 0.045, 'accent', 'pechera'),
      { kind: 'block', at: at(0.77, 0.98), size: [0.08, 0.42, 0.28], round: 0.035, finish: 'pad', part: 'pechera' },
      // Un pie a cada lado del poste.
      beam(at(0.42, 0.05), at(0.42, 0.18), 0.05),
      beam(at(0.42, 0.18, -0.24), at(0.42, 0.18, 0.24), 0.045, 'frame', 'apoyapies'),
      ...both((k) => ({
        kind: 'block',
        at: at(0.42, 0.21, 0.16 * k),
        size: [0.03, 0.26, 0.13],
        tilt: -1.05,
        round: 0.01,
        finish: 'rubber',
        part: 'apoyapies',
      })),
      ...adjustableSeat(at, 1.02),
    ],
    moving: [motion, stack.motion],
    cables: [stack.cable, ...rope.cables],
    parts: ['manijas', 'pechera', 'asiento', 'apoyapies', 'placas', 'pasador'],
    tips: { manijas: 'manijas-jalar', pechera: 'pechera-remo' },
    center: [0, 0.8, 0],
    radius: 1.28,
  };
  return towardStack(machine, at, ([arms], p) => {
    const hand = riding(arms, handle(arms, 'manijas'));
    const foot = onPlate(p(0.43, 0.22, 0.16), 0.52);
    return {
      pose: (k) => ({
        hips: p(0.82 + BACK_GAP, 0.54 + SEAT_GAP),
        lean: 0.03,
        leg: foot,
        arm: { grip: hand(k), elbow: [0.6, -0.5, 0.35], thumb: PALMS_DOWN },
      }),
      held: [],
      cues: { codos: 'codos-remo', espalda: 'pecho-apoyado', hombros: 'hombros-abajo' },
    };
  });
}

/** Fondos sentado: las manijas bajan a los lados de la cadera. */
function dip(): Machine3D {
  const at = facing(0.4, -1);
  const top = 1.6;
  const side = 0.4;
  const { motion, pivot } = swing(at, [0.64, 0.97], [0.64, 0.63], 0.62, side);
  const stack = stackLift(at, 0.36, top, 1);
  const rope = overCable(at, top, -0.06, 0.2);
  const hand = riding(motion, handle(motion, 'manijas'));
  const body = { hips: at(0.38 + BACK_GAP, 0.54 + SEAT_GAP), lean: -0.12 };
  return {
    person: {
      pose: (k) => ({
        ...body,
        leg: feetAhead(body),
        arm: { grip: hand(k), elbow: [1, 0.1, 0.3], thumb: PALMS_DOWN },
      }),
      held: [],
      cues: { codos: 'codos-atras', espalda: 'espalda-respaldo', hombros: 'hombros-abajo' },
    },
    fixed: [
      ...tower(at, top),
      ...base(at, 1),
      ...rope.pieces,
      ...shaft(at, pivot, side),
      beam(at(0.22, 0.05), at(0.22, 1), 0.07),
      backrest(at, 0.31, 0.88, 0.62, -0.1),
      ...adjustableSeat(at, 0.58),
    ],
    moving: [motion, stack.motion],
    cables: [stack.cable, ...rope.cables],
    parts: ['manijas', 'asiento', 'respaldo', 'placas', 'pasador'],
    tips: { manijas: 'manijas-hundir' },
    center: [0, 0.8, 0],
    radius: 1.22,
  };
}

/** Tríceps sobre la cabeza: la barra sale de detrás de la nuca y sube. */
function overhead(): Machine3D {
  const at = facing(0.42, -1);
  const work = lever({
    at,
    joint: [0.56, 1.47],
    from: 212,
    to: 80,
    reach: 0.29,
    tip: 'manijas',
    side: 0.34,
    brace: [0, -1.17],
    top: 1.75,
  });
  const hand = riding(work.moving[0], handle(work.moving[0], 'manijas'));
  const body = { hips: at(0.4 + BACK_GAP, 0.54 + SEAT_GAP), lean: -0.06 };
  return {
    ...work,
    person: {
      pose: (k) => ({
        ...body,
        leg: feetAhead(body),
        arm: { grip: hand(k), elbow: [-0.6, 1, 0.2], thumb: PALMS_DOWN },
      }),
      held: [],
      cues: { codos: 'codos-juntos', espalda: 'espalda-respaldo', pies: 'pies-firmes' },
    },
    fixed: [
      ...work.fixed,
      ...base(at, 1.05),
      beam(at(0.56, 0.04, -0.34), at(0.56, 0.04, 0.34), 0.06),
      ...both((k) => beam(at(0.56, 0.05, 0.3 * k), at(0.56, 0.3, 0.3 * k), 0.05)),
      beam(at(0.26, 0.05), at(0.26, 0.9), 0.07),
      backrest(at, 0.35, 0.8, 0.46, -0.08),
      ...adjustableSeat(at, 0.62),
    ],
    parts: ['manijas', 'eje', 'asiento', 'respaldo', 'placas', 'pasador'],
    tips: { manijas: 'manijas-estirar', eje: 'eje-codo', asiento: 'asiento-codos' },
    center: [0, 0.88, 0],
    radius: 1.3,
  };
}

/** Elevaciones laterales: cada brazo gira a la altura del hombro y sube hacia su lado. */
function lateralRaise(): Machine3D {
  const at = facing(0.42, -1);
  const top = 1.6;
  const [shoulder, side] = [1.17, 0.2];
  const arm = (k: 1 | -1): Motion => ({
    pieces: [
      beam(at(0.29, shoulder, side * k), at(0.29, shoulder - 0.3, (side + 0.13) * k), 0.045),
      tube(
        at(0.29, shoulder - 0.3, (side + 0.13) * k),
        at(0.62, shoulder - 0.3, (side + 0.13) * k),
        0.028,
        'steel',
        'almohadillas',
      ),
      tube(
        at(0.38, shoulder - 0.3, (side + 0.13) * k),
        at(0.6, shoulder - 0.3, (side + 0.13) * k),
        0.11,
        'pad',
        'almohadillas',
      ),
    ],
    travel: [0, 0, 0],
    turn: { pivot: at(0.29, shoulder, side * k), angle: ((-78 * Math.PI) / 180) * k, axis: 'x' },
  });
  const stack = stackLift(at, 0.34, top, 2);
  const rope = overCable(at, top, 0, 0.2);
  const body = { hips: at(0.435 + BACK_GAP, 0.54 + SEAT_GAP), lean: -0.05 };
  return {
    person: {
      pose: (k) => {
        // El brazo gira con su almohadilla: el codo baja derecho al empezar y queda a la altura del hombro al final.
        const angle = 0.1 + ((78 * Math.PI) / 180) * k;
        const along: Vec3 = [0, -Math.cos(angle), Math.sin(angle)];
        return {
          ...body,
          leg: feetAhead(body),
          arm: {
            grip: reach(shoulderOf(body), along, Math.PI / 2, [1, 0, 0]),
            elbow: [1, 0, 0],
            thumb: [0, -along[1], -along[2]],
          },
        };
      },
      held: [],
      cues: { codos: 'codos-almohadilla', hombros: 'hombros-abajo', espalda: 'espalda-respaldo' },
    },
    fixed: [
      ...tower(at, top),
      ...base(at, 1.05),
      ...rope.pieces,
      beam(at(0.2, 0.05), at(0.2, shoulder + 0.05), 0.07),
      beam(at(0.2, shoulder, -side - 0.04), at(0.2, shoulder, side + 0.04), 0.06),
      ...both((k) => tube(at(0.2, shoulder, side * k), at(0.33, shoulder, side * k), 0.045, 'steel', 'eje')),
      ...both((k) => tube(at(0.32, shoulder, side * k), at(0.345, shoulder, side * k), 0.08, 'accent', 'eje')),
      backrest(at, 0.38, 0.84, 0.56, -0.04),
      beam(at(0.2, 0.8), at(0.36, 0.8), 0.05),
      ...adjustableSeat(at, 0.62),
    ],
    moving: [arm(1), arm(-1), stack.motion],
    cables: [stack.cable, ...rope.cables],
    parts: ['almohadillas', 'eje', 'asiento', 'respaldo', 'placas', 'pasador'],
    tips: { almohadillas: 'almohadillas-brazos', eje: 'eje-hombro', asiento: 'asiento-eje' },
    center: [0, 0.8, 0],
    radius: 1.25,
  };
}

export const ARM_MODELS: Record<string, Machine3D> = {
  'jalon-pecho.maquina': pulldown(),
  'remo-maquina.maquina': row(),
  'fondos.maquina': dip(),
  'extension-sobre-cabeza.maquina': overhead(),
  'elevaciones-laterales.maquina': lateralRaise(),
};
