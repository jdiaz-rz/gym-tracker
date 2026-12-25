// Prensa horizontal: la plataforma está quieta y al empujar se desliza hacia atrás el asiento con su respaldo.
import { base, beam, facing, floorCable, sideGrips, stackLift, tower, tube } from './gear';
import { SEAT_GAP, handle, onPlate, riding } from './rider';
import { type Machine3D, type Motion, type Person, both } from './types';

const at = facing(0.6, -1);
const TOP = 1.6;
/** Dónde queda la cadera con las rodillas dobladas, y cuánto se va hacia atrás. */
const HIP = 0.84;
const SLIDE = 0.36;
const RECLINE = 0.42;
const RAIL = 0.34;

const back = (d: number, off = 0) =>
  at(
    HIP - 0.12 - Math.sin(RECLINE) * d - Math.cos(RECLINE) * off,
    0.5 + Math.cos(RECLINE) * d - Math.sin(RECLINE) * off,
  );

const stack = stackLift(at, SLIDE, TOP, 1);
const rope = floorCable(at, TOP, 1.12, RAIL - 0.06);

const slide: Motion = {
  pieces: [
    beam(at(HIP - 0.16, RAIL + 0.05, -0.17), at(HIP - 0.16, RAIL + 0.05, 0.17), 0.06),
    beam(at(HIP + 0.1, RAIL + 0.05, -0.17), at(HIP + 0.1, RAIL + 0.05, 0.17), 0.06),
    { kind: 'block', at: at(HIP, 0.46), size: [0.38, 0.09, 0.4], round: 0.035, finish: 'pad', part: 'asiento' },
    beam(at(HIP - 0.2, RAIL + 0.05), back(0.5, 0.07), 0.055, 'frame', 'respaldo'),
    {
      kind: 'block',
      at: back(0.42),
      size: [0.09, 0.78, 0.4],
      tilt: -RECLINE,
      round: 0.035,
      finish: 'pad',
      part: 'respaldo',
    },
    ...sideGrips(at, HIP + 0.02, 0.6, RAIL + 0.06),
  ],
  travel: [SLIDE, 0, 0],
};
const hips = riding(slide, at(HIP + 0.02, 0.505 + SEAT_GAP));
const hand = riding(slide, handle(slide, 'agarraderas'));

/** Los pies se quedan quietos en la plataforma; el cuerpo se va hacia atrás con el asiento. */
const presser: Person = {
  pose: (k) => ({
    hips: hips(k),
    lean: -RECLINE - 0.03,
    leg: onPlate([at(1.385, 0)[0], 0.72, 0.15], Math.PI / 2 - 0.14, [-0.5, 1, 0.2]),
    arm: { grip: hand(k), elbow: [1, 0, 0.4], thumb: [-1, 0, 0] },
  }),
  held: [],
  cues: { rodillas: 'rodillas-sin-trabar', espalda: 'espalda-pegada', pies: 'pies-completos' },
};

export const legPressFlat: Machine3D = {
  fixed: [
    ...tower(at, TOP),
    ...base(at, 1.55),
    ...rope.pieces,
    // Rieles por donde corre el asiento.
    ...both((k) => tube(at(0.06, RAIL, 0.13 * k), at(1.2, RAIL, 0.13 * k), 0.045, 'steel')),
    beam(at(0.08, 0.05), at(0.08, RAIL), 0.07),
    beam(at(0.08, RAIL, -0.16), at(0.08, RAIL, 0.16), 0.055),
    beam(at(1.2, 0.05), at(1.2, RAIL), 0.07),
    beam(at(1.2, RAIL, -0.16), at(1.2, RAIL, 0.16), 0.055),
    // Plataforma.
    beam(at(1.5, 0.05), at(1.5, 0.8), 0.08),
    {
      kind: 'block',
      at: at(1.42, 0.76),
      size: [0.04, 0.66, 0.6],
      tilt: 0.14,
      round: 0.015,
      finish: 'steel',
      part: 'plataforma',
    },
    {
      kind: 'block',
      at: at(1.395, 0.76),
      size: [0.02, 0.6, 0.54],
      tilt: 0.14,
      round: 0.008,
      finish: 'rubber',
      part: 'plataforma',
    },
  ],
  moving: [slide, stack.motion],
  person: presser,
  cables: [
    stack.cable,
    ...rope.cables,
    { from: { at: at(1.12, RAIL - 0.06) }, to: { at: at(HIP + 0.1, RAIL - 0.06), moves: 0 } },
  ],
  parts: ['plataforma', 'respaldo', 'asiento', 'agarraderas', 'placas', 'pasador'],
  tips: { plataforma: 'plataforma-fija', respaldo: 'respaldo-atras' },
  center: [0, 0.78, 0],
  radius: 1.35,
};
