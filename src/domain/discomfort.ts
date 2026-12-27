// Molestias e indicaciones de un profesional: a qué ejercicios afectan y qué sugerir. Funciones puras.
// La app solo sugiere precauciones generales; no diagnostica ni propone tratamientos.
//
// Los límites salen del modelo de seguimiento del dolor usado en rehabilitación (se acepta hasta 5/10 durante
// el ejercicio si al día siguiente vuelve a lo de antes; Silbernagel y Thomeé) y aquí se es más prudente.
// Las 2 semanas son las del NHS para consultar si un esguince o distensión no mejora.
import type { Muscle } from './anatomy';
import { type BodyPart, type LoadedExercise, type Side, partsOf } from './body-parts';
import { type Suggestion, workingSets } from './progression';
import { daysBetween } from './records';
import { type WeightUnit, toKg } from './units';

export type Discomfort = {
  id: string;
  part: BodyPart;
  side: Side | null;
  /** Qué tan fuerte es, de 1 a 10. */
  level: number;
  /** Desde cuándo (AAAA-MM-DD). */
  since: string;
  note: string;
  /** Último día en que se dijo cómo sigue. */
  checked: string;
  /** Cuándo pasó, o null si sigue. */
  ended: string | null;
};

/** Corrección de la persona: este ejercicio sí (true) o no (false) le molesta. */
export type Override = { discomfortId: string; exerciseId: string; bothers: boolean };

/** Lo que dijo un profesional. `until` null = hasta que se quite. */
export type Indication = { id: string; until: string | null } & (
  | { kind: 'no_musculo'; muscle: Muscle }
  | { kind: 'no_ejercicio'; exerciseId: string; exerciseName: string }
  | { kind: 'tope'; exerciseId: string; exerciseName: string; maxKg: number; unit: WeightUnit }
  | { kind: 'nota'; text: string }
);

export type Advice = 'mantener' | 'bajar' | 'evitar';

export function adviceFor(level: number): Advice {
  return level <= 3 ? 'mantener' : level <= 6 ? 'bajar' : 'evitar';
}

export const CHECK_EVERY_DAYS = 7;
export const SEE_PRO_DAYS = 14;

/** ¿Toca preguntar cómo sigue? */
export function needsCheck(d: Discomfort, today: string): boolean {
  return d.ended === null && daysBetween(d.checked, today) >= CHECK_EVERY_DAYS;
}

/** ¿Recomendar ir a un profesional? Por fuerte o porque ya lleva mucho. */
export function seeProfessional(d: Discomfort, today: string): 'fuerte' | 'larga' | null {
  if (adviceFor(d.level) === 'evitar') return 'fuerte';
  return daysBetween(d.since, today) >= SEE_PRO_DAYS ? 'larga' : null;
}

export function indicationActive(i: Indication, today: string): boolean {
  return i.until === null || today <= i.until;
}

/** Lo que hay que tener en cuenta en un ejercicio. */
export type ExerciseFlag = {
  discomforts: Discomfort[];
  /** La molestia más fuerte de las que carga, o null. */
  level: number | null;
  /** Un profesional dijo no hacerlo (o no entrenar su músculo principal). */
  stop: Indication | null;
  /** También trabaja, sin ser el principal, un músculo que un profesional dijo no entrenar. */
  partial: Extract<Indication, { kind: 'no_musculo' }> | null;
  cap: Extract<Indication, { kind: 'tope' }> | null;
};

export type BodyState = { discomforts: Discomfort[]; overrides: Override[]; indications: Indication[] };

export function affects(d: Discomfort, ex: LoadedExercise, overrides: Override[]): boolean {
  const own = overrides.find((o) => o.discomfortId === d.id && o.exerciseId === ex.id);
  return own ? own.bothers : partsOf(ex).includes(d.part);
}

/** Qué avisar en un ejercicio, o null si nada le afecta. */
export function flagFor(ex: LoadedExercise, state: BodyState, today: string): ExerciseFlag | null {
  const discomforts = state.discomforts
    .filter((d) => d.ended === null && affects(d, ex, state.overrides))
    .sort((a, b) => b.level - a.level);
  let stop: ExerciseFlag['stop'] = null;
  let partial: ExerciseFlag['partial'] = null;
  let cap: ExerciseFlag['cap'] = null;
  for (const i of state.indications) {
    if (!indicationActive(i, today)) continue;
    if (i.kind === 'no_ejercicio' && i.exerciseId === ex.id) stop = i;
    else if (i.kind === 'no_musculo' && i.muscle === ex.primaryMuscle) stop ??= i;
    else if (i.kind === 'no_musculo' && ex.secondaryMuscles.includes(i.muscle)) partial = i;
    // Si hay dos topes, manda el más bajo.
    else if (i.kind === 'tope' && i.exerciseId === ex.id && (cap === null || i.maxKg < cap.maxKg)) cap = i;
  }
  if (!discomforts.length && !stop && !partial && !cap) return null;
  return { discomforts, level: discomforts[0]?.level ?? null, stop, partial, cap };
}

/** Un 10 % menos, redondeado hacia abajo al aumento de la máquina; null si no hay un peso menor útil. */
export function lighterLoad(weightKg: number, increment: number, unit: WeightUnit): number | null {
  const step = toKg(increment, unit);
  // El 1e-9 evita que 17,99999… (error de decimales) baje un paso de más.
  const kg = step > 0 ? Math.floor((weightKg * 0.9) / step + 1e-9) * step : weightKg * 0.9;
  return kg > 0 && kg < weightKg ? kg : null;
}

/**
 * Ajusta la sugerencia de peso a la molestia y al tope del profesional (que manda sobre todo).
 * - 1 a 3: no subir. - 4 o más: un 10 % menos que la última vez (o lo que ya se sugería, si es menor).
 * En una máquina asistida más peso es más ayuda: con 4 o más se le pone un aumento más.
 */
export function adjustSuggestion(
  suggestion: Suggestion | null,
  input: {
    previous: { weightKg: number; reps: number }[];
    level: number | null;
    capKg: number | null;
    increment: number;
    unit: WeightUnit;
    assisted: boolean;
  },
): Suggestion | null {
  const work = workingSets(input.previous, input.assisted);
  if (!suggestion || !work) return suggestion;
  let s = suggestion;
  if (input.level !== null) {
    const hold: Suggestion = { kind: 'mantener', weightKg: work.weightKg, why: 'molestia' };
    if (adviceFor(input.level) === 'mantener') {
      if (s.kind === 'subir' || s.kind === 'mas_tiempo') s = hold;
    } else if (input.assisted) {
      s = { kind: 'molestia', weightKg: Math.max(work.weightKg + toKg(input.increment, input.unit), s.weightKg) };
    } else {
      const lighter = lighterLoad(work.weightKg, input.increment, input.unit);
      if (lighter !== null) s = { kind: 'molestia', weightKg: Math.min(lighter, s.weightKg) };
      else if (s.weightKg >= work.weightKg) s = hold;
    }
  }
  if (!input.assisted && input.capKg !== null && s.weightKg > input.capKg) {
    return { kind: 'tope', weightKg: input.capKg };
  }
  return s;
}

/** Ejercicios del mismo músculo principal sin ningún aviso, para cambiarlo por hoy. */
export function alternatives<T extends LoadedExercise>(
  ex: LoadedExercise,
  all: T[],
  state: BodyState,
  today: string,
): T[] {
  return all.filter((o) => o.id !== ex.id && o.primaryMuscle === ex.primaryMuscle && !flagFor(o, state, today));
}
