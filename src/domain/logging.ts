// Registro de series: fechas de sesión, lectura de lo que se escribe y resumen de "la vez anterior".
import { type WeightUnit, fromKg } from './units';

export type LoggedSet = {
  id: string;
  /** Fecha de la sesión, AAAA-MM-DD en hora local. */
  date: string;
  scheduledExerciseId: string | null;
  exerciseId: string;
  variantId: string;
  weightKg: number;
  reps: number;
  rir: number | null;
};

/** Fecha local AAAA-MM-DD (la sesión es "de hoy" según el reloj del teléfono, no UTC). */
export function localDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Lee una carga escrita por la persona: acepta coma o punto decimal. Vacío o inválido → null. */
export function parseLoad(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/** Lee un entero ≥ min (repeticiones ≥ 1, repeticiones en reserva ≥ 0). */
export function parseCount(text: string, min: number): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= min ? n : null;
}

/** Número para mostrar en un campo: 1 decimal como máximo y coma decimal (62.5 → "62,5"). */
export function loadText(kg: number, unit: WeightUnit): string {
  const v = Math.round(fromKg(kg, unit) * 10) / 10;
  return String(v).replace('.', ',');
}

/**
 * Resumen de una lista de series: agrupa las consecutivas con la misma carga.
 * 60, 60, 62.5 kg × 6, 6, 5 → "60 kg × 6, 6 · 62,5 kg × 5".
 */
export function summarizeSets(sets: Pick<LoggedSet, 'weightKg' | 'reps'>[], unit: WeightUnit): string {
  const groups: { load: string; reps: number[] }[] = [];
  for (const s of sets) {
    const load = loadText(s.weightKg, unit);
    const last = groups.at(-1);
    if (last && last.load === load) last.reps.push(s.reps);
    else groups.push({ load, reps: [s.reps] });
  }
  return groups.map((g) => `${g.load} ${unit} × ${g.reps.join(', ')}`).join(' · ');
}

/**
 * Carga a proponer para la serie n (desde 0) de hoy: si ya hay series hoy, la de la última;
 * si no, la misma serie de la vez anterior (o su última serie).
 */
export function proposedLoadKg(
  previous: Pick<LoggedSet, 'weightKg'>[],
  today: Pick<LoggedSet, 'weightKg'>[],
  n: number,
): number | null {
  return (today.at(-1) ?? previous[n] ?? previous.at(-1))?.weightKg ?? null;
}

/** "lun 14 dic" a partir de AAAA-MM-DD. */
export function shortDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * Flechas ▲▼: suma `delta` al número escrito; si el campo está vacío, parte del que se ve en gris
 * (`fallback`) o de 0. Nunca baja de `min`. Devuelve el texto con coma decimal.
 */
export function stepText(text: string, fallback: number | null, delta: number, min: number): string {
  const base = parseLoad(text) ?? fallback ?? 0;
  const next = Math.max(min, Math.round((base + delta) * 100) / 100);
  return String(next).replace('.', ',');
}

/** Repeticiones desde donde arrancan las flechas la primera vez que se hace un ejercicio. */
export const FIRST_REPS_HINT = 10;
