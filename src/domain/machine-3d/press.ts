// Press en máquina con placas: sentado, dos brazos giran sobre un eje. Pecho, inclinado, declinado y militar
// son la misma máquina; cambian el respaldo, dónde empiezan las manos y hacia dónde empujan.
import { STACK, adjustableSeat, beam, facing, stackLift, tower, tube } from './gear';
import { type Point, arc } from './lever';
import { BACK_GAP, SEAT_GAP, feetAhead, handle, riding } from './rider';
import { type Cue, type Machine3D, type Motion, type PartTip, type Person, type Piece, type Vec3, both } from './types';

type Press = {
  /** Cuánto se inclina el respaldo hacia atrás, en radianes, y dónde queda la cadera. */
  recline: number;
  hip: number;
  /** Dónde están las manos al empezar y con los brazos estirados. */
  start: Point;
  end: Point;
  /** Largo de los brazos de la máquina y de qué lado del recorrido está su eje. */
  arm: number;
  pivot: 'arriba' | 'abajo';
  seatTip: PartTip;
  /** Consejo para los codos. */
  elbows?: Cue;
};

const TOP = 2.05;
const POST = 0.12;
/** Separación de los brazos: pasan por fuera de los hombros. */
const SIDE = 0.4;

function press({ recline, hip, start, end, arm, pivot, seatTip, elbows = 'codos-45' }: Press): Machine3D {
  const at = facing(0.35, -1);
  // El eje queda a la misma distancia del comienzo y del final.
  const {
    pivot: [pf, py],
    sweep: angle,
  } = arc(start, end, arm, pivot === 'arriba' ? 1 : -1);

  /** Punto del respaldo a `d` metros de la cadera y `off` por detrás de él. */
  const back = (d: number, off = 0): Point => [
    hip - Math.sin(recline) * d - Math.cos(recline) * off,
    0.56 + Math.cos(recline) * d - Math.sin(recline) * off,
  ];
  /** Punto del brazo `d` metros más allá de la mano. */
  const beyond = (d: number): Point => [start[0] + ((start[0] - pf) / arm) * d, start[1] + ((start[1] - py) / arm) * d];
  const seat = hip + 0.13;

  const fixed: Piece[] = [
    ...tower(at, TOP),
    beam(at(-0.45, 0.04), at(seat + 0.35, 0.04), 0.08),
    beam(at(seat + 0.33, 0.04, -0.3), at(seat + 0.33, 0.04, 0.3), 0.08),
    beam(at(-0.45, TOP), at(POST + 0.04, TOP), 0.07),
    beam(at(POST, 0.05), at(POST, TOP), 0.08),
    // Eje de los brazos y lo que lo sostiene.
    pivot === 'arriba' ? beam(at(POST, py), at(pf, py), 0.07) : beam(at(pf, 0.05), at(pf, py), 0.07),
    tube(at(pf, py, -SIDE - 0.05), at(pf, py, SIDE + 0.05), 0.05, 'steel'),
    // Respaldo.
    beam(at(POST, back(0.3)[1]), at(...back(0.3, 0.04)), 0.06),
    {
      kind: 'block',
      at: at(...back(0.42)),
      size: [0.09, 0.8, 0.3],
      tilt: -recline,
      round: 0.035,
      finish: 'pad',
      part: 'respaldo',
    },
    ...adjustableSeat(at, seat, -recline * 0.25),
  ];
  const arms: Piece[] = [
    ...both((k) => beam(at(pf, py, SIDE * k), at(...start, SIDE * k), 0.055)),
    ...both((k) => tube(at(...start, (SIDE + 0.02) * k), at(...start, 0.2 * k), 0.042, 'accent', 'manijas')),
    ...both((k) => tube(at(...beyond(0.02), SIDE * k), at(...beyond(0.17), SIDE * k), 0.042, 'pad', 'manijas')),
  ];
  const stack = stackLift(at, 0.36, TOP, 1);
  const lift: Motion = { pieces: arms, travel: [0, 0, 0], turn: { pivot: at(pf, py), angle: -angle } };
  return {
    fixed,
    moving: [lift, stack.motion],
    person: pusher(lift, recline, elbows, (off) => {
      // La espalda va pegada al respaldo, y la cadera a la altura que da el asiento.
      const d = (0.54 + SEAT_GAP - 0.56 + Math.sin(recline) * off) / Math.cos(recline);
      return at(...back(d, off));
    }),
    cables: [
      stack.cable,
      { from: { at: at(STACK, TOP - 0.05) }, to: { at: at(0.04, TOP - 0.05) } },
      { from: { at: at(0.04, TOP - 0.05) }, to: { at: at(0.04, Math.max(py, 0.15)) } },
    ],
    parts: ['manijas', 'asiento', 'respaldo', 'placas', 'pasador'],
    tips: { asiento: seatTip, manijas: 'manijas-empujar' },
    center: [-0.04, 0.98, 0],
    radius: 1.45,
  };
}

/** Sentado contra el respaldo, con las manos en las manijas. */
function pusher(arms: Motion, recline: number, elbows: Cue, hipsAt: (off: number) => Vec3): Person {
  const body = { hips: hipsAt(-0.045 - BACK_GAP), lean: -recline - 0.03 };
  const hand = riding(arms, handle(arms, 'manijas'));
  return {
    pose: (k) => ({
      ...body,
      leg: feetAhead(body),
      arm: { grip: hand(k), elbow: [0.5, -0.6, 0.8], thumb: [0, 0, -1] },
    }),
    held: [],
    cues: { manos: 'manos-frente', codos: elbows, espalda: 'espalda-respaldo', pies: 'pies-firmes' },
  };
}

const chest = press({
  recline: 0.12,
  hip: 0.52,
  start: [0.72, 1.05],
  end: [1.12, 1.1],
  arm: 0.8,
  pivot: 'arriba',
  seatTip: 'asiento-pecho',
});

export const PRESS_MODELS: Record<string, Machine3D> = {
  'press-pecho-sentado.maquina': chest,
  'press-banca.maquina': chest,
  'press-inclinado.maquina': press({
    recline: 0.6,
    hip: 0.85,
    start: [0.78, 1.1],
    end: [1.12, 1.34],
    arm: 0.85,
    pivot: 'arriba',
    seatTip: 'asiento-pecho-alto',
  }),
  'press-declinado.maquina': press({
    recline: 0.12,
    hip: 0.52,
    start: [0.72, 0.98],
    end: [1.1, 0.83],
    arm: 0.85,
    pivot: 'abajo',
    seatTip: 'asiento-pecho-bajo',
  }),
  'press-militar.maquina': press({
    recline: 0.12,
    hip: 0.52,
    start: [0.62, 1.22],
    end: [0.62, 1.74],
    arm: 0.68,
    pivot: 'arriba',
    seatTip: 'asiento-hombros',
    elbows: 'codos-debajo',
  }),
};
