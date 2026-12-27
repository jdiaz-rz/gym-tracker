// Lo que toca hoy y los próximos días, para el widget. Solo lee: no aplica cambios de rutina ni descargas pendientes.
import type { SQLiteDatabase } from 'expo-sqlite';

import { currentExercise, nameToday } from '@/domain/rest';
import { routineForWeek } from '@/domain/rotation';
import { addDays, weekStartOf } from '@/domain/week';
import { WIDGET_LOOK, type WidgetDay } from '@/domain/widget';

import { getRotation } from './rotation';
import { getActiveRoutine, getRoutine } from './routine';
import { getPendingRoutine } from './routines';
import { getDayProgress } from './session';
import { loadWeek, withSavedDays } from './week';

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
        done: day.exercises.reduce((n, e) => n + (progress[e.id]?.done ?? 0), 0),
        total: day.exercises.reduce((n, e) => n + e.sets, 0),
        next: next && nameToday(next, progress),
      });
    } else days.push(skippedToday ? { date, kind: 'saltado', name: skippedToday.name } : { date, kind: 'descanso' });
  }
  return days;
}
