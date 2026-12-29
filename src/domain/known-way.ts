// Completar un tramo sin GPS con el camino de una salida anterior, si pasó por los mismos dos puntos. Funciones puras.
import type { Place } from './map-frame';
import { type PathPoint, decodePath, encodePath, isGap } from './outing-path';
import { metersBetween } from './track';

/** El camino que se puso en un tramo sin GPS. */
export type Fill = {
  /** Entre qué puntos va: el rato del recorrido y el punto donde se perdió la señal. */
  span: number;
  after: number;
  /** El día de la salida de la que se tomó. */
  date: string;
  /** Metros de un punto al otro por ese camino. */
  m: number;
  /** Los puntos del medio, contando los segundos y los metros desde donde se perdió la señal. */
  points: PathPoint[];
};

/** Lo que se respondió sobre los tramos sin GPS de una salida. `no`: dijo que no fue por el camino conocido. */
export type Answer = { no: boolean; fills: Fill[] };
export const NO_ANSWER: Answer = { no: false, fills: [] };

export type KnownWay = { date: string; path: PathPoint[][] };
export type Proposal = {
  date: string;
  fills: Fill[];
  /** Cuánto rato se completaría y cuántos metros más que en línea recta. */
  sec: number;
  extraM: number;
};

/** El camino conocido tiene que pasar así de cerca (metros) de donde se cortó y de donde volvió. */
const NEAR_M = 30;
/** Cuánto puede tardar comparado con lo esperado: menos es imposible; más, ya no fue por ahí o se quedó en un sitio. */
const LEAST_TIME = 0.7;
const MOST_TIME = 1.6;
/** Con menos metros medidos que estos no se sabe a qué paso iba, y se usa el de la otra vez. */
const OWN_PACE_M = 300;
/** Si por el camino conocido da casi lo mismo que en línea recta, no hay nada que completar. */
const MIN_EXTRA_M = 20;
/** Sin señal por tanto rato y de vuelta en el mismo punto: pudo dar una vuelta entera. */
const LOOP_SEC = 120;

/** Entre esos dos puntos no se sabe por dónde fue, aunque haya vuelto al mismo sitio. */
const isLost = (a: PathPoint, b: PathPoint) => isGap(a, b) || b.sec - a.sec >= LOOP_SEC;

type Gap = { span: number; after: number; a: PathPoint; b: PathPoint };

function gapsOf(path: PathPoint[][], fills: Fill[]): Gap[] {
  const gaps: Gap[] = [];
  path.forEach((points, span) =>
    points.forEach((b, i) => {
      const a = points[i - 1];
      if (!a || !isLost(a, b)) return;
      if (!fills.some((f) => f.span === span && f.after === i - 1)) gaps.push({ span, after: i - 1, a, b });
    }),
  );
  return gaps;
}

/** Si quedó algún tramo sin GPS por completar. */
export const hasGaps = (path: PathPoint[][], fills: Fill[]): boolean => gapsOf(path, fills).length > 0;

/** Metros por segundo en lo que sí midió el GPS, o null si fue muy poco. */
function ownSpeed(path: PathPoint[][]): number | null {
  let [m, sec] = [0, 0];
  for (const points of path)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      if (isLost(a, b)) continue;
      m += b.m - a.m;
      sec += b.sec - a.sec;
    }
  return m >= OWN_PACE_M && sec > 0 ? m / sec : null;
}

/** Las veces que un camino pasa cerca de un lugar: en cada una, su punto más cercano. */
function visits(points: Place[], place: Place): { i: number; far: number }[] {
  const found: { i: number; far: number }[] = [];
  let inside = false;
  points.forEach((p, i) => {
    const far = metersBetween(p, place);
    if (far > NEAR_M) {
      inside = false;
      return;
    }
    if (!inside) found.push({ i, far });
    else if (far < found.at(-1)!.far) found[found.length - 1] = { i, far };
    inside = true;
  });
  return found;
}

