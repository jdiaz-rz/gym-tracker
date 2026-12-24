// Lo que se agarra o se usa en los ejercicios libres: barra, mancuernas, banco y soportes. La barra y las mancuernas se
// dibujan centradas en la mano, a lo largo de z; la persona las lleva.
import { beam, tube } from '../machine-3d/gear';
import { type Piece, both } from '../machine-3d/types';

const PLATE = 0.225;

/** Barra larga con un par de discos por lado. */
export const barbell: Piece[] = [
  tube([0, 0, -0.68], [0, 0, 0.68], 0.028, 'steel', 'barraLibre'),
  ...both((k) => tube([0, 0, 0.66 * k], [0, 0, 0.69 * k], 0.062, 'steel', 'barraLibre')),
  ...both((k) => tube([0, 0, 0.68 * k], [0, 0, 0.98 * k], 0.048, 'steel', 'barraLibre')),
  ...[0.72, 0.77].flatMap((z) =>
    both((k) => ({
      kind: 'disc',
      at: [0, 0, z * k],
      radius: PLATE,
      width: 0.045,
      finish: 'plate',
      part: 'discos',
    })),
  ),
];

/** Mancuerna: el mango y dos cabezas con el borde rebajado. */
export const dumbbell: Piece[] = [
  tube([0, 0, -0.08], [0, 0, 0.08], 0.03, 'steel', 'mancuernas'),
  ...both((k) => tube([0, 0, 0.068 * k], [0, 0, 0.15 * k], 0.115, 'plate', 'mancuernas')),
  ...both((k) => tube([0, 0, 0.06 * k], [0, 0, 0.158 * k], 0.092, 'rubber', 'mancuernas')),
];

export const BENCH = 0.46;

/** Banco plano a lo largo, de `from` a `to`. */
export const flatBench = (from: number, to: number): Piece[] => [
  {
    kind: 'block',
    at: [(from + to) / 2, BENCH - 0.04, 0],
    size: [to - from, 0.08, 0.28],
    round: 0.035,
    finish: 'pad',
    part: 'bancoLibre',
  },
  beam([from + 0.15, 0.35, 0], [to - 0.15, 0.35, 0], 0.06, 'frame', 'bancoLibre'),
  ...[from + 0.18, to - 0.18].flatMap((x): Piece[] => [
    beam([x, 0.04, 0], [x, 0.35, 0], 0.06, 'frame', 'bancoLibre'),
    beam([x, 0.03, -0.24], [x, 0.03, 0.24], 0.055, 'frame', 'bancoLibre'),
  ]),
];

/** Dos postes con sus ganchos, donde descansa la barra a la altura `y`. Los ganchos miran hacia la persona. */
export const uprights = (x: number, y: number): Piece[] => [
  ...both((k) => beam([x, 0.04, 0.56 * k], [x, y + 0.06, 0.56 * k], 0.06, 'frame', 'soportes')),
  ...both((k) => beam([x - 0.28, 0.03, 0.56 * k], [x + 0.28, 0.03, 0.56 * k], 0.06, 'frame', 'soportes')),
  ...both((k) => beam([x - 0.02, y - 0.03, 0.56 * k], [x - 0.12, y - 0.03, 0.56 * k], 0.035, 'accent', 'soportes')),
  ...both((k) => beam([x - 0.12, y - 0.04, 0.56 * k], [x - 0.12, y + 0.02, 0.56 * k], 0.03, 'accent', 'soportes')),
  beam([x, 0.03, -0.56], [x, 0.03, 0.56], 0.06, 'frame', 'soportes'),
];
