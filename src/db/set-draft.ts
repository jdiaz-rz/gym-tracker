// Borradores de series: lo escrito en la hoja sin tocar el ✓. Duran el día y no entran en la copia de seguridad.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type SetDraft, afterSaving, inUnit, placeOf } from '@/domain/set-draft';
import type { WeightUnit } from '@/domain/units';
import { texts } from '@/i18n';

// En fila, en el orden en que se pidieron: se escribe con cada tecla, y al salir enseguida Hoy debe leer lo último.
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

/** Migración 22. */
export async function createSetDrafts(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE set_draft (
      date TEXT NOT NULL,
      slot_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL REFERENCES exercise(id) ON DELETE CASCADE,
      variant_id TEXT NOT NULL REFERENCES variant(id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      load TEXT NOT NULL,
      reps TEXT NOT NULL,
      rir TEXT NOT NULL,
      unit TEXT NOT NULL CHECK (unit IN ('kg', 'lb')),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (date, slot_id, exercise_id, key)
    );
  `);
}

type Row = {
  slot_id: string;
  exercise_id: string;
  variant_id: string;
  key: string;
  load: string;
  reps: string;
  rir: string;
  unit: WeightUnit;
  unit_now: WeightUnit;
};

/** Los del día, del más viejo al más reciente, con la carga en la unidad que usa ahora la variante. */
export const listDrafts = (db: SQLiteDatabase, date: string) => inOrder(() => read(db, date));

async function read(db: SQLiteDatabase, date: string): Promise<SetDraft[]> {
  const rows = await db.getAllAsync<Row>(
    `SELECT d.*, v.unit AS unit_now FROM set_draft d JOIN variant v ON v.id = d.variant_id
     WHERE d.date = ? ORDER BY d.updated_at`,
    date,
  );
  return rows.map((r) =>
    inUnit(
      {
        key: r.key,
        slotId: r.slot_id,
        exerciseId: r.exercise_id,
        variantId: r.variant_id,
        load: r.load,
        reps: r.reps,
        rir: r.rir,
        unit: r.unit,
      },
      r.unit_now,
      texts(),
    ),
  );
}

export const saveDraft = (db: SQLiteDatabase, date: string, d: SetDraft) => inOrder(() => write(db, date, d));

async function write(db: SQLiteDatabase, date: string, d: SetDraft): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO set_draft
       (date, slot_id, exercise_id, variant_id, key, load, reps, rir, unit, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    date,
    d.slotId,
    d.exerciseId,
    d.variantId,
    d.key,
    d.load,
    d.reps,
    d.rir,
    d.unit,
    new Date().toISOString(),
  );
}

type Place = Pick<SetDraft, 'slotId' | 'exerciseId' | 'key'>;

export const deleteDraft = (db: SQLiteDatabase, date: string, d: Place) => inOrder(() => remove(db, date, d));

async function remove(db: SQLiteDatabase, date: string, d: Place): Promise<void> {
  await db.runAsync(
    `DELETE FROM set_draft WHERE date = ? AND slot_id = ? AND exercise_id = ? AND key = ?`,
    date,
    d.slotId,
    d.exerciseId,
    d.key,
  );
}

/** Los de días anteriores ya no sirven: no se pueden guardar en la fecha de hoy. */
export const deleteOldDrafts = (db: SQLiteDatabase, today: string) =>
  inOrder(() => db.runAsync(`DELETE FROM set_draft WHERE date < ?`, today));

/** Después de guardar la serie de un borrador: lo quita y acomoda los demás. `filled`: las guardadas antes. */
export const settleDraft = (db: SQLiteDatabase, date: string, saved: Place, filled: number) =>
  inOrder(() => settle(db, date, saved, filled));

async function settle(db: SQLiteDatabase, date: string, saved: Place, filled: number): Promise<void> {
  await remove(db, date, saved);
  const mine = (await read(db, date)).filter(
    (d) => d.slotId === saved.slotId && d.exerciseId === saved.exerciseId && placeOf(d.key) !== null,
  );
  const moved = afterSaving(mine, saved.key, filled);
  // De la última a la primera, para no pisar la del puesto siguiente.
  for (const [i, d] of [...mine.entries()].sort(
    ([, a], [, b]) => placeOf(b.key)!.position - placeOf(a.key)!.position,
  )) {
    if (moved[i].key === d.key) continue;
    await remove(db, date, d);
    await write(db, date, moved[i]);
  }
}
