// Qué figura le va a cada ejercicio en Hoy, en un día de rutina y al editarlos.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseSummary } from '@/db/catalog';
import type { Equipment } from '@/domain/catalog';

export type Picture = ExerciseSummary['picture'];

/** Por ejercicio, la variante que se hizo la última vez (la misma con la que se abre al anotar); sin historial, la suya por defecto. */
export async function listPictures(db: SQLiteDatabase): Promise<Map<string, Picture>> {
  const rows = await db.getAllAsync<{
    id: string;
    exercise_id: string;
    equipment: Equipment;
    like_id: string | null;
    drawing_id: string | null;
  }>(
    `SELECT v.id, v.exercise_id, v.equipment, v.like_id, v.drawing_id FROM variant v
     LEFT JOIN (
       SELECT st.variant_id, MAX(se.date || ' ' || st.created_at) AS at
       FROM exercise_set st JOIN session se ON se.id = st.session_id GROUP BY st.variant_id
     ) last ON last.variant_id = v.id
     WHERE v.archived = 0
     ORDER BY last.at IS NULL, last.at DESC, v.is_default DESC, v.sort_order, v.created_at`,
  );
  const pictures = new Map<string, Picture>();
  for (const r of rows) {
    if (pictures.has(r.exercise_id)) continue;
    pictures.set(r.exercise_id, { like: r.like_id ?? r.id, drawing: r.drawing_id, equipment: r.equipment });
  }
  return pictures;
}
