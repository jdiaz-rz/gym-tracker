// Mis rutinas: crear (vacía o como copia), cambiar de nombre, borrar, elegir la activa y armar sus días.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { NORMAL_REST_SEC } from '@/domain/rest';
import {
  type Routine,
  type RoutineMode,
  SAVED_ROUTINE_ID,
  type ScheduledExercise,
  type Weekday,
  cleanDayName,
} from '@/domain/routine';
import { texts } from '@/i18n';
import { addDays } from '@/domain/week';

import { routineText, storedText } from './factory-names';
import { dayById, writeScheduled } from './routine-edit';
import { applyRotation, leaveRotation, stopRotation } from './rotation';
import type { SeedRoutine } from './routine-seed';

/** Lo que se copia al crear una rutina o un día: nombres, días de la semana y ejercicios. */
export type RoutineSource = {
  name: string;
  mode?: RoutineMode;
  days: { name: string; weekday: Weekday | null; exercises: ScheduledExercise[]; restAfter?: number }[];
};

/** Rutinas que trae la app: no se usan directo, se copian a "Mis rutinas". */

export type RoutineSummary = {
  id: string;
  name: string;
  days: { name: string; weekday: Weekday | null }[];
  active: boolean;
  mode: RoutineMode;
};

/** Cambio de rutina programado para un lunes. */
export type PendingRoutine = { routineId: string; from: string };

/** Desde cuándo vale un cambio que toca la semana en curso de la rutina activa. */
export type From = 'esta_semana' | 'proximo_lunes';
export type WeekNow = { weekStart: string; today: string };

const newId = () => Crypto.randomUUID().slice(0, 8);

export function sourceOfSeed(seed: SeedRoutine): RoutineSource {
  return {
    name: seed.name,
    days: seed.days.map((d) => ({
      name: cleanDayName(d.name),
      weekday: d.weekday,
      exercises: d.exercises.map((e, i) => ({
        ...e,
        id: String(i),
        options: e.options.map((exerciseId) => ({ exerciseId, exerciseName: '' })),
        normalRestSec: NORMAL_REST_SEC,
        restSec: null,
      })),
    })),
  };
}

export function sourceOfRoutine(r: Routine): RoutineSource {
  return { name: r.name, mode: r.mode, days: r.days };
}

export async function listRoutines(db: SQLiteDatabase): Promise<RoutineSummary[]> {
  const active = await db.getFirstAsync<{ value: string }>(`SELECT value FROM setting WHERE key = 'active_routine'`);
  const routines = await db.getAllAsync<{ id: string; name: string; mode: RoutineMode }>(
    `SELECT id, name, mode FROM routine WHERE id <> ? ORDER BY created_at, name`,
    SAVED_ROUTINE_ID,
  );
  const days = await db.getAllAsync<{ routine_id: string; name: string; weekday: number | null }>(
    `SELECT routine_id, name, weekday FROM routine_day ORDER BY weekday, position`,
  );
  return routines.map((r) => ({
    id: r.id,
    name: routineText(r.name),
    active: r.id === active?.value,
    mode: r.mode,
    days: days
      .filter((d) => d.routine_id === r.id)
      .map((d) => ({ name: routineText(cleanDayName(d.name)), weekday: d.weekday as Weekday | null })),
  }));
}

