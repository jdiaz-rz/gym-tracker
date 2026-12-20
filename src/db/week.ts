// Semana en curso: guarda y lee los cambios de días y los ejercicios sumados a un día.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Routine, RoutineDay, ScheduledExercise } from '@/domain/routine';
import { type Mark, type PlannedDay, addDays, basePlan, dayOn, weekStartOf, withStored } from '@/domain/week';

export type Week = {
  today: string;
  weekStart: string;
  plan: PlannedDay[];
  /** Días de rutina con al menos una serie esta semana. */
  done: Set<string>;
  /** Día que toca hoy, con los ejercicios sumados de otros días al final. null = hoy es libre. */
  todayDay: RoutineDay | null;
  /** Día que se saltó hoy (para poder deshacerlo). */
  skippedToday: RoutineDay | null;
  /** Ejercicios programados sumados a hoy desde otros días. */
  extras: ScheduledExercise[];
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
  const extraIds = await getExtraIds(db, today);
  const allExercises = routine.days.flatMap((d) => d.exercises);
  const extras = extraIds.map((id) => allExercises.find((e) => e.id === id)).filter((e) => e !== undefined);

  const byId = (id: string | undefined) => routine.days.find((d) => d.id === id) ?? null;
  const base = byId(dayOn(plan, today)?.dayId);
  const skipped = plan.find((p) => p.date === today && p.mark === 'saltado');
  return {
    today,
    weekStart,
    plan,
    done: new Set(doneRows.map((r) => r.routine_day_id)),
    todayDay: base && { ...base, exercises: [...base.exercises, ...extras] },
    skippedToday: base ? null : byId(skipped?.dayId),
    extras,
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

/** Suma ejercicios de otro día al final de esa fecha y deja ese día como hecho en parte. */
export async function borrowExercises(
  db: SQLiteDatabase,
  week: Pick<Week, 'today' | 'weekStart' | 'plan'>,
  fromDayId: string,
  scheduledIds: string[],
): Promise<void> {
  const plan = week.plan.map((p) => (p.dayId === fromDayId ? { ...p, mark: 'en_parte' as Mark } : p));
  await db.withTransactionAsync(async () => {
    const last = await db.getFirstAsync<{ n: number | null }>(
      `SELECT MAX(position) AS n FROM day_extra WHERE date = ?`,
      week.today,
    );
    let position = (last?.n ?? -1) + 1;
    for (const id of scheduledIds) {
      await db.runAsync(
        `INSERT OR IGNORE INTO day_extra (date, scheduled_exercise_id, position) VALUES (?, ?, ?)`,
        week.today,
        id,
        position++,
      );
    }
    await writePlan(db, week.weekStart, plan);
  });
}
