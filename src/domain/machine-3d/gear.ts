// Lo que comparten las máquinas de cable: la torre de placas, los agarres y cómo el cable une las dos cosas.
import { type Cable, type Finish, type Motion, type PartId, type Piece, type Vec3, both } from './types';

/** Punto de una máquina: metros al frente de su torre, altura y lado. */
export type At = (front: number, height: number, side?: number) => Vec3;

export const facing =
  (x0: number, dir: 1 | -1): At =>
  (f, y, s = 0) => [x0 + dir * f, y, s];

type Tube = Extract<Piece, { kind: 'tube' }>;

/** Tubo redondo. */
export const tube = (from: Vec3, to: Vec3, width: number, finish: Finish, part?: PartId): Tube => ({
  kind: 'tube',
  from,
  to,
  width,
  finish,
  part,
});

/** Tubo cuadrado. */
export const beam = (from: Vec3, to: Vec3, width: number, finish: Finish = 'frame', part?: PartId): Piece => ({
  ...tube(from, to, width, finish, part),
  square: true,
});

export const STACK = -0.33;
const PLATE = 0.055;
const PLATES = 11;
/** Placas que suben con el pasador puesto. */
const LIFTED = 4;
const REST = PLATES - LIFTED;
const plateY = (i: number) => 0.14 + PLATE * (i + 0.5);
const HEAD = plateY(PLATES) + 0.06;

/** Estructura de atrás con sus guías y las placas que se quedan abajo. */
export function tower(at: At, top: number): Piece[] {
  return [
    beam(at(-0.45, 0.04, -0.36), at(-0.45, 0.04, 0.36), 0.08),
    ...both((k) => beam(at(-0.45, 0.05, 0.22 * k), at(-0.45, top, 0.22 * k), 0.07)),
    beam(at(-0.45, top, -0.255), at(-0.45, top, 0.255), 0.07),
    ...both((k) => tube(at(STACK, 0.06, 0.1 * k), at(STACK, top - 0.03, 0.1 * k), 0.022, 'steel')),
    ...Array.from({ length: REST }, (_, i) => plate(at, i)),
    wheel(at, STACK, top - 0.1),
  ];
}

const plate = (at: At, i: number): Piece => ({
  kind: 'block',
  at: at(STACK, plateY(i)),
  size: [0.12, PLATE - 0.008, 0.32],
  round: 0.008,
  finish: 'plate',
  part: 'placas',
});

/** Rueda por donde pasa el cable. */
export const wheel = (at: At, f: number, y: number, width = 0.1, part?: PartId) =>
  tube(at(f, y, -width * 0.15), at(f, y, width * 0.15), width, 'rubber', part);

/** Asiento con su seguro para subirlo o bajarlo; `seat` es dónde va su poste. */
export const adjustableSeat = (at: At, seat: number, tilt = 0): Piece[] => [
  beam(at(seat, 0.05), at(seat, 0.3), 0.08),
  beam(at(seat, 0.28), at(seat, 0.47), 0.055, 'steel', 'asiento'),
  tube(at(seat, 0.25, 0.04), at(seat, 0.25, 0.1), 0.028, 'steel', 'asiento'),
  tube(at(seat, 0.25, 0.09), at(seat, 0.25, 0.13), 0.05, 'accent', 'asiento'),
  {
    kind: 'block',
    at: at(seat + 0.02, 0.5),
    size: [0.38, 0.08, 0.36],
    tilt,
    round: 0.035,
    finish: 'pad',
    part: 'asiento',
  },
];

/** Agarradera a cada lado del asiento, a la altura `y`; `base` es la del travesaño que las sostiene. */
export const sideGrips = (at: At, f: number, y: number, base: number): Piece[] => [
  beam(at(f, base, -0.27), at(f, base, 0.27), 0.035, 'frame', 'agarraderas'),
  ...both((k) => tube(at(f, base, 0.27 * k), at(f, y, 0.27 * k), 0.028, 'steel', 'agarraderas')),
  ...both((k) => tube(at(f - 0.03, y, 0.27 * k), at(f + 0.12, y, 0.27 * k), 0.04, 'accent', 'agarraderas')),
];

