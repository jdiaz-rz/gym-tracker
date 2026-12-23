// Dónde queda cada articulación en el cuerpo en 2D, y qué parte del cuerpo hay donde cayó el dedo.
import type { Muscle } from './anatomy';
import { FLAT_BACK, FLAT_FRONT, FLAT_VIEW, flatMuscleAt } from './body-2d';
import { type BodyPart, type Joint, JOINTS, type Side, hasSide, parsePart } from './body-parts';

export type Spot = { back: boolean; x: number; y: number };

/** Las que tienen lado están en la mitad izquierda del dibujo; la otra es la misma en espejo. */
const JOINT_AT: Record<Joint, Spot> = {
  cuello: { back: true, x: 100, y: 62 },
  hombro: { back: false, x: 50, y: 94 },
  codo: { back: false, x: 48, y: 158 },
  muneca: { back: false, x: 41, y: 212 },
  espalda_alta: { back: true, x: 100, y: 96 },
  espalda_baja: { back: true, x: 100, y: 186 },
  cadera: { back: false, x: 72, y: 214 },
  rodilla: { back: false, x: 77, y: 309 },
  tobillo: { back: false, x: 79, y: 396 },
};

const mirror = (x: number) => FLAT_VIEW.axis * 2 - x;
const isJoint = (part: BodyPart): part is Joint => JOINTS.some((j) => j === part);

/** Los puntos de una articulación. De frente, la derecha de la persona queda a la izquierda. Un músculo no tiene. */
export function jointSpots(part: BodyPart, side: Side | null): Spot[] {
  if (!isJoint(part)) return [];
  const right = JOINT_AT[part];
  if (!hasSide(part)) return [right];
  const left = { ...right, x: mirror(right.x) };
  return side === 'derecha' ? [right] : side === 'izquierda' ? [left] : [right, left];
}

/** Hasta dónde alcanza el toque de una articulación, en unidades del dibujo. */
const REACH = 13;

/** Los músculos que en Molestias se anotan como una zona. */
const AS_JOINT: Partial<Record<Muscle, Joint>> = {
  deltoide_anterior: 'hombro',
  deltoide_lateral: 'hombro',
  deltoide_posterior: 'hombro',
  trapecio: 'espalda_alta',
  espalda_media: 'espalda_alta',
  lumbar: 'espalda_baja',
};

/** La parte que hay en un punto del dibujo, con su lado. */
export function partAt({ back, x, y }: Spot): { part: BodyPart; side: Side | null } | null {
  const right = back ? x > FLAT_VIEW.axis : x < FLAT_VIEW.axis;
  const withSide = (part: BodyPart) => ({
    part,
    side: hasSide(part) ? (right ? ('derecha' as const) : ('izquierda' as const)) : null,
  });
  const half = Math.min(x, mirror(x));
  const [near] = JOINTS.filter((j) => back || !JOINT_AT[j].back || j === 'cuello')
    .map((joint) => ({ joint, far: Math.hypot(JOINT_AT[joint].x - half, JOINT_AT[joint].y - y) }))
    .sort((a, b) => a.far - b.far);
  if (near.far <= REACH) return withSide(near.joint);
  const muscle = flatMuscleAt(back ? FLAT_BACK : FLAT_FRONT, x, y);
  if (!muscle) return null;
  const part = muscle === 'trapecio' && !back ? 'cuello' : (AS_JOINT[muscle] ?? parsePart(muscle));
  return part && withSide(part);
}
