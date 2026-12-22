// Polea de una columna y cruce de poleas. Es la misma columna siempre: cambian la altura de la polea,
// el agarre y hacia dónde se jala, según el ejercicio.
import { type Grip, type Pull, STACK, beam, facing, hitch, tower, tube, wheel } from './gear';
import { type Machine3D, type PartTip, type Piece, both } from './types';

type CablePull = Pull & {
  tip: PartTip;
  /** Altura exacta de la polea en metros. */
  height: number;
};

const TOP = 2.2;
const POST = 0.12;
/** Distancia de la rueda de la polea a la columna. */
const WHEEL = 0.24;

/** Una columna completa mirando hacia `dir`. `first` es el número que tendrá su primer grupo móvil. */
function column(pull: CablePull, x0: number, dir: 1 | -1, first: number) {
  const at = facing(x0, dir);
  const h = pull.height;
  const fixed: Piece[] = [
    ...tower(at, TOP),
    beam(at(-0.45, 0.04), at(0.3, 0.04), 0.08),
    beam(at(0.28, 0.04, -0.36), at(0.28, 0.04, 0.36), 0.08),
    beam(at(-0.45, TOP), at(POST + 0.04, TOP), 0.07),
    wheel(at, 0.03, 2.1),
    // Poste con agujeros por donde sube y baja la polea.
    beam(at(POST, 0.05), at(POST, TOP), 0.075, 'steel'),
    ...Array.from({ length: 12 }, (_, i) =>
      tube(at(POST, 0.3 + i * 0.15, -0.039), at(POST, 0.3 + i * 0.15, 0.039), 0.026, 'rubber'),
    ),
    // Carro de la polea con su seguro.
    beam(at(POST, h - 0.1), at(POST, h + 0.1), 0.115, 'frame', 'altura'),
    ...both((k) => beam(at(POST + 0.03, h, 0.03 * k), at(WHEEL + 0.02, h, 0.03 * k), 0.02, 'frame', 'altura')),
    wheel(at, WHEEL, h, 0.12, 'altura'),
    tube(at(POST, h, 0.05), at(POST, h, 0.12), 0.03, 'steel', 'altura'),
    tube(at(POST, h, 0.11), at(POST, h, 0.15), 0.055, 'accent', 'altura'),
  ];
  const { moving, cables } = hitch(at, pull, [WHEEL, h, 0], TOP, first);
  return {
    fixed,
    moving,
    cables: [
      ...cables,
      { from: { at: at(STACK, 2.15) }, to: { at: at(0.03, 2.15) } },
      { from: { at: at(0.06, 2.1) }, to: { at: at(0.06, h) } },
    ],
  };
}

const PARTS_OF_CABLE: Machine3D['parts'] = ['altura', 'agarre', 'placas', 'pasador'];

function single(pull: CablePull): Machine3D {
  return {
    ...column(pull, 0.3, -1, 0),
    parts: PARTS_OF_CABLE,
    tips: { altura: pull.tip },
    center: [0.05, 1.1, 0],
    radius: 1.47,
  };
}

/** Dos columnas enfrentadas, unidas por arriba. */
function crossover(pull: CablePull): Machine3D {
  const left = column(pull, -1.45, 1, 0);
  const right = column(pull, 1.45, -1, 2);
  return {
    fixed: [...left.fixed, ...right.fixed, beam([-1.33, TOP, 0], [1.33, TOP, 0], 0.07)],
    moving: [...left.moving, ...right.moving],
    cables: [...left.cables, ...right.cables],
    parts: PARTS_OF_CABLE,
    tips: { altura: pull.tip },
    center: [0, 1.05, 0],
    radius: 1.95,
  };
}

const HIGH = { tip: 'polea-alta', height: 1.95 } as const;
const LOW = { tip: 'polea-baja', height: 0.3 } as const;
const pushdown = (grip: Grip) => single({ ...HIGH, grip, start: [0.5, 1.42, 0], end: [0.52, 0.95, 0] });

export const CABLE_MODELS: Record<string, Machine3D> = {
  'extension-triceps-polea.cuerda': pushdown('cuerda'),
  'extension-triceps-polea.barra-recta': pushdown('barra'),
  'extension-triceps-polea.barra-v': pushdown('barra-v'),
  'patada-burro-sobre-cabeza.polea': single({ ...HIGH, grip: 'cuerda', start: [0.6, 1.72, 0], end: [1.05, 1.55, 0] }),
  'extension-sobre-cabeza.polea': single({ ...LOW, grip: 'cuerda', start: [0.55, 1.25, 0], end: [0.62, 1.7, 0] }),
  'patada-triceps.polea': single({ ...LOW, grip: 'manija', start: [0.65, 0.7, 0], end: [1.05, 0.75, 0] }),
  'curl-martillo.polea': single({ ...LOW, grip: 'cuerda', start: [0.6, 0.5, 0], end: [0.5, 1, 0] }),
  'curl-polea.polea': single({ ...LOW, grip: 'barra', start: [0.6, 0.62, 0], end: [0.5, 1.15, 0] }),
  'pull-over.polea': single({ ...HIGH, grip: 'barra', start: [0.75, 1.72, 0], end: [0.8, 0.95, 0] }),
  'elevaciones-laterales.polea': single({ ...LOW, grip: 'manija', start: [0.6, 0.72, 0], end: [1.05, 1.3, 0] }),
  'elevaciones-frontales.polea': single({ ...LOW, grip: 'manija', start: [0.6, 0.72, 0], end: [1.05, 1.3, 0] }),
  'face-pull.polea': single({
    tip: 'polea-media',
    height: 1.5,
    grip: 'cuerda',
    start: [0.6, 1.5, 0],
    end: [1, 1.55, 0],
  }),
  'pajaros.polea': single({
    tip: 'polea-media',
    height: 1.35,
    grip: 'manija',
    start: [0.55, 1.32, -0.15],
    end: [0.9, 1.35, 0.5],
  }),
  'curl-abdomen.polea': single({ ...HIGH, grip: 'cuerda', start: [0.5, 1.3, 0], end: [0.65, 0.85, 0] }),
  'lenador-polea.polea': single({ ...HIGH, grip: 'manija', start: [0.55, 1.6, -0.2], end: [0.8, 0.8, 0.4] }),
  'cruce-polea.alta': crossover({ ...HIGH, grip: 'manija', start: [0.75, 1.55, 0.15], end: [1.2, 1.05, 0.4] }),
  'cruce-polea.baja': crossover({ ...LOW, grip: 'manija', start: [0.75, 0.75, 0.1], end: [1.2, 1.25, 0.4] }),
  'aperturas.polea': crossover({
    tip: 'polea-media',
    height: 1.2,
    grip: 'manija',
    start: [0.75, 1.2, 0.05],
    end: [1.2, 1.2, 0.45],
  }),
};
