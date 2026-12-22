// Borrar una variante propia. Con series anotadas se archiva (no se puede elegir, pero sus series, récords y
// metas siguen en el historial); sin series se borra del todo.
import type { SQLiteDatabase } from 'expo-sqlite';

import { getVariant } from './catalog';

export type VariantUsage = { sets: number; goals: number };

export async function variantUsage(db: SQLiteDatabase, id: string): Promise<VariantUsage> {
  const row = await db.getFirstAsync<VariantUsage>(
    `SELECT (SELECT COUNT(*) FROM exercise_set WHERE variant_id = ?)
              + (SELECT COUNT(*) FROM warmup_set WHERE variant_id = ?) AS sets,
            (SELECT COUNT(*) FROM goal WHERE variant_id = ?) AS goals`,
    id,
    id,
    id,
  );
  return row ?? { sets: 0, goals: 0 };
}

/** Solo las propias, y nunca la última: un ejercicio necesita al menos una variante. */
export async function deleteCustomVariant(db: SQLiteDatabase, id: string): Promise<'archivada' | 'borrada'> {
  const variant = await getVariant(db, id);
  if (!variant?.isCustom) throw new Error('only custom variants can be deleted');
  const next = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM variant WHERE exercise_id = ? AND id <> ? AND archived = 0
     ORDER BY is_default DESC, sort_order, created_at LIMIT 1`,
    variant.exerciseId,
    id,
  );
  if (!next) throw new Error('an exercise needs at least one variant');
  const { sets } = await variantUsage(db, id);
  await db.withTransactionAsync(async () => {
    if (sets) {
      await db.runAsync(`UPDATE variant SET archived = 1, is_default = 0 WHERE id = ?`, id);
    } else {
      await db.runAsync(`DELETE FROM variant_photo WHERE variant_id = ?`, id);
      await db.runAsync(`DELETE FROM variant WHERE id = ?`, id);
    }
    if (variant.isDefault) await db.runAsync(`UPDATE variant SET is_default = 1 WHERE id = ?`, next.id);
  });
  return sets ? 'archivada' : 'borrada';
}
