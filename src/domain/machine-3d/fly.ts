// Aperturas en máquina (peck deck) y aperturas invertidas: la misma máquina, dos brazos que giran sobre ejes
// verticales encima de los hombros. En las invertidas la persona mira hacia las placas.
import { STACK, adjustableSeat, beam, facing, stackLift, tower, tube } from './gear';
import { BACK_GAP, SEAT_GAP, feetAhead, handle, riding } from './rider';
import { towardStack } from './toward';
import type { Cue, Machine3D, Motion, PartTip, Person, Piece, Vec3 } from './types';

const TOP = 1.78;
const POST = 0.12;
/** Altura de los brazos, a qué lado queda cada eje y cuánto mide el brazo. */
const ARM_Y = 1.66;
const AXIS = 0.17;
const REACH = 0.6;
/** Altura de las manos. */
const HAND = 1.08;

type Fly = {
  /** Dónde quedan los ejes y el asiento, contando desde el frente de las placas. */
  axis: number;
  seat: number;
  /** Hacia dónde apuntan los brazos, en grados: 0 al frente, 90 hacia los lados, 180 hacia las placas. */
  from: number;
  to: number;
  rest: Piece[];
  restPart: 'respaldo' | 'pechera';
  tips: { asiento: PartTip; manijas: PartTip };
};

const at = facing(0.4, -1);

function fly({ axis, seat, from, to, rest, restPart, tips }: Fly): Machine3D {
  const a = (from * Math.PI) / 180;
  const arm = (k: 1 | -1): Motion => {
    const [f, s] = [axis + REACH * Math.cos(a), (AXIS + REACH * Math.sin(a)) * k];
    return {
      pieces: [
        tube(at(axis, ARM_Y - 0.05, AXIS * k), at(axis, ARM_Y + 0.04, AXIS * k), 0.11, 'steel'),
        beam(at(axis, ARM_Y, AXIS * k), at(f, ARM_Y, s), 0.055),
        beam(at(f, ARM_Y + 0.025, s), at(f, HAND + 0.1, s), 0.045),
        tube(at(f, HAND + 0.12, s), at(f, HAND - 0.12, s), 0.044, 'accent', 'manijas'),
      ],
      travel: [0, 0, 0],
      turn: { pivot: at(axis, ARM_Y, AXIS * k), angle: ((to - from) * k * Math.PI) / 180, axis: 'y' },
    };
  };
  const stack = stackLift(at, 0.36, TOP, 2);
  return {
    fixed: [
      ...tower(at, TOP),
      beam(at(-0.45, 0.04), at(seat + 0.35, 0.04), 0.08),
      beam(at(seat + 0.33, 0.04, -0.32), at(seat + 0.33, 0.04, 0.32), 0.08),
      beam(at(POST, 0.05), at(POST, TOP), 0.08),
      // Brazo de arriba, que sostiene los dos ejes.
      beam(at(-0.45, TOP), at(axis + 0.04, TOP), 0.07),
      beam(at(axis, TOP, -AXIS - 0.05), at(axis, TOP, AXIS + 0.05), 0.07),
      ...rest,
      ...adjustableSeat(at, seat),
    ],
    moving: [arm(1), arm(-1), stack.motion],
    cables: [
      stack.cable,
      { from: { at: at(STACK, TOP - 0.05) }, to: { at: at(0.04, TOP - 0.05) } },
      ...([1, -1] as const).map((k) => ({
        from: { at: at(0.04, TOP - 0.05) },
        to: { at: at(axis - 0.05, ARM_Y + 0.03, AXIS * k) },
      })),
    ],
    parts: ['manijas', 'asiento', restPart, 'placas', 'pasador'],
    tips,
    center: [0, 0.9, 0],
    radius: 1.3,
  };
}

/** Sentado con los brazos casi estirados, que giran con la máquina. */
function hugger(arm: Motion, hips: Vec3, lean: number, back: Cue): Person {
  const hand = riding(arm, handle(arm, 'manijas'));
  const body = { hips, lean };
  return {
    pose: (k) => ({
      ...body,
      leg: feetAhead(body),
      arm: { grip: hand(k), elbow: [0.5, -0.6, 0.5], thumb: [0, 1, 0] },
    }),
    held: [],
    cues: { codos: 'codos-doblados', espalda: back, pies: 'pies-firmes' },
  };
}

const peckDeck = fly({
  axis: 0.44,
  seat: 0.6,
  from: 95,
  to: -8,
  rest: [
    beam(at(POST, 0.85), at(0.36, 0.85), 0.06),
    {
      kind: 'block',
      at: at(0.38, 0.98),
      size: [0.09, 0.8, 0.3],
      tilt: -0.06,
      round: 0.035,
      finish: 'pad',
      part: 'respaldo',
    },
  ],
  restPart: 'respaldo',
  tips: { asiento: 'asiento-pecho', manijas: 'manijas-juntar' },
});

const reverse = fly({
  axis: 0.8,
  seat: 0.75,
  from: 180,
  to: 82,
  rest: [
    beam(at(POST, 0.95), at(0.5, 0.95), 0.06),
    { kind: 'block', at: at(0.54, 0.98), size: [0.09, 0.52, 0.26], round: 0.035, finish: 'pad', part: 'pechera' },
  ],
  restPart: 'pechera',
  tips: { asiento: 'asiento-hombros', manijas: 'manijas-abrir' },
});

const HIP = 0.54 + SEAT_GAP;

export const FLY_MODELS: Record<string, Machine3D> = {
  'peck-deck.maquina': {
    ...peckDeck,
    person: hugger(peckDeck.moving[0], at(0.44 + BACK_GAP, HIP), -0.08, 'espalda-respaldo'),
  },
  'pajaros.maquina': towardStack(reverse, at, ([arm], p) => hugger(arm, p(0.6 + BACK_GAP, HIP), 0.02, 'pecho-apoyado')),
};
