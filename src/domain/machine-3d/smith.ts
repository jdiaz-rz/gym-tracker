// Máquina Smith: la barra sube y baja por dos guías. Es la misma en todos los ejercicios; cambian de dónde a
// dónde va la barra, dónde van las manos y lo que se pone debajo (banco, banco atravesado o escalón).
import { beam, tube } from './gear';
import { type Machine3D, type PartId, type PartTip, type Piece, both } from './types';

const TOP = 2.12;
/** A qué lado quedan las guías, y qué tan atrás el poste con los pines. */
const RAIL = 0.55;
const POST = 0.16;
const PEG_GAP = 0.13;

type Smith = {
  /** Altura de la barra al empezar y al otro extremo del recorrido. */
  start: number;
  end: number;
  /** A qué distancia del centro va cada mano. */
  hands: number;
  /** Lleva una almohadilla en el centro de la barra. */
  padded?: boolean;
  under?: { part: Extract<PartId, 'banco' | 'escalon'>; pieces: Piece[] };
  tips: Partial<Record<PartId, PartTip>>;
};

function smith({ start, end, hands, padded, under, tips }: Smith): Machine3D {
  const pegs: number[] = [];
  for (let y = start - PEG_GAP * Math.floor((start - 0.3) / PEG_GAP); y < TOP - 0.15; y += PEG_GAP) pegs.push(y);
  const stop = Math.min(start, end) - 0.12;

  const fixed: Piece[] = [
    // Patas, postes con sus tirantes y marco de arriba.
    ...both((k) => beam([-0.55, 0.04, RAIL * k], [0.88, 0.04, RAIL * k], 0.08)),
    beam([0.84, 0.04, -RAIL], [0.84, 0.04, RAIL], 0.07),
    ...both((k) => beam([POST, 0.05, RAIL * k], [POST, TOP, RAIL * k], 0.07)),
    ...both((k) => beam([0.8, 0.06, RAIL * k], [POST, 1.35, RAIL * k], 0.05)),
    beam([POST, TOP, -RAIL - 0.035], [POST, TOP, RAIL + 0.035], 0.07),
    ...both((k) => beam([POST, TOP, RAIL * k], [-0.04, TOP, RAIL * k], 0.06)),
    // Guías.
    ...both((k) => tube([0, 0.07, RAIL * k], [0, TOP - 0.02, RAIL * k], 0.032, 'steel')),
    // Pines donde se traba la barra.
    ...pegs.flatMap((y) =>
      both((k) => tube([POST, y, (RAIL - 0.03) * k], [POST, y, (RAIL - 0.12) * k], 0.022, 'steel', 'ganchos')),
    ),
    // Topes, con su perilla para moverlos.
    ...both((k) => ({
      kind: 'block',
      at: [0, stop, RAIL * k],
      size: [0.09, 0.05, 0.09],
      round: 0.012,
      finish: 'rubber',
      part: 'topes',
    })),
    ...both((k) => tube([-0.04, stop, RAIL * k], [-0.1, stop, RAIL * k], 0.036, 'accent', 'topes')),
    ...(under?.pieces ?? []),
  ];

  const bar: Piece[] = [
    tube([0, start, -0.95], [0, start, 0.95], 0.032, 'steel', 'barra'),
    ...both((k) => tube([0, start, 0.63 * k], [0, start, 0.95 * k], 0.05, 'steel', 'barra')),
    ...both((k) => tube([0, start, (hands - 0.06) * k], [0, start, (hands + 0.06) * k], 0.042, 'accent', 'barra')),
    ...(padded ? [tube([0, start, -0.2], [0, start, 0.2], 0.1, 'pad', 'barra')] : []),
    // Carritos que corren por las guías.
    ...both((k) => ({
      kind: 'block',
      at: [0, start, RAIL * k],
      size: [0.075, 0.13, 0.075],
      round: 0.012,
      finish: 'frame',
    })),
    // Ganchos ya sueltos: al girar la barra caen sobre los pines.
    ...both((k) => tube([0, start, 0.47 * k], [0.075, start + 0.085, 0.47 * k], 0.026, 'accent', 'ganchos')),
    ...both((k) => tube([0.07, start + 0.085, 0.47 * k], [0.115, start + 0.055, 0.47 * k], 0.026, 'accent', 'ganchos')),
    ...[0.69, 0.74].flatMap((z) =>
      both((k) => ({
        kind: 'disc',
        at: [0, start, z * k],
        radius: 0.225,
        width: 0.045,
        finish: 'plate',
        part: 'discos',
      })),
    ),
  ];

  return {
    fixed,
    moving: [{ pieces: bar, travel: [0, end - start, 0] }],
    parts: ['barra', 'ganchos', 'topes', ...(under ? [under.part] : []), 'discos'],
    tips,
    center: [0.08, 1.03, 0],
    radius: 1.5,
  };
}