/** El cable baja por delante de las placas, va por el piso y sube debajo del asiento hasta `f`, `y`. */
export function floorCable(at: At, top: number, f: number, y: number): { pieces: Piece[]; cables: Cable[] } {
  const low = 0.13;
  return {
    pieces: [
      beam(at(-0.45, top), at(0.08, top), 0.06),
      wheel(at, 0, top - 0.1),
      wheel(at, 0, low + 0.02),
      wheel(at, f - 0.05, low + 0.02),
    ],
    cables: [
      { from: { at: at(STACK, top - 0.05) }, to: { at: at(0, top - 0.05) } },
      { from: { at: at(0.05, top - 0.1) }, to: { at: at(0.05, low) } },
      { from: { at: at(0, low - 0.03) }, to: { at: at(f - 0.05, low - 0.03) } },
      { from: { at: at(f, low) }, to: { at: at(f, y) } },
    ],
  };
}

export type Grip = 'cuerda' | 'barra' | 'barra-v' | 'barra-ancha' | 'triangulo' | 'manija';

export type Pull = {
  grip: Grip;
  /** Dónde está el gancho del agarre al empezar y al terminar: [al frente, altura, lado]. */
  start: Vec3;
  end: Vec3;
};

/** Las placas del pasador hacia arriba, que suben `rise` metros colgadas de su cable. `index` es su grupo. */
export function stackLift(at: At, rise: number, top: number, index: number): { motion: Motion; cable: Cable } {
  return {
    motion: {
      pieces: [
        ...Array.from({ length: LIFTED }, (_, i) => plate(at, REST + i)),
        tube(at(STACK, plateY(PLATES - 1)), at(STACK, HEAD), 0.05, 'steel', 'placas'),
        tube(at(STACK + 0.05, plateY(REST)), at(STACK + 0.12, plateY(REST)), 0.018, 'steel', 'pasador'),
        tube(at(STACK + 0.11, plateY(REST)), at(STACK + 0.15, plateY(REST)), 0.042, 'accent', 'pasador'),
      ],
      travel: [0, rise, 0],
    },
    cable: { from: { at: at(STACK, top - 0.1) }, to: { at: at(STACK, HEAD), moves: index } },
  };
}

/** Une el agarre con las placas: suben lo mismo que sale de cable. `first` es el número de su primer grupo. */
export function hitch(
  at: At,
  pull: Pull,
  exit: Vec3,
  top: number,
  first: number,
): { moving: Motion[]; cables: Cable[] } {
  const length = (p: Vec3) => Math.hypot(p[0] - exit[0], p[1] - exit[1], p[2] - exit[2]);
  const from = at(...pull.start);
  const to = at(...pull.end);
  const stack = stackLift(at, length(pull.end) - length(pull.start), top, first + 1);
  return {
    moving: [
      { pieces: gripPieces(at, pull, exit), travel: [to[0] - from[0], to[1] - from[1], to[2] - from[2]] },
      stack.motion,
    ],
    cables: [{ from: { at: at(...exit) }, to: { at: from, moves: first } }, stack.cable],
  };
}

/** El agarre cuelga del gancho en la dirección en que tira el cable. */
function gripPieces(at: At, pull: Pull, exit: Vec3): Piece[] {
  const [f, y, s] = pull.start;
  const df = (f + pull.end[0]) / 2 - exit[0];
  const dy = (y + pull.end[1]) / 2 - exit[1];
  const size = Math.hypot(df, dy);
  const [uf, uy] = [df / size, dy / size];
  return drawGrip(pull.grip, (d, side = 0, off = 0) => at(f + uf * d - uy * off, y + uy * d + uf * off, s + side));
}

