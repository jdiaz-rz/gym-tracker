// Lo que Hoy avisa: series escritas en la hoja que no se guardaron con ✓, y cómo guardarlas desde ahí.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { RoutineDay } from '@/domain/routine';
import { type UnsavedSet, positionOf, unsavedSets } from '@/domain/set-draft';
import { belongsTo } from '@/domain/today';

import { addSet, getSetsForDate, updateSet } from './session';
import { deleteDraft, deleteOldDrafts, listDrafts, settleDraft } from './set-draft';

/** Lo que quedó sin guardar hoy, por ejercicio de la lista. */
export async function loadUnsaved(
  db: SQLiteDatabase,
  day: RoutineDay,
  date: string,
): Promise<Record<string, UnsavedSet[]>> {
  await deleteOldDrafts(db, date);
  const drafts = await listDrafts(db, date);
  if (drafts.length === 0) return {};
  const sets = await getSetsForDate(db, date);
  return Object.fromEntries(
    day.exercises.map((ex) => [ex.id, unsavedSets(ex, sets, drafts)] as const).filter(([, list]) => list.length > 0),
  );
}

/** Guarda desde Hoy todo lo pendiente de un ejercicio, sin iniciar el descanso. Lo incompleto se deja igual. */
export async function saveUnsaved(
  db: SQLiteDatabase,
  day: RoutineDay,
  slotId: string,
  date: string,
  deload: boolean,
): Promise<void> {
  const ex = day.exercises.find((e) => e.id === slotId);
  if (!ex) return;
  // Se lee de nuevo: si se tocó dos veces, la segunda ya no encuentra nada que guardar.
  for (const { draft, values } of (await loadUnsaved(db, day, date))[slotId] ?? []) {
    if (!values) continue;
    if (positionOf(draft.key) === null) {
      await updateSet(db, draft.key, values);
      await deleteDraft(db, date, draft);
      continue;
    }
    const filled = (await getSetsForDate(db, date)).filter(
      (s) => belongsTo(s, ex) && s.exerciseId === draft.exerciseId,
    ).length;
    await addSet(db, {
      date,
      routineDayId: day.id,
      scheduledExerciseId: ex.adhoc ? null : ex.id,
      exerciseId: draft.exerciseId,
      variantId: draft.variantId,
      ...values,
      deload,
    });
    await settleDraft(db, date, draft, filled);
  }
}
