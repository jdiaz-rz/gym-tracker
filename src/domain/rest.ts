// Temporizador de descanso: cálculo del tiempo restante y ajustes. Funciones puras; el reloj se pasa como `now`.
import type { ScheduledExercise } from './routine';

/** Segundos antes del final en que llega el primer aviso. */
export const WARN_BEFORE_SEC = 10;
/** Descanso mínimo que se puede elegir. */
export const MIN_REST_SEC = 15;
/** Paso de los botones −/+. */
export const REST_STEP_SEC = 15;
/** Descanso normal de fábrica: 2 min para todo; se cambia en Ajustes. */
export const NORMAL_REST_SEC = 120;
/**
 * Pausa a mano entre los dos ejercicios de una biserie. No hace falta descansar ahí; hasta 1 min tampoco perjudica
 * (Maia y otros, 2014).
 */
export const PAIR_REST_SEC = 30;

/** La serie que sigue después del descanso. */
export type NextSet = {
  /** El ejercicio programado, para abrir su hoja. */
  id: string;
  exerciseName: string;
  /** Para el dibujo de su músculo. */
  exerciseId?: string;
  set: number;
  of: number;
  /** Con cuánto peso y cuántas repeticiones, ya escrito, para decirlo en el aviso. */
  load?: string | null;
  reps?: string;
};

export type RestTimer = {
  /** Momento del final, en milisegundos (Date.now()). Guardar el final y no un contador hace que no se desfase. */
  endsAt: number;
  durationSec: number;
  scheduledExerciseId: string;
  /** La hoja donde se guardó la serie: en una biserie puede ser la del otro. */
  fromId: string;
  /** null = ya no queda nada por hacer hoy. */
  next: NextSet | null;
  /** Pausa corta dentro de una biserie: alargarla no cambia el descanso del ejercicio. */
  brief?: boolean;
};

/** Descanso que usa un ejercicio: el propio o, si no tiene, el normal. */
export function restFor(ex: Pick<ScheduledExercise, 'restSec' | 'normalRestSec'>): number {
  return ex.restSec ?? ex.normalRestSec;
}

/** En una biserie solo se descansa después del último ejercicio del grupo. */
export function restsAfter(ex: ScheduledExercise, dayExercises: ScheduledExercise[]): boolean {
  if (ex.supersetGroup === null) return true;
  const group = dayExercises.filter((e) => e.supersetGroup === ex.supersetGroup);
  return group.at(-1)?.id === ex.id;
}

export type PairTurn = {
  /** Ejercicio de la biserie al que le toca la próxima serie, o null si ya se terminó. */
  turn: string | null;
  /** Falta el otro ejercicio de esta vuelta: todavía no toca el descanso. */
  between: boolean;
  /** El último de la biserie, que lleva el descanso de los dos. */
  last: ScheduledExercise;
};

/** A quién le toca en la biserie de `currentId` según las series hechas; null si no va en biserie. */
export function pairTurn(
  exercises: ScheduledExercise[],
  done: Record<string, { done: number }>,
  currentId: string,
): PairTurn | null {
  const current = exercises.find((e) => e.id === currentId);
  if (current?.supersetGroup == null) return null;
  const group = exercises.filter((e) => e.supersetGroup === current.supersetGroup);
  if (group.length < 2) return null;
  const count = (e: ScheduledExercise) => done[e.id]?.done ?? 0;
  const pending = group.filter((e) => count(e) < e.sets).sort((a, b) => count(a) - count(b));
  const most = Math.max(...group.map(count));
  return {
    turn: pending[0]?.id ?? null,
    between: pending.length > 0 && count(pending[0]) < most,
    last: group.at(-1)!,
  };
}

/**
 * Qué serie sigue después de una de `currentId`: otra del mismo ejercicio (en biserie, del compañero con menos
 * series), el siguiente de la lista o, si no quedan más abajo, uno que se haya dejado atrás. `done` ya cuenta
 * la serie recién guardada. null = no queda nada.
 */
export function nextSet(
  exercises: ScheduledExercise[],
  done: Record<string, { done: number; exerciseId: string }>,
  currentId: string,
): NextSet | null {
  const next = nextExercise(exercises, done, currentId);
  return next && nextSetOf(next, done);
}

export function nextSetOf(ex: ScheduledExercise, done: Record<string, { done: number; exerciseId: string }>): NextSet {
  return { id: ex.id, exerciseName: nameToday(ex, done), set: (done[ex.id]?.done ?? 0) + 1, of: ex.sets };
}