/** Punto a `d` metros del gancho, `side` hacia un lado y `off` cruzado a la dirección del cable. */
export type FromHook = (d: number, side?: number, off?: number) => Vec3;

export function drawGrip(grip: Grip, p: FromHook): Piece[] {
  const part = (from: Vec3, to: Vec3, width: number, finish: Finish) => tube(from, to, width, finish, 'agarre');
  const hook = part(p(-0.03), p(0.04), 0.03, 'steel');
  switch (grip) {
    case 'cuerda':
      return [
        hook,
        ...both((k) => part(p(0.02), p(0.29, 0.1 * k), 0.032, 'pad')),
        ...both((k) => part(p(0.27, 0.093 * k), p(0.33, 0.115 * k), 0.058, 'accent')),
      ];
    case 'barra':
      return [
        hook,
        part(p(0.07, -0.42), p(0.07, 0.42), 0.03, 'steel'),
        ...both((k) => part(p(0.07, 0.17 * k), p(0.07, 0.4 * k), 0.042, 'pad')),
      ];
    case 'barra-v':
      return [
        hook,
        ...both((k) => part(p(0.03), p(0.2, 0.24 * k), 0.032, 'steel')),
        ...both((k) => part(p(0.09, 0.085 * k), p(0.19, 0.225 * k), 0.044, 'pad')),
      ];
    case 'barra-ancha':
      // Barra larga con las puntas dobladas, que es donde se agarra.
      return [
        hook,
        part(p(0.07, -0.42), p(0.07, 0.42), 0.03, 'steel'),
        ...both((k) => part(p(0.07, 0.415 * k), p(0.15, 0.6 * k), 0.03, 'steel')),
        ...both((k) => part(p(0.079, 0.436 * k), p(0.152, 0.605 * k), 0.042, 'accent')),
      ];
    case 'triangulo':
      // Dos agarres paralelos: las palmas quedan frente a frente.
      return [
        hook,
        ...both((k) => part(p(0.02), p(0.15, 0.06 * k, 0.07), 0.018, 'steel')),
        ...both((k) => part(p(0.02), p(0.15, 0.06 * k, -0.07), 0.018, 'steel')),
        ...both((k) => part(p(0.15, 0.06 * k, -0.08), p(0.15, 0.06 * k, 0.08), 0.038, 'accent')),
      ];
    case 'manija':
      return [
        hook,
        ...both((k) => part(p(0.03), p(0.17, 0.07 * k), 0.018, 'steel')),
        part(p(0.17, -0.08), p(0.17, 0.08), 0.04, 'accent'),
      ];
  }
}

/** Base de la máquina con su travesaño de adelante. */
export const base = (at: At, front: number): Piece[] => [
  beam(at(-0.45, 0.04), at(front, 0.04), 0.08),
  beam(at(front - 0.02, 0.04, -0.32), at(front - 0.02, 0.04, 0.32), 0.08),
];

/** Respaldo angosto: deja pasar los brazos por los lados. */
export const backrest = (at: At, f: number, y: number, length: number, tilt: number): Piece => ({
  kind: 'block',
  at: at(f, y),
  size: [0.09, length, 0.34],
  tilt,
  round: 0.035,
  finish: 'pad',
  part: 'respaldo',
});

/** El cable pasa por arriba y baja por delante de las placas hasta la altura `y`. */
export const overCable = (at: At, top: number, f: number, y: number): { pieces: Piece[]; cables: Cable[] } => ({
  pieces: [beam(at(-0.45, top), at(f + 0.04, top), 0.07), wheel(at, f - 0.05, top - 0.1)],
  cables: [
    { from: { at: at(STACK, top - 0.05) }, to: { at: at(f - 0.05, top - 0.05) } },
    { from: { at: at(f, top - 0.1) }, to: { at: at(f, y) } },
  ],
});
