// Turno de rutinas guardado (ajuste `rotation`) y qué rutina se usó cada semana (tabla week_routine).
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  type Rotation,
  type RotationItem,
  parseRotation,
  routineForWeek,
  startRotation,
  toggleRepeatNextWeek,
  withoutRoutine,
} from '@/domain/rotation';
import { weekStartOf } from '@/domain/week';

import { getSetting, setSetting } from './settings';

export async function getRotation(db: SQLiteDatabase): Promise<Rotation | null> {
  return parseRotation(await getSetting(db, 'rotation'));
}

async function putRotation(db: SQLiteDatabase, r: Rotation | null): Promise<void> {
  if (r) await setSetting(db, 'rotation', JSON.stringify(r));
  else await stopRotation(db);
}

export async function stopRotation(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(`DELETE FROM setting WHERE key = 'rotation'`);
}

/**
 * Empieza el turno esta semana con la rutina activa (que debe estar en la lista). Reemplaza un cambio de
 * rutina programado: desde ahora el turno decide.
 */
export async function saveRotation(db: SQLiteDatabase, items: RotationItem[], today: string): Promise<void> {
  const active = await getSetting(db, 'active_routine');
  if (!active || items.length < 2) throw new Error('rotation needs the active routine and another one');
  await db.withTransactionAsync(async () => {
    await setSetting(db, 'rotation', JSON.stringify(startRotation(items, active, weekStartOf(today))));
    await db.runAsync(`DELETE FROM setting WHERE key = 'next_routine'`);
  });
}

export async function toggleRepeat(db: SQLiteDatabase, today: string): Promise<void> {
  const r = await getRotation(db);
  if (r) await putRotation(db, toggleRepeatNextWeek(r, weekStartOf(today)));
}

/** Al borrar una rutina, sale del turno (si queda una sola, el turno se apaga). */
export async function leaveRotation(db: SQLiteDatabase, routineId: string, today: string): Promise<void> {
  const r = await getRotation(db);
  if (r?.items.some((it) => it.routineId === routineId)) {
    await putRotation(db, withoutRoutine(r, routineId, weekStartOf(today)));
  }
}

/** Pone como activa la rutina que toca esta semana según el turno. Si esa rutina ya no existe, lo apaga. */
export async function applyRotation(db: SQLiteDatabase, today: string): Promise<void> {
  const r = await getRotation(db);
  const id = r ? routineForWeek(r, weekStartOf(today)) : null;
  if (!id) return;
  const exists = await db.getFirstAsync(`SELECT 1 FROM routine WHERE id = ?`, id);
  if (!exists) return stopRotation(db);
  await setSetting(db, 'active_routine', id);
}

/** Anota qué rutina se usa esta semana, para que el calendario sepa qué tocaba en semanas pasadas. */
export async function recordWeekRoutine(db: SQLiteDatabase, weekStart: string, routineId: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO week_routine (week_start, routine_id) VALUES (?, ?)
     ON CONFLICT(week_start) DO UPDATE SET routine_id = excluded.routine_id`,
    weekStart,
    routineId,
  );
}
