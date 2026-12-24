// Lo que se lleva en las manos en los ejercicios libres, dibujado con la mano en el centro y a lo largo de z.
import { tube } from '../machine-3d/gear';
import { type Held, type Piece, both } from '../machine-3d/types';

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

/** Barra corta en zigzag, con discos pequeños. */
export const ezBar: Piece[] = [
  tube([0, 0, -0.05], [0, 0, 0.05], 0.028, 'steel', 'barraLibre'),
  ...both((k) => tube([0, 0, 0.05 * k], [-0.035, 0, 0.1 * k], 0.028, 'steel', 'barraLibre')),
  ...both((k) => tube([-0.035, 0, 0.1 * k], [0, 0, 0.2 * k], 0.028, 'steel', 'barraLibre')),
  ...both((k) => tube([0, 0, 0.2 * k], [0, 0, 0.36 * k], 0.028, 'steel', 'barraLibre')),
  ...both((k) => tube([0, 0, 0.35 * k], [0, 0, 0.55 * k], 0.045, 'steel', 'barraLibre')),
  ...both((k) => ({
    kind: 'disc',
    at: [0, 0, 0.4 * k],
    radius: 0.13,
    width: 0.045,
    finish: 'plate',
    part: 'discos',
  })),
];

/** Mancuerna: el mango y dos cabezas con el borde rebajado. `off`: cuánto se corre de la mano a lo largo del mango. */
export const dumbbellAt = (off: number): Piece[] => [
  tube([0, 0, off - 0.08], [0, 0, off + 0.08], 0.03, 'steel', 'mancuernas'),
  ...both((k) => tube([0, 0, off + 0.068 * k], [0, 0, off + 0.15 * k], 0.115, 'plate', 'mancuernas')),
  ...both((k) => tube([0, 0, off + 0.06 * k], [0, 0, off + 0.158 * k], 0.092, 'rubber', 'mancuernas')),
];
export const dumbbell = dumbbellAt(0);

/** Una mancuerna en cada mano. */
export const dumbbells: Held[] = [
  { pieces: dumbbell, by: 'left' },
  { pieces: dumbbell, by: 'right' },
];

/** Una sola mancuerna de pie, colgada de las dos manos por la cabeza de arriba. */
export const hungDumbbell: Held = { pieces: dumbbellAt(-0.1), by: 'both', aim: { along: [0, 1, 0] } };

/** Un disco tomado por los lados, mirando al frente. */
export const plate: Held = {
  pieces: [
    { kind: 'disc', at: [0, 0, 0], radius: 0.19, width: 0.04, finish: 'plate', part: 'discoLibre' },
    tube([0, 0, -0.024], [0, 0, 0.024], 0.09, 'steel', 'discoLibre'),
  ],
  by: 'both',
  aim: { along: [-1, 0, 0] },
};