/** El pedazo del camino conocido que va de un lado al otro del hueco en el mismo sentido, el que mejor cuadra. */
function fillFrom(gap: Gap, way: KnownWay, speed: number | null): Fill | null {
  const points = way.path.flat();
  // En cuántos sitios se cortó el camino conocido hasta cada punto: un pedazo cortado no sirve para completar otro.
  let cuts = 0;
  const cutsAt = points.map((p, i) => {
    const before = points[i - 1];
    if (before && (isLost(before, p) || (p.m - before.m < 1 && metersBetween(before, p) > NEAR_M))) cuts++;
    return cuts;
  });
  const { a, b } = gap;
  const took = b.sec - a.sec;
  let best: { i: number; j: number; m: number; score: number } | null = null;
  const ends = visits(points, b);
  for (const from of visits(points, a))
    for (const to of ends) {
      if (to.i <= from.i || cutsAt[to.i] !== cutsAt[from.i]) continue;
      const [first, last] = [points[from.i], points[to.i]];
      const m = from.far + (last.m - first.m) + to.far;
      if (m - (b.m - a.m) < MIN_EXTRA_M) continue;
      const pace = speed ?? (last.m - first.m) / Math.max(1, last.sec - first.sec);
      const time = took / (m / Math.max(0.1, pace));
      if (time < LEAST_TIME || time > MOST_TIME) continue;
      const score = Math.abs(Math.log(time)) + (from.far + to.far) / 100;
      if (!best || score < best.score) best = { i: from.i, j: to.i, m, score };
    }
  if (!best) return null;
  const { i, j, m } = best;
  const start = metersBetween(a, points[i]) - points[i].m;
  return {
    span: gap.span,
    after: gap.after,
    date: way.date,
    m,
    points: points.slice(i, j + 1).map((p) => {
      const at = start + p.m;
      return { sec: (took * at) / m, m: at, lat: p.lat, lon: p.lon };
    }),
  };
}

/** De los caminos conocidos (el más nuevo primero), el que completa más tramos sin GPS; null si ninguno pasó por ahí. */
export function proposeFill(path: PathPoint[][], fills: Fill[], ways: Iterable<KnownWay>): Proposal | null {
  const gaps = gapsOf(path, fills);
  if (!gaps.length) return null;
  const speed = ownSpeed(path);
  let best: Fill[] = [];
  for (const way of ways) {
    const found = gaps.flatMap((gap) => fillFrom(gap, way, speed) ?? []);
    if (found.length > best.length) best = found;
    if (best.length === gaps.length) break;
  }
  if (!best.length) return null;
  const filled = best.map((f) => gaps.find((g) => g.span === f.span && g.after === f.after)!);
  return {
    date: best[0].date,
    fills: best,
    sec: filled.reduce((n, g) => n + g.b.sec - g.a.sec, 0),
    extraM: best.reduce((n, f, i) => n + f.m - (filled[i].b.m - filled[i].a.m), 0),
  };
}

/** El recorrido con los tramos completados, y los metros corridos desde cada uno. */
export function applyFills(path: PathPoint[][], fills: Fill[]): PathPoint[][] {
  if (!fills.length) return path;
  let more = 0;
  return path.map((points, span) =>
    points.flatMap((p, i) => {
      const before = points[i - 1];
      const fill = before && fills.find((f) => f.span === span && f.after === i - 1);
      if (!fill) return [{ ...p, m: p.m + more }];
      const from = before.m + more;
      more += fill.m - (p.m - before.m);
      return [
        ...fill.points.map((x) => ({ ...x, sec: before.sec + x.sec, m: from + x.m, filled: fill.date })),
        { ...p, m: p.m + more, filled: fill.date },
      ];
    }),
  );
}

export const encodeAnswer = ({ no, fills }: Answer): string =>
  JSON.stringify({ no, fills: fills.map((f) => ({ ...f, m: Math.round(f.m), points: encodePath([f.points]) })) });

/** Lee lo que escribió `encodeAnswer`. Si no se entiende, el tramo queda en línea recta. */
export function decodeAnswer(text: string | null): Answer {
  if (!text) return NO_ANSWER;
  try {
    const { no, fills } = JSON.parse(text) as { no: unknown; fills: (Omit<Fill, 'points'> & { points: string })[] };
    return {
      no: no === true,
      fills: fills.flatMap(({ span, after, date, m, points }) => {
        const [middle] = decodePath(points);
        const whole = [span, after, m].every(Number.isFinite) && typeof date === 'string';
        return middle && whole ? [{ span, after, date, m, points: middle }] : [];
      }),
    };
  } catch {
    return NO_ANSWER;
  }
}
