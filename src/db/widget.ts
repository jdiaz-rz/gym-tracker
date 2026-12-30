// Lo que toca hoy y los próximos días, para el widget. Solo lee: no aplica cambios de rutina ni descargas pendientes.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from '@/domain/anatomy';
import { currentExercise, nameToday } from '@/domain/rest';
import { routineForWeek } from '@/domain/rotation';
import { type RoutineDay, formatSetsReps, proposedOption } from '@/domain/routine';
import { recordOf } from '@/domain/summary';
import { addDays, statusOf, weekStartOf } from '@/domain/week';
import { type Trained, WIDGET_LOOK, type WidgetDay } from '@/domain/widget';
import type { GymWeek } from '@/domain/widget-week';

import { listExercises } from './catalog';
import { routineText } from './factory-names';
import { listPictures } from './pictures';
import { getRotation } from './rotation';
import { getActiveRoutine, getRoutine } from './routine';
import { getPendingRoutine } from './routines';
import { getDayProgress } from './session';
import { loadSummary } from './summary';
import { loadWeek, withSavedDays } from './week';

type Session = { date: string; name: string | null; sets: number; muscles: Muscle[] };

/** Lo que se entrenó desde una fecha, del más nuevo al más viejo. */
async function sessionsSince(db: SQLiteDatabase, from: string): Promise<Session[]> {
  const rows = await db.getAllAsync<{ date: string; name: string | null; muscle: Muscle; sets: number }>(
    `SELECT se.date, d.name, e.primary_muscle AS muscle, COUNT(*) AS sets
     FROM session se JOIN exercise_set st ON st.session_id = se.id JOIN exercise e ON e.id = st.exercise_id
       LEFT JOIN routine_day d ON d.id = se.routine_day_id
     WHERE se.date >= ? GROUP BY se.id, e.primary_muscle ORDER BY se.date DESC`,
    from,
  );
  const days = new Map<string, Session>();
  for (const { date, name, muscle, sets } of rows) {
    const day = days.get(date) ?? { date, name: null, sets: 0, muscles: [] };
    day.name ??= name && routineText(name);
    day.sets += sets;
    if (!day.muscles.includes(muscle)) day.muscles.push(muscle);
    days.set(date, day);
  }
  return [...days.values()];
}

/** Lo último antes de un descanso, si fue hace menos de una semana, y lo demás de esa semana. */
function trainedBefore(sessions: Session[], date: string): Trained | null {
  const [last] = sessions.filter((s) => s.date <= date && s.date > addDays(date, -7));
  if (!last) return null;
  const others = sessions.filter((s) => s.date !== last.date && s.date >= weekStartOf(date) && s.date <= date);
  return { ...last, others: [...new Set(others.flatMap((s) => s.muscles))] };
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
  const sessions = await sessionsSince(db, addDays(today, -7));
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
        names: day.exercises.map((e) => nameToday(e, progress)),
        parts: day.exercises.map((e) => [Math.min(progress[e.id]?.done ?? 0, e.sets), e.sets]),
        next: next && {
          id: next.id,
          at: day.exercises.indexOf(next),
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
    else days.push({ date, kind: 'descanso', trained: trainedBefore(sessions, date) });
  }
  return days;
}

/** Los días de gimnasio de esta semana; null sin rutina. `today`: lo que dice el widget de hoy. */
export async function loadGymWeek(db: SQLiteDatabase, date: string, today?: WidgetDay): Promise<GymWeek | null> {
  const active = await getActiveRoutine(db);
  if (!active) return null;
  const { plan, done } = await loadWeek(db, await withSavedDays(db, active, weekStartOf(date)), date);
  const pending = today?.kind === 'entreno' && today.next !== null;
  return {
    planned: plan.flatMap((p) => p.date ?? []),
    fixed: active.mode !== 'ciclo',
    // Con la primera serie el día ya cuenta como hecho: hoy además tiene que haber terminado.
    complete: !pending && plan.every((p) => ['hecho', 'en_parte'].includes(statusOf(p, done, date))),
  };
}
