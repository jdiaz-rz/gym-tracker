// Turno de rutinas: dos o más rutinas que se turnan solas por semanas (lunes a domingo).
// Funciones puras: qué rutina toca una semana sale del lunes de inicio, el orden y las semanas repetidas.
import { daysBetween } from './records';
import { addDays } from './week';

/** Una rutina del turno y cuántas semanas seguidas dura. */
export type RotationItem = { routineId: string; weeks: number };

export type Rotation = {
  /** Lunes en que empezó el turno con la primera rutina. */
  start: string;
  items: RotationItem[];
  /** Lunes de las semanas que repiten la rutina de la semana anterior en lugar de avanzar. */
  repeats: string[];
};

export const MAX_WEEKS = 12;

/** Empieza (o vuelve a empezar) el turno esta semana con la rutina activa primero. */
export function startRotation(items: RotationItem[], activeId: string, weekStart: string): Rotation {
  const i = Math.max(
    0,
    items.findIndex((it) => it.routineId === activeId),
  );
  return { start: weekStart, items: [...items.slice(i), ...items.slice(0, i)], repeats: [] };
}

/** Semanas que avanzó el turno hasta esa semana (las repetidas no cuentan). null si es antes del inicio. */
function stepsAt(r: Rotation, weekStart: string): number | null {
  const weeks = Math.floor(daysBetween(r.start, weekStart) / 7);
  if (weeks < 0) return null;
  return weeks - r.repeats.filter((w) => w > r.start && w <= weekStart).length;
}

/** Rutina que toca esa semana; null si es antes de que empezara el turno. */
export function routineForWeek(r: Rotation, weekStart: string): string | null {
  const steps = stepsAt(r, weekStart);
  if (steps === null || !r.items.length) return null;
  const cycle = r.items.reduce((n, it) => n + it.weeks, 0);
  let left = steps % cycle;
  for (const it of r.items) {
    if (left < it.weeks) return it.routineId;
    left -= it.weeks;
  }
  return r.items[0].routineId;
}

/** Próximo cambio de rutina después de esa semana: qué rutina y desde qué lunes. */
export function nextChange(r: Rotation, weekStart: string): { routineId: string; from: string } | null {
  const now = routineForWeek(r, weekStart);
  const limit = r.items.reduce((n, it) => n + it.weeks, 0) + r.repeats.length + 1;
  for (let i = 1; i <= limit; i++) {
    const ws = addDays(weekStart, 7 * i);
    const id = routineForWeek(r, ws);
    if (id !== null && id !== now) return { routineId: id, from: ws };
  }
  return null;
}

export function repeatsNextWeek(r: Rotation, weekStart: string): boolean {
  return r.repeats.includes(addDays(weekStart, 7));
}

/** Repite la rutina de esta semana la próxima (o lo deshace), sin mover el resto del turno. */
export function toggleRepeatNextWeek(r: Rotation, weekStart: string): Rotation {
  const next = addDays(weekStart, 7);
  return {
    ...r,
    repeats: r.repeats.includes(next) ? r.repeats.filter((w) => w !== next) : [...r.repeats, next].sort(),
  };
}

/**
 * Saca una rutina del turno (p. ej. al borrarla). El turno vuelve a empezar esta semana con la que toca
 * ahora; si queda una sola rutina, el turno se apaga (null).
 */
export function withoutRoutine(r: Rotation, routineId: string, weekStart: string): Rotation | null {
  const items = r.items.filter((it) => it.routineId !== routineId);
  if (items.length < 2) return null;
  const now = routineForWeek(r, weekStart);
  return startRotation(items, now && now !== routineId ? now : items[0].routineId, weekStart);
}

/** Lee el turno guardado; null si no hay o no se entiende. */
export function parseRotation(raw: string | null): Rotation | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as Partial<Rotation>;
    const items = (Array.isArray(r.items) ? r.items : []).filter(
      (it): it is RotationItem =>
        typeof it?.routineId === 'string' && Number.isInteger(it.weeks) && it.weeks >= 1 && it.weeks <= MAX_WEEKS,
    );
    if (typeof r.start !== 'string' || items.length < 2) return null;
    const repeats = (Array.isArray(r.repeats) ? r.repeats : []).filter((w): w is string => typeof w === 'string');
    return { start: r.start, items, repeats };
  } catch {
    return null;
  }
}
