// Lo que se ve mientras se graba: metros, velocidad de ahora y parciales, sin volver a medir todo en cada punto.
// El dato que se guarda lo saca `finishRecording` con el recorrido completo. Funciones puras.
import type { Place } from './map-frame';
import { type GpsPoint, type Recording, movingMs, pointsBySpan } from './recording';
import { type TrackStep, trackMeters, measureTrack } from './track';

export type Live = {
  /** Metros de lo que ya no cambia, y los puntos recientes que todavía se acomodan con los que llegan. */
  settledM: number;
  recent: GpsPoint[];
  meters: number;
  /** Por dónde iba en los últimos segundos: milisegundos en movimiento y metros. */
  trail: { ms: number; m: number }[];
  /** Milisegundos en movimiento al completar cada parcial. */
  splits: number[];
  /** El camino ya medido, para el mapa: un tramo por cada rato sin pausas. Lo reciente lo agrega `freshPath`. */
  path: Place[][];
};

export const NEW_LIVE: Live = { settledM: 0, recent: [], meters: 0, trail: [], splits: [], path: [[]] };

/** Al juntar tantos puntos recientes, los primeros se dan por medidos y quedan estos últimos. */
const MAX_RECENT = 300;
const KEEP_RECENT = 60;
/** La velocidad de ahora es la de este rato. */
const SPEED_MS = 30_000;
/** Sin avanzar esto en ese rato, está quieto. */
const MOVING_M = 10;
/** En el mapa, un punto cada tantos metros. */
const MAP_STEP_M = 5;

/** El camino con lo recién medido al final de su último tramo. */
function extend(path: Place[][], steps: TrackStep[]): Place[][] {
  let from = -Infinity;
  const kept = steps.filter((s) => s.m - from >= MAP_STEP_M && ((from = s.m), true));
  return [...path.slice(0, -1), [...path.at(-1)!, ...kept.map(({ lat, lon }) => ({ lat, lon }))]];
}

/** Suma los puntos que acaban de llegar, todos del mismo rato en movimiento. `splitM`: cada cuánto hay un parcial. */
export function addPoints(live: Live, r: Recording, points: GpsPoint[], splitM: number): Live {
  if (!points.length) return live;
  let settledM = live.settledM;
  let recent = [...live.recent, ...points];
  let path = live.path;
  // Nunca baja, aunque al suavizar se acomode un par de metros.
  const meters = Math.max(live.meters, settledM + trackMeters(recent));
  if (recent.length > MAX_RECENT) {
    const cut = recent[recent.length - KEEP_RECENT].at;
    const done = measureTrack(recent).filter((s) => s.at <= cut);
    settledM += done.at(-1)?.m ?? 0;
    path = extend(path, done);
    recent = recent.filter((p) => p.at >= cut);
  }
  const now = { ms: movingMs(r, points.at(-1)!.at), m: meters };
  const before = live.trail.at(-1) ?? { ms: 0, m: 0 };
  const splits = [...live.splits];
  for (let next = (splits.length + 1) * splitM; next <= meters; next += splitM) {
    const part = now.m > before.m ? (next - before.m) / (now.m - before.m) : 1;
    splits.push(before.ms + (now.ms - before.ms) * part);
  }
  // Queda un punto de antes del rato, para medir desde ahí.
  const trail = [...live.trail, now];
  while (trail.length > 2 && now.ms - trail[1].ms >= SPEED_MS) trail.shift();
  return { settledM, recent, meters, trail, splits, path };
}

/**
 * Al pausar: lo que se camine hasta seguir no se une con lo de antes. `ms`: lo que llevaba en movimiento, que con la
 * pausa automática es menos que lo ya contado, porque empieza cuando se detuvo.
 */
export function breakLive(live: Live, ms = Infinity): Live {
  const path = extend(live.path, measureTrack(live.recent));
  // Si no se movió desde la pausa anterior, no abre otro tramo.
  if (path.at(-1)!.length) path.push([]);
  const trail = live.trail.slice(-1).map((p) => ({ ...p, ms: Math.min(p.ms, ms) }));
  return { ...live, settledM: live.meters, recent: [], trail, splits: live.splits.map((s) => Math.min(s, ms)), path };
}

/** Lo reciente del camino, unido a lo ya medido. Su último punto es donde va la persona. */
export function freshPath(live: Live): Place[] {
  const joint = live.path.at(-1)!.at(-1);
  const steps = measureTrack(live.recent).map(({ lat, lon }) => ({ lat, lon }));
  return joint ? [joint, ...steps] : steps;
}

/** Metros por segundo de ahora, o null si está quieto o dejaron de llegar puntos. */
export function speedNow(live: Live, nowMs: number): number | null {
  const [first, last] = [live.trail[0], live.trail.at(-1)];
  if (!first || !last || last.ms <= first.ms || nowMs - last.ms > SPEED_MS / 2) return null;
  const m = last.m - first.m;
  return m < MOVING_M ? null : (m * 1000) / (last.ms - first.ms);
}

/** Vuelve a armarlo desde los puntos guardados, si la app se cerró a mitad de la salida. */
export function rebuildLive(r: Recording, points: GpsPoint[], now: number, splitM: number): Live {
  let live = NEW_LIVE;
  pointsBySpan(r, points, now).forEach((span, i) => {
    if (i) live = breakLive(live);
    for (let at = 0; at < span.length; at += 30) live = addPoints(live, r, span.slice(at, at + 30), splitM);
  });
  return live;
}

/** Lo que tardó el último parcial, en segundos. */
export function lastSplitSec(live: Live): number | null {
  const n = live.splits.length;
  return n ? Math.round((live.splits[n - 1] - (live.splits[n - 2] ?? 0)) / 1000) : null;
}
