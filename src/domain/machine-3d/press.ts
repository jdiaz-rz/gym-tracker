// Press en máquina con placas: sentado, dos brazos giran sobre un eje. Pecho, inclinado, declinado y militar
// son la misma máquina; cambian el respaldo, dónde empiezan las manos y hacia dónde empujan.
import { STACK, beam, facing, stackLift, tower, tube } from './gear';
import { type Machine3D, type PartTip, type Piece, both } from './types';

type Point = readonly [front: number, height: number];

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
};

const TOP = 2.05;
const POST = 0.12;
/** Separación de los brazos: pasan por fuera de los hombros. */
const SIDE = 0.4;

function press({ recline, hip, start, end, arm, pivot, seatTip }: Press): Machine3D {
  const at = facing(0.35, -1);
  // El eje queda a la misma distancia del comienzo y del final.
  const [df, dy] = [end[0] - start[0], end[1] - start[1]];
  const stroke = Math.hypot(df, dy);
  const up = pivot === 'arriba' ? 1 : -1;
  const reach = Math.sqrt(arm ** 2 - (stroke / 2) ** 2);
  const pf = (start[0] + end[0]) / 2 - (dy / stroke) * reach * up;
  const py = (start[1] + end[1]) / 2 + (df / stroke) * reach * up;
  const angle = 2 * Math.asin(stroke / 2 / arm) * up;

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
    // Asiento con su seguro para subirlo o bajarlo.
    beam(at(seat, 0.05), at(seat, 0.3), 0.08),
    beam(at(seat, 0.28), at(seat, 0.47), 0.055, 'steel', 'asiento'),
    tube(at(seat, 0.25, 0.04), at(seat, 0.25, 0.1), 0.028, 'steel', 'asiento'),
    tube(at(seat, 0.25, 0.09), at(seat, 0.25, 0.13), 0.05, 'accent', 'asiento'),
    {
      kind: 'block',
      at: at(seat + 0.02, 0.5),
      size: [0.38, 0.08, 0.36],
      tilt: -recline * 0.25,
      round: 0.035,
      finish: 'pad',
      part: 'asiento',
    },
  ];
  const arms: Piece[] = [
    ...both((k) => beam(at(pf, py, SIDE * k), at(...start, SIDE * k), 0.055)),
    ...both((k) => tube(at(...start, (SIDE + 0.02) * k), at(...start, 0.2 * k), 0.042, 'accent', 'manijas')),
    ...both((k) => tube(at(...beyond(0.02), SIDE * k), at(...beyond(0.17), SIDE * k), 0.042, 'pad', 'manijas')),
  ];
  const stack = stackLift(at, 0.36, TOP, 1);
  return {
    fixed,
    moving: [{ pieces: arms, travel: [0, 0, 0], turn: { pivot: at(pf, py), angle: -angle } }, stack.motion],
    cables: [
      stack.cable,
      { from: { at: at(STACK, TOP - 0.05) }, to: { at: at(0.04, TOP - 0.05) } },
      { from: { at: at(0.04, TOP - 0.05) }, to: { at: at(0.04, Math.max(py, 0.15)) } },
    ],
    parts: ['manijas', 'asiento', 'respaldo', 'placas', 'pasador'],
    tips: { asiento: seatTip },
    center: [0, 1.02, 0],
    radius: 1.4,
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
    start: [0.62, 1.17],
    end: [0.62, 1.62],
    arm: 0.68,
    pivot: 'arriba',
    seatTip: 'asiento-hombros',
  }),
};
