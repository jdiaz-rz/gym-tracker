// Una salida que se está grabando con el GPS: sus pausas, su tiempo y lo que se guarda al terminar. Funciones puras.
import type { PathPoint } from './outing-path';
import { thinPath } from './outing-path';
import type { OutingSportId } from './sports';
import { type TrackPoint, climbMeters, measureTrack } from './track';

export type GpsPoint = TrackPoint & {
  /** Metros de altura, y su error; null si el celular no lo dice. */
  altitude: number | null;
  altitudeError: number | null;
};

/** `to` en null: sigue en pausa. `auto`: la puso la app porque la persona se detuvo, y se quita sola al moverse. */
export type Pause = { from: number; to: number | null; auto?: boolean };

export type Recording = {
  sport: OutingSportId;
  /** Milisegundos, como todos los momentos de una grabación. */
  startedAt: number;
  pauses: Pause[];
};

export const isPaused = (r: Recording): boolean => r.pauses.at(-1)?.to === null;

/** Lo que llevaba en movimiento en un momento, sin las pausas. */
export function movingMs(r: Recording, at: number): number {
  const paused = r.pauses.reduce((ms, p) => ms + Math.max(0, Math.min(p.to ?? at, at) - p.from), 0);
  return Math.max(0, at - r.startedAt - paused);
}

/** Los ratos en movimiento hasta `end`. Lo que se camina en pausa no cuenta ni se dibuja. */
export function spansOf(r: Recording, end: number): { from: number; to: number }[] {
  const spans: { from: number; to: number }[] = [];
  let from = r.startedAt;
  for (const p of r.pauses) {
    spans.push({ from, to: Math.min(p.from, end) });
    if (p.to === null) return spans;
    from = p.to;
  }
  spans.push({ from, to: end });
  return spans;
}

/** Los puntos de cada rato en movimiento. `points` va por hora. */
export function pointsBySpan(r: Recording, points: GpsPoint[], end: number): GpsPoint[][] {
  return spansOf(r, end).map(({ from, to }) => points.filter((p) => p.at >= from && p.at <= to));
}

export type Finished = {
  durationSec: number;
  distanceM: number;
  /** Aproximados; null si el celular no dio la altura. */
  climbM: number | null;
  path: PathPoint[][];
};

/** Con menos metros que esto no hubo salida: no se movió o no hubo señal. */
export const MIN_OUTING_M = 50;

/** Lo que se guarda al terminar. */
export function finishRecording(r: Recording, points: GpsPoint[], end: number): Finished {
  let done = 0;
  let climb: number | null = null;
  const path: PathPoint[][] = [];
  for (const span of pointsBySpan(r, points, end)) {
    const steps = measureTrack(span);
    if (steps.length > 1) {
      const before = done;
      path.push(
        thinPath(steps.map((s) => ({ sec: movingMs(r, s.at) / 1000, m: before + s.m, lat: s.lat, lon: s.lon }))),
      );
      done += steps.at(-1)!.m;
    }
    // La altura de una ubicación vieja del comienzo contaría como subida.
    const up = climbMeters(steps.length ? span.filter((p) => p.at >= steps[0].at) : span);
    if (up !== null) climb = (climb ?? 0) + up;
  }
  return {
    durationSec: Math.round(movingMs(r, end) / 1000),
    distanceM: Math.round(done),
    climbM: climb === null ? null : Math.round(climb),
    path,
  };
}
