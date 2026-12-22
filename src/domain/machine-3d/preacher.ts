// Curl predicador: los brazos van sobre un cojín inclinado. En máquina, la palanca gira a la altura del codo;
// en polea, el banco se pone de frente a la torre y se jala la barra desde abajo.
import { type At, STACK, adjustableSeat, beam, facing, hitch, tower, tube, wheel } from './gear';
import { lever } from './lever';
import type { Machine3D, Piece } from './types';

const at = facing(0.4, -1);

/** Cojín donde se apoyan los brazos, que sube y baja por su poste. `tilt` es su inclinación. */
const armPad = (p: At, tilt: number): Piece[] => [
  beam(p(0.61, 0.05), p(0.61, 0.62), 0.08),
  beam(p(0.61, 0.6), p(0.61, 0.88), 0.055, 'steel', 'soporte'),
  tube(p(0.61, 0.57, 0.04), p(0.61, 0.57, 0.1), 0.028, 'steel', 'soporte'),
  tube(p(0.61, 0.57, 0.09), p(0.61, 0.57, 0.13), 0.05, 'accent', 'soporte'),
  beam(p(0.61, 0.72), p(0.7, 0.72), 0.05),
  { kind: 'block', at: p(0.594, 0.916), size: [0.46, 0.08, 0.46], tilt, round: 0.035, finish: 'pad', part: 'soporte' },
];

const work = lever({
  at,
  joint: [0.8, 0.84],
  from: -43,
  to: 84,
  reach: 0.31,
  tip: 'manijas',
  brace: [-0.1, -0.12],
});

const machine: Machine3D = {
  ...work,
  fixed: [
    ...work.fixed,
    beam(at(-0.45, 0.04), at(1.02, 0.04), 0.08),
    beam(at(1, 0.04, -0.32), at(1, 0.04, 0.32), 0.08),
    ...armPad(at, 0.72),
    ...adjustableSeat(at, 0.3),
  ],
  parts: ['soporte', 'manijas', 'eje', 'asiento', 'placas', 'pasador'],
  tips: { manijas: 'manijas-curl', eje: 'eje-codo', asiento: 'asiento-axilas' },
  center: [0, 0.74, 0],
  radius: 1.18,
};

function cable(): Machine3D {
  const tall = facing(0.75, -1);
  const top = 1.75;
  const low = 0.2;
  /** El banco, mirando hacia la torre: el codo queda a 0,8 de su punto de partida. */
  const bench: At = (f, y, side = 0) => tall(1.7 - f, y, side);
  const { moving, cables } = hitch(
    tall,
    { grip: 'barra', start: [0.62, 0.58, 0], end: [0.8, 1.12, 0] },
    [0.12, low, 0],
    top,
    0,
  );
  return {
    fixed: [
      ...tower(tall, top),
      beam(tall(-0.45, 0.04), tall(0.2, 0.04), 0.08),
      beam(tall(-0.45, top), tall(0.02, top), 0.07),
      wheel(tall, -0.03, top - 0.1),
      beam(tall(0.02, 0.05), tall(0.02, 0.28), 0.07),
      wheel(tall, 0.1, low, 0.12),
      // Banco suelto, con su propia base.
      beam(bench(0.12, 0.04), bench(0.86, 0.04), 0.08),
      beam(bench(0.14, 0.04, -0.28), bench(0.14, 0.04, 0.28), 0.08),
      beam(bench(0.84, 0.04, -0.28), bench(0.84, 0.04, 0.28), 0.08),
      ...armPad(bench, -0.72),
      ...adjustableSeat(bench, 0.3),
    ],
    moving,
    cables: [
      ...cables,
      { from: { at: tall(STACK, top - 0.05) }, to: { at: tall(-0.03, top - 0.05) } },
      { from: { at: tall(0.02, top - 0.1) }, to: { at: tall(0.05, low) } },
    ],
    parts: ['agarre', 'soporte', 'asiento', 'placas', 'pasador'],
    tips: { asiento: 'asiento-axilas' },
    center: [0.1, 0.84, 0],
    radius: 1.4,
  };
}

export const PREACHER_MODELS: Record<string, Machine3D> = {
  'curl-predicador.maquina': machine,
  'curl-predicador.polea': cable(),
};
