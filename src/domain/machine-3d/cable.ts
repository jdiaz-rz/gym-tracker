// Polea de una columna y cruce de poleas. Es la misma columna siempre: cambian la altura de la polea,
// el agarre y hacia dónde se jala, según el ejercicio.
import { type Cable, type Machine3D, type Motion, type Piece, type PulleyHeight, type Vec3, both } from './types';

type Grip = 'cuerda' | 'barra' | 'barra-v' | 'manija';

type Pull = {
  pulley: PulleyHeight;
  /** Altura exacta de la polea en metros. */
  height: number;
  grip: Grip;
  /** Dónde está el gancho del agarre al empezar y al terminar: [frente a la columna, altura, lado]. */
  start: Vec3;
  end: Vec3;
};

const TOP = 2.2;
const POST = 0.12;
/** Distancia de la rueda de la polea a la columna. */
const WHEEL = 0.24;
const STACK = -0.33;
const PLATE = 0.055;
const PLATES = 11;
/** Placas que suben con el pasador puesto. */
const LIFTED = 4;

/** Una columna completa mirando hacia `dir`. `first` es el número que tendrá su primer grupo móvil. */
function column(pull: Pull, x0: number, dir: 1 | -1, first: number) {
  const at = (f: number, y: number, s = 0): Vec3 => [x0 + dir * f, y, s];
  const place = ([f, y, s]: Vec3) => at(f, y, s);
  const h = pull.height;
  const plateY = (i: number) => 0.14 + PLATE * (i + 0.5);
  const plate = (i: number): Piece => ({
    kind: 'block',
    at: at(STACK, plateY(i)),
    size: [0.12, PLATE - 0.008, 0.32],
    round: 0.008,
    finish: 'plate',
    part: 'placas',
  });
  const rest = PLATES - LIFTED;
  const head = plateY(PLATES) + 0.06;

  const fixed: Piece[] = [
    // Base.
    { kind: 'tube', from: at(-0.45, 0.04), to: at(0.3, 0.04), width: 0.08, square: true, finish: 'frame' },
    {
      kind: 'tube',
      from: at(-0.45, 0.04, -0.36),
      to: at(-0.45, 0.04, 0.36),
      width: 0.08,
      square: true,
      finish: 'frame',
    },
    { kind: 'tube', from: at(0.28, 0.04, -0.36), to: at(0.28, 0.04, 0.36), width: 0.08, square: true, finish: 'frame' },
    // Estructura de atrás y travesaño de arriba.
    ...both((k) => ({
      kind: 'tube',
      from: at(-0.45, 0.05, 0.22 * k),
      to: at(-0.45, TOP, 0.22 * k),
      width: 0.07,
      square: true,
      finish: 'frame',
    })),
    {
      kind: 'tube',
      from: at(-0.45, TOP, -0.255),
      to: at(-0.45, TOP, 0.255),
      width: 0.07,
      square: true,
      finish: 'frame',
    },
    { kind: 'tube', from: at(-0.45, TOP), to: at(POST + 0.04, TOP), width: 0.07, square: true, finish: 'frame' },
    // Guías y placas que se quedan abajo.
    ...both((k) => ({
      kind: 'tube',
      from: at(STACK, 0.06, 0.1 * k),
      to: at(STACK, TOP - 0.03, 0.1 * k),
      width: 0.022,
      finish: 'steel',
    })),
    ...Array.from({ length: rest }, (_, i) => plate(i)),
    // Poste con agujeros por donde sube y baja la polea.
    { kind: 'tube', from: at(POST, 0.05), to: at(POST, TOP), width: 0.075, square: true, finish: 'steel' },
    ...Array.from({ length: 12 }, (_, i): Piece => ({
      kind: 'tube',
      from: at(POST, 0.3 + i * 0.15, -0.039),
      to: at(POST, 0.3 + i * 0.15, 0.039),
      width: 0.026,
      finish: 'rubber',
    })),
    // Ruedas de arriba, por donde pasa el cable.
    ...[STACK, 0.03].map((f): Piece => ({
      kind: 'tube',
      from: at(f, 2.1, -0.015),
      to: at(f, 2.1, 0.015),
      width: 0.1,
      finish: 'rubber',
    })),
    // Carro de la polea con su seguro.
    {
      kind: 'tube',
      from: at(POST, h - 0.1),
      to: at(POST, h + 0.1),
      width: 0.115,
      square: true,
      finish: 'frame',
      part: 'altura',
    },
    ...both((k) => ({
      kind: 'tube',
      from: at(POST + 0.03, h, 0.03 * k),
      to: at(WHEEL + 0.02, h, 0.03 * k),
      width: 0.02,
      square: true,
      finish: 'frame',
      part: 'altura',
    })),
    {
      kind: 'tube',
      from: at(WHEEL, h, -0.018),
      to: at(WHEEL, h, 0.018),
      width: 0.12,
      finish: 'rubber',
      part: 'altura',
    },
    { kind: 'tube', from: at(POST, h, 0.05), to: at(POST, h, 0.12), width: 0.03, finish: 'steel', part: 'altura' },
    { kind: 'tube', from: at(POST, h, 0.11), to: at(POST, h, 0.15), width: 0.055, finish: 'accent', part: 'altura' },
  ];

  const lifted: Piece[] = [
    ...Array.from({ length: LIFTED }, (_, i) => plate(rest + i)),
    {
      kind: 'tube',
      from: at(STACK, plateY(PLATES - 1)),
      to: at(STACK, head),
      width: 0.05,
      finish: 'steel',
      part: 'placas',
    },
    {
      kind: 'tube',
      from: at(STACK + 0.05, plateY(rest)),
      to: at(STACK + 0.12, plateY(rest)),
      width: 0.018,
      finish: 'steel',
      part: 'pasador',
    },
    {
      kind: 'tube',
      from: at(STACK + 0.11, plateY(rest)),
      to: at(STACK + 0.15, plateY(rest)),
      width: 0.042,
      finish: 'accent',
      part: 'pasador',
    },
  ];

  const wheel: Vec3 = [WHEEL, h, 0];
  const length = (p: Vec3) => Math.hypot(p[0] - wheel[0], p[1] - wheel[1], p[2] - wheel[2]);
  const moving: Motion[] = [
    {
      pieces: grip(pull, wheel, place),
      travel: [dir * (pull.end[0] - pull.start[0]), pull.end[1] - pull.start[1], pull.end[2] - pull.start[2]],
    },
    // Las placas suben lo mismo que sale de cable.
    { pieces: lifted, travel: [0, length(pull.end) - length(pull.start), 0] },
  ];
  const cables: Cable[] = [
    { from: { at: place(wheel) }, to: { at: place(pull.start), moves: first } },
    { from: { at: at(STACK, 2.1) }, to: { at: at(STACK, head), moves: first + 1 } },
    { from: { at: at(STACK, 2.15) }, to: { at: at(0.03, 2.15) } },
    { from: { at: at(0.06, 2.1) }, to: { at: at(0.06, h) } },
  ];
  return { fixed, moving, cables };
}

