// Rutina: qué toca cada día y cómo se presenta. Funciones puras, sin base de datos.
import type { Dict } from '@/i18n/es';

import { TIME_STEP, formatTimeRange } from './timed';

/** Día de la semana: 1 = lunes … 7 = domingo (la semana empieza el lunes). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

/**
 * Nombre de un día sin el número del principio ("Día 4 – Pecho/Espalda" → "Pecho/Espalda"): el número
 * quedaba mal al mover el día a otra fecha, y el día de la semana ya se ve en la pantalla.
 */
export function cleanDayName(name: string): string {
  const rest = name.replace(/^d[ií]a\s*\d+\s*[–—:-]\s*/i, '').trim();
  return rest || name;
}

/** Nombre de una rutina de ejemplo sin sus días («Torso/Pierna – 4 días» → «Torso/Pierna»), cuando ya van al lado. */
export function withoutDays(name: string): string {
  return name.replace(/\s*[–-]\s*\d+\s+\p{L}+$/u, '');
}

/** Rutina oculta que guarda los días guardados (días sueltos, sin día de la semana). */
export const SAVED_ROUTINE_ID = 'dias-guardados';

export function isSavedDay(dayId: string): boolean {
  return dayId.startsWith(`${SAVED_ROUTINE_ID}.`);
}

export type RoutineMode = 'semanal' | 'ciclo';

/** Cómo se resuelven varias opciones: se elige una en la sesión, o se turnan sesión a sesión. */
export type OptionMode = 'elegir' | 'alternar';

export type Effort = { kind: 'fallo' } | { kind: 'reserva'; min: number; max: number };

export type ScheduledOption = {
  exerciseId: string;
  exerciseName: string;
  /** Se mide por tiempo: el rango va en segundos. */
  timed?: boolean;
};

export const optionOf = (exerciseId: string, exerciseName: string, timed?: boolean): ScheduledOption => ({
  exerciseId,
  exerciseName,
  ...(timed ? { timed } : null),
});

/** ¿El rango de ese ejercicio son segundos? En un mismo puesto no se juntan los dos tipos. */
export const isTimed = (ex: { options?: ScheduledOption[] }): boolean => ex.options?.[0]?.timed === true;

export type ScheduledExercise = {
  id: string;
  options: ScheduledOption[];
  optionMode: OptionMode;
  sets: number;
  repsMin: number;
  repsMax: number;
  effort: Effort;
  /** Descanso normal de la persona (Ajustes > Descanso), en segundos: el que vale si el ejercicio no tiene uno propio. */
  normalRestSec: number;
  /** Descanso propio de este ejercicio (segundos); null = el normal. */
  restSec: number | null;
  /** Ejercicios consecutivos con el mismo número forman una biserie. */
  supersetGroup: number | null;
  note: string;
  /** La última serie es descendente: al terminarla se ofrece bajar el peso y seguir. */
  dropLast?: boolean;
  /** Se dejó para después cuando llevaba estas series: mientras no haga otra, no cuenta como empezado. */
  later?: number;
  /** Agregado solo hoy: no existe en la rutina y sus series no llevan ejercicio programado. */
  adhoc?: boolean;
};

export type RoutineDay = {
  id: string;
  name: string;
  weekday: Weekday | null;
  exercises: ScheduledExercise[];
  /** Modo ciclo: días de descanso que van después de este día. */
  restAfter?: number;
};

export type Routine = { id: string; name: string; mode: RoutineMode; normalRestSec: number; days: RoutineDay[] };

/** Bloque que se muestra junto: un ejercicio suelto o los dos de una biserie. */
export type Block = { kind: 'simple' | 'biserie'; items: ScheduledExercise[] };

export function weekdayOf(date: Date): Weekday {
  const js = date.getDay(); // 0 = domingo
  return (js === 0 ? 7 : js) as Weekday;
}

/** Día de rutina asignado a esa fecha, o null si es día de descanso. */
export function dayForDate(routine: Routine, date: Date): RoutineDay | null {
  const wd = weekdayOf(date);
  return routine.days.find((d) => d.weekday === wd) ?? null;
}

/** Próximo día con entrenamiento después de la fecha dada (sin contarla), con cuántos días faltan. */
export function nextTrainingDay(routine: Routine, date: Date): { day: RoutineDay; inDays: number } | null {
  const wd = weekdayOf(date);
  for (let i = 1; i <= 7; i++) {
    const target = (((wd - 1 + i) % 7) + 1) as Weekday;
    const day = routine.days.find((d) => d.weekday === target);
    if (day) return { day, inDays: i };
  }
  return null;
}

