// Un recorrido que viene de otra app en un archivo GPX: leerlo, medirlo y ver de qué salida es. Funciones puras.
import { localDate } from './logging';
import { type PathPoint, thinPath } from './outing-path';
import type { Outing } from './outings';
import { type Finished, type GpsPoint, MIN_OUTING_M } from './recording';
import type { OutingSportId } from './sports';
import { climbMeters, measureTrack, metersBetween } from './track';
import { shared } from './watch';
import { close } from './watch-outings';

/** Lo que mide el recorrido, a qué horas fue y su día. */
export type FileRoute = Finished & { startedAt: number; endedAt: number; date: string };

/** `vacio`: es un GPX, pero sin camino (el reloj no guardó la ubicación). `hora`: sin horas no se sabe de qué salida es. */
export type GpxProblem = 'formato' | 'vacio' | 'hora';

/** El archivo no dice el error de cada punto. Estos ya vienen corregidos por el reloj o la otra app. */
const FILE_ACCURACY = 5;
/** Tanto rato (segundos) sin puntos y casi en el mismo lugar (metros) es una pausa. */
const PAUSE_SEC = 30;
const PAUSE_M = 40;

const attribute = (tag: string, name: string) =>
  parseFloat(new RegExp(`\\b${name}\\s*=\\s*["']\\s*([-+\\d.eE]+)`).exec(tag)?.[1] ?? '');

function readTime(text: string | undefined): number {
  if (!text) return NaN;
  // Sin zona, la hora de un GPX va en la universal.
  return Date.parse(/(z|[+-]\d\d:?\d\d)$/i.test(text) ? text : `${text}Z`);
}

/** `piece`: lo que va desde la marca de un punto hasta la del siguiente. */
function readPoint(piece: string): GpsPoint | null {
  const tag = piece.slice(0, piece.indexOf('>'));
  const [lat, lon] = [attribute(tag, 'lat'), attribute(tag, 'lon')];
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  const altitude = parseFloat(/<(?:\w+:)?ele>\s*([-+\d.eE]+)/.exec(piece)?.[1] ?? '');
  return {
    lat,
    lon,
    at: readTime(/<(?:\w+:)?time>\s*([^<\s]+)/.exec(piece)?.[1]),
    accuracy: FILE_ACCURACY,
    altitude: Number.isFinite(altitude) ? altitude : null,
    altitudeError: null,
  };
}

/** Parte los puntos donde hubo una pausa. */
function splitPauses(points: GpsPoint[]): GpsPoint[][] {
  const spans: GpsPoint[][] = [];
  for (const p of points) {
    const last = spans.at(-1)?.at(-1);
    if (!last || (p.at - last.at >= PAUSE_SEC * 1000 && metersBetween(last, p) < PAUSE_M)) spans.push([p]);
    else spans.at(-1)!.push(p);
  }
  return spans;
}

export function readGpx(text: string): { ok: true; route: FileRoute } | { ok: false; problem: GpxProblem } {
  if (!/<(?:\w+:)?gpx\b/i.test(text)) return { ok: false, problem: 'formato' };
  const all = text
    .split(/<(?:\w+:)?trkseg\b/)
    .slice(1)
    .map((s) =>
      s
        .split(/<(?:\w+:)?trkpt\b/)
        .slice(1)
        .flatMap((piece) => readPoint(piece) ?? []),
    );
  if (!all.some((s) => s.length > 1)) return { ok: false, problem: 'vacio' };
  const timed = all.map((s) => s.filter((p) => Number.isFinite(p.at)).sort((a, b) => a.at - b.at));
  const spans = timed
    .filter((s) => s.length)
    .sort((a, b) => a[0].at - b[0].at)
    .flatMap(splitPauses)
    .filter((s) => s.length > 1);
  if (!spans.length) return { ok: false, problem: 'hora' };

  const path: PathPoint[][] = [];
  let [sec, meters] = [0, 0];
  let climb: number | null = null;
  for (const span of spans) {
    const steps = measureTrack(span);
    if (steps.length < 2) continue;
    const before = { sec, m: meters };
    path.push(
      thinPath(
        steps.map((s) => ({ sec: before.sec + (s.at - span[0].at) / 1000, m: before.m + s.m, lat: s.lat, lon: s.lon })),
      ),
    );
    sec += (span.at(-1)!.at - span[0].at) / 1000;
    meters += steps.at(-1)!.m;
    const up = climbMeters(span);
    if (up !== null) climb = (climb ?? 0) + up;
  }
  if (meters < MIN_OUTING_M) return { ok: false, problem: 'vacio' };
  const [startedAt, endedAt] = [spans[0][0].at, Math.max(...spans.map((s) => s.at(-1)!.at))];
  return {
    ok: true,
    route: {
      startedAt,
      endedAt,
      date: localDate(new Date(startedAt)),
      durationSec: Math.max(1, Math.round(sec)),
      distanceM: Math.round(meters),
      climbM: climb === null ? null : Math.round(climb),
      path,
    },
  };
}

type Span = { startedAt: number; endedAt: number };

/** Dos ratos que comparten más de la mitad del más corto son la misma salida. */
export const sameTime = (a: Span, b: Span): boolean =>
  shared(a, b) > Math.min(a.endedAt - a.startedAt, b.endedAt - b.startedAt) / 2;

/** El recorrido parece el de esa salida: mismo día y casi la misma distancia o, si no la tiene, el mismo tiempo. */
export function fitsOuting(r: FileRoute, o: Pick<Outing, 'date' | 'distanceM' | 'durationSec'>): boolean {
  if (r.date !== o.date) return false;
  if (o.distanceM !== null) return close(r.distanceM, o.distanceM);
  return close(r.durationSec, o.durationSec) || close((r.endedAt - r.startedAt) / 1000, o.durationSec);
}

/** Las salidas de ese día, la más parecida primero. */
export function byLikeness<O extends Pick<Outing, 'date' | 'distanceM' | 'durationSec'>>(
  r: FileRoute,
  outings: O[],
): O[] {
  const far = (o: O) =>
    (fitsOuting(r, o) ? 0 : 1e9) +
    (o.distanceM === null ? Math.abs(o.durationSec - r.durationSec) : Math.abs(o.distanceM - r.distanceM));
  return [...outings].sort((a, b) => far(a) - far(b));
}

/** Más rápido que esto (km/h), de promedio, ya no es caminar o ya no es correr. */
const WALK_MAX = 8;
const RUN_MAX = 18;

/** El deporte que parece, para proponerlo. */
export function guessSport({ distanceM, durationSec }: Pick<FileRoute, 'distanceM' | 'durationSec'>): OutingSportId {
  const kmh = (distanceM / durationSec) * 3.6;
  return kmh < WALK_MAX ? 'caminata' : kmh < RUN_MAX ? 'running' : 'ciclismo';
}
