// Notas del entreno: la de un ejercicio en una fecha, que sale las próximas veces que se hace, y la del día.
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

/** `hidden`: se quitó y ya no sale, pero sigue en el historial de su día. */
export type PastNote = { date: string; text: string; hidden: boolean };
export type SheetNotes = { today: string; past: PastNote | null };

/** En `kept`: ya no sale. */
const HIDDEN = 'no';

/** La nota de hoy y la última de otro día, que sale cada vez que se hace esa variante hasta quitarla o escribir otra. */
export async function loadSheetNotes(db: SQLiteDatabase, variantId: string, date: string): Promise<SheetNotes> {
  const rows = await db.getAllAsync<{ date: string; text: string; kept: string | null }>(
    `SELECT date, text, kept FROM exercise_note WHERE variant_id = ? AND date <= ? ORDER BY date DESC LIMIT 2`,
    variantId,
    date,
  );
  const past = rows.find((r) => r.date < date);
  return {
    today: rows.find((r) => r.date === date)?.text ?? '',
    past: past ? { date: past.date, text: past.text, hidden: past.kept === HIDDEN } : null,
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

/** Quita la nota de `date` de la hoja, o la devuelve. */
export async function hideNote(db: SQLiteDatabase, variantId: string, date: string, hidden: boolean) {
  await db.runAsync(
    `UPDATE exercise_note SET kept = ? WHERE variant_id = ? AND date = ?`,
    hidden ? HIDDEN : null,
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