/** Crea una rutina (vacía o copiando otra) y devuelve su id. No la activa. */
export async function createRoutine(db: SQLiteDatabase, name: string, source: RoutineSource | null): Promise<string> {
  const id = `rutina.${newId()}`;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO routine (id, name, mode, is_custom, created_at) VALUES (?, ?, ?, 1, ?)`,
      id,
      storedText(name.trim()),
      source?.mode ?? 'semanal',
      new Date().toISOString(),
    );
    for (const [i, d] of (source?.days ?? []).entries()) await insertDay(db, id, i, d);
  });
  return id;
}

export async function insertDay(
  db: SQLiteDatabase,
  routineId: string,
  position: number,
  d: RoutineSource['days'][number],
): Promise<string> {
  const dayId = `${routineId}.${newId()}`;
  await db.runAsync(
    `INSERT INTO routine_day (id, routine_id, position, name, weekday, rest_after) VALUES (?, ?, ?, ?, ?, ?)`,
    dayId,
    routineId,
    position,
    storedText(d.name),
    d.weekday,
    d.restAfter ?? 0,
  );
  for (const [i, ex] of d.exercises.entries()) {
    await writeScheduled(db, dayId, i, { ...ex, id: `${dayId}.${newId()}` }, true);
  }
  return dayId;
}

export async function renameRoutine(db: SQLiteDatabase, id: string, name: string): Promise<void> {
  if (name.trim()) await db.runAsync(`UPDATE routine SET name = ? WHERE id = ?`, storedText(name.trim()), id);
}

/** Borra días de rutina y lo que cuelga de ellos. Las series y sesiones se conservan en el historial. */
export async function deleteDays(db: SQLiteDatabase, dayIds: string[]): Promise<void> {
  for (const dayId of dayIds) {
    await db.runAsync(
      `UPDATE exercise_set SET scheduled_exercise_id = NULL
       WHERE scheduled_exercise_id IN (SELECT id FROM scheduled_exercise WHERE routine_day_id = ?)`,
      dayId,
    );
    await db.runAsync(`UPDATE session SET routine_day_id = NULL WHERE routine_day_id = ?`, dayId);
    await db.runAsync(`DELETE FROM day_item WHERE routine_day_id = ?`, dayId);
    await db.runAsync(
      `DELETE FROM day_extra WHERE scheduled_exercise_id IN (SELECT id FROM scheduled_exercise WHERE routine_day_id = ?)`,
      dayId,
    );
    await db.runAsync(`DELETE FROM planned_day WHERE routine_day_id = ?`, dayId);
    await db.runAsync(
      `DELETE FROM scheduled_option
       WHERE scheduled_exercise_id IN (SELECT id FROM scheduled_exercise WHERE routine_day_id = ?)`,
      dayId,
    );
    await db.runAsync(`DELETE FROM scheduled_exercise WHERE routine_day_id = ?`, dayId);
    await db.runAsync(`DELETE FROM routine_day WHERE id = ?`, dayId);
  }
}

/** Borra una rutina que no es la activa ni la que viene. Si estaba en el turno de rutinas, sale de él. */
export async function deleteRoutine(db: SQLiteDatabase, id: string, today: string): Promise<void> {
  const pending = await getPendingRoutine(db);
  const active = await db.getFirstAsync<{ value: string }>(`SELECT value FROM setting WHERE key = 'active_routine'`);
  if (active?.value === id || pending?.routineId === id) throw new Error(texts().errors.routineInUse);
  await db.withTransactionAsync(async () => {
    const days = await db.getAllAsync<{ id: string }>(`SELECT id FROM routine_day WHERE routine_id = ?`, id);
    await deleteDays(
      db,
      days.map((d) => d.id),
    );
    await db.runAsync(`DELETE FROM routine WHERE id = ?`, id);
    await leaveRotation(db, id, today);
  });
}

// ——— Rutina activa ———

export async function getPendingRoutine(db: SQLiteDatabase): Promise<PendingRoutine | null> {
  const r = await db.getFirstAsync<{ value: string }>(`SELECT value FROM setting WHERE key = 'next_routine'`);
  if (!r) return null;
  const [routineId, from] = r.value.split('|');
  return { routineId, from };
}

export async function cancelPendingRoutine(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(`DELETE FROM setting WHERE key = 'next_routine'`);
}

/** Si llegó el lunes de un cambio de rutina programado, lo aplica; con turno de rutinas, pone la que toca. */
export async function applyPendingRoutine(db: SQLiteDatabase, today: string): Promise<void> {
  await applyRotation(db, today);
  const p = await getPendingRoutine(db);
  if (!p || today < p.from) return;
  await db.withTransactionAsync(async () => {
    await db.runAsync(`INSERT OR REPLACE INTO setting (key, value) VALUES ('active_routine', ?)`, p.routineId);
    await cancelPendingRoutine(db);
  });
}

/**
 * Usa otra rutina. Desde el próximo lunes: esta semana sigue con la de ahora. Desde esta semana: cambia ya,
 * y los días de la nueva que ya pasaron esta semana quedan saltados (no "sin hacer"). Elegirla a mano
 * apaga el turno de rutinas.
 */
export async function switchRoutine(db: SQLiteDatabase, id: string, from: From, week: WeekNow): Promise<void> {
  await db.withTransactionAsync(async () => {
    await stopRotation(db);
    if (from === 'proximo_lunes') {
      await db.runAsync(
        `INSERT OR REPLACE INTO setting (key, value) VALUES ('next_routine', ?)`,
        `${id}|${addDays(week.weekStart, 7)}`,
      );
      return;
    }
    await db.runAsync(`INSERT OR REPLACE INTO setting (key, value) VALUES ('active_routine', ?)`, id);
    await cancelPendingRoutine(db);
    const days = await db.getAllAsync<{ id: string; weekday: number | null }>(
      `SELECT id, weekday FROM routine_day WHERE routine_id = ?`,
      id,
    );
    for (const d of days) {
      const date = d.weekday === null ? null : addDays(week.weekStart, d.weekday - 1);
      if (date !== null && date < week.today) await skipThisWeek(db, week.weekStart, d.id, date);
    }
  });
}

async function skipThisWeek(db: SQLiteDatabase, weekStart: string, dayId: string, date: string | null) {
  await db.runAsync(
    `INSERT OR IGNORE INTO planned_day (week_start, routine_day_id, date, mark) VALUES (?, ?, ?, 'saltado')`,
    weekStart,
    dayId,
    date,
  );
}

// ——— Días de una rutina ———

/** ¿Hace falta preguntar desde cuándo? Solo en la rutina activa y si ese día aún no pasó esta semana. */
export function needsFrom(active: boolean, weekday: Weekday, week: WeekNow | null): boolean {
  return active && week !== null && addDays(week.weekStart, weekday - 1) >= week.today;
}

/**
 * Agrega un día (vacío, o copia de otro de cualquier rutina o de un día guardado) a la rutina en un día de la semana libre. En la rutina activa,
 * si su fecha de esta semana ya pasó o se eligió "desde el próximo lunes", esta semana queda saltado.
 */
export async function addDay(
  db: SQLiteDatabase,
  routineId: string,
  weekday: Weekday,
  copyOf: string | null,
  opts: { week: WeekNow | null; from: From | null },
): Promise<string> {
  let dayId = '';
  await db.withTransactionAsync(async () => {
    const taken = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM routine_day WHERE routine_id = ? AND weekday = ?`,
      routineId,
      weekday,
    );
    if (taken) throw new Error(texts().errors.weekdayTaken);
    const last = await db.getFirstAsync<{ n: number | null }>(
      `SELECT MAX(position) AS n FROM routine_day WHERE routine_id = ?`,
      routineId,
    );
    const source = copyOf ? await dayById(db, copyOf) : null;
    dayId = await insertDay(db, routineId, (last?.n ?? -1) + 1, {
      name: source?.name ?? texts().names.newDay,
      weekday,
      exercises: source?.exercises ?? [],
    });
    if (opts.week) {
      const date = addDays(opts.week.weekStart, weekday - 1);
      if (date < opts.week.today || opts.from === 'proximo_lunes') {
        await skipThisWeek(db, opts.week.weekStart, dayId, date);
      }
    }
  });
  return dayId;
}

/** Quita un día de la rutina. Sus series se conservan en el historial. */
export async function removeDay(db: SQLiteDatabase, dayId: string): Promise<void> {
  await db.withTransactionAsync(() => deleteDays(db, [dayId]));
}
