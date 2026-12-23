// Perfil: peso corporal (con historial), objetivo y nivel. Funciones puras, sin base de datos.
import type { Equipment } from './catalog';
import { parseLoad } from './logging';
import { type WeightUnit, toKg } from './units';

export const GOALS = ['fuerza', 'musculo', 'forma'] as const;
export type Goal = (typeof GOALS)[number];

export const LEVELS = ['principiante', 'intermedio', 'avanzado'] as const;
export type Level = (typeof LEVELS)[number];

/** Con quién se comparan los rangos de fuerza. */
export const SEXES = ['hombre', 'mujer'] as const;
export type Sex = (typeof SEXES)[number];

export type BodyWeight = { date: string; kg: number };

export type Profile = {
  goal: Goal | null;
  level: Level | null;
  sex: Sex | null;
  /** AAAA-MM-DD. */
  birthDate: string | null;
  /** Unidad del peso corporal (las máquinas tienen la suya). */
  unit: WeightUnit;
  /** Último peso anotado. */
  weight: BodyWeight | null;
};

/** Límites para atajar un número mal escrito (en kg). */
export const BODY_MIN_KG = 20;
export const BODY_MAX_KG = 400;

/** Peso corporal escrito por la persona, en kg; null si no se entiende o no puede ser. */
export function parseBodyWeight(text: string, unit: WeightUnit): number | null {
  const value = parseLoad(text);
  if (value === null) return null;
  const kg = toKg(value, unit);
  return kg >= BODY_MIN_KG && kg <= BODY_MAX_KG ? kg : null;
}

export function parseGoal(value: string | null): Goal | null {
  return GOALS.find((g) => g === value) ?? null;
}

export function parseLevel(value: string | null): Level | null {
  return LEVELS.find((l) => l === value) ?? null;
}

export function parseSex(value: string | null): Sex | null {
  return SEXES.find((s) => s === value) ?? null;
}

/** No se guardan datos de menores de edad. */
export const MIN_AGE = 18;
const MAX_AGE = 100;

/** Una fecha como la escribe la persona, en tres casillas. */
export type DateText = { day: string; month: string; year: string };

export const NO_DATE: DateText = { day: '', month: '', year: '' };

/** Años cumplidos en una fecha. */
export function ageOn(birthDate: string, date: string): number {
  const years = Number(date.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return date.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

/** Fecha de nacimiento escrita (AAAA-MM-DD), o por qué no sirve: no existe esa fecha o aún no es mayor de edad. */
export function parseBirthDate(text: DateText, today: string): { date: string } | { problem: 'invalid' | 'minor' } {
  const [d, m, y] = [text.day, text.month, text.year].map((x) => x.trim());
  if (!/^\d{1,2}$/.test(d) || !/^\d{1,2}$/.test(m) || !/^\d{4}$/.test(y)) return { problem: 'invalid' };
  const at = new Date(Number(y), Number(m) - 1, Number(d));
  // Un 31 de febrero se corre a marzo: esa fecha no existe.
  if (at.getMonth() !== Number(m) - 1 || at.getDate() !== Number(d)) return { problem: 'invalid' };
  const date = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const age = ageOn(date, today);
  if (date > today || age > MAX_AGE) return { problem: 'invalid' };
  return age >= MIN_AGE ? { date } : { problem: 'minor' };
}

/** La fecha guardada, en sus tres casillas. */
export function dateText(date: string | null): DateText {
  if (!date) return NO_DATE;
  const [year, month, day] = date.split('-');
  return { day: String(Number(day)), month: String(Number(month)), year };
}

/**
 * Ejercicios de fábrica en los que se mueve el cuerpo entero. En los demás con "peso corporal" (flexiones,
 * crunch, elevación de piernas…) solo se mueve una parte, así que sumar todo el peso sería falso.
 */
const WHOLE_BODY = ['dominadas', 'fondos'];

/** ¿En ese ejercicio, con el propio peso, se mueve el cuerpo entero? */
export function movesWholeBody(exerciseId: string, equipment: Equipment): boolean {
  return equipment === 'peso_corporal' && WHOLE_BODY.includes(exerciseId);
}

/** Peso corporal de una fecha: el último anotado hasta ese día o, si aún no había, el primero. `weights` va por fecha. */
export function bodyOn(weights: BodyWeight[], date: string): number | null {
  return (weights.findLast((w) => w.date <= date) ?? weights[0])?.kg ?? null;
}

/** Lo que se movió en total (cuerpo + lastre), en kg, o null si en ese ejercicio no se puede saber. */
export function totalMovedKg(
  exerciseId: string,
  equipment: Equipment,
  addedKg: number,
  bodyKg: number | null,
): number | null {
  if (bodyKg === null || !movesWholeBody(exerciseId, equipment)) return null;
  return bodyKg + addedKg;
}
