// Semana en curso: guarda y lee los cambios de días y los ejercicios sumados a un día.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Routine, type RoutineDay, SAVED_ROUTINE_ID, type ScheduledExercise, isSavedDay } from '@/domain/routine';
import { deloadDay, deloadRoutine } from '@/domain/deload';
import {
  type TodayItem,
  baseItems,
  buildList,
  differsFromRoutine,
  dropUnchanged,
  gluePairs,
  itemOf,
  updateItem,
} from '@/domain/today';
import { isWhole } from '@/domain/calendar';
import { type Mark, type PlannedDay, addDays, basePlan, dayOn, weekStartOf, withStored } from '@/domain/week';

import { loadDoneDays } from './calendar';
import { type CycleState, loadCycle } from './cycle';
import { type Deload, applyDeload, currentDeload } from './deload';
import { getActiveRoutine, getRoutine } from './routine';
import { recordWeekRoutine } from './rotation';
import { loadItems, saveItems, writeItems } from './today';

export type Week = {
  today: string;
  weekStart: string;
  plan: PlannedDay[];
  /** Días de rutina con al menos una serie esta semana. */
  done: Set<string>;
  /** De esos, los que quedaron con series por hacer. */
  partial: Set<string>;
  /** Nada anotado antes de esta semana. */
  first: boolean;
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
  /** Rutina en modo ciclo: qué toca hoy y lo que sigue. */
  cycle?: CycleState | null;
  /** Descarga en curso (la lista de hoy ya viene con menos series). */
  deload?: Deload | null;
  /** Días de rutina que esta semana (en ciclo, en lo que sigue) van con la descarga. */
  lighter: Set<string>;
};

/**
 * La rutina con los días guardados puestos esta semana sumados a sus días (sin día de la semana),
 * para que la semana, Hoy y las hojas los encuentren como a cualquier otro día.
 */
export async function withSavedDays(db: SQLiteDatabase, routine: Routine, weekStart: string): Promise<Routine> {
  const rows = await db.getAllAsync<{ routine_day_id: string }>(
    `SELECT p.routine_day_id FROM planned_day p JOIN routine_day d ON d.id = p.routine_day_id
     WHERE p.week_start = ? AND d.routine_id = ?`,
    weekStart,
    SAVED_ROUTINE_ID,
  );
  if (!rows.length) return routine;
  const saved = (await getRoutine(db, SAVED_ROUTINE_ID))?.days ?? [];
  const placed = saved.filter((d) => rows.some((r) => r.routine_day_id === d.id));
  return { ...routine, days: [...routine.days, ...placed.map((d) => ({ ...d, weekday: null }))] };
}

/** Rutina activa (con los días guardados de esta semana) y la semana en curso; null si no hay rutina. */
export async function loadWeekState(
  db: SQLiteDatabase,
  today: string,
): Promise<{ routine: Routine; week: Week } | null> {
  const active = await getActiveRoutine(db);
  if (!active) return null;
  await recordWeekRoutine(db, weekStartOf(today), active.id);
  await applyDeload(db, active, today);
  const routine = await withSavedDays(db, active, weekStartOf(today));
  return { routine, week: await loadWeek(db, routine, today) };
}

export async function loadWeek(db: SQLiteDatabase, routine: Routine, today: string): Promise<Week> {
  const weekStart = weekStartOf(today);
  const stored = await db.getAllAsync<{ routine_day_id: string; date: string | null; mark: Mark }>(
    `SELECT routine_day_id, date, mark FROM planned_day WHERE week_start = ?`,
    weekStart,
  );
  const cyclic = routine.mode === 'ciclo';
  const deload = await currentDeload(db, today);
  const cycle = cyclic ? await loadCycle(db, routine, today) : null;
  // En ciclo la semana no tiene días fijos: solo los días guardados puestos y, hoy, el que toca.
  const known = routine.days.map((d) => d.id).filter((id) => !cyclic || isSavedDay(id));
  let plan = withStored(
    basePlan(routine, weekStart),
    stored
      .filter((r) => known.includes(r.routine_day_id))
      .map((r) => ({ dayId: r.routine_day_id, date: r.date, mark: r.mark })),
    known,
  );
  if (cycle?.now.kind === 'dia' && !dayOn(plan, today)) {
    plan = [...plan, { dayId: cycle.now.dayId, date: today, mark: 'normal' }];
  }
  const trained = (await loadDoneDays(db, weekStart, addDays(weekStart, 6))).filter((d) => d.day !== null);
  const whole = new Set(trained.filter(isWhole).map((d) => d.day));
  const setsToday = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM exercise_set st JOIN session se ON se.id = st.session_id WHERE se.date = ?`,
    today,
  );
  const before = await db.getFirstAsync(`SELECT 1 FROM session WHERE date < ? LIMIT 1`, weekStart);
  const byId = (id: string | undefined) => routine.days.find((d) => d.id === id) ?? null;
  const base = byId(dayOn(plan, today)?.dayId);
  let todayItems: TodayItem[] = [];
  let list: ScheduledExercise[] = [];
  if (base) {
    todayItems =
      (await loadItems(db, today, base.id)) ??
      baseItems([...base.exercises.map((e) => e.id), ...(await getExtraIds(db, today))]);
    const plannedRoutine = deload ? deloadRoutine(routine) : routine;
    todayItems = dropUnchanged(gluePairs(todayItems, routine, base.id), plannedRoutine, base.id);
    list = buildList(todayItems, plannedRoutine, base.id);
  }
  const extras = list.filter((e) => !e.adhoc && !base?.exercises.some((b) => b.id === e.id));
  const skipped = plan.find((p) => p.date === today && p.mark === 'saltado');
  return {
    today,
    weekStart,
    plan,
    done: new Set(trained.map((d) => d.day!)),
    partial: new Set(trained.filter((d) => !whole.has(d.day)).map((d) => d.day!)),
    first: before === null,
    todayDay: base && { ...base, exercises: list },
    skippedToday: base ? null : byId(skipped?.dayId),
    extras,
    todayItems,
    hasSetsToday: (setsToday?.n ?? 0) > 0,
    cycle,
    deload,
    lighter: new Set(deload ? lighterDays(deload, plan, cycle) : []),
  };
}

/** En semanal, los días con fecha dentro de la descarga; en ciclo, los próximos entrenamientos que le quedan. */
function lighterDays(deload: Deload, plan: PlannedDay[], cycle: CycleState | null): string[] {
  const { start, end, daysLeft } = deload;
  if (daysLeft === null)
    return plan.filter((p) => p.date !== null && p.date >= start && (!end || p.date <= end)).map((p) => p.dayId);
  return (cycle?.steps ?? []).flatMap((s) => (s.kind === 'dia' ? [s.dayId] : [])).slice(0, daysLeft);
}

/** El día como toca de verdad: el de hoy con sus cambios, y los de la descarga con menos series. */
export function dayAsPlanned(week: Week, day: RoutineDay): RoutineDay {
  if (week.todayDay?.id === day.id) return week.todayDay;
  return week.lighter.has(day.id) ? deloadDay(day) : day;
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
  const state = await loadWeekState(db, today);
  if (!state) return;
  const { week } = state;
  const item = itemOf(week.todayItems, exId);
  if (!week.todayDay || !item) return;
  await saveItems(db, today, week.todayDay.id, updateItem(week.todayItems, item.id, { restSec: sec }));
}
