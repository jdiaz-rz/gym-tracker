// Extensión de cuádriceps y curl femoral (sentado y acostado): una palanca gira a la altura de la rodilla y el
// rodillo empuja el tobillo por delante (extensión) o por detrás (curl).
import { SHIN, THIGH } from '../figure-3d/rig';
import { type At, beam, facing, sideGrips, tube } from './gear';
import { type Lever, type Point, lever } from './lever';
import { SEAT_GAP, riding, shinTo } from './rider';
import { towardStack } from './toward';
import { type Machine3D, type Motion, type PartTip, type Person, type Piece, both } from './types';

/** Del eje al tobillo, y el rodillo corrido hacia delante de la pierna (1, extensión) o hacia atrás. */
const shin = (from: number, to: number, front: 1 | -1) =>
  ({ from, to, reach: 0.38, off: 0.1 * front, tip: 'rodillo' }) satisfies Partial<Lever>;

/** Sentado: el asiento termina justo antes de la rodilla. */
function seated(move: ReturnType<typeof shin>, roller: PartTip, thighPad: boolean): Machine3D {
  const at = facing(0.42, -1);
  const seat = 0.6;
  const knee: Point = [0.88, seat + 0.06];
  const hip = 0.44;
  const under = seat - 0.12;
  const work = lever({ at, joint: knee, ...move });
  const turning = work.moving[0];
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
      ...sideGrips(at, hip + 0.06, seat + 0.05, under),
      ...(thighPad ? holder : []),
    ],
    person: extender(turning, at, knee, move.from, seat + SEAT_GAP),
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
    tips: { rodillo: roller, eje: 'eje-rodilla', respaldo: 'respaldo-rodilla' },
    center: [0, 0.75, 0],
    radius: 1.2,
  };
}

/** Sentado con la rodilla en línea con el eje y las manos en las agarraderas. */
function extender(lever: Motion, at: At, [f, y]: Point, from: number, hipY: number): Person {
  const angle = (from * Math.PI) / 180;
  const knee = at(f, y, 0.11);
  const foot = riding(lever, at(f + Math.cos(angle) * SHIN, y + Math.sin(angle) * SHIN, 0.11));
  const body = { hips: at(f - Math.sqrt(THIGH ** 2 - (hipY - y) ** 2), hipY), lean: -0.15 };
  return {
    pose: (k) => ({
      ...body,
      leg: shinTo(knee, foot(k)),
      arm: { grip: at(0.46, 0.65, 0.27), elbow: [1, 0, 0.4], thumb: [-1, 0, 0] },
    }),
    held: [],
    cues: { rodillas: 'rodilla-eje', espalda: 'espalda-respaldo', manos: 'manos-agarraderas' },
  };
}

/** Acostado boca abajo, con la cabeza hacia las placas. */
function lying(): Machine3D {
  const at = facing(0.55, -1);
  const knee: Point = [1.16, 0.7];
  const work = lever({ at, joint: knee, ...shin(-4, 112, 1) });
  const pad = { kind: 'block', round: 0.035, finish: 'pad', part: 'camilla' } as const;
  const machine: Machine3D = {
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
      ...sideGrips(at, 0.24, 0.42, 0.5),
    ],
    parts: ['rodillo', 'eje', 'camilla', 'agarraderas', 'placas', 'pasador'],
    tips: { rodillo: 'rodillo-talon', eje: 'eje-rodilla' },
    center: [0, 0.75, 0],
    radius: 1.25,
  };
  return towardStack(machine, at, ([arm], p) => {
    const joint = p(...knee, 0.11);
    const start = (-4 * Math.PI) / 180;
    const foot = riding(arm, p(knee[0] + Math.cos(start) * SHIN, knee[1] + Math.sin(start) * SHIN, 0.11));
    return {
      pose: (k) => ({
        hips: p(0.732, 0.765),
        lean: 1.63,
        nod: -0.2,
        leg: shinTo(joint, foot(k), [1, -1, 0]),
        arm: { grip: p(0.285, 0.42, 0.27), elbow: [0.4, 0.2, 1], thumb: [-1, 0, 0] },
      }),
      held: [],
      cues: { rodillas: 'rodillas-fuera-camilla', pelvis: 'cadera-camilla', manos: 'manos-agarraderas' },
    };
  });
}

export const LEG_CURL_MODELS: Record<string, Machine3D> = {
  'extension-cuadriceps.maquina': seated(shin(-98, -4, 1), 'rodillo-empeine', false),
  'curl-femoral-sentado.maquina': seated(shin(2, -100, -1), 'rodillo-talon', true),
  'curl-femoral-tumbado.maquina': lying(),
};
