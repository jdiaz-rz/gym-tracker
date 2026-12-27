// La pausa automática de una salida: cuándo se detuvo la persona y cuándo volvió a moverse. Funciones puras.
import type { GpsPoint, Pause, Recording } from './recording';
import { isPaused } from './recording';
import { metersBetween } from './track';

/** Un punto con la velocidad que midió el propio GPS (m/s); null si no la dice. No se guarda: solo sirve para esto. */
export type Fix = GpsPoint & { speed: number | null };

/** Quieto todo este rato (ms): se pausa desde que empezó. */
const STILL_MS = 10_000;
/** En movimiento todo este rato: sigue desde que empezó. Sin velocidad del GPS hace falta mirar más. */
const MOVING_MS = 4_000;
const MOVING_BLIND_MS = 8_000;
/** Metros por segundo. Entre los dos ni se pausa ni se sigue; caminar despacio va por 0,8. */
const STILL_SPEED = 0.4;
const MOVING_SPEED = 0.7;
/** Con más error que esto (metros) un punto no dice si la persona se mueve. */
const MAX_ERROR = 30;
/** Aunque la velocidad diga que está quieta, avanzar esto en el rato es moverse. */
const DRIFT_M = 15;
const MAX_KEPT_MS = 30_000;
/** Entre un punto y otro no puede faltar más que esto: sin señal no se decide nada. */
const MAX_GAP_MS = 4_000;

const average = (list: number[]) => list.reduce((n, x) => n + x, 0) / list.length;

/** Los puntos de los últimos `ms`, si cubren todo ese rato sin huecos. */
function lastOf(recent: Fix[], ms: number): Fix[] | null {
  const end = recent.at(-1);
  if (!end) return null;
  let from = recent.length - 1;
  while (from > 0 && end.at - recent[from].at < ms) {
    if (recent[from].at - recent[from - 1].at > MAX_GAP_MS) return null;
    from--;
  }
  return end.at - recent[from].at >= ms ? recent.slice(from) : null;
}

/** Metros en línea recta entre el comienzo y el final, promediando los puntos de cada punta para quitar temblor. */
function advanced(fixes: Fix[]): number {
  const n = Math.max(1, Math.floor(fixes.length / 4));
  const middle = (part: Fix[]) => ({ lat: average(part.map((p) => p.lat)), lon: average(part.map((p) => p.lon)) });
  return metersBetween(middle(fixes.slice(0, n)), middle(fixes.slice(-n)));
}

const speedsOf = (fixes: Fix[]) => (fixes.every((f) => f.speed !== null) ? fixes.map((f) => f.speed!) : null);

/** Desde cuándo está quieto, o null si se mueve o no se sabe. */
export function stoppedAt(recent: Fix[]): number | null {
  const last = lastOf(recent, STILL_MS);
  if (!last) return null;
  const speeds = speedsOf(last);
  const still = speeds
    ? Math.max(...speeds) < MOVING_SPEED && average(speeds) < STILL_SPEED && advanced(last) < DRIFT_M
    : advanced(last) < (STILL_SPEED * STILL_MS) / 1000;
  return still ? last[0].at : null;
}

/** Desde cuándo volvió a moverse, o null si sigue quieto o no se sabe. */
export function movedAt(recent: Fix[]): number | null {
  const last = lastOf(recent, MOVING_MS);
  const speeds = last && speedsOf(last);
  if (speeds) return Math.min(...speeds) >= MOVING_SPEED ? last![0].at : null;
  const more = lastOf(recent, MOVING_BLIND_MS);
  return more && advanced(more) >= (MOVING_SPEED * 1.4 * MOVING_BLIND_MS) / 1000 ? more[0].at : null;
}

export type AutoPauses = {
  pauses: Pause[];
  /** Los últimos puntos, para seguir decidiendo con los que lleguen. */
  recent: Fix[];
};

/** Pone y cierra las pausas automáticas según los puntos nuevos, uno por uno. La pausa a mano no se toca. */
export function autoPauses(rec: Recording, before: Fix[], fixes: Fix[]): AutoPauses {
  let pauses = rec.pauses;
  let recent = before;
  for (const fix of fixes) {
    const last = pauses.at(-1);
    if (isPaused({ ...rec, pauses }) && !last!.auto) return { pauses, recent: [] };
    // Lo de antes de seguir, o de antes de detenerse, ya no cuenta para decidir.
    const since = last ? (last.to ?? last.from) : rec.startedAt;
    if (fix.at < since || (fix.accuracy ?? Infinity) > MAX_ERROR) continue;
    recent = [...recent.filter((f) => f.at >= since && fix.at - f.at <= MAX_KEPT_MS), fix];
    if (last?.to === null) {
      const to = movedAt(recent);
      if (to === null) continue;
      pauses = [...pauses.slice(0, -1), { ...last, to }];
      recent = recent.filter((f) => f.at >= to);
    } else {
      const from = stoppedAt(recent);
      if (from === null) continue;
      pauses = [...pauses, { from, to: null, auto: true }];
      recent = [];
    }
  }
  return { pauses, recent };
}
