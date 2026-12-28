// «Tengo menos»: qué trabaja cada ejercicio de hoy, el ritmo de la persona y lo recortado, para poder devolverlo.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import type { ExerciseKind } from '@/domain/catalog';
import type { RoutineDay } from '@/domain/routine';
import {
  SET_SEC,
  type ShortExercise,
  type Trim,
  type Work,
  minutesLeft,
  paceOf,
  trimItems,
  untrimItems,
} from '@/domain/short-day';
import { workTime } from '@/domain/summary';
import type { TodayItem } from '@/domain/today';
import { addDays } from '@/domain/week';

import { getNormalRest } from './rest';
import { getSetting, setSetting } from './settings';
import { saveItems } from './today';

const KEY = 'short_day';
/** Entrenos que cuentan para el ritmo: los últimos con estas series o más, de estos días. */
const LAST = 6;
const ENOUGH_SETS = 8;
const DAYS = 56;

async function loadWorks(db: SQLiteDatabase): Promise<Map<string, Work>> {
  const rows = await db.getAllAsync<{ id: string; kind: ExerciseKind; primary: Muscle; secondary: string }>(
    `SELECT id, kind, primary_muscle AS "primary", secondary_muscles AS secondary FROM exercise`,
  );
  return new Map(
    rows.map((r) => [r.id, { kind: r.kind, primary: r.primary, secondary: r.secondary.split('|').filter(isMuscle) }]),
  );
}

type SetRow = {
  session: string;
  at: string;
  slot: string;
  reps: number;
  timed: number;
  rest: number | null;
  pair: number | null;
};

export async function loadPace(db: SQLiteDatabase, today: string): Promise<number> {
  const normal = await getNormalRest(db);
  const rows = await db.getAllAsync<SetRow>(
    `SELECT st.session_id AS session, st.created_at AS at, COALESCE(st.scheduled_exercise_id, st.exercise_id) AS slot,
            st.reps, e.timed, x.rest_sec AS rest, x.superset_group AS pair
     FROM exercise_set st JOIN exercise e ON e.id = st.exercise_id
       LEFT JOIN scheduled_exercise x ON x.id = st.scheduled_exercise_id
     WHERE st.session_id IN (
       SELECT se.id FROM session se JOIN exercise_set s ON s.session_id = se.id
       WHERE se.date < ? AND se.date >= ? AND se.deload = 0
       GROUP BY se.id HAVING COUNT(*) >= ? ORDER BY se.date DESC LIMIT ?)
     ORDER BY st.created_at`,
    today,
    addDays(today, -DAYS),
    ENOUGH_SETS,
    LAST,
  );
  const workouts = [...new Set(rows.map((r) => r.session))].map((session) => {
    const sets = rows.filter((r) => r.session === session);
    const slots = new Map<string, ShortExercise>();
    for (const s of sets) {
      const was = slots.get(s.slot);
      const setSec = s.timed ? s.reps : SET_SEC;
      if (was) slots.set(s.slot, { ...was, sets: was.sets + 1 });
      else
        slots.set(s.slot, {
          id: s.slot,
          sets: 1,
          done: 0,
          setSec,
          restSec: s.rest ?? normal,
          group: s.pair,
          work: null,
        });
    }
    // Las horas son de cuando se guardó cada serie: falta lo que duró la primera.
    const first = slots.get(sets[0].slot)!.setSec / 60;
    return { minutes: workTime(sets.map((s) => s.at))!.minutes + first, expected: minutesLeft([...slots.values()]) };
  });
  return paceOf(workouts);
}

/** `trims`: lo recortado hoy, o null si el día va completo. */
export type ShortDayInfo = { works: Map<string, Work>; pace: number; trims: Trim[] | null };

export async function loadShortDay(
  db: SQLiteDatabase,
  day: Pick<RoutineDay, 'id'>,
  date: string,
): Promise<ShortDayInfo> {
  const [works, pace, trims] = await Promise.all([loadWorks(db), loadPace(db, date), loadTrims(db, day.id, date)]);
  return { works, pace, trims };
}

async function loadTrims(db: SQLiteDatabase, dayId: string, date: string): Promise<Trim[] | null> {
  const saved = JSON.parse((await getSetting(db, KEY)) || 'null') as {
    date: string;
    dayId: string;
    trims: Trim[];
  } | null;
  return saved?.date === date && saved.dayId === dayId ? saved.trims : null;
}

/** Solo hoy: la rutina no cambia. */
export async function shortenDay(
  db: SQLiteDatabase,
  { date, day, items, fitted }: { date: string; day: RoutineDay; items: TodayItem[]; fitted: ShortExercise[] },
): Promise<void> {
  const cut = trimItems(items, day.exercises, fitted);
  if (!cut.trims.length) return;
  await saveItems(db, date, day.id, cut.items);
  await setSetting(db, KEY, JSON.stringify({ date, dayId: day.id, trims: cut.trims }));
}

export async function restoreDay(db: SQLiteDatabase, date: string, dayId: string, items: TodayItem[]): Promise<void> {
  const trims = await loadTrims(db, dayId, date);
  if (trims) await saveItems(db, date, dayId, untrimItems(items, trims));
  await setSetting(db, KEY, '');
}
