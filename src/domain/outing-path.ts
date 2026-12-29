// El recorrido guardado de una salida: cómo se escribe en la base, el tiempo de cada kilómetro y los tramos rápidos.
// Funciones puras.
import type { Outing } from './outings';

/** Un punto del recorrido: segundos en movimiento y metros desde el inicio. Un recorrido son ratos separados por pausas. */
export type PathPoint = {
  sec: number;
  m: number;
  lat: number;
  lon: number;
  /** Hasta aquí no lo midió el GPS: se tomó del camino de la salida de este día. */
  filled?: string;
};

/** Se guarda un punto cada tantos metros, o cada tantos segundos si casi no se movió. */
const KEEP_M = 10;
const KEEP_SEC = 10;
/** Cinco decimales de grado: alrededor de un metro. */
const GRID = 1e5;

/** Deja solo los puntos que hacen falta para dibujarlo y medir los kilómetros, con el primero y el último. */
export function thinPath(points: PathPoint[]): PathPoint[] {
  const kept: PathPoint[] = [];
  points.forEach((p, i) => {
    const last = kept.at(-1);
    if (!last || i === points.length - 1 || p.m - last.m >= KEEP_M || p.sec - last.sec >= KEEP_SEC) kept.push(p);
  });
  return kept;
}

const row = (p: PathPoint) => [Math.round(p.sec), Math.round(p.m), Math.round(p.lat * GRID), Math.round(p.lon * GRID)];

/** El recorrido en texto. Cada punto va como la diferencia con el anterior: ocupa unos 10 KB por cada 10 km. */
export function encodePath(path: PathPoint[][]): string {
  return JSON.stringify(
    path.map((span) => {
      let before = [0, 0, 0, 0];
      return span.flatMap((p) => {
        const now = row(p);
        const change = now.map((n, i) => n - before[i]);
        before = now;
        return change;
      });
    }),
  );
}

/** Lee lo que escribió `encodePath`. Si no se entiende (una copia dañada), la salida queda sin recorrido. */
export function decodePath(text: string): PathPoint[][] {
  try {
    const spans: unknown = JSON.parse(text);
    if (!Array.isArray(spans)) return [];
    return spans.map((flat) => {
      if (!Array.isArray(flat) || flat.length % 4 || !flat.every(Number.isFinite)) throw new Error('recorrido');
      const now = [0, 0, 0, 0];
      const points: PathPoint[] = [];
      for (let i = 0; i < flat.length; i += 4) {
        for (let j = 0; j < 4; j++) now[j] += flat[i + j];
        points.push({ sec: now[0], m: now[1], lat: now[2] / GRID, lon: now[3] / GRID });
      }
      return points;
    });
  } catch {
    return [];
  }
}

/** El recorrido con la distancia y el tiempo que se corrigieron a mano, para que sus kilómetros digan lo mismo. */
export function fitPath(path: PathPoint[][], o: Pick<Outing, 'distanceM' | 'durationSec'>): PathPoint[][] {
  const end = path.at(-1)?.at(-1);
  if (!end || end.m <= 0 || !o.distanceM) return path;
  const meters = o.distanceM / end.m;
  // El GPS puede dar su último punto un poco antes de terminar: solo se ajusta el tiempo si no cuadra de verdad.
  const seconds = end.sec > o.durationSec || o.durationSec - end.sec > 60 ? o.durationSec / Math.max(1, end.sec) : 1;
  if (Math.abs(end.m - o.distanceM) < 2 && seconds === 1) return path;
  return path.map((span) => span.map((p) => ({ ...p, m: p.m * meters, sec: p.sec * seconds })));
}

export type Split = {
  /** Hasta qué metro llega y cuántos metros tiene: el último puede no estar completo. */
  toM: number;
  lengthM: number;
  sec: number;
  /** Una parte se completó con el camino de otra salida: su ritmo no se compara. */
  filled?: boolean;
};

/** Un pedazo final más corto que esta parte del parcial no se muestra. */
const MIN_LAST = 0.1;

