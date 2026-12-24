// Cuentas que comparten los ejercicios libres: apoyar el cuerpo en algo, colgar los brazos o doblar una pierna.
import { type Arm, type Leg, type Pose, REST, THIGH, SHIN, onTrunk } from '../figure-3d/rig';
import { across, add, mix, scale, sub, unit } from '../figure-3d/space';
import type { Vec3 } from '../machine-3d/types';

export type Trunk = Pick<Pose, 'lean' | 'bend' | 'shrug'>;
export type Body = Trunk & { hips: Vec3 };

export const BACK: Vec3 = [1, 0, 0];
export const FRONT: Vec3 = [-1, 0, 0];
export const UP: Vec3 = [0, 1, 0];
export const DOWN: Vec3 = [0, -1, 0];
export const IN: Vec3 = [0, 0, -1];
export const OUT: Vec3 = [0, 0, 1];
export const mirror = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];

/** Dónde va la cadera para que un punto del tronco quede en `at`. */
export const hipsFor = (trunk: Trunk, point: Vec3, at: Vec3): Vec3 =>
  sub(at, onTrunk({ ...trunk, hips: [0, 0, 0] }, point));

/** La cadera a una altura, corrida para que un punto del tronco quede sobre `x` (el equilibrio, casi siempre). */
export const balanced = (trunk: Trunk, height: number, point: Vec3, x: number): Vec3 => [
  hipsFor(trunk, point, [x, 0, 0])[0],
  height,
  0,
];

export const shoulderOf = (body: Body): Vec3 => onTrunk(body, REST.hombro);
export const hipOf = ({ hips, lean }: Body): Vec3 => {
  const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
  const [x, y, z] = sub(REST.cadera, [0, 0.9, 0]);
  return add(hips, [x * cos - y * sin, x * sin + y * cos, z]);
};

/** Largo del brazo casi estirado, del hombro al centro de la mano. */
export const REACH = 0.612;

/** Brazos estirados que cuelgan hasta `x`, con las manos a `side` del centro. */
export function hanging(body: Body, x: number, side: number, thumb: Vec3 = IN): Arm {
  const [sx, sy, sz] = shoulderOf(body);
  const drop = Math.sqrt(REACH ** 2 - (sx - x) ** 2 - (sz - side) ** 2);
  return { grip: [x, sy - drop, side], elbow: [1, 0, 0.35], thumb };
}

/** El pulgar cuando las palmas se miran: gira con el antebrazo. Mismos datos que `reach`. */
export function neutral(dir: Vec3, angle: number, elbow: Vec3): Vec3 {
  const axis = unit(dir);
  const inner = scale(across(elbow, axis), -1);
  return add(scale(axis, -Math.sin(angle)), inner, Math.cos(angle));
}

/** Pierna en el aire desde la cadera hacia `dir`, con la rodilla (que apunta a `knee`) doblada `angle` radianes. */
export function legTo(hip: Vec3, dir: Vec3, angle: number, knee: Vec3 = FRONT): Leg {
  const axis = unit(dir);
  const inner = scale(across(knee, axis), -1);
  const shin = add(scale(axis, Math.cos(angle)), inner, Math.sin(angle));
  const front = add(scale(axis, Math.sin(angle)), inner, -Math.cos(angle));
  return { ankle: add(add(hip, axis, THIGH), shin, SHIN), knee, toes: add(shin, front, 0.8), instep: sub(front, shin) };
}

/** Pie apoyado en la punta, con el talón levantado `pitch` radianes. `ball`: dónde pisa. */
export function onToes(x: number, z: number, pitch: number, knee: Vec3): Leg {
  const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
  return { ankle: [x + 0.14 * cos - 0.07 * sin, 0.032 + 0.14 * sin + 0.07 * cos, z], knee, toes: [-cos, -sin, 0] };
}

/** De pie, con los pies a `width` del centro. */
export const feet = (width: number, open = 0.25): Leg => ({
  ankle: [0, 0.085, width],
  knee: [-1, 0, open],
  toes: [-1, 0, open],
});

export const standing = { hips: [0, 0.895, 0] as Vec3, lean: 0, leg: feet(0.13) };

/** Sentado o recostado en un banco con el respaldo levantado `rise` radianes (0 = plano) y la cadera hacia `x`. */
export function onBench(x: number, rise: number, seat = 0.46): Body & { leg: Leg } {
  const [sin, cos] = [Math.sin(rise), Math.cos(rise)];
  const hips: Vec3 = [x + cos * 0.1 - sin * 0.13, seat + sin * 0.1 + cos * mix(0.135, 0.12, sin), 0];
  return {
    hips,
    lean: rise - Math.PI / 2,
    leg: { ankle: [hips[0] - 0.42, 0.085, 0.2], knee: [-0.6, 1, 0.12], toes: [-1, 0, 0.2] },
  };
}

/** Valor que pasa por `a` al empezar, `b` en la mitad y `c` al final, sin tirones. */
export const through = (k: number, a: number, b: number, c: number): number =>
  a * (1 - k) * (1 - 2 * k) + b * 4 * k * (1 - k) + c * k * (2 * k - 1);
