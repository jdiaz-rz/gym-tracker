// Borrar un ejercicio propio. Con series anotadas se archiva (sale de la lista y del buscador, pero sus
// series, récords y metas siguen en el historial); sin series se borra del todo. En ambos casos sale de los
// días de rutina y de los días guardados, y de las listas de hoy en adelante.
import type { SQLiteDatabase } from 'expo-sqlite';

import { removeScheduled } from './routine';

export type ExerciseUsage = { sets: number; days: number };

/** Cuántas series tiene y en cuántos días de rutina (o días guardados) está. */
export async function exerciseUsage(db: SQLiteDatabase, id: string): Promise<ExerciseUsage> {
  const sets = await db.getFirstAsync<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM exercise_set WHERE exercise_id = ?)
          + (SELECT COUNT(*) FROM warmup_set WHERE exercise_id = ?) AS n`,
    id,
    id,
  );
  const days = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(DISTINCT se.routine_day_id) AS n
     FROM scheduled_option o JOIN scheduled_exercise se ON se.id = o.scheduled_exercise_id
     WHERE o.exercise_id = ?`,
    id,
  );
  return { sets: sets?.n ?? 0, days: days?.n ?? 0 };
}

/** Devuelve 'archivado' o 'borrado'. Los ejercicios que trae la app no se pueden borrar. */
export async function deleteCustomExercise(
  db: SQLiteDatabase,
  id: string,
  today: string,
): Promise<'archivado' | 'borrado'> {
  const row = await db.getFirstAsync<{ is_custom: number }>(`SELECT is_custom FROM exercise WHERE id = ?`, id);
  if (row?.is_custom !== 1) throw new Error('only custom exercises can be deleted');
  const { sets } = await exerciseUsage(db, id);
  await db.withTransactionAsync(async () => {
    // Puestos de rutina: si era la única opción, el puesto se quita; si no, solo esa opción.
    const slots = await db.getAllAsync<{ id: string; options: number }>(
      `SELECT o.scheduled_exercise_id AS id,
              (SELECT COUNT(*) FROM scheduled_option x WHERE x.scheduled_exercise_id = o.scheduled_exercise_id) AS options
       FROM scheduled_option o WHERE o.exercise_id = ?`,
      id,
    );
    for (const s of slots) {
      if (s.options > 1) {
        await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ? AND exercise_id = ?`, s.id, id);
      } else {
        await removeScheduled(db, s.id);
      }
    }
    // Listas de cada día: lo agregado solo ese día se quita y un cambio por este ejercicio vuelve al de la
    // rutina. Lo pasado se deja si hay series (es historial); si no, no hay nada que conservar.
    const from = sets ? today : '0000-00-00';
    await db.runAsync(
      `DELETE FROM day_item WHERE exercise_id = ? AND scheduled_exercise_id IS NULL AND date >= ?`,
      id,
      from,
    );
    await db.runAsync(`UPDATE day_item SET exercise_id = NULL WHERE exercise_id = ? AND date >= ?`, id, from);

    if (sets) {
      await db.runAsync(`UPDATE exercise SET archived = 1 WHERE id = ?`, id);
      return;
    }
    await db.runAsync(
      `DELETE FROM variant_photo WHERE variant_id IN (SELECT id FROM variant WHERE exercise_id = ?)`,
      id,
    );
    await db.runAsync(`DELETE FROM variant WHERE exercise_id = ?`, id);
    await db.runAsync(`DELETE FROM exercise WHERE id = ?`, id);
  });
  return sets ? 'archivado' : 'borrado';
}
