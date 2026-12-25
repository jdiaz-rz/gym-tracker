// Dominadas y fondos asistidos: la misma máquina. Te arrodillas en un apoyo que te empuja hacia arriba; al
// bajar tú, baja el apoyo y suben las placas.
import { STACK, beam, facing, stackLift, tower, tube, wheel } from './gear';
import { mix } from '../figure-3d/space';
import { PALMS_DOWN, kneeling } from './rider';
import { towardStack } from './toward';
import { type Machine3D, type Person, type Piece, both } from './types';

const at = facing(0.3, -1);
const TOP = 2.3;
const SIDE = 0.34;
/** Dónde queda el apoyo con las placas abajo, y cuánto baja: lo que alcanzan los brazos en cada ejercicio. */
const PAD = { arriba: { knees: 1.08, drop: 0.38 }, medio: { knees: 1.03, drop: 0.32 } };

function assisted(use: 'arriba' | 'medio'): Machine3D {
  const { knees: KNEES, drop: DROP } = PAD[use];
  const pullUp = use === 'arriba' ? 'manijas' : undefined;
  const dips = use === 'medio' ? 'manijas' : undefined;
  const fixed: Piece[] = [
    ...tower(at, TOP),
    beam(at(-0.45, 0.04), at(0.95, 0.04), 0.08),
    beam(at(-0.45, TOP), at(0.22, TOP), 0.07),
    // Los dos postes de adelante, con la barra arriba y los agarres de fondos al medio.
    beam(at(0.2, 0.04, -SIDE), at(0.2, 0.04, SIDE), 0.07),
    ...both((k) => beam(at(0.2, 0.05, SIDE * k), at(0.2, TOP, SIDE * k), 0.07)),
    beam(at(0.2, TOP, -SIDE), at(0.2, TOP, SIDE), 0.07),
    ...both((k) => beam(at(0.2, TOP, SIDE * k), at(0.62, TOP, SIDE * k), 0.055)),
    tube(at(0.62, TOP, -0.56), at(0.62, TOP, 0.56), 0.034, 'steel', pullUp),
    ...both((k) => tube(at(0.62, TOP, 0.38 * k), at(0.62, TOP, 0.55 * k), 0.046, pullUp ? 'accent' : 'pad', pullUp)),
    ...both((k) => tube(at(0.2, 1.5, SIDE * k), at(0.76, 1.5, (SIDE - 0.05) * k), 0.038, 'steel', dips)),
    ...both((k) =>
      tube(at(0.54, 1.5, (SIDE - 0.03) * k), at(0.75, 1.5, (SIDE - 0.05) * k), 0.05, dips ? 'accent' : 'pad', dips),
    ),
    // Guía por donde corre el apoyo.
    tube(at(0.2, 0.06), at(0.2, TOP - 0.03), 0.04, 'steel'),
    wheel(at, 0.13, TOP - 0.1),
    // Escalones para subirse.
    beam(at(0.93, 0.04, -0.3), at(0.93, 0.04, 0.3), 0.08),
    ...both((k) => beam(at(0.93, 0.05, 0.28 * k), at(0.93, 0.52, 0.28 * k), 0.05)),
    { kind: 'block', at: at(0.95, 0.28), size: [0.14, 0.03, 0.54], round: 0.01, finish: 'rubber' },
    { kind: 'block', at: at(0.93, 0.53), size: [0.14, 0.03, 0.54], round: 0.01, finish: 'rubber' },
  ];
  const stack = stackLift(at, DROP, TOP, 1);
  const machine: Machine3D = {
    fixed,
    moving: [
      {
        pieces: [
          beam(at(0.2, KNEES - 0.16), at(0.2, KNEES + 0.02), 0.08, 'frame', 'rodillera'),
          beam(at(0.2, KNEES - 0.07), at(0.82, KNEES - 0.07), 0.05, 'frame', 'rodillera'),
          {
            kind: 'block',
            at: at(0.74, KNEES),
            size: [0.34, 0.09, 0.44],
            round: 0.035,
            finish: 'pad',
            part: 'rodillera',
          },
        ],
        travel: [0, -DROP, 0],
      },
      stack.motion,
    ],
    cables: [
      { from: { at: at(0.18, TOP - 0.1) }, to: { at: at(0.18, KNEES + 0.02), moves: 0 } },
      stack.cable,
      { from: { at: at(STACK, TOP - 0.05) }, to: { at: at(0.13, TOP - 0.05) } },
    ],
    parts: ['rodillera', 'manijas', 'placas', 'pasador'],
    tips: { manijas: use === 'arriba' ? 'manijas-dominada' : 'manijas-fondos', placas: 'placas-ayuda' },
    center: [0.05, 1.2, 0],
    radius: 1.55,
  };
  return towardStack(machine, at, ([pad], p) => {
    /** La cadera, encima de las rodillas; todo el cuerpo sube y baja con el apoyo. */
    const [knee, height] = [KNEES + 0.1, KNEES + 0.53];
    const down = (k: number) => pad.travel[1] * k;
    const legs = (k: number) => kneeling(p(0.67, knee + down(k), 0.12));
    const person: Person =
      use === 'arriba'
        ? {
            pose: (k) => ({
              hips: p(0.7, height + down(k)),
              lean: mix(-0.12, 0, k),
              shrug: mix(0, 0.05, k),
              leg: legs(k),
              arm: { grip: p(0.62, TOP, 0.44), elbow: [0.1, -1, 0.4], thumb: PALMS_DOWN },
            }),
            held: [],
            cues: { codos: 'codos-dominada', espalda: 'pecho-arriba', manos: 'manos-dominada' },
          }
        : {
            pose: (k) => ({
              hips: p(0.72, height + down(k)),
              lean: mix(0.12, 0.25, k),
              leg: legs(k),
              arm: { grip: p(0.645, 1.5, SIDE - 0.04), elbow: [1, 0.1, 0.2], thumb: [-1, 0, 0] },
            }),
            held: [],
            cues: { codos: 'codos-atras', espalda: 'torso-fondos', hombros: 'hombros-abajo' },
          };
    return person;
  });
}

export const ASSISTED_MODELS: Record<string, Machine3D> = {
  'dominadas.asistida': assisted('arriba'),
  'fondos.asistida': assisted('medio'),
};