const SEAT = 0.46;

/** Banco a lo largo, con la cadera en `hip` y el respaldo levantado `rise` radianes (0 = plano). */
function bench(hip: number, rise: number): Smith['under'] {
  const [cos, sin] = [Math.cos(rise), Math.sin(rise)];
  /** Punto del respaldo a `d` metros de la cadera y `off` por debajo de donde se apoya la espalda. */
  const back = (d: number, off: number) => [hip + cos * d + sin * off, SEAT + sin * d - cos * off, 0] as const;
  const pad = { kind: 'block', round: 0.035, finish: 'pad', part: 'banco' } as const;
  // Más derecho, el soporte agarra más arriba y queda más cerca de la cadera.
  const foot = hip + 0.25 + cos * 0.3;
  return {
    part: 'banco',
    pieces: [
      { ...pad, at: back(0.41, 0.04), size: [0.8, 0.08, 0.28], tilt: rise },
      { ...pad, at: [hip - 0.18, SEAT - 0.04, 0], size: [0.34, 0.08, 0.28] },
      beam([hip - 0.3, 0.04, 0], [foot, 0.04, 0], 0.06, 'frame', 'banco'),
      beam([hip - 0.3, 0.03, -0.24], [hip - 0.3, 0.03, 0.24], 0.055, 'frame', 'banco'),
      beam([foot, 0.03, -0.24], [foot, 0.03, 0.24], 0.055, 'frame', 'banco'),
      beam([hip - 0.18, 0.05, 0], [hip - 0.18, SEAT - 0.07, 0], 0.06, 'frame', 'banco'),
      beam([foot - 0.04, 0.05, 0], back(0.5, 0.08), 0.05, 'frame', 'banco'),
    ],
  };
}

/** Banco plano atravesado, detrás de la barra. */
const crossBench = (x: number): Smith['under'] => ({
  part: 'banco',
  pieces: [
    { kind: 'block', at: [x, 0.39, 0], size: [0.28, 0.08, 0.92], round: 0.035, finish: 'pad', part: 'banco' },
    beam([x, 0.33, -0.4], [x, 0.33, 0.4], 0.05, 'frame', 'banco'),
    ...both((k) => beam([x, 0.05, 0.32 * k], [x, 0.33, 0.32 * k], 0.055, 'frame', 'banco')),
    ...both((k) => beam([x - 0.16, 0.03, 0.32 * k], [x + 0.16, 0.03, 0.32 * k], 0.055, 'frame', 'banco')),
  ],
});

const step: Smith['under'] = {
  part: 'escalon',
  pieces: [
    { kind: 'block', at: [-0.14, 0.055, 0], size: [0.34, 0.11, 0.7], round: 0.02, finish: 'rubber', part: 'escalon' },
  ],
};

export const SMITH_MODELS: Record<string, Machine3D> = {
  'press-banca.smith': smith({
    start: 1.08,
    end: 0.7,
    hands: 0.36,
    under: bench(-0.3, 0),
    tips: { barra: 'barra-pecho', banco: 'banco-plano' },
  }),
  'press-banca-cerrado.smith': smith({
    start: 1.08,
    end: 0.7,
    hands: 0.2,
    under: bench(-0.26, 0),
    tips: { barra: 'barra-cerrado', banco: 'banco-plano' },
  }),
  'press-inclinado.smith': smith({
    start: 1.3,
    end: 0.91,
    hands: 0.36,
    under: bench(-0.22, 0.6),
    tips: { barra: 'barra-pecho-alto', banco: 'banco-inclinado' },
  }),
  'press-militar.smith': smith({
    start: 1.2,
    end: 1.72,
    hands: 0.34,
    under: bench(0.15, 1.4),
    tips: { barra: 'barra-cara', banco: 'banco-derecho' },
  }),
  'hip-thrust.smith': smith({
    start: 0.34,
    end: 0.6,
    hands: 0.36,
    padded: true,
    under: crossBench(0.5),
    tips: { barra: 'barra-cadera', banco: 'banco-espalda' },
  }),
  'sentadilla.smith': smith({ start: 1.42, end: 0.9, hands: 0.36, tips: { barra: 'barra-trapecios' } }),
  'zancadas.smith': smith({ start: 1.42, end: 1.02, hands: 0.36, tips: { barra: 'barra-trapecios' } }),
  'sentadilla-bulgara.smith': smith({
    start: 1.42,
    end: 1.02,
    hands: 0.36,
    under: crossBench(0.62),
    tips: { barra: 'barra-trapecios', banco: 'banco-pie' },
  }),
  'pantorrilla-pie.smith': smith({
    start: 1.45,
    end: 1.58,
    hands: 0.36,
    under: step,
    tips: { barra: 'barra-trapecios' },
  }),
};
