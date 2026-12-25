// Forma del cuerpo en 3D: cada tramo (torso, brazo, pierna) es una pila de anillos y cada músculo, una franja que
// sobresale de él. Medidas en metros: x hacia la izquierda de la persona, y hacia arriba, z hacia el frente.
import type { Muscle } from '../anatomy';

/** Anillo a una altura: centro, medio ancho y fondo hacia adelante y hacia atrás. */
export type Ring = { y: number; x?: number; z?: number; wide: number; front: number; back: number };
export type Segment = {
  rings: Ring[];
  sides: number;
  /** Se dibuja también al otro lado. */
  mirrored: boolean;
  /** Piel a la vista (cabeza, manos, pies) y no el fondo oscuro entre músculos. */
  plain?: boolean;
};

/** Borde de una franja a una altura: desde qué ángulo hasta cuál (0 = frente, 90 = afuera, 180 = espalda). */
export type Row = readonly [y: number, from: number, to: number];
export type Patch = { muscle: Muscle | null; on: Segment; rows: Row[]; /** Cuánto sobresale. */ height: number };

export type Point = [number, number, number];

/** Nueve números por triángulo (tres puntos) y la sombra de cada punto: 0 en el surco, 1 en lo más alto. */
export type Mesh = { triangles: number[]; shades: number[] };
export const emptyMesh = (): Mesh => ({ triangles: [], shades: [] });
export const joined = (meshes: Mesh[]): Mesh => ({
  triangles: meshes.flatMap((m) => m.triangles),
  shades: meshes.flatMap((m) => m.shades),
});

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Curva suave que pasa por `b` y `c`, con sus vecinos `a` y `d` (Catmull-Rom). */
export const smooth = (a: number, b: number, c: number, d: number, k: number) =>
  b + (k / 2) * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));

/** El valor de `of` a una altura, siguiendo la curva por filas que van de arriba hacia abajo. */
function along<T>(rows: readonly T[], yOf: (row: T) => number, of: (row: T) => number, y: number): number {
  const found = rows.findIndex((r, j) => j > 0 && yOf(r) <= y + 1e-9);
  const i = found < 0 ? rows.length - 1 : found;
  const at = (j: number) => of(rows[Math.min(rows.length - 1, Math.max(0, j))]);
  const [up, down] = [yOf(rows[i - 1]), yOf(rows[i])];
  const k = Math.min(1, Math.max(0, (up - y) / (up - down)));
  return smooth(at(i - 2), at(i - 1), at(i), at(i + 1), k);
}

/** El anillo de un tramo a cualquier altura; fuera de él, el del borde. `rings` va de arriba hacia abajo. */
export function ringAt({ rings }: Segment, y: number): Required<Ring> {
  const get = (of: (r: Ring) => number) => along(rings, (r) => r.y, of, y);
  return {
    y,
    x: get((r) => r.x ?? 0),
    z: get((r) => r.z ?? 0),
    wide: get((r) => r.wide),
    front: get((r) => r.front),
    back: get((r) => r.back),
  };
}

/** Un punto de la piel del tramo, `out` metros hacia afuera. */
function skin(segment: Segment, y: number, degrees: number, out: number): Point {
  const r = ringAt(segment, y);
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const deep = cos >= 0 ? r.front : r.back;
  const [nx, nz] = [sin * deep, cos * r.wide];
  const n = Math.hypot(nx, nz) || 1;
  return [r.x + r.wide * sin + (nx / n) * out, y, r.z + deep * cos + (nz / n) * out];
}

/** Agrega un triángulo mirando hacia afuera de `core`; los que no tienen área se saltan. */
export function face(out: Mesh, core: Point, points: [Point, Point, Point], shades: [number, number, number]) {
  const [a, b, c] = points;
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return;
  const mid = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3 - core[i]);
  const outward = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] >= 0;
  const order = outward ? [0, 1, 2] : [0, 2, 1];
  for (const i of order) {
    out.triangles.push(...points[i]);
    out.shades.push(shades[i]);
  }
}

/** Une filas de puntos en una malla de facetas. */
function weave(out: Mesh, segment: Segment, grid: Point[][], shade: (i: number, j: number) => number) {
  for (let i = 1; i < grid.length; i++) {
    const [up, down] = [grid[i - 1], grid[i]];
    const r = ringAt(segment, (up[0][1] + down[0][1]) / 2);
    const core: Point = [r.x, r.y, r.z];
    for (let j = 1; j < up.length; j++) {
      const [a, b, c, d] = [shade(i - 1, j - 1), shade(i - 1, j), shade(i, j - 1), shade(i, j)];
      face(out, core, [up[j - 1], up[j], down[j - 1]], [a, b, c]);
      face(out, core, [up[j], down[j], down[j - 1]], [b, d, c]);
    }
  }
}