/** El ejercicio elegido hoy en ese puesto o, si no se ha empezado, el primero que ofrece. */
export function nameToday(ex: ScheduledExercise, done: Record<string, { exerciseId: string }>): string {
  const option = ex.options.find((o) => o.exerciseId === done[ex.id]?.exerciseId) ?? ex.options[0];
  return option.exerciseName;
}

/** Por dónde seguir hoy: lo que quedó a medias (en biserie, al que le toca) o lo primero sin hacer. null = ya está todo. */
export function currentExercise(
  exercises: ScheduledExercise[],
  done: Record<string, { done: number }>,
): ScheduledExercise | null {
  const count = (e: ScheduledExercise) => done[e.id]?.done ?? 0;
  const pending = exercises.filter((e) => count(e) < e.sets);
  // Lo que se dejó para después no está a medias hasta que se le haga otra serie.
  const started = (e: ScheduledExercise) => count(e) > (e.later ?? 0);
  const half = (e: ScheduledExercise) =>
    started(e) ||
    (pairTurn(exercises, done, e.id)?.between &&
      exercises.some((o) => o.supersetGroup === e.supersetGroup && started(o)));
  const at = pending.find(half) ?? pending[0];
  if (!at) return null;
  const turn = pairTurn(exercises, done, at.id)?.turn;
  return exercises.find((e) => e.id === turn) ?? at;
}

/** A qué ejercicio pertenece la serie que sigue (ver `nextSet`). */
export function nextExercise(
  exercises: ScheduledExercise[],
  done: Record<string, { done: number }>,
  currentId: string,
): ScheduledExercise | null {
  const count = (e: ScheduledExercise) => done[e.id]?.done ?? 0;
  const pending = (e: ScheduledExercise) => count(e) < e.sets;
  const current = exercises.find((e) => e.id === currentId);
  const group = exercises.filter(
    (e) => e.id === currentId || (current?.supersetGroup != null && e.supersetGroup === current.supersetGroup),
  );
  const last = exercises.indexOf(group.at(-1)!);
  return (
    group.filter(pending).sort((a, b) => count(a) - count(b))[0] ??
    exercises.slice(last + 1).find(pending) ??
    exercises.find(pending) ??
    null
  );
}

export function startTimer(
  durationSec: number,
  scheduledExerciseId: string,
  next: NextSet | null,
  now: number,
  fromId = scheduledExerciseId,
): RestTimer {
  return { endsAt: now + durationSec * 1000, durationSec, scheduledExerciseId, fromId, next };
}

/** La hoja a la que lleva tocar el descanso: la de lo que sigue o, si ya no queda nada, la de donde empezó. */
export const sheetOf = (timer: RestTimer): string => timer.next?.id ?? timer.fromId;

/** Lo que se está viendo: la pestaña Hoy, la hoja de un ejercicio u otra cosa. */
export type Place = { at: 'today' | 'other' } | { at: 'sheet'; id: string };

/**
 * A qué hoja pasar solo cuando se acaba el descanso, o null si no hay que moverse. Solo desde Hoy o desde la hoja donde
 * empezó: si la persona se fue a otra cosa, no se le quita de enfrente.
 */
export function jumpAfterRest(timer: RestTimer, place: Place): string | null {
  const { next, fromId } = timer;
  if (!next) return null;
  if (place.at === 'sheet') return place.id === fromId && place.id !== next.id ? next.id : null;
  return place.at === 'today' ? next.id : null;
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

/** Descanso máximo que se puede escribir. */
export const MAX_REST_SEC = 30 * 60;

/**
 * Lee un descanso escrito a mano. Separador (: . ,) con dos cifras = minutos y segundos ("1:30", "1.30");
 * con una cifra = minutos con decimal ("1,5" = 1:30). Un número solo: hasta 20 son minutos ("2"), desde 21
 * son segundos ("90"). Así sirve el teclado numérico del celular, que no tiene ":".
 * Inválido → null. El resultado queda entre 15 s y 30 min.
 */
export function parseRestText(text: string): number | null {
  const t = text.trim();
  let sec: number;
  const clock = /^(\d{1,2})[:.,](\d{2})$/.exec(t);
  const decimal = /^(\d{1,2})[.,](\d)$/.exec(t);
  if (clock) {
    if (Number(clock[2]) > 59) return null;
    sec = Number(clock[1]) * 60 + Number(clock[2]);
  } else if (decimal) sec = (Number(decimal[1]) + Number(decimal[2]) / 10) * 60;
  else if (/^\d+$/.test(t)) {
    const n = Number(t);
    sec = n <= 20 ? n * 60 : n;
  } else return null;
  if (sec <= 0) return null;
  return Math.min(MAX_REST_SEC, clampRest(sec));
}
