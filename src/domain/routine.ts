// Rutina: qué toca cada día y cómo se presenta. Funciones puras, sin base de datos.

/** Día de la semana: 1 = lunes … 7 = domingo (la semana empieza el lunes). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

export const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

/**
 * Nombre de un día sin el número del principio ("Día 4 – Pecho/Espalda" → "Pecho/Espalda"): el número
 * quedaba mal al mover el día a otra fecha, y el día de la semana ya se ve en la pantalla.
 */
export function cleanDayName(name: string): string {
  const rest = name.replace(/^d[ií]a\s*\d+\s*[–—:-]\s*/i, '').trim();
  return rest || name;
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

export type ScheduledOption = { exerciseId: string; exerciseName: string };

export type ScheduledExercise = {
  id: string;
  options: ScheduledOption[];
  optionMode: OptionMode;
  sets: number;
  repsMin: number;
  repsMax: number;
  effort: Effort;
  restMinSec: number;
  restMaxSec: number;
  /** Descanso elegido por la persona para este ejercicio (segundos); null = el mínimo del rango. */
  restSec: number | null;
  /** Ejercicios consecutivos con el mismo número forman una biserie. */
  supersetGroup: number | null;
  note: string;
  /** Agregado solo hoy: no existe en la rutina y sus series no llevan ejercicio programado. */
  adhoc?: boolean;
};

export type RoutineDay = {
  id: string;
  name: string;
  weekday: Weekday | null;
  exercises: ScheduledExercise[];
};

export type Routine = { id: string; name: string; mode: RoutineMode; days: RoutineDay[] };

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

export function formatReps(min: number, max: number): string {
  return min === max ? `${min}` : `${min}–${max}`;
}

export function formatSetsReps(ex: Pick<ScheduledExercise, 'sets' | 'repsMin' | 'repsMax'>): string {
  return `${ex.sets} × ${formatReps(ex.repsMin, ex.repsMax)}`;
}

/** "2–3 min", "1–1,5 min", "90 s". */
export function formatRest(minSec: number, maxSec: number): string {
  const allMinutes = minSec % 30 === 0 && maxSec % 30 === 0 && minSec >= 60;
  if (!allMinutes) return minSec === maxSec ? `${minSec} s` : `${minSec}–${maxSec} s`;
  const m = (s: number) => String(s / 60).replace('.', ',');
  return minSec === maxSec ? `${m(minSec)} min` : `${m(minSec)}–${m(maxSec)} min`;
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

/** Descanso para mostrar: el elegido ("3 min", "90 s") o el rango de la rutina. */
export function formatRestOf(ex: Pick<ScheduledExercise, 'restSec' | 'restMinSec' | 'restMaxSec'>): string {
  return ex.restSec !== null ? formatRest(ex.restSec, ex.restSec) : formatRest(ex.restMinSec, ex.restMaxSec);
}

export function formatEffort(effort: Effort): string {
  if (effort.kind === 'fallo') return 'Al fallo';
  const range = formatReps(effort.min, effort.max);
  return `${range} en reserva`;
}
