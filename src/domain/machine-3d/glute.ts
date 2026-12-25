// Extensión de cadera: máquina de hip thrust y banco inclinado de lumbares con disco.
import { base, beam, facing, tube } from './gear';
import { lever } from './lever';
import { mix } from '../figure-3d/space';
import { hipsFor } from '../free-3d/poses';
import { PALMS_DOWN, onPlate, riding } from './rider';
import { type Machine3D, type Motion, type Vec3, both } from './types';

/** Hip thrust: la parte alta de la espalda se apoya en un cojín y el rodillo va sobre la cadera. */
function hipThrust(): Machine3D {
  const at = facing(0.45, -1);
  const work = lever({
    at,
    joint: [0.4, 0.5],
    from: -13,
    to: 26,
    reach: 0.59,
    tip: 'rodillo',
    side: 0.36,
    brace: [0.1, -0.22],
    rise: 0.34,
  });
  const start = (-13 * Math.PI) / 180;
  const bar = riding(work.moving[0], at(0.4 + Math.cos(start) * 0.59, 0.5 + Math.sin(start) * 0.59, 0.27));
  return {
    ...work,
    person: {
      pose: (k) => {
        const trunk = { lean: mix(-0.84, -1.55, k) };
        return {
          ...trunk,
          // La espalda gira sobre el borde del cojín, justo debajo de los omóplatos.
          hips: hipsFor(trunk, [0.11, 1.35, 0], at(0.48, 0.485)),
          nod: mix(0.1, 0.5, k),
          leg: onPlate(at(1.3, 0.155, 0.17), 0.2, [-0.5, 1, 0.25]),
          arm: { grip: bar(k), elbow: [0, -0.4, 1], thumb: PALMS_DOWN },
        };
      },
      held: [],
      cues: { pelvis: 'cadera-sube', rodillas: 'rodillas-90', espalda: 'espalda-borde' },
    },
    fixed: [
      ...work.fixed,
      ...base(at, 1.42),
      beam(at(0.5, 0.04, -0.34), at(0.5, 0.04, 0.34), 0.06),
      ...both((k) => beam(at(0.5, 0.05, 0.32 * k), at(0.5, 0.28, 0.32 * k), 0.045)),
      beam(at(0.38, 0.05), at(0.38, 0.38), 0.08),
      {
        kind: 'block',
        at: at(0.38, 0.42),
        size: [0.2, 0.13, 0.52],
        round: 0.05,
        finish: 'pad',
        part: 'respaldo',
      },
      {
        kind: 'block',
        at: at(1.28, 0.13),
        size: [0.36, 0.04, 0.6],
        tilt: -0.2,
        round: 0.012,
        finish: 'rubber',
        part: 'plataforma',
      },
    ],
    parts: ['rodillo', 'respaldo', 'plataforma', 'eje', 'placas', 'pasador'],
    tips: { rodillo: 'rodillo-cadera', respaldo: 'respaldo-borde' },
    center: [-0.05, 0.74, 0],
    radius: 1.24,
  };
}

/** Hacia dónde queda el frente de las piernas, recostadas en el banco. */
const LEG_FRONT: Vec3 = [-0.66, -0.75, 0];

