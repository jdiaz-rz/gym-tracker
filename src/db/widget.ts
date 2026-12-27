// Lo que toca hoy y los próximos días, para el widget. Solo lee: no aplica cambios de rutina ni descargas pendientes.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from '@/domain/anatomy';
import { currentExercise, nameToday } from '@/domain/rest';
import { routineForWeek } from '@/domain/rotation';
import { type RoutineDay, formatSetsReps, proposedOption } from '@/domain/routine';
import { recordOf } from '@/domain/summary';
import { addDays, weekDates, weekStartOf } from '@/domain/week';
import { WIDGET_LOOK, type WidgetDay } from '@/domain/widget';

import { listExercises } from './catalog';
import { listPictures } from './pictures';
import { getRotation } from './rotation';
import { getActiveRoutine, getRoutine } from './routine';
import { getPendingRoutine } from './routines';
import { getDayProgress } from './session';
import { loadSummary } from './summary';
import { loadWeek, withSavedDays } from './week';

/** Los días con series desde una fecha. */
async function trainedDates(db: SQLiteDatabase, from: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ date: string }>(
    `SELECT DISTINCT se.date FROM session se JOIN exercise_set st ON st.session_id = se.id WHERE se.date >= ?`,
    from,
  );
  return new Set(rows.map((r) => r.date));
}

async function howItWent(db: SQLiteDatabase, date: string) {
  const { lifts, time } = await loadSummary(db, date);
  return { minutes: time?.minutes ?? 0, records: lifts.filter((l) => recordOf(l, date)).length };
}

/** Vacío si no hay rutina. */
export async function loadWidgetDays(db: SQLiteDatabase, today: string): Promise<WidgetDay[]> {
  const active = await getActiveRoutine(db);
  if (!active) return [];
  const [pending, rotation] = [await getPendingRoutine(db), await getRotation(db)];
  /** La rutina de una semana: la que viene o la del turno, si ya le toca. */
  const routineIn = async (weekStart: string) => {
    const id =
      pending && weekStart >= pending.from ? pending.routineId : rotation ? routineForWeek(rotation, weekStart) : null;
    const routine = id && id !== active.id ? await getRoutine(db, id) : null;
    return withSavedDays(db, routine ?? active, weekStart);
  };
  const muscles = new Map((await listExercises(db)).map((e) => [e.id, e.primaryMuscle]));
  const musclesOf = (day: RoutineDay): Muscle[] => [
    ...new Set(day.exercises.flatMap((e) => muscles.get(proposedOption(e).exerciseId) ?? [])),
  ];
  const pictures = await listPictures(db);
  const trained = await trainedDates(db, weekStartOf(today));
  const days: WidgetDay[] = [];
  let routine = await routineIn(weekStartOf(today));
  for (let i = 0; i < WIDGET_LOOK; i++) {
    const date = addDays(today, i);
    if (i && date === weekStartOf(date)) routine = await routineIn(date);
    const { todayDay: day, skippedToday } = await loadWeek(db, routine, date);
    if (day?.exercises.length) {
      const progress = await getDayProgress(db, day, date);
      const next = currentExercise(day.exercises, progress);
      days.push({
        date,
        kind: 'entreno',
        name: day.name,
        muscles: musclesOf(day),
        parts: day.exercises.map((e) => [Math.min(progress[e.id]?.done ?? 0, e.sets), e.sets]),
        next: next && {
          id: next.id,
          name: nameToday(next, progress),
          set: (progress[next.id]?.done ?? 0) + 1,
          of: next.sets,
          plan: formatSetsReps(next),
          picture: pictures.get((progress[next.id] ?? proposedOption(next)).exerciseId),
        },
        ...(!next && !i && { end: await howItWent(db, date) }),
      });
    } else if (skippedToday)
      days.push({ date, kind: 'saltado', name: skippedToday.name, muscles: musclesOf(skippedToday) });
    else days.push({ date, kind: 'descanso', trained: weekDates(weekStartOf(date)).map((d) => trained.has(d)) });
  }
  return days;
}
