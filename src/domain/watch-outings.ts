// Las salidas que midió el reloj: con cuál de las anotadas va cada una y lo que se muestra de ellas. Funciones puras.
import type { OutingSportId } from './sports';
import { type Measured, type WatchWorkout, shared, sumUp } from './watch';

export type LoggedOuting = {
  id: string;
  sport: OutingSportId;
  date: string;
  durationSec: number;
  distanceM: number | null;
  /** Tiene recorrido: `savedAt` es la hora en que terminó. */
  recorded: boolean;
  savedAt: number;
};

/** Una anotada a mano es la misma si dura y mide casi lo mismo: hasta una quinta parte de diferencia. */
const CLOSE = 0.2;
export const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * CLOSE;

/**
 * La salida anotada que es esa misma, o null. Si se grabó con los dos, se reconoce por la hora, aunque el reloj la haya
 * llamado de otra forma. `date` es el día del reloj. Las que se anotaron a mano y ya tienen reloj no van en la lista.
 */
export function sameOuting(w: WatchWorkout, date: string, outings: LoggedOuting[]): string | null {
  const length = w.endedAt - w.startedAt;
  const recorded = outings.find((o) => {
    const ms = o.durationSec * 1000;
    return o.recorded && shared(w, { startedAt: o.savedAt - ms, endedAt: o.savedAt }) > Math.min(length, ms) / 2;
  });
  const byHand = outings.find(
    (o) =>
      !o.recorded &&
      o.sport === w.kind &&
      o.date === date &&
      close(o.durationSec * 1000, length) &&
      (o.distanceM === null || w.distanceM === null || close(o.distanceM, w.distanceM)),
  );
  return (recorded ?? byHand)?.id ?? null;
}

export type OutingWatch = Measured & {
  steps: number | null;
  /** Pasos por minuto. */
  cadence: number | null;
};

/** Pasos por minuto que alguien puede dar; fuera de aquí, los pasos y el tiempo no eran del mismo rato. */
const CADENCE = { min: 40, max: 230 };

/** Lo que midió el reloj de una salida. Varios (se paró y se volvió a prender) se suman; null sin ninguno. */
export function outingOnWatch(workouts: WatchWorkout[]): OutingWatch | null {
  if (!workouts.length) return null;
  const total = sumUp(workouts);
  const steps = workouts.reduce((n, w) => n + (w.steps ?? 0), 0) || null;
  const cadence = steps && total.minutes ? Math.round(steps / total.minutes) : 0;
  return { ...total, steps, cadence: cadence >= CADENCE.min && cadence <= CADENCE.max ? cadence : null };
}
