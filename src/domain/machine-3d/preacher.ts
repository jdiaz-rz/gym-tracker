// Curl predicador: los brazos van sobre un cojín inclinado. En máquina, la palanca gira a la altura del codo;
// en polea, el banco se pone de frente a la torre y se jala la barra desde abajo.
import { type At, STACK, adjustableSeat, beam, facing, tower, tube, wheel } from './gear';
import { lever } from './lever';
import { FOREARM } from '../figure-3d/rig';
import { add, mix } from '../figure-3d/space';
import { hold } from './hold';
import { feetAhead, handle, riding } from './rider';
import { towardStack } from './toward';
import type { Machine3D, Person, Piece, Vec3 } from './types';

const at = facing(0.4, -1);

/** Inclinación del cojín, y dónde quedan el codo y la cadera de quien se sienta, contado desde el banco. */
const SLOPE = 0.66;
const ELBOW = [0.8, 0.97] as const;
const HIPS = [0.455, 0.64] as const;

/** Cojín donde se apoyan los brazos, que sube y baja por su poste. `tilt` es su inclinación. */
const armPad = (p: At, tilt: number): Piece[] => [
  beam(p(0.72, 0.05), p(0.72, 0.62), 0.08),
  beam(p(0.72, 0.6), p(0.72, 0.88), 0.055, 'steel', 'soporte'),
  tube(p(0.72, 0.57, 0.04), p(0.72, 0.57, 0.1), 0.028, 'steel', 'soporte'),
  tube(p(0.72, 0.57, 0.09), p(0.72, 0.57, 0.13), 0.05, 'accent', 'soporte'),
  { kind: 'block', at: p(0.757, 0.894), size: [0.36, 0.07, 0.5], tilt, round: 0.035, finish: 'pad', part: 'soporte' },
];

const work = lever({
  at,
  joint: ELBOW,
  from: -30,
  to: 88,
  reach: 0.284,
  tip: 'manijas',
  brace: [-0.08, -0.12],
});

/** Sentado con los brazos sobre el cojín: solo se dobla el codo. */
function curler(hips: Vec3, hand: (k: number) => Vec3): Person {
  const body = { hips, lean: 0.16 };
  return {
    pose: (k) => ({
      ...body,
      nod: 0.1,
      leg: feetAhead(body, 0.42, 0.24),
      arm: { grip: hand(k), elbow: [Math.sin(SLOPE), -Math.cos(SLOPE), 0], thumb: [0, 0, 1] },
    }),
    held: [],
    cues: { codos: 'codos-apoyados', espalda: 'sin-balanceo', manos: 'manos-hombros' },
  };
}

const machine: Machine3D = {
  ...work,
  person: curler(at(...HIPS), riding(work.moving[0], handle(work.moving[0], 'manijas'))),
  fixed: [
    ...work.fixed,
    beam(at(-0.45, 0.04), at(1.02, 0.04), 0.08),
    beam(at(1, 0.04, -0.32), at(1, 0.04, 0.32), 0.08),
    ...armPad(at, SLOPE),
    ...adjustableSeat(at, 0.42),
  ],
  parts: ['soporte', 'manijas', 'eje', 'asiento', 'placas', 'pasador'],
  tips: { manijas: 'manijas-curl', eje: 'eje-codo', asiento: 'asiento-axilas' },
  center: [0, 0.8, 0],
  radius: 1.22,
};

function cable(): Machine3D {
  const tall = facing(0.75, -1);
  const top = 1.75;
  const low = 0.2;
  /** El banco, mirando hacia la torre: el codo queda a 0,8 de su punto de partida. */
  const bench: At = (f, y, side = 0) => tall(1.7 - f, y, side);
  const [ef, ey] = [1.7 - ELBOW[0], ELBOW[1]];
  /** La mano gira alrededor del codo. */
  const curled = (k: number): Vec3 => {
    const angle = mix(-0.52, 1.6, k);
    return [ef - Math.cos(angle) * FOREARM, ey + Math.sin(angle) * FOREARM, 0];
  };
  const { moving, cables } = hold(tall, { grip: 'barra', center: curled }, [0.12, low, 0], top, 0);
  const model: Machine3D = {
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
      ...armPad(bench, -SLOPE),
      ...adjustableSeat(bench, 0.42),
    ],
    moving,
    cables: [
      ...cables,
      { from: { at: tall(STACK, top - 0.05) }, to: { at: tall(-0.03, top - 0.05) } },
      { from: { at: tall(0.02, top - 0.1) }, to: { at: tall(0.05, low) } },
    ],
    parts: ['agarre', 'soporte', 'asiento', 'placas', 'pasador'],
    tips: { asiento: 'asiento-axilas' },
    yaw: -0.3,
    center: [0.1, 0.84, 0],
    radius: 1.4,
  };
  return towardStack(model, tall, (_, p) =>
    curler(p(1.7 - HIPS[0], HIPS[1]), (k) => add(p(...curled(k)), [0, 0, 0.2])),
  );
}

export const PREACHER_MODELS: Record<string, Machine3D> = {
  'curl-predicador.maquina': machine,
  'curl-predicador.polea': cable(),
};
