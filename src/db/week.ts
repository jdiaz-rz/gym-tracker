// Semana en curso: guarda y lee los cambios de días y los ejercicios sumados a un día.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Routine, RoutineDay, ScheduledExercise } from '@/domain/routine';
import { type TodayItem, baseItems, buildList, differsFromRoutine, itemOf, updateItem } from '@/domain/today';
import { type Mark, type PlannedDay, addDays, basePlan, dayOn, weekStartOf, withStored } from '@/domain/week';

import { getActiveRoutine } from './routine';
import { loadItems, saveItems, writeItems } from './today';

export type Week = {
  today: string;
  weekStart: string;
  plan: PlannedDay[];
  /** Días de rutina con al menos una serie esta semana. */
  done: Set<string>;
  /** Día que toca hoy, con los cambios de hoy (orden, sumados, agregados…). null = hoy es libre. */
  todayDay: RoutineDay | null;
  /** Día que se saltó hoy (para poder deshacerlo). */
  skippedToday: RoutineDay | null;
  /** Ejercicios programados sumados a hoy desde otros días. */
  extras: ScheduledExercise[];
  /** Partidas de la lista de hoy, en el mismo orden que `todayDay.exercises`. */
  todayItems: TodayItem[];
  /** Hoy ya tiene series anotadas. */
  hasSetsToday: boolean;
};

export async function loadWeek(db: SQLiteDatabase, routine: Routine, today: string): Promise<Week> {
  const weekStart = weekStartOf(today);
  const stored = await db.getAllAsync<{ routine_day_id: string; date: string | null; mark: Mark }>(
    `SELECT routine_day_id, date, mark FROM planned_day WHERE week_start = ?`,
    weekStart,
  );
  const plan = withStored(
    basePlan(routine, weekStart),
    stored.map((r) => ({ dayId: r.routine_day_id, date: r.date, mark: r.mark })),
  );
  const doneRows = await db.getAllAsync<{ routine_day_id: string }>(
    `SELECT DISTINCT se.routine_day_id FROM session se
     WHERE se.date BETWEEN ? AND ? AND se.routine_day_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
    weekStart,
    addDays(weekStart, 6),
  );
  const setsToday = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM exercise_set st JOIN session se ON se.id = st.session_id WHERE se.date = ?`,
    today,
  );
  const byId = (id: string | undefined) => routine.days.find((d) => d.id === id) ?? null;
  const base = byId(dayOn(plan, today)?.dayId);
  let todayItems: TodayItem[] = [];
  let list: ScheduledExercise[] = [];
  if (base) {
    todayItems =
      (await loadItems(db, today, base.id)) ??
      baseItems([...base.exercises.map((e) => e.id), ...(await getExtraIds(db, today))]);
    list = buildList(todayItems, routine, base.id);
  }
  const extras = list.filter((e) => !e.adhoc && !base?.exercises.some((b) => b.id === e.id));
  const skipped = plan.find((p) => p.date === today && p.mark === 'saltado');
  return {
    today,
    weekStart,
    plan,
    done: new Set(doneRows.map((r) => r.routine_day_id)),
    todayDay: base && { ...base, exercises: list },
    skippedToday: base ? null : byId(skipped?.dayId),
    extras,
    todayItems,
    hasSetsToday: (setsToday?.n ?? 0) > 0,
  };
}

/** Guarda la semana completa como quedó tras un cambio. */
export async function saveWeek(db: SQLiteDatabase, weekStart: string, plan: PlannedDay[]): Promise<void> {
  await db.withTransactionAsync(() => writePlan(db, weekStart, plan));
}

async function writePlan(db: SQLiteDatabase, weekStart: string, plan: PlannedDay[]): Promise<void> {
  await db.runAsync(`DELETE FROM planned_day WHERE week_start = ?`, weekStart);
  for (const p of plan) {
    await db.runAsync(
      `INSERT INTO planned_day (week_start, routine_day_id, date, mark) VALUES (?, ?, ?, ?)`,
      weekStart,
      p.dayId,
      p.date,
      p.mark,
    );
  }
}

export async function getExtraIds(db: SQLiteDatabase, date: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ scheduled_exercise_id: string }>(
    `SELECT scheduled_exercise_id FROM day_extra WHERE date = ? ORDER BY position`,
    date,
  );
  return rows.map((r) => r.scheduled_exercise_id);
}

/** Suma ejercicios de otro día al final de hoy y deja ese día como hecho en parte. */
export async function borrowExercises(
  db: SQLiteDatabase,
  week: Pick<Week, 'today' | 'weekStart' | 'plan' | 'todayDay' | 'todayItems'>,
  fromDayId: string,
  scheduledIds: string[],
): Promise<void> {
  if (!week.todayDay) return;
  const plan = week.plan.map((p) => (p.dayId === fromDayId ? { ...p, mark: 'en_parte' as Mark } : p));
  const present = new Set(week.todayItems.map((it) => it.scheduledId));
  const items = [...week.todayItems, ...baseItems(scheduledIds.filter((id) => !present.has(id)))];
  await db.withTransactionAsync(async () => {
    await writeItems(db, week.today, week.todayDay!.id, items);
    await writePlan(db, week.weekStart, plan);
  });
}

/** ¿Hoy cambió algo respecto a la rutina (series, repeticiones, orden, ejercicios sumados o agregados)? */
export function todayChanged(week: Week, day: RoutineDay): boolean {
  return (
    week.extras.length > 0 ||
    differsFromRoutine(
      week.todayItems,
      day.exercises.map((e) => e.id),
    )
  );
}

/** Cambia solo hoy el descanso de un ejercicio de la lista de hoy (por su id en la lista). */
export async function setTodayRest(db: SQLiteDatabase, today: string, exId: string, sec: number): Promise<void> {
  const routine = await getActiveRoutine(db);
  if (!routine) return;
  const week = await loadWeek(db, routine, today);
  const item = itemOf(week.todayItems, exId);
  if (!week.todayDay || !item) return;
  await saveItems(db, today, week.todayDay.id, updateItem(week.todayItems, item.id, { restSec: sec }));
}
