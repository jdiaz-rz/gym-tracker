// Cuentas en el espacio para mover a la persona: puntos y giros. Un giro es un cuaternión [x, y, z, w].
import type { Vec3 } from '../machine-3d/types';

export type Quat = readonly [number, number, number, number];

export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1);
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec3): number => Math.hypot(...a);
export const unit = (a: Vec3): Vec3 => scale(a, 1 / (length(a) || 1));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => add(a, sub(b, a), k);
/** La parte de `a` que queda de lado a `axis` (unitario), con largo 1. */
export const across = (a: Vec3, axis: Vec3): Vec3 => unit(add(a, axis, -dot(a, axis)));

/** Giro de `angle` radianes hacia los lados: positivo echa a la persona hacia adelante. */
export const leaning = (angle: number): Quat => [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];

export const times = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

export function turned(q: Quat, v: Vec3): Vec3 {
  const axis: Vec3 = [q[0], q[1], q[2]];
  const t = scale(cross(axis, v), 2);
  return add(add(v, t, q[3]), cross(axis, t));
}

/** El giro que lleva una pareja de direcciones (a lo largo y de lado) a otra. */
export function turnBetween(from: readonly [Vec3, Vec3], to: readonly [Vec3, Vec3]): Quat {
  const base = ([a, s]: readonly [Vec3, Vec3]) => {
    const along = unit(a);
    const side = across(s, along);
    return [along, side, cross(along, side)];
  };
  const [f, t] = [base(from), base(to)];
  const m = (r: number, c: number) => t[0][r] * f[0][c] + t[1][r] * f[1][c] + t[2][r] * f[2][c];
  const trace = m(0, 0) + m(1, 1) + m(2, 2);
  if (trace > 0) {
    const s = 2 * Math.sqrt(trace + 1);
    return [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4];
  }
  const i = [0, 1, 2].reduce((top, n) => (m(n, n) > m(top, top) ? n : top), 0);
  const [j, k] = [(i + 1) % 3, (i + 2) % 3];
  const s = 2 * Math.sqrt(1 + m(i, i) - m(j, j) - m(k, k));
  const q = [0, 0, 0, (m(k, j) - m(j, k)) / s];
  q[i] = s / 4;
  q[j] = (m(j, i) + m(i, j)) / s;
  q[k] = (m(k, i) + m(i, k)) / s;
  return [q[0], q[1], q[2], q[3]];
}