/** Agrupa los ejercicios consecutivos de una misma biserie en un solo bloque. */
export function toBlocks(exercises: ScheduledExercise[]): Block[] {
  const blocks: Block[] = [];
  for (const ex of exercises) {
    const prev = blocks.at(-1);
    if (ex.supersetGroup !== null && prev && prev.items[0].supersetGroup === ex.supersetGroup) {
      prev.kind = 'biserie';
      prev.items.push(ex);
    } else {
      blocks.push({ kind: 'simple', items: [ex] });
    }
  }
  return blocks;
}

/**
 * Opción que se propone para la sesión. En alternancia, la siguiente a la última hecha;
 * sin historial, la primera. En opciones a elegir, la última hecha o la primera.
 */
export function proposedOption(ex: ScheduledExercise, lastDoneExerciseId?: string): ScheduledOption {
  const i = ex.options.findIndex((o) => o.exerciseId === lastDoneExerciseId);
  if (i === -1) return ex.options[0];
  return ex.optionMode === 'alternar' ? ex.options[(i + 1) % ex.options.length] : ex.options[i];
}

export function formatReps(min: number, max: number, timed = false): string {
  if (timed) return formatTimeRange(min, max);
  return min === max ? `${min}` : `${min}–${max}`;
}

export type RepRange = Pick<ScheduledExercise, 'repsMin' | 'repsMax'>;

/** Espacio mínimo que queda entre los dos lados al mover el izquierdo; en un tiempo, dos toques. */
const REPS_GAP = 2;
const TIME_GAP = 2 * TIME_STEP;

/** Cambia el lado izquierdo del rango: el derecho queda 2 más arriba, o con el espacio que ya tenía si era mayor. */
export function withRepsMin(r: RepRange, min: number, timed = false): RepRange {
  if (min < 1 || min === r.repsMin) return { repsMin: r.repsMin, repsMax: r.repsMax };
  return { repsMin: min, repsMax: min + Math.max(timed ? TIME_GAP : REPS_GAP, r.repsMax - r.repsMin) };
}

/** Cambia solo el lado derecho. Puede igualar al izquierdo (repeticiones fijas), pero no bajar de él. */
export function withRepsMax(r: RepRange, max: number): RepRange {
  return { repsMin: r.repsMin, repsMax: Math.max(r.repsMin, max) };
}

export function formatSetsReps(
  ex: Pick<ScheduledExercise, 'sets' | 'repsMin' | 'repsMax'> & { options?: ScheduledOption[] },
): string {
  return `${ex.sets} × ${formatReps(ex.repsMin, ex.repsMax, isTimed(ex))}`;
}

/** «al fallo», «1–2 en reserva»; null en los que van por tiempo, donde no hay repeticiones que dejar en reserva. */
export function effortLine(
  ex: Pick<ScheduledExercise, 'effort'> & { options?: ScheduledOption[] },
  t: Dict,
): string | null {
  if (isTimed(ex)) return null;
  const text = formatEffort(ex.effort, t);
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** ¿Toca terminar bajando el peso? Por tiempo no hay descendentes. */
export const endsDropping = (ex: Pick<ScheduledExercise, 'dropLast' | 'options'>): boolean =>
  ex.dropLast === true && !isTimed(ex);

/** Lo que cambió hoy en el rango, para el aviso. */
export const rangeToday = (name: string, r: RepRange, timed: boolean, t: Dict): string =>
  (timed ? t.today.change.timeToday : t.today.change.repsToday)(name, formatReps(r.repsMin, r.repsMax, timed));

/** "2 min", "1,5 min", "75 s". */
export function formatRest(sec: number, t: Dict): string {
  if (sec < 60 || sec % 30 !== 0) return `${sec} s`;
  return `${String(sec / 60).replace('.', t.common.decimal)} min`;
}

/** Esfuerzos que se pueden elegir para un ejercicio. */
export const EFFORT_CHOICES: Effort[] = [
  { kind: 'fallo' },
  { kind: 'reserva', min: 0, max: 1 },
  { kind: 'reserva', min: 1, max: 2 },
  { kind: 'reserva', min: 2, max: 3 },
];

export function sameEffort(a: Effort, b: Effort): boolean {
  if (a.kind === 'fallo' || b.kind === 'fallo') return a.kind === b.kind;
  return a.min === b.min && a.max === b.max;
}

/** Descanso para mostrar: el propio del ejercicio o el normal. */
export function formatRestOf(ex: Pick<ScheduledExercise, 'restSec' | 'normalRestSec'>, t: Dict): string {
  return formatRest(ex.restSec ?? ex.normalRestSec, t);
}

export function formatEffort(effort: Effort, t: Dict): string {
  if (effort.kind === 'fallo') return t.common.failure;
  return t.common.inReserve(formatReps(effort.min, effort.max));
}