/** El tiempo de cada parcial (cada `everyM` metros). */
export function splitsOf(path: PathPoint[][], everyM: number): Split[] {
  const splits: Split[] = [];
  let from = { sec: 0, m: 0 };
  let before = from;
  let filled = false;
  const add = (toM: number, lengthM: number, sec: number) =>
    splits.push(filled ? { toM, lengthM, sec, filled } : { toM, lengthM, sec });
  for (const p of path.flat()) {
    if (p.filled) filled = true;
    while (p.m >= from.m + everyM) {
      const toM = from.m + everyM;
      const part = p.m > before.m ? (toM - before.m) / (p.m - before.m) : 1;
      const at = before.sec + (p.sec - before.sec) * part;
      add(toM, everyM, at - from.sec);
      filled = !!p.filled;
      from = { sec: at, m: toM };
      before = from;
    }
    before = p;
  }
  if (before.m - from.m >= everyM * MIN_LAST) add(before.m, before.m - from.m, before.sec - from.sec);
  return splits;
}

/** Qué parte del recorrido se pinta como rápida. */
const FAST_SHARE = 0.25;
/** Los tramos se comparan de a tantos metros como mínimo: más cortos, manda el error del GPS. */
const MIN_PIECE_M = 100;
const PIECES = 40;

/** Sin un punto en este rato (segundos) y habiendo avanzado esto (metros), no se sabe por dónde fue. */
const GAP_SEC = 30;
const GAP_M = 40;
export const isGap = (a: PathPoint, b: PathPoint) => b.sec - a.sec >= GAP_SEC && b.m - a.m >= GAP_M;

/**
 * `gap`: el GPS no dio puntos y va en línea recta de uno al otro, o por el camino de la salida del día `from`; `sec`, por
 * cuánto rato.
 */
export type Piece = {
  fast: boolean;
  gap?: boolean;
  from?: string;
  sec?: number;
  points: { lat: number; lon: number }[];
};

/** Los minutos que estuvo sin señal. */
export const lostMinutes = (pieces: Piece[]): number =>
  Math.round(pieces.reduce((n, p) => n + (p.gap ? (p.sec ?? 0) : 0), 0) / 60);

/** El recorrido en tramos, con los más rápidos y los que quedaron sin GPS marcados. Los tramos seguidos iguales van juntos. */
export function paintPath(path: PathPoint[][]): Piece[] {
  const total = path.at(-1)?.at(-1)?.m ?? 0;
  const pieceM = Math.max(MIN_PIECE_M, total / PIECES);
  const parts: { points: PathPoint[]; speed: number; joined: boolean; gap?: boolean; from?: string }[] = [];
  for (const span of path) {
    let points: PathPoint[] = [];
    let joined = false;
    const close = () => {
      const [a, b] = [points[0], points.at(-1)!];
      if (points.length > 1) parts.push({ points, joined, speed: (b.m - a.m) / Math.max(1, b.sec - a.sec) });
      points = [b];
      joined = true;
    };
    for (const p of span) {
      const before = points.at(-1);
      const last = parts.at(-1);
      if (before && p.filled && points.length === 1 && last?.from === p.filled && last.points.at(-1) === before) {
        last.points.push(p);
        points = [p];
        continue;
      }
      if (before && (p.filled || isGap(before, p))) {
        if (points.length > 1) close();
        parts.push({ points: [before, p], joined: true, speed: 0, gap: true, from: p.filled });
        points = [p];
        continue;
      }
      points.push(p);
      if (p.m - points[0].m >= pieceM) close();
    }
    if (points.length > 1) close();
  }
  // Con muy pocos tramos no hay con qué comparar.
  const known = parts.filter((p) => !p.gap);
  const speeds = known.map((p) => p.speed).sort((a, b) => b - a);
  const count = known.length < 4 ? 0 : Math.max(1, Math.round(known.length * FAST_SHARE));
  const limit = count ? speeds[count - 1] : Infinity;
  const pieces: Piece[] = [];
  for (const p of parts) {
    if (p.gap) {
      pieces.push({
        fast: false,
        gap: true,
        from: p.from,
        sec: p.points.at(-1)!.sec - p.points[0].sec,
        points: p.points,
      });
      continue;
    }
    const fast = p.speed >= limit;
    const last = pieces.at(-1);
    if (last && !last.gap && p.joined && last.fast === fast) last.points.push(...p.points.slice(1));
    else pieces.push({ fast, points: [...p.points] });
  }
  return pieces;
}
