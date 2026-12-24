// Lo que se ve mientras se graba: metros, velocidad de ahora y parciales, sin volver a medir todo en cada punto.
// El dato que se guarda lo saca `finishRecording` con el recorrido completo. Funciones puras.
import { type GpsPoint, type Recording, movingMs, pointsBySpan } from './recording';
import { trackMeters, measureTrack } from './track';

export type Live = {
  /** Metros de lo que ya no cambia, y los puntos recientes que todavía se acomodan con los que llegan. */
  settledM: number;
  recent: GpsPoint[];
  meters: number;
  /** Por dónde iba en los últimos segundos: milisegundos en movimiento y metros. */
  trail: { ms: number; m: number }[];
  /** Milisegundos en movimiento al completar cada parcial. */
  splits: number[];
};

export const NEW_LIVE: Live = { settledM: 0, recent: [], meters: 0, trail: [], splits: [] };

/** Al juntar tantos puntos recientes, los primeros se dan por medidos y quedan estos últimos. */
const MAX_RECENT = 300;
const KEEP_RECENT = 60;
/** La velocidad de ahora es la de este rato. */
const SPEED_MS = 30_000;
/** Sin avanzar esto en ese rato, está quieto. */
const MOVING_M = 10;

/** Suma los puntos que acaban de llegar, todos del mismo rato en movimiento. `splitM`: cada cuánto hay un parcial. */
export function addPoints(live: Live, r: Recording, points: GpsPoint[], splitM: number): Live {
  if (!points.length) return live;
  let settledM = live.settledM;
  let recent = [...live.recent, ...points];
  // Nunca baja, aunque al suavizar se acomode un par de metros.
  const meters = Math.max(live.meters, settledM + trackMeters(recent));
  if (recent.length > MAX_RECENT) {
    const cut = recent[recent.length - KEEP_RECENT].at;
    settledM += measureTrack(recent).findLast((s) => s.at <= cut)?.m ?? 0;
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
  return { settledM, recent, meters, trail, splits };
}

/** Al pausar: lo que se camine hasta seguir no se une con lo de antes. */
export function breakLive(live: Live): Live {
  return { ...live, settledM: live.meters, recent: [], trail: live.trail.slice(-1) };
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
