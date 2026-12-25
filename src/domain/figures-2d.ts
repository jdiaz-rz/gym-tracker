// Los dos cuerpos planos. Tienen los mismos músculos y el mismo cuadro (`FLAT_VIEW`), así que uno reemplaza al otro.
import { FLAT_BACK, FLAT_FRONT, type FlatSide } from './body-2d';
import { WOMAN_BACK, WOMAN_FRONT } from './body-2d-woman';
import type { Sex } from './profile';

export type Figure = {
  front: FlatSide;
  back: FlatSide;
  /** Cuánto más arriba que en el de hombre empiezan las piernas, en unidades del dibujo: donde solo se ven ellas, se sube eso. */
  legsUp: number;
};

export const FIGURES: Record<Sex, Figure> = {
  hombre: { front: FLAT_FRONT, back: FLAT_BACK, legsUp: 0 },
  mujer: { front: WOMAN_FRONT, back: WOMAN_BACK, legsUp: 22 },
};
