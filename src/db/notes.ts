// Notas del entreno: la de un ejercicio en una fecha, que sale la próxima vez que se hace, y la del día.
import type { SQLiteDatabase } from 'expo-sqlite';

/** Migración 40. */
export async function createNotes(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE exercise_note (
      variant_id TEXT NOT NULL REFERENCES variant(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      text TEXT NOT NULL CHECK (text <> ''),
      kept TEXT,
      PRIMARY KEY (variant_id, date)
    );
    CREATE TABLE day_note (
      date TEXT PRIMARY KEY NOT NULL,
      text TEXT NOT NULL CHECK (text <> '')
    );
  `);
}

/** `kept`: hoy se pidió que salga otra vez la próxima. */
export type PastNote = { date: string; text: string; kept: boolean };
export type SheetNotes = { today: string; past: PastNote[] };

/** La nota de hoy y las que toca volver a ver: las de la última vez que se hizo esa variante y las mantenidas. */
export async function loadSheetNotes(db: SQLiteDatabase, variantId: string, date: string): Promise<SheetNotes> {
  const rows = await db.getAllAsync<{ date: string; text: string; kept: string | null }>(
    `SELECT n.date, n.text, n.kept FROM exercise_note n
     WHERE n.variant_id = ? AND n.date <= ? AND NOT EXISTS (
       SELECT 1 FROM exercise_set st JOIN session se ON se.id = st.session_id
       WHERE st.variant_id = n.variant_id AND se.date > COALESCE(n.kept, n.date) AND se.date < ?)
     ORDER BY n.date DESC`,
    variantId,
    date,
    date,
  );
  return {
    today: rows.find((r) => r.date === date)?.text ?? '',
    past: rows.filter((r) => r.date < date).map((r) => ({ date: r.date, text: r.text, kept: r.kept === date })),
  };
}

/** Vacía, la borra. */
export async function saveExerciseNote(db: SQLiteDatabase, variantId: string, date: string, text: string) {
  const clean = text.trim();
  if (!clean) {
    await db.runAsync(`DELETE FROM exercise_note WHERE variant_id = ? AND date = ?`, variantId, date);
    return;
  }
  await db.runAsync(
    `INSERT INTO exercise_note (variant_id, date, text) VALUES (?, ?, ?)
     ON CONFLICT(variant_id, date) DO UPDATE SET text = excluded.text`,
    variantId,
    date,
    clean,
  );
}

/** Que la nota de `date` salga otra vez después de `today`, o que ya no. Hoy se sigue viendo en los dos casos. */
export async function keepNote(db: SQLiteDatabase, variantId: string, date: string, today: string, keep: boolean) {
  await db.runAsync(
    `UPDATE exercise_note SET kept = CASE WHEN ? THEN ? ELSE
       (SELECT MAX(se.date) FROM exercise_set st JOIN session se ON se.id = st.session_id
        WHERE st.variant_id = exercise_note.variant_id AND se.date > exercise_note.date AND se.date < ?) END
     WHERE variant_id = ? AND date = ?`,
    keep ? 1 : 0,
    today,
    today,
    variantId,
    date,
  );
}

/** Las de los ejercicios de una fecha, por variante. */
export async function exerciseNotesOn(db: SQLiteDatabase, date: string): Promise<Map<string, string>> {
  const rows = await db.getAllAsync<{ variant_id: string; text: string }>(
    `SELECT variant_id, text FROM exercise_note WHERE date = ?`,
    date,
  );
  return new Map(rows.map((r) => [r.variant_id, r.text]));
}

export async function getDayNote(db: SQLiteDatabase, date: string): Promise<string> {
  const row = await db.getFirstAsync<{ text: string }>(`SELECT text FROM day_note WHERE date = ?`, date);
  return row?.text ?? '';
}

/** Vacía, la borra. */
export async function saveDayNote(db: SQLiteDatabase, date: string, text: string): Promise<void> {
  const clean = text.trim();
  if (!clean) {
    await db.runAsync(`DELETE FROM day_note WHERE date = ?`, date);
    return;
  }
  await db.runAsync(
    `INSERT INTO day_note (date, text) VALUES (?, ?) ON CONFLICT(date) DO UPDATE SET text = excluded.text`,
    date,
    clean,
  );
}