/** Banco inclinado: no se mueve. Lo que sube y baja es el disco, abrazado al pecho. */
function hyperextension(): Machine3D {
  const at = facing(0.1, -1);
  const hip = [0.11, 0.945] as const;
  const down = (-48 * Math.PI) / 180;
  const up = (42 * Math.PI) / 180;
  /** Punto del torso a `d` de la cadera y `off` por delante del pecho, con el torso abajo. */
  const chest = (d: number, off: number): Vec3 =>
    at(hip[0] + Math.cos(down) * d + Math.sin(down) * off, hip[1] + Math.sin(down) * d - Math.cos(down) * off);
  const lift: Motion = {
    pieces: [
      tube(chest(0.38, 0.14), chest(0.38, 0.18), 0.34, 'plate', 'disco'),
      tube(chest(0.38, 0.135), chest(0.38, 0.185), 0.07, 'steel', 'disco'),
    ],
    travel: [0, 0, 0],
    turn: { pivot: at(...hip), angle: -(up - down) },
  };
  const [cx, cy] = chest(0.36, 0.15);
  const hand = riding(lift, [cx, cy, 0.165]);
  return {
    person: {
      pose: (k) => {
        const tilt = mix(down, up, k);
        const trunk: Vec3 = [-Math.cos(tilt), Math.sin(tilt), 0];
        return {
          hips: at(...hip),
          lean: Math.PI / 2 - tilt,
          leg: { ankle: at(-0.49, 0.417, 0.12), knee: LEG_FRONT, toes: LEG_FRONT, instep: [-0.75, 0.66, 0] },
          arm: { grip: hand(k), elbow: [-trunk[0], -trunk[1], 0.7], thumb: trunk },
        };
      },
      held: [],
      cues: { espalda: 'espalda-linea', pelvis: 'cadera-borde', manos: 'manos-disco' },
    },
    fixed: [
      beam(at(-0.62, 0.04), at(0.5, 0.04), 0.08),
      beam(at(-0.6, 0.04, -0.28), at(-0.6, 0.04, 0.28), 0.08),
      beam(at(0.48, 0.04, -0.3), at(0.48, 0.04, 0.3), 0.08),
      // Viga inclinada, a lo largo de las piernas.
      beam(at(-0.56, 0.08), at(0.1, 0.66), 0.08),
      beam(at(0.2, 0.05), at(0.02, 0.58), 0.07),
      // Apoyo de la cadera, partido para que quepa la pelvis; sube y baja.
      beam(at(0.02, 0.59), at(0.17, 0.72), 0.055, 'steel', 'cadera'),
      tube(at(0.03, 0.6, 0.03), at(0.03, 0.6, 0.12), 0.05, 'accent', 'cadera'),
      beam(at(0.15, 0.7, -0.16), at(0.15, 0.7, 0.16), 0.04, 'steel', 'cadera'),
      ...both((k) => ({
        kind: 'block',
        at: at(0.13, 0.77, 0.13 * k),
        size: [0.32, 0.09, 0.19],
        tilt: -0.72,
        round: 0.035,
        finish: 'pad',
        part: 'cadera',
      })),
      // Pies y tobillos.
      {
        kind: 'block',
        at: at(-0.53, 0.31),
        size: [0.3, 0.03, 0.46],
        tilt: 0.85,
        round: 0.01,
        finish: 'rubber',
        part: 'apoyapies',
      },
      beam(at(-0.5, 0.12), at(-0.53, 0.3), 0.05),
      beam(at(-0.4, 0.22), at(-0.555, 0.49), 0.04, 'steel', 'rodillo'),
      tube(at(-0.555, 0.49, -0.24), at(-0.555, 0.49, 0.24), 0.028, 'steel', 'rodillo'),
      ...both((k) => tube(at(-0.555, 0.49, 0.04 * k), at(-0.555, 0.49, 0.23 * k), 0.1, 'pad', 'rodillo')),
      // Agarraderas para subir y bajar del banco.
      ...both((k) => tube(at(0.04, 0.6, 0.02 * k), at(0.16, 0.6, 0.32 * k), 0.03, 'steel', 'manijas')),
      ...both((k) => tube(at(0.16, 0.6, 0.32 * k), at(0.27, 0.69, 0.32 * k), 0.042, 'accent', 'manijas')),
    ],
    moving: [lift],
    parts: ['disco', 'cadera', 'rodillo', 'apoyapies', 'manijas'],
    tips: { rodillo: 'rodillo-tobillos' },
    center: [-0.05, 0.75, 0],
    radius: 1.1,
  };
}

export const GLUTE_MODELS: Record<string, Machine3D> = {
  'hip-thrust.maquina': hipThrust(),
  'extension-lumbar.discos': hyperextension(),
};
