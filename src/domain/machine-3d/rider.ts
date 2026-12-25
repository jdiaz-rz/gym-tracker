// Quien usa una máquina: se sienta en ella y sus manos y pies siguen lo que se mueve. Siempre mira hacia -x, así que la
// máquina en la que se mira hacia las placas se arma con `facing(…, 1)`.
import { type Leg, SHIN } from '../figure-3d/rig';
import { add, scale, sub, unit } from '../figure-3d/space';
import type { Body } from '../free-3d/poses';
import { type Motion, type PartId, type Vec3, moved } from './types';

/** De la superficie del asiento y del respaldo al centro de la cadera. */
export const SEAT_GAP = 0.1;
export const BACK_GAP = 0.125;

/** La mitad de lo que agarra la mano izquierda, antes de moverse. */
export function handle({ pieces }: Motion, part: PartId): Vec3 {
  for (const p of pieces)
    if (p.kind === 'tube' && p.part === part && p.finish === 'accent' && p.from[2] + p.to[2] > 0.05)
      return scale(add(p.from, p.to), 0.5);
  throw new Error(`Sin agarre: ${part}`);
}

/** Dónde queda ese punto cuando el movimiento va en `k`. */
export const riding =
  (motion: Motion, point: Vec3) =>
  (k: number): Vec3 =>
    moved(motion, point, k);

/** Pies en el piso, delante del asiento. */
export const feetAhead = ({ hips }: Body, ahead = 0.42, width = 0.2): Leg => ({
  ankle: [hips[0] - ahead, 0.085, width],
  knee: [-0.6, 1, 0.12],
  toes: [-1, 0, 0.2],
});

/** Pierna que gira en la rodilla: la canilla apunta hacia `tip` y el pie va con ella. */
export function shinTo(knee: Vec3, tip: Vec3): Leg {
  const shin = unit(sub(tip, knee));
  const front: Vec3 = [shin[1], -shin[0], 0];
  return {
    ankle: add(knee, shin, SHIN),
    knee: [-1, 1, 0],
    toes: add(scale(front, 0.95), shin, 0.3),
    instep: add(front, shin, -1),
  };
}
