// Abductores y aductores: sentado, cada pierna abre o cierra un brazo que gira a la altura de la cadera.
import { beam, facing, floorCable, sideGrips, stackLift, tower, tube } from './gear';
import { SEAT_GAP, riding } from './rider';
import { type Machine3D, type Motion, type PartTip, type Piece, type Vec3, both } from './types';

const TOP = 1.55;
const POST = 0.12;
const HIP = 0.5;
/** A qué lado queda el eje de cada pierna, y la altura de los brazos. */
const AXIS = 0.14;
const ARM_Y = 0.37;
const CLOSED = 5;
const OPEN = 42;

const at = facing(0.42, -1);

/** `side`: las almohadillas van por fuera de los muslos (1, abrir) o por dentro (-1, cerrar). */
function hip(side: 1 | -1, tip: PartTip): Machine3D {
  const [from, to] = side === 1 ? [CLOSED, OPEN] : [OPEN, CLOSED];
  const a = (from * Math.PI) / 180;
  const leg = (k: 1 | -1): Motion => {
    /** Punto a `r` metros de la cadera por la pierna, corrido `off` hacia afuera. */
    const p = (r: number, y: number, off = 0) =>
      at(HIP + Math.cos(a) * r - Math.sin(a) * off, y, (AXIS + Math.sin(a) * r + Math.cos(a) * off) * k);
    const pad = 0.12 * side;
    return {
      pieces: [
        tube(p(0, ARM_Y - 0.05), p(0, ARM_Y + 0.05), 0.09, 'steel'),
        beam(p(0, ARM_Y), p(0.54, ARM_Y), 0.05),
        // Almohadilla, un poco antes de la rodilla.
        tube(p(0.43, ARM_Y), p(0.43, 0.5, pad), 0.032, 'steel', 'almohadillas'),
        tube(p(0.43, 0.48, pad), p(0.43, 0.6, pad), 0.032, 'steel', 'almohadillas'),
        tube(p(0.31, 0.62, pad), p(0.55, 0.62, pad), 0.13, 'pad', 'almohadillas'),
        // Apoyo del pie.
        beam(p(0.52, ARM_Y), p(0.62, 0.18), 0.04, 'frame', 'apoyapies'),
        tube(p(0.62, 0.18, -0.08), p(0.62, 0.18, 0.1), 0.055, 'rubber', 'apoyapies'),
      ],
      travel: [0, 0, 0],
      turn: { pivot: at(HIP, ARM_Y, AXIS * k), angle: ((to - from) * k * Math.PI) / 180, axis: 'y' },
    };
  };
  const stack = stackLift(at, 0.3, TOP, 2);
  const rope = floorCable(at, TOP, HIP - 0.08, 0.27);
  const grip = at(0.485, 0.62, 0.27);
  const fixed: Piece[] = [
    ...tower(at, TOP),
    ...rope.pieces,
    beam(at(-0.45, 0.04), at(0.96, 0.04), 0.08),
    beam(at(0.94, 0.04, -0.3), at(0.94, 0.04, 0.3), 0.08),
    // Ejes de las piernas y el travesaño que los sostiene.
    beam(at(HIP, 0.27, -AXIS - 0.04), at(HIP, 0.27, AXIS + 0.04), 0.06),
    ...both((k) => tube(at(HIP, 0.27, AXIS * k), at(HIP, 0.33, AXIS * k), 0.05, 'steel')),
    // Asiento.
    beam(at(0.63, 0.05), at(0.63, 0.46), 0.08),
    beam(at(HIP - 0.04, 0.27), at(0.63, 0.27), 0.06),
    {
      kind: 'block',
      at: at(0.63, 0.5),
      size: [0.38, 0.08, 0.36],
      tilt: -0.04,
      round: 0.035,
      finish: 'pad',
      part: 'asiento',
    },
    // Respaldo, que se acerca o se aleja.
    beam(at(POST, 0.05), at(POST, 0.95), 0.07),
    beam(at(POST, 0.84), at(0.35, 0.84), 0.05, 'steel', 'respaldo'),
    tube(at(POST, 0.84, 0.03), at(POST, 0.84, 0.09), 0.028, 'steel', 'respaldo'),
    tube(at(POST, 0.84, 0.08), at(POST, 0.84, 0.12), 0.05, 'accent', 'respaldo'),
    {
      kind: 'block',
      at: at(0.37, 0.92),
      size: [0.09, 0.74, 0.34],
      tilt: -0.14,
      round: 0.035,
      finish: 'pad',
      part: 'respaldo',
    },
    ...sideGrips(at, 0.44, 0.62, 0.445),
    // Palanca que fija la apertura con la que se empieza, entre las piernas.
    beam(at(0.63, 0.25), at(0.9, 0.25), 0.045),
    tube(at(0.89, 0.25), at(0.92, 0.4), 0.028, 'steel', 'apertura'),
    tube(at(0.915, 0.37), at(0.935, 0.47), 0.046, 'accent', 'apertura'),
  ];
  const left = leg(1);
  /** El tobillo, sobre el apoyo del pie. */
  const ankle = riding(left, at(HIP + Math.cos(a) * 0.55, 0.295, AXIS + Math.sin(a) * 0.55));
  return {
    fixed,
    moving: [left, leg(-1), stack.motion],
    person: {
      pose: (k) => {
        const open = a + (((to - from) * Math.PI) / 180) * k;
        const ahead: Vec3 = [-Math.cos(open), 0, Math.sin(open)];
        return {
          hips: at(HIP + 0.05, 0.54 + SEAT_GAP),
          lean: -0.17,
          leg: { ankle: ankle(k), knee: [ahead[0], 1.5, ahead[2]], toes: ahead },
          arm: { grip, elbow: [1, 0, 0.5], thumb: [-1, 0, 0] },
        };
      },
      held: [],
      cues: { rodillas: 'rodillas-almohadilla', espalda: 'espalda-respaldo', manos: 'manos-agarraderas' },
    },
    cables: [stack.cable, ...rope.cables],
    parts: ['almohadillas', 'apertura', 'apoyapies', 'respaldo', 'asiento', 'agarraderas', 'placas', 'pasador'],
    tips: { almohadillas: tip },
    center: [0, 0.76, 0],
    radius: 1.2,
  };
}

export const HIP_MODELS: Record<string, Machine3D> = {
  'abductor.maquina': hip(1, 'almohadillas-fuera'),
  'aductor.maquina': hip(-1, 'almohadillas-dentro'),
};
