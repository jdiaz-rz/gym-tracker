// Forma del cuerpo en 3D: cada tramo (torso, brazo, pierna) es una pila de anillos y cada músculo, una franja que
// sobresale de él. Medidas en metros: x hacia la izquierda de la persona, y hacia arriba, z hacia el frente.
import type { Muscle } from '../anatomy';

/** Anillo a una altura: centro, medio ancho y fondo hacia adelante y hacia atrás. */
export type Ring = { y: number; x?: number; z?: number; wide: number; front: number; back: number };
export type Segment = { rings: Ring[]; sides: number; /** Se dibuja también al otro lado. */ mirrored: boolean };

/** Borde de una franja a una altura: desde qué ángulo hasta cuál (0 = frente, 90 = afuera, 180 = espalda). */
export type Row = readonly [y: number, from: number, to: number];
export type Patch = { muscle: Muscle | null; on: Segment; rows: Row[]; /** Cuánto sobresale. */ height: number };

type Point = [number, number, number];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** El anillo de un tramo a cualquier altura, entre los dos más cercanos. `rings` va de arriba hacia abajo. */
export function ringAt({ rings }: Segment, y: number): Required<Ring> {
  const i = Math.max(
    1,
    rings.findIndex((r, j) => j > 0 && r.y <= y),
  );
  const below = rings.some((r) => r.y <= y);
  const [a, b] = below ? [rings[i - 1], rings[i]] : [rings[rings.length - 1], rings[rings.length - 1]];
  const k = a.y === b.y ? 0 : Math.min(1, Math.max(0, (a.y - y) / (a.y - b.y)));
  return {
    y,
    x: lerp(a.x ?? 0, b.x ?? 0, k),
    z: lerp(a.z ?? 0, b.z ?? 0, k),
    wide: lerp(a.wide, b.wide, k),
    front: lerp(a.front, b.front, k),
    back: lerp(a.back, b.back, k),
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
function face(out: number[], core: Point, a: Point, b: Point, c: Point) {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  if (Math.hypot(n[0], n[1], n[2]) < 1e-9) return;
  const mid = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3 - core[i]);
  const outward = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] >= 0;
  out.push(...a, ...(outward ? b : c), ...(outward ? c : b));
}

/** Une filas de puntos en una malla de facetas. */
function weave(out: number[], segment: Segment, grid: Point[][]) {
  for (let i = 1; i < grid.length; i++) {
    const [up, down] = [grid[i - 1], grid[i]];
    const r = ringAt(segment, (up[0][1] + down[0][1]) / 2);
    const core: Point = [r.x, r.y, r.z];
    for (let j = 1; j < up.length; j++) {
      face(out, core, up[j - 1], up[j], down[j - 1]);
      face(out, core, up[j], down[j], down[j - 1]);
    }
  }
}

/** El otro lado del cuerpo: el mismo dibujo con la x al revés (y las caras volteadas para que miren afuera). */
function mirror(triangles: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < triangles.length; i += 9)
    for (const v of [0, 6, 3]) out.push(-triangles[i + v], triangles[i + v + 1], triangles[i + v + 2]);
  return out;
}

const withMirror = (triangles: number[], twice: boolean) => (twice ? [...triangles, ...mirror(triangles)] : triangles);

/** Triángulos del tramo, cerrado arriba y abajo. Nueve números por triángulo. */
export function segmentMesh(segment: Segment): number[] {
  const out: number[] = [];
  const { rings, sides } = segment;
  const angles = Array.from({ length: sides + 1 }, (_, i) => (i * 360) / sides);
  const grid = rings.map((r) => angles.map((a) => skin(segment, r.y, a, 0)));
  weave(out, segment, grid);
  for (const [i, inner] of [
    [0, 1],
    [rings.length - 1, rings.length - 2],
  ]) {
    const r = rings[i];
    const center: Point = [r.x ?? 0, r.y, r.z ?? 0];
    const core: Point = [rings[inner].x ?? 0, rings[inner].y, rings[inner].z ?? 0];
    for (let j = 1; j < grid[i].length; j++) face(out, core, center, grid[i][j - 1], grid[i][j]);
  }
  return withMirror(out, segment.mirrored);
}

/** Lo que se hunde el borde de un músculo, para que no quede flotando. */
const SINK = -0.005;
/** Cada cuántos metros a lo alto y grados a lo ancho se parte un músculo: menos es más redondo. */
const TALL = 0.026;
const STEP = 19;

/** Curva suave que pasa por los bordes anotados (Catmull-Rom). */
function curve(rows: Row[], y: number, side: 1 | 2): number {
  const found = rows.findIndex((r, j) => j > 0 && r[0] <= y + 1e-9);
  const i = found < 0 ? rows.length - 1 : found;
  const at = (j: number) => rows[Math.min(rows.length - 1, Math.max(0, j))][side];
  const k = (rows[i - 1][0] - y) / (rows[i - 1][0] - rows[i][0]);
  const [a, b, c, d] = [at(i - 2), at(i - 1), at(i), at(i + 1)];
  return b + (k / 2) * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
}

/** De 0 a 1, con más cortes cerca de los bordes, que es donde se redondea. */
const eased = (n: number) => Array.from({ length: n + 1 }, (_, i) => (1 - Math.cos((Math.PI * i) / n)) / 2);
const dome = (k: number, power: number) => 1 - Math.abs(2 * k - 1) ** power;

/** Triángulos de un músculo: una almohadilla redondeada sobre su tramo. */
export function patchMesh({ on, rows, height }: Patch): number[] {
  const [top, bottom] = [rows[0][0], rows[rows.length - 1][0]];
  const widest = Math.max(...rows.map((r) => r[2] - r[1]));
  const down = eased(Math.max(4, Math.round((top - bottom) / TALL)));
  const across = eased(Math.max(4, Math.round(widest / STEP)));
  const out: number[] = [];
  const grid = down.map((v) => {
    const y = top - v * (top - bottom);
    const [from, to] = [curve(rows, y, 1), curve(rows, y, 2)];
    return across.map((u) => skin(on, y, lerp(from, to, u), SINK + (height - SINK) * dome(v, 4) * dome(u, 2.6)));
  });
  weave(out, on, grid);
  return withMirror(out, true);
}
