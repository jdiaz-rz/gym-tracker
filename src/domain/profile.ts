// Perfil: peso corporal (con historial), objetivo y nivel. Funciones puras, sin base de datos.
import type { Equipment } from './catalog';
import { parseLoad } from './logging';
import { type WeightUnit, toKg } from './units';

export const GOALS = ['fuerza', 'musculo', 'forma'] as const;
export type Goal = (typeof GOALS)[number];

export const LEVELS = ['principiante', 'intermedio', 'avanzado'] as const;
export type Level = (typeof LEVELS)[number];

export type BodyWeight = { date: string; kg: number };

export type Profile = {
  goal: Goal | null;
  level: Level | null;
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