/** Suma el otro lado del cuerpo: el mismo dibujo con la x al revés (y las caras volteadas para que miren afuera). */
export function withMirror(mesh: Mesh): Mesh {
  const other = emptyMesh();
  for (let t = 0; t < mesh.shades.length; t += 3)
    for (const v of [t, t + 2, t + 1]) {
      other.triangles.push(-mesh.triangles[v * 3], mesh.triangles[v * 3 + 1], mesh.triangles[v * 3 + 2]);
      other.shades.push(mesh.shades[v]);
    }
  return joined([mesh, other]);
}

/** Cada cuántos metros se parte un tramo a lo alto. */
const RING_STEP = 0.028;

/** Malla de un tramo, cerrado arriba y abajo. */
export function segmentMesh(segment: Segment): Mesh {
  const out = emptyMesh();
  const { rings, sides } = segment;
  const angles = Array.from({ length: sides + 1 }, (_, i) => (i * 360) / sides);
  const heights = rings.flatMap(({ y }, i) => {
    if (i === rings.length - 1) return [y];
    const gap = y - rings[i + 1].y;
    const n = Math.max(1, Math.round(gap / RING_STEP));
    return Array.from({ length: n }, (_, j) => y - (gap * j) / n);
  });
  const grid = heights.map((y) => angles.map((a) => skin(segment, y, a, 0)));
  weave(out, segment, grid, () => 1);
  for (const [i, inner] of [
    [0, 1],
    [heights.length - 1, heights.length - 2],
  ]) {
    const [r, near] = [ringAt(segment, heights[i]), ringAt(segment, heights[inner])];
    for (let j = 1; j < grid[i].length; j++)
      face(out, [near.x, near.y, near.z], [[r.x, r.y, r.z], grid[i][j - 1], grid[i][j]], [1, 1, 1]);
  }
  return segment.mirrored ? withMirror(out) : out;
}

/** Lo que se hunde el borde de un músculo, para que no quede flotando. */
const SINK = -0.002;
/** Cuánto se estira cada músculo hacia los vecinos (grados y metros), para que casi se toquen. */
const GROW = 2.5;
const GROW_TALL = 0.004;
/** Cada cuántos metros a lo alto y grados a lo ancho se parte un músculo: menos es más redondo. */
const TALL = 0.026;
const STEP = 19;

/** De 0 a 1, con más cortes cerca de los bordes, que es donde se redondea. */
const eased = (n: number) => Array.from({ length: n + 1 }, (_, i) => (1 - Math.cos((Math.PI * i) / n)) / 2);
const dome = (k: number, power: number) => 1 - Math.abs(2 * k - 1) ** power;

/** Triángulos de un músculo: una almohadilla redondeada sobre su tramo. */
export function patchMesh({ on, rows: drawn, height }: Patch): Mesh {
  const last = drawn.length - 1;
  const rows = drawn.map(([y, from, to], i): Row => {
    const tall = i === 0 ? GROW_TALL : i === last ? -GROW_TALL : 0;
    return [y + tall, from - GROW, to + GROW];
  });
  const [top, bottom] = [rows[0][0], rows[rows.length - 1][0]];
  const widest = Math.max(...rows.map((r) => r[2] - r[1]));
  const down = eased(Math.max(4, Math.round((top - bottom) / TALL)));
  const across = eased(Math.max(4, Math.round(widest / STEP)));
  const out = emptyMesh();
  const lifts = down.map((v) => across.map((u) => dome(v, 5) * dome(u, 3.2)));
  const grid = down.map((v, i) => {
    const y = top - v * (top - bottom);
    const [from, to] = [
      along(
        rows,
        (r) => r[0],
        (r) => r[1],
        y,
      ),
      along(
        rows,
        (r) => r[0],
        (r) => r[2],
        y,
      ),
    ];
    return across.map((u, j) => skin(on, y, lerp(from, to, u), SINK + (height - SINK) * lifts[i][j]));
  });
  weave(out, on, grid, (i, j) => lifts[i][j]);
  return withMirror(out);
}
