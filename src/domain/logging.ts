// Registro de series: fechas de sesión, lectura de lo que se escribe y resumen de "la vez anterior".
import type { Drop } from './drops';
import type { Dict } from '@/i18n/es';

import { now } from './clock';
import { formatClock } from './rest';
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
  /** Si fue descendente: con qué siguió, sin descansar. */
  drops?: Drop[];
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

/** Número para mostrar en un campo: 1 decimal como máximo, con el decimal del idioma (62.5 → "62,5"). */
export function loadText(kg: number, unit: WeightUnit, t: Dict): string {
  const v = Math.round(fromKg(kg, unit) * 10) / 10;
  return String(v).replace('.', t.common.decimal);
}

/** «60 kg × 6», o solo «6 reps» si no hay carga; por tiempo, «20 kg × 0:40» o «1:15». `load` como está escrita. */
export const setText = (load: string, unit: WeightUnit, reps: string, t: Dict, timed = false): string =>
  /[1-9]/.test(load) ? `${load} ${unit} × ${reps}` : timed ? reps : t.common.reps(reps);

/**
 * Resumen de una lista de series: agrupa las consecutivas con la misma carga.
 * 60, 60, 62.5 kg × 6, 6, 5 → "60 kg × 6, 6" y "62,5 kg × 5", cada carga en su renglón. Sin carga, solo las repeticiones.
 * `timed`: las repeticiones son segundos.
 */
export function summarizeSets(
  sets: Pick<LoggedSet, 'weightKg' | 'reps'>[],
  unit: WeightUnit,
  t: Dict,
  timed = false,
): string {
  const show = (reps: number[]) => reps.map((n) => (timed ? formatClock(n) : n)).join(', ');
  if (sets.length && sets.every((s) => s.weightKg === 0))
    return setText('0', unit, show(sets.map((s) => s.reps)), t, timed);
  const groups: { load: string; reps: number[] }[] = [];
  for (const s of sets) {
    const load = loadText(s.weightKg, unit, t);
    const last = groups.at(-1);
    if (last && last.load === load) last.reps.push(s.reps);
    else groups.push({ load, reps: [s.reps] });
  }
  return groups.map((g) => setText(g.load, unit, show(g.reps), t, timed)).join('\n');
}

/**
 * Carga a proponer para la serie n (desde 0) de hoy: si ya hay series hoy con esa variante, la de la última;
 * si no, la misma serie de la vez anterior (o su última serie).
 */
export function proposedLoadKg(
  previous: Pick<LoggedSet, 'weightKg'>[],
  today: Pick<LoggedSet, 'weightKg' | 'variantId'>[],
  n: number,
  variantId: string,
): number | null {
  const own = today.filter((s) => s.variantId === variantId);
  return (own.at(-1) ?? previous[n] ?? previous.at(-1))?.weightKg ?? null;
}

/**
 * Repeticiones con que aparece la serie n (desde 0) de hoy: las de la última que ya se hizo hoy con esa variante, igual
 * que la carga. Las de la vez anterior solo valen para la primera: eran con otra carga y otro cansancio.
 */
export function proposedReps(
  previous: Pick<LoggedSet, 'reps'>[],
  today: Pick<LoggedSet, 'reps' | 'variantId'>[],
  n: number,
  variantId: string,
): number | null {
  const own = today.filter((s) => s.variantId === variantId);
  return (own.at(-1) ?? previous[n] ?? previous.at(-1) ?? today.at(-1))?.reps ?? null;
}

const HALF_YEAR_MS = 182 * 86400000;

/** El año, solo si es otro y la fecha queda a más de medio año: antes de eso se entiende sin él. */
function yearIfFar(day: Date): 'numeric' | undefined {
  const today = now();
  const far = Math.abs(today.getTime() - day.getTime()) > HALF_YEAR_MS;
  return far && day.getFullYear() !== today.getFullYear() ? 'numeric' : undefined;
}

/** El iPhone escribe el mes corto con punto («16 de nov.») y al final de una frase quedaban dos. */
export const withoutDot = (date: string): string => date.replace(/\.(?=[\s,]|$)/g, '');

/** "lun 14 dic" ("Mon, Dec 14") a partir de AAAA-MM-DD, con el año si hace falta. */
export function shortDate(date: string, t: Dict): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  return withoutDot(
    day.toLocaleDateString(t.common.locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: yearIfFar(day),
    }),
  );
}

/** "30 de junio", y con el año si no es el de hoy. */
export function fullDayMonth(date: string, today: string, t: Dict): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(t.common.locale, {
    day: 'numeric',
    month: 'long',
    year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });
}

/** "21 de diciembre" ("December 21") a partir de AAAA-MM-DD, con el año si hace falta. */
export function dayOfMonth(date: string, t: Dict): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  return day.toLocaleDateString(t.common.locale, { day: 'numeric', month: 'long', year: yearIfFar(day) });
}

/** "21 de dic" ("Dec 21") a partir de AAAA-MM-DD, con el año si hace falta. */
export function dayMonth(date: string, t: Dict): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  return withoutDot(day.toLocaleDateString(t.common.locale, { day: 'numeric', month: 'short', year: yearIfFar(day) }));
}

/** "domingo, 20 de diciembre" ("Sunday, December 20") a partir de AAAA-MM-DD, con el año si hace falta. */
export function longDate(date: string, t: Dict): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  return day.toLocaleDateString(t.common.locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: yearIfFar(day),
  });
}

/** Con mayúscula inicial: «miércoles» → «Miércoles». */
export const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Flechas ▲▼: suma `delta` al número escrito; si el campo está vacío, parte del que se ve en gris
 * (`fallback`) o de 0. Nunca baja de `min`. Devuelve el texto con coma decimal.
 */
export function stepText(
  text: string,
  fallback: number | null,
  delta: number,
  min: number,
  t: Dict,
  /** Los botones paran aquí; si ya se escribió más, se respeta. */
  max: number | null = null,
): string {
  const base = parseLoad(text) ?? fallback ?? 0;
  const top = max !== null && base <= max ? max : Infinity;
  const next = Math.min(top, Math.max(min, Math.round((base + delta) * 100) / 100));
  return String(next).replace('.', t.common.decimal);
}
