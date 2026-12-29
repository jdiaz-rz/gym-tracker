// La racha y los logros, leídos de lo anotado. La meta y las pausas se guardan en los ajustes.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Achievements, type Earned, achievements, outingAchievements } from '@/domain/achievements';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { type GoalChange, type StreakWeek, goalOf, streakWeeks, suggestedGoal, withGoal } from '@/domain/streak';
import { addDays, weekStartOf } from '@/domain/week';

import { loadLifts } from './month';
import { allOutings, getOuting } from './outings';
import { deloadDates } from './progress';
import { getActiveRoutine } from './routine';
import { getSetting, setSetting } from './settings';

const GOAL = 'streak_goal';
const PAUSED = 'streak_paused';
const EVER = '0000-01-01';

/** `auto`: sigue a la rutina. */
type SavedGoal = { auto: boolean; list: GoalChange[] };

export type Streak = {
  /** De la más vieja a la de hoy; vacía si nunca se ha entrenado. */
  weeks: StreakWeek[];
  goal: number;
  /** La que sale de la rutina. */
  suggested: number;
  paused: Set<string>;
  goals: GoalChange[];
};

async function readGoal(db: SQLiteDatabase, suggested: number, monday: string): Promise<GoalChange[]> {
  const text = await getSetting(db, GOAL);
  const saved: SavedGoal = text ? JSON.parse(text) : { auto: true, list: [] };
  if (!saved.auto || (saved.list.length && goalOf(saved.list, monday) === suggested)) return saved.list;
  // Cambió la rutina: la meta nueva vale desde esta semana, y las de antes quedan como estaban.
  const list = withGoal(saved.list, saved.list.length ? monday : EVER, suggested);
  await setSetting(db, GOAL, JSON.stringify({ auto: true, list }));
  return list;
}

async function readPaused(db: SQLiteDatabase): Promise<Set<string>> {
  return new Set(JSON.parse((await getSetting(db, PAUSED)) ?? '[]') as string[]);
}

/** Los lunes de las semanas con descarga, también si esa semana no se fue. */
async function deloadWeeks(db: SQLiteDatabase): Promise<Set<string>> {
  const weeks = new Set([...(await deloadDates(db))].map(weekStartOf));
  const rows = await db.getAllAsync<{ start: string; end: string | null }>(`SELECT start, end FROM deload`);
  for (const { start, end } of rows) {
    for (let monday = weekStartOf(start); monday <= (end ?? start); monday = addDays(monday, 7)) weeks.add(monday);
  }
  return weeks;
}

export async function loadStreak(db: SQLiteDatabase, today: string): Promise<Streak> {
  const monday = weekStartOf(today);
  const suggested = suggestedGoal(await getActiveRoutine(db));
  const goals = await readGoal(db, suggested, monday);
  const paused = await readPaused(db);
  const rows = await db.getAllAsync<{ date: string }>(
    `SELECT DISTINCT se.date FROM session se WHERE EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
  );
  const trained = rows.map((r) => r.date);
  const weeks = streakWeeks({ trained, goals, deloads: await deloadWeeks(db), paused, today });
  return { weeks, goal: goalOf(goals, monday), suggested, paused, goals };
}

/** Desde esta semana. Si es la que sale de la rutina, vuelve a seguirla. */
export async function saveStreakGoal(db: SQLiteDatabase, days: number, today: string): Promise<void> {
  const monday = weekStartOf(today);
  const suggested = suggestedGoal(await getActiveRoutine(db));
  const list = withGoal(await readGoal(db, suggested, monday), monday, days);
  await setSetting(db, GOAL, JSON.stringify({ auto: days === suggested, list }));
}

export async function pauseWeek(db: SQLiteDatabase, monday: string, on: boolean): Promise<void> {
  const paused = await readPaused(db);
  if (on) paused.add(monday);
  else paused.delete(monday);
  await setSetting(db, PAUSED, JSON.stringify([...paused].sort()));
}

export async function loadAchievements(db: SQLiteDatabase, weeks: StreakWeek[], today: string): Promise<Achievements> {
  const { lifts } = await loadLifts(db, EVER, today);
  const outings: Parameters<typeof achievements>[2] = {};
  for (const { id } of OUTING_SPORTS) outings[id] = await allOutings(db, id);
  return achievements(lifts, weeks, outings);
}

/** Los del gimnasio que se consiguieron en una fecha. */
export async function gymAchievementsOn(db: SQLiteDatabase, date: string): Promise<Earned[]> {
  const { weeks } = await loadStreak(db, date);
  const { lifts } = await loadLifts(db, EVER, date);
  return achievements(lifts, weeks, {}).earned.filter((a) => a.date === date);
}

/** Los kilómetros redondos a los que se llegó con una salida. */
export async function outingAchievementsOf(db: SQLiteDatabase, id: string): Promise<Earned[]> {
  const outing = await getOuting(db, id);
  const sport = outingSport(outing?.sport)?.id;
  if (!sport) return [];
  return outingAchievements(sport, await allOutings(db, sport)).earned.filter((a) => a.id === id);
}
