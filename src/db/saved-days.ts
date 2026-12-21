// Días guardados: días sueltos, fuera de las rutinas, que se hacen una semana en lugar del que toca
// o se copian a una rutina. Viven en una rutina oculta (SAVED_ROUTINE_ID) sin días de la semana.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type RoutineDay, SAVED_ROUTINE_ID } from '@/domain/routine';
import { texts } from '@/i18n';
import { type PlannedDay, placeDay, unplaceDay } from '@/domain/week';

import { getRoutine } from './routine';
import { dayById } from './routine-edit';
import { deleteDays, insertDay } from './routines';
import { saveWeek } from './week';

async function ensureSavedRoutine(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(
    `INSERT OR IGNORE INTO routine (id, name, mode, is_custom, created_at) VALUES (?, 'Días guardados', 'semanal', 1, ?)`,
    SAVED_ROUTINE_ID,
    new Date().toISOString(),
  );
}

export async function listSavedDays(db: SQLiteDatabase): Promise<RoutineDay[]> {
  return (await getRoutine(db, SAVED_ROUTINE_ID))?.days ?? [];
}

async function insertSaved(db: SQLiteDatabase, day: Pick<RoutineDay, 'name' | 'exercises'>): Promise<string> {
  let id = '';
  await db.withTransactionAsync(async () => {
    await ensureSavedRoutine(db);
    const last = await db.getFirstAsync<{ n: number | null }>(
      `SELECT MAX(position) AS n FROM routine_day WHERE routine_id = ?`,
      SAVED_ROUTINE_ID,
    );
    id = await insertDay(db, SAVED_ROUTINE_ID, (last?.n ?? -1) + 1, { ...day, weekday: null });
  });
  return id;
}

/** Crea un día guardado vacío (para llenarlo en Editar día). */
export function newSavedDay(db: SQLiteDatabase): Promise<string> {
  return insertSaved(db, { name: texts().names.savedDay, exercises: [] });
}

/** "Guardar como día": copia un día de cualquier rutina a los días guardados. */
export async function saveAsDay(db: SQLiteDatabase, dayId: string): Promise<string> {
  const day = await dayById(db, dayId);
  if (!day) throw new Error(texts().errors.dayMissing);
  return insertSaved(db, day);
}

/** Borra un día guardado (también de la semana en curso si estaba puesto). El historial se conserva. */
export async function deleteSavedDay(db: SQLiteDatabase, dayId: string): Promise<void> {
  await db.withTransactionAsync(() => deleteDays(db, [dayId]));
}

/** Hace un día guardado en una fecha de esta semana, en lugar del día de rutina que tocaba ahí. */
export async function placeSavedDay(
  db: SQLiteDatabase,
  week: { weekStart: string; plan: PlannedDay[]; done: ReadonlySet<string> },
  dayId: string,
  date: string,
): Promise<void> {
  await saveWeek(db, week.weekStart, placeDay(week.plan, dayId, date, week.done));
}

/** Quita un día guardado de esta semana; el día de rutina de esa fecha vuelve. */
export async function removeSavedFromWeek(
  db: SQLiteDatabase,
  week: { weekStart: string; plan: PlannedDay[] },
  dayId: string,
): Promise<void> {
  await saveWeek(db, week.weekStart, unplaceDay(week.plan, dayId));
}
