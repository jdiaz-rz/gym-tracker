// De una rutina escrita (la que devuelve una IA) a una rutina de "Mis rutinas".
import type { SQLiteDatabase } from 'expo-sqlite';

import { NORMAL_REST_SEC } from '@/domain/rest';
import { type ScheduledExercise, optionOf } from '@/domain/routine';
import { type TextRoutine, amountOf, findExercise } from '@/domain/routine-text';
import type { Picked } from '@/domain/today';

import { listExercises } from './catalog';
import { type RoutineSource, createRoutine } from './routines';

/** Ejercicio del catálogo elegido para una línea del texto (por su número de línea). */
export type Chosen = Record<number, Picked>;

/** Reconoce cada ejercicio del texto en el catálogo (también los propios y los nombres en inglés). */
export async function matchExercises(db: SQLiteDatabase, parsed: TextRoutine): Promise<Chosen> {
  const catalog = await listExercises(db);
  const chosen: Chosen = {};
  for (const e of parsed.days.flatMap((d) => d.exercises)) {
    const found = findExercise(e.name, catalog);
    if (found) chosen[e.line] = { id: found.id, name: found.name, timed: found.timed };
  }
  return chosen;
}

/** La rutina lista para crear. Los ejercicios sin elegir del catálogo se dejan fuera. */
export function sourceOfText(parsed: TextRoutine, chosen: Chosen, fallbackName: string): RoutineSource {
  return {
    name: parsed.name ?? fallbackName,
    days: parsed.days.map((d) => {
      let group = 0;
      const exercises: ScheduledExercise[] = [];
      for (const e of d.exercises) {
        const ex = chosen[e.line];
        if (!ex) continue;
        const prev = exercises.at(-1);
        let supersetGroup: number | null = null;
        if (e.withPrevious && prev) {
          if (prev.supersetGroup === null) prev.supersetGroup = ++group;
          supersetGroup = prev.supersetGroup;
        }
        const { repsMin, repsMax } = amountOf(e, ex.timed);
        exercises.push({
          id: String(exercises.length),
          options: [optionOf(ex.id, ex.name, ex.timed)],
          optionMode: 'elegir',
          sets: e.sets,
          repsMin,
          repsMax,
          effort: e.effort,
          normalRestSec: NORMAL_REST_SEC,
          restSec: e.restSec,
          supersetGroup,
          note: e.note,
        });
      }
      return { name: d.name, weekday: d.weekday, exercises };
    }),
  };
}

/** Crea la rutina (sin activarla) y devuelve su id. */
export function createFromText(
  db: SQLiteDatabase,
  parsed: TextRoutine,
  chosen: Chosen,
  fallbackName: string,
): Promise<string> {
  const source = sourceOfText(parsed, chosen, fallbackName);
  return createRoutine(db, source.name, source);
}
