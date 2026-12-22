// Extensión de cadera: máquina de hip thrust y banco inclinado de lumbares con disco.
import { base, beam, facing, tube } from './gear';
import { lever } from './lever';
import { type Machine3D, type Vec3, both } from './types';

/** Hip thrust: la parte alta de la espalda se apoya en un cojín y el rodillo va sobre la cadera. */
function hipThrust(): Machine3D {
  const at = facing(0.45, -1);
  const work = lever({
    at,
    joint: [0.16, 0.44],
    from: -9,
    to: 26,
    reach: 0.64,
    tip: 'rodillo',
    side: 0.36,
    brace: [0.1, -0.22],
    rise: 0.34,
  });
  return {
    ...work,
    fixed: [
      ...work.fixed,
      ...base(at, 1.42),
      beam(at(0.26, 0.04, -0.34), at(0.26, 0.04, 0.34), 0.06),
      ...both((k) => beam(at(0.26, 0.05, 0.32 * k), at(0.26, 0.24, 0.32 * k), 0.045)),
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

/** Banco inclinado: no se mueve. Lo que sube y baja es el disco, abrazado al pecho. */
function hyperextension(): Machine3D {
  const at = facing(0.1, -1);
  const hip = [0.3, 0.9] as const;
  const down = (-48 * Math.PI) / 180;
  const up = (42 * Math.PI) / 180;
  /** Punto del torso a `d` de la cadera y `off` por delante del pecho, con el torso abajo. */
  const chest = (d: number, off: number): Vec3 =>
    at(hip[0] + Math.cos(down) * d + Math.sin(down) * off, hip[1] + Math.sin(down) * d - Math.cos(down) * off);
  return {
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
        at: at(-0.52, 0.2),
        size: [0.3, 0.03, 0.46],
        tilt: 0.85,
        round: 0.01,
        finish: 'rubber',
        part: 'apoyapies',
      },
      beam(at(-0.36, 0.26), at(-0.5, 0.42), 0.04, 'steel', 'rodillo'),
      tube(at(-0.5, 0.42, -0.24), at(-0.5, 0.42, 0.24), 0.028, 'steel', 'rodillo'),
      ...both((k) => tube(at(-0.5, 0.42, 0.04 * k), at(-0.5, 0.42, 0.23 * k), 0.1, 'pad', 'rodillo')),
      // Agarraderas para subir y bajar del banco.
      ...both((k) => tube(at(0.04, 0.6, 0.02 * k), at(0.16, 0.6, 0.32 * k), 0.03, 'steel', 'manijas')),
      ...both((k) => tube(at(0.16, 0.6, 0.32 * k), at(0.27, 0.69, 0.32 * k), 0.042, 'accent', 'manijas')),
    ],
    moving: [
      {
        pieces: [
          tube(chest(0.38, 0.14), chest(0.38, 0.18), 0.34, 'plate', 'disco'),
          tube(chest(0.38, 0.135), chest(0.38, 0.185), 0.07, 'steel', 'disco'),
        ],
        travel: [0, 0, 0],
        turn: { pivot: at(...hip), angle: -(up - down) },
      },
    ],
    parts: ['disco', 'cadera', 'rodillo', 'apoyapies', 'manijas'],
    tips: { rodillo: 'rodillo-tobillos' },
    center: [-0.05, 0.66, 0],
    radius: 0.98,
  };
}

export const GLUTE_MODELS: Record<string, Machine3D> = {
  'hip-thrust.maquina': hipThrust(),
  'extension-lumbar.discos': hyperextension(),
};