/** El agarre cuelga del gancho en la dirección en que tira el cable. */
function grip(pull: Pull, wheel: Vec3, place: (p: Vec3) => Vec3): Piece[] {
  const [f, y, s] = pull.start;
  const df = (f + pull.end[0]) / 2 - wheel[0];
  const dy = (y + pull.end[1]) / 2 - wheel[1];
  const size = Math.hypot(df, dy);
  /** Punto a `d` metros del gancho y `side` hacia un lado. */
  const p = (d: number, side = 0) => place([f + (df / size) * d, y + (dy / size) * d, s + side]);
  const hook: Piece = { kind: 'tube', from: p(-0.03), to: p(0.04), width: 0.03, finish: 'steel', part: 'agarre' };
  switch (pull.grip) {
    case 'cuerda':
      return [
        hook,
        ...both((k) => ({
          kind: 'tube',
          from: p(0.02),
          to: p(0.29, 0.1 * k),
          width: 0.032,
          finish: 'pad',
          part: 'agarre',
        })),
        ...both((k) => ({
          kind: 'tube',
          from: p(0.27, 0.093 * k),
          to: p(0.33, 0.115 * k),
          width: 0.058,
          finish: 'accent',
          part: 'agarre',
        })),
      ];
    case 'barra':
      return [
        hook,
        { kind: 'tube', from: p(0.07, -0.42), to: p(0.07, 0.42), width: 0.03, finish: 'steel', part: 'agarre' },
        ...both((k) => ({
          kind: 'tube',
          from: p(0.07, 0.17 * k),
          to: p(0.07, 0.4 * k),
          width: 0.042,
          finish: 'pad',
          part: 'agarre',
        })),
      ];
    case 'barra-v':
      return [
        hook,
        ...both((k) => ({
          kind: 'tube',
          from: p(0.03),
          to: p(0.2, 0.24 * k),
          width: 0.032,
          finish: 'steel',
          part: 'agarre',
        })),
        ...both((k) => ({
          kind: 'tube',
          from: p(0.09, 0.085 * k),
          to: p(0.19, 0.225 * k),
          width: 0.044,
          finish: 'pad',
          part: 'agarre',
        })),
      ];
    case 'manija':
      return [
        hook,
        ...both((k) => ({
          kind: 'tube',
          from: p(0.03),
          to: p(0.17, 0.07 * k),
          width: 0.018,
          finish: 'steel',
          part: 'agarre',
        })),
        { kind: 'tube', from: p(0.17, -0.08), to: p(0.17, 0.08), width: 0.04, finish: 'accent', part: 'agarre' },
      ];
  }
}

const PARTS_OF_CABLE: Machine3D['parts'] = ['altura', 'agarre', 'placas', 'pasador'];

function single(pull: Pull): Machine3D {
  return {
    ...column(pull, 0.3, -1, 0),
    parts: PARTS_OF_CABLE,
    pulley: pull.pulley,
    center: [0.05, 1.1, 0],
    radius: 1.47,
  };
}

/** Dos columnas enfrentadas, unidas por arriba. */
function crossover(pull: Pull): Machine3D {
  const left = column(pull, -1.45, 1, 0);
  const right = column(pull, 1.45, -1, 2);
  return {
    fixed: [
      ...left.fixed,
      ...right.fixed,
      { kind: 'tube', from: [-1.33, TOP, 0], to: [1.33, TOP, 0], width: 0.07, square: true, finish: 'frame' },
    ],
    moving: [...left.moving, ...right.moving],
    cables: [...left.cables, ...right.cables],
    parts: PARTS_OF_CABLE,
    pulley: pull.pulley,
    center: [0, 1.05, 0],
    radius: 1.95,
  };
}

const HIGH = { pulley: 'alta', height: 1.95 } as const;
const LOW = { pulley: 'baja', height: 0.3 } as const;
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
  'face-pull.polea': single({ pulley: 'media', height: 1.5, grip: 'cuerda', start: [0.6, 1.5, 0], end: [1, 1.55, 0] }),
  'pajaros.polea': single({
    pulley: 'media',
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
    pulley: 'media',
    height: 1.2,
    grip: 'manija',
    start: [0.75, 1.2, 0.05],
    end: [1.2, 1.2, 0.45],
  }),
};
