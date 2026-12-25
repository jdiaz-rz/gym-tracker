// La bienvenida: solo sale en una instalación nueva, y al terminar deja lista la primera semana.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Start, firstWeek } from '@/domain/first-week';
import type { Routine } from '@/domain/routine';
import { NORMAL_REST_SEC } from '@/domain/rest';
import { weekStartOf } from '@/domain/week';

import { EXAMPLES } from './example-routines';
import { routineText } from './factory-names';
import { getActiveRoutine, getRoutine } from './routine';
import { ARNOLD_SPLIT, type SeedRoutine } from './routine-seed';
import {
  type RoutineSummary,
  createRoutine,
  deleteRoutine,
  listRoutines,
  sourceOfSeed,
  switchRoutine,
} from './routines';
import { getSetting, setSetting } from './settings';
import { saveWeek } from './week';

const DONE = 'welcome_done';

/** Lo elegido en el paso de la rutina: una de ejemplo o una que se acaba de armar. null = se saltó. */
export type RoutinePick = { example: string } | { mine: string } | null;

/** La rutina que se propone según cuántos días se entrena. */
export const BY_DAYS = {
  3: 'cuerpo-completo-3',
  4: 'torso-pierna-4',
  5: 'ppl-torso-pierna-5',
  6: 'ppl-6',
} as const;

/** ¿Es una instalación nueva? Quien ya tiene algo anotado, o hizo su propia rutina, no ve la bienvenida. */
export async function needsWelcome(db: SQLiteDatabase): Promise<boolean> {
  if (await getSetting(db, DONE)) return false;
  const row = await db.getFirstAsync<{ used: number }>(
    `SELECT EXISTS (SELECT 1 FROM session) OR EXISTS (SELECT 1 FROM outing) OR EXISTS (SELECT 1 FROM body_weight)
       OR EXISTS (SELECT 1 FROM goal) OR EXISTS (SELECT 1 FROM exercise WHERE is_custom = 1)
       OR EXISTS (SELECT 1 FROM routine WHERE is_custom = 1) AS used`,
  );
  return !row?.used;
}

export const markWelcomed = (db: SQLiteDatabase) => setSetting(db, DONE, new Date().toISOString());

/** Las rutinas armadas durante la bienvenida, la más nueva al final. */
export async function ownRoutines(db: SQLiteDatabase): Promise<RoutineSummary[]> {
  return (await listRoutines(db)).filter((r) => r.id !== ARNOLD_SPLIT.id);
}

/** Una rutina de ejemplo como si ya estuviera guardada, para mostrarla antes de copiarla. */
export function previewOf(seed: SeedRoutine): Routine {
  const { days } = sourceOfSeed(seed);
  return {
    id: seed.id,
    name: routineText(seed.name),
    mode: 'semanal',
    normalRestSec: NORMAL_REST_SEC,
    days: days.map((d, i) => ({ ...d, id: seed.days[i].id, name: routineText(d.name) })),
  };
}

const exampleOf = (id: string) => EXAMPLES.find((e) => e.id === id)!;

export async function pickedRoutine(db: SQLiteDatabase, pick: RoutinePick): Promise<Routine | null> {
  if (pick === null) return getActiveRoutine(db);
  return 'mine' in pick ? getRoutine(db, pick.mine) : previewOf(exampleOf(pick.example));
}

/** Termina la bienvenida: guarda y activa la rutina elegida y arma la primera semana. */
export async function finishWelcome(db: SQLiteDatabase, pick: RoutinePick, start: Start, today: string): Promise<void> {
  const week = { weekStart: weekStartOf(today), today };
  if (pick) {
    const seed = 'example' in pick ? exampleOf(pick.example) : null;
    const id = 'mine' in pick ? pick.mine : await createRoutine(db, routineText(seed!.name), sourceOfSeed(seed!));
    await switchRoutine(db, id, 'esta_semana', week);
    // La de fábrica solo estaba para no abrir la app vacía; sigue entre las de ejemplo.
    if (id !== ARNOLD_SPLIT.id && (await getRoutine(db, ARNOLD_SPLIT.id)))
      await deleteRoutine(db, ARNOLD_SPLIT.id, today);
  }
  const routine = await getActiveRoutine(db);
  // Las que se empezaron a armar desde cero y quedaron sin días no se dejan en Mis rutinas.
  for (const r of await ownRoutines(db)) if (!r.active && !r.days.length) await deleteRoutine(db, r.id, today);
  if (routine) await saveWeek(db, week.weekStart, firstWeek(routine, start, today));
  await markWelcomed(db);
}
