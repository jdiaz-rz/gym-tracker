// Temporizador de descanso: cálculo del tiempo restante y ajustes. Funciones puras; el reloj se pasa como `now`.
import type { ScheduledExercise } from './routine';

/** Segundos antes del final en que llega el primer aviso. */
export const WARN_BEFORE_SEC = 10;
/** Descanso mínimo que se puede elegir. */
export const MIN_REST_SEC = 15;
/** Paso de los botones −/+. */
export const REST_STEP_SEC = 30;

export type RestTimer = {
  /** Momento del final, en milisegundos (Date.now()). Guardar el final y no un contador hace que no se desfase. */
  endsAt: number;
  durationSec: number;
  scheduledExerciseId: string;
  exerciseName: string;
};

/** Descanso que usa un ejercicio: el que eligió la persona o, si no, el mínimo del rango de la rutina. */
export function restFor(ex: Pick<ScheduledExercise, 'restSec' | 'restMinSec'>): number {
  return ex.restSec ?? ex.restMinSec;
}

/** En una biserie solo se descansa después del último ejercicio del grupo. */
export function restsAfter(ex: ScheduledExercise, dayExercises: ScheduledExercise[]): boolean {
  if (ex.supersetGroup === null) return true;
  const group = dayExercises.filter((e) => e.supersetGroup === ex.supersetGroup);
  return group.at(-1)?.id === ex.id;
}

export function startTimer(
  durationSec: number,
  scheduledExerciseId: string,
  exerciseName: string,
  now: number,
): RestTimer {
  return { endsAt: now + durationSec * 1000, durationSec, scheduledExerciseId, exerciseName };
}

export function remainingSec(timer: RestTimer, now: number): number {
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

/** Suma o resta segundos al descanso en curso; la duración nunca baja de MIN_REST_SEC. */
export function adjustTimer(timer: RestTimer, deltaSec: number): RestTimer {
  const durationSec = Math.max(MIN_REST_SEC, timer.durationSec + deltaSec);
  const applied = durationSec - timer.durationSec;
  return { ...timer, durationSec, endsAt: timer.endsAt + applied * 1000 };
}

export function clampRest(sec: number): number {
  return Math.max(MIN_REST_SEC, Math.round(sec));
}

/** "2:00", "0:09", "12:30". */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
