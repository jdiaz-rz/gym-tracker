// Dónde queda cada articulación en el cuerpo en 2D, y qué parte del cuerpo hay donde cayó el dedo.
import type { Muscle } from './anatomy';
import { FLAT_VIEW, flatMuscleAt } from './body-2d';
import { type BodyPart, type Joint, JOINTS, type Side, hasSide, parsePart } from './body-parts';
import { FIGURES } from './figures-2d';
import type { Sex } from './profile';

export type Spot = { back: boolean; x: number; y: number };

/** Las que tienen lado están en la mitad izquierda del dibujo; la otra es la misma en espejo. */
const MAN: Record<Joint, Spot> = {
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

const JOINT_AT: Record<Sex, Record<Joint, Spot>> = {
  hombre: MAN,
  mujer: {
    ...MAN,
    hombro: { back: false, x: 62, y: 93 },
    codo: { back: false, x: 60, y: 151 },
    muneca: { back: false, x: 47, y: 200 },
    espalda_baja: { back: true, x: 100, y: 169 },
    cadera: { back: false, x: 72, y: 191 },
    rodilla: { back: false, x: 79, y: 298 },
    tobillo: { back: false, x: 82, y: 393 },
  },
};

const mirror = (x: number) => FLAT_VIEW.axis * 2 - x;
const isJoint = (part: BodyPart): part is Joint => JOINTS.some((j) => j === part);

/** Los puntos de una articulación. De frente, la derecha de la persona queda a la izquierda. Un músculo no tiene. */
export function jointSpots(part: BodyPart, side: Side | null, sex: Sex): Spot[] {
  if (!isJoint(part)) return [];
  const right = JOINT_AT[sex][part];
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
export function partAt({ back, x, y }: Spot, sex: Sex): { part: BodyPart; side: Side | null } | null {
  const right = back ? x > FLAT_VIEW.axis : x < FLAT_VIEW.axis;
  const withSide = (part: BodyPart) => ({
    part,
    side: hasSide(part) ? (right ? ('derecha' as const) : ('izquierda' as const)) : null,
  });
  const half = Math.min(x, mirror(x));
  const at = JOINT_AT[sex];
  const [near] = JOINTS.filter((j) => back || !at[j].back || j === 'cuello')
    .map((joint) => ({ joint, far: Math.hypot(at[joint].x - half, at[joint].y - y) }))
    .sort((a, b) => a.far - b.far);
  if (near.far <= REACH) return withSide(near.joint);
  const muscle = flatMuscleAt(FIGURES[sex][back ? 'back' : 'front'], x, y);
  if (!muscle) return null;
  const part = muscle === 'trapecio' && !back ? 'cuello' : (AS_JOINT[muscle] ?? parsePart(muscle));
  return part && withSide(part);
}
