// Quien usa una máquina: se sienta en ella y sus manos y pies siguen lo que se mueve. Siempre mira hacia -x; la
// máquina en la que se mira hacia las placas se voltea con `towardStack`, y en la polea se gira a la persona (`turn`).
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

/** Pie apoyado en una plataforma: `at` es donde pisa y `pitch` cuánto apunta hacia arriba, en radianes. */
export function onPlate(at: Vec3, pitch: number, knee: Vec3 = [-0.6, 1, 0.12]): Leg {
  const toes: Vec3 = [-Math.cos(pitch), Math.sin(pitch), 0];
  const up: Vec3 = [Math.sin(pitch), Math.cos(pitch), 0];
  return { ankle: add(add(at, up, 0.085), toes, -0.06), knee, toes, instep: up };
}

/** La punta del pie en el borde de un escalón, con el talón `pitch` radianes por encima (o por debajo) de ella. */
export function onStep([x, y, z]: Vec3, pitch: number, knee: Vec3): Leg {
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  return { ankle: [x + 0.14 * cos - 0.07 * sin, y + 0.032 + 0.14 * sin + 0.07 * cos, z], knee, toes: [-cos, -sin, 0] };
}

/** De rodillas: la canilla va hacia atrás desde `knee`. */
export const kneeling = (knee: Vec3): Leg => ({
  ankle: add(knee, unit([1, 0.03, 0]), SHIN),
  knee: [-1, -1, 0],
  toes: [0.9, -0.4, 0],
  instep: [-0.4, -0.9, 0],
});

/** Hacia dónde mira el pulgar cuando la mano rodea un tubo que va hacia los lados. */
export const PALMS_DOWN: Vec3 = [0, 0, -1];

/** Pierna que gira en la rodilla: la canilla apunta hacia `tip` y el pie va con ella. */
export function shinTo(knee: Vec3, tip: Vec3, pole: Vec3 = [-1, 1, 0]): Leg {
  const shin = unit(sub(tip, knee));
  const front: Vec3 = [shin[1], -shin[0], 0];
  return {
    ankle: add(knee, shin, SHIN),
    knee: pole,
    toes: add(scale(front, 0.95), shin, 0.3),
    instep: add(front, shin, -1),
  };
}
