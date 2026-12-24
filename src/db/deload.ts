// Descargas en la base: cuándo hay una, empezarla (sola o a mano), terminarla y sus ajustes.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type DeloadMode, type DeloadRow, autoDeloadStart, deloadActive } from '@/domain/deload';
import type { Routine } from '@/domain/routine';
import { addDays, weekStartOf } from '@/domain/week';

import { cycleDays } from './cycle';
import { getSetting, setSetting } from './settings';

/** `daysLeft`: en ciclo, los entrenamientos que le quedan contando el que toca; null si termina en una fecha. */
export type Deload = DeloadRow & { mode: DeloadMode; daysLeft: number | null };

export type DeloadSettings = { every: number; mode: DeloadMode };

export async function getDeloadSettings(db: SQLiteDatabase): Promise<DeloadSettings> {
  const [every, mode] = await Promise.all([getSetting(db, 'deload_every'), getSetting(db, 'deload_mode')]);
  return { every: Number(every ?? 0) || 0, mode: mode === 'series_peso' ? 'series_peso' : 'series' };
}

/** Cada cuántas semanas (0 = nunca). Al activarla, las semanas se cuentan desde hoy si nunca hubo una descarga. */
export async function setDeloadEvery(db: SQLiteDatabase, every: number, today: string): Promise<void> {
  await setSetting(db, 'deload_every', String(every));
  if (every > 0) await setSetting(db, 'deload_since', today);
}

export async function setDeloadMode(db: SQLiteDatabase, mode: DeloadMode): Promise<void> {
  await setSetting(db, 'deload_mode', mode);
}

async function lastRow(db: SQLiteDatabase, today: string): Promise<DeloadRow | null> {
  const r = await db.getFirstAsync<{ start: string; end: string | null; cycle_days: number | null }>(
    `SELECT start, end, cycle_days FROM deload WHERE start <= ? ORDER BY start DESC LIMIT 1`,
    today,
  );
  return r ? { start: r.start, end: r.end, cycleDays: r.cycle_days } : null;
}

async function trainedBetween(db: SQLiteDatabase, from: string, before: string): Promise<number> {
  const r = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM session se
     WHERE se.date >= ? AND se.date < ? AND se.routine_day_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
    from,
    before,
  );
  return r?.n ?? 0;
}

/** La descarga de hoy, o null si no hay. */
export async function currentDeload(db: SQLiteDatabase, today: string): Promise<Deload | null> {
  const row = await lastRow(db, today);
  if (!row) return null;
  const trained = row.cycleDays === null ? 0 : await trainedBetween(db, row.start, today);
  if (!deloadActive(row, today, trained)) return null;
  const daysLeft = row.cycleDays === null ? null : row.cycleDays - trained;
  return { ...row, mode: (await getDeloadSettings(db)).mode, daysLeft };
}

async function insert(db: SQLiteDatabase, routine: Routine, start: string): Promise<void> {
  const cycle = routine.mode === 'ciclo';
  await db.runAsync(
    `INSERT OR REPLACE INTO deload (start, end, cycle_days, created_at) VALUES (?, ?, ?, ?)`,
    start,
    cycle ? null : addDays(weekStartOf(start), 6),
    cycle ? Math.max(1, cycleDays(routine).length) : null,
    new Date().toISOString(),
  );
}

/** Empieza sola la descarga si ya pasaron las semanas elegidas desde la última. */
export async function applyDeload(db: SQLiteDatabase, routine: Routine, today: string): Promise<void> {
  const { every } = await getDeloadSettings(db);
  if (!every || (await currentDeload(db, today))) return;
  const last = await lastRow(db, today);
  const since = last?.start ?? (await getSetting(db, 'deload_since'));
  const start = autoDeloadStart(every, since, today);
  if (!start) return;
  // En ciclo empieza hoy (cuenta días de entrenamiento); en semanal, el lunes de esta semana.
  await insert(db, routine, routine.mode === 'ciclo' ? today : start);
}

/** Empieza una descarga a mano desde hoy (hasta el domingo, o una vuelta del ciclo). */
export async function startDeload(db: SQLiteDatabase, routine: Routine, today: string): Promise<void> {
  await insert(db, routine, today);
}

/** Deshace `endDeload`: la descarga vuelve a quedar como estaba. */
export async function resumeDeload(db: SQLiteDatabase, was: DeloadRow): Promise<void> {
  await db.runAsync(`UPDATE deload SET end = ?, cycle_days = ? WHERE start = ?`, was.end, was.cycleDays, was.start);
}

/** Termina antes la descarga: hoy ya no es de descarga. Las semanas hasta la próxima cuentan igual desde su inicio. */
export async function endDeload(db: SQLiteDatabase, today: string): Promise<void> {
  const row = await lastRow(db, today);
  if (!row) return;
  await db.runAsync(`UPDATE deload SET end = ?, cycle_days = NULL WHERE start = ?`, addDays(today, -1), row.start);
}
