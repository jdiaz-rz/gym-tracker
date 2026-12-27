// Lo de todos los deportes juntos, leído de lo que ya guarda cada uno.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Activity, gymActivities } from '@/domain/all-sports';
import { gymCalories, outingCalories } from '@/domain/calories';
import type { Span } from '@/domain/month';
import { bodyOn } from '@/domain/profile';
import { OUTING_SPORTS } from '@/domain/sports';

import { firstTrainingDate } from './calendar';
import { calorieWeights } from './calories';
import { routineText } from './factory-names';
import { loadLifts } from './month';
import { firstOutingDate, listOutings } from './outings';
import { getNormalRest } from './rest';

/** En cuántos deportes hay algo anotado. */
export async function countSports(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT EXISTS (SELECT 1 FROM exercise_set) + (SELECT COUNT(DISTINCT sport) FROM outing) AS n`,
  );
  return row?.n ?? 0;
}

/** Desde cuándo se anota algo, en cualquier deporte. */
export async function firstActivityDate(db: SQLiteDatabase): Promise<string | null> {
  const firsts = [await firstTrainingDate(db)];
  for (const { id } of OUTING_SPORTS) firsts.push(await firstOutingDate(db, id));
  return firsts.reduce((a, b) => (a && b ? (a < b ? a : b) : (a ?? b)), null);
}

/** Todo lo que se hizo entre dos fechas (incluidas), de lo más viejo a lo más nuevo. */
export async function loadActivities(db: SQLiteDatabase, span: Span): Promise<Activity[]> {
  const { lifts, times } = await loadLifts(db, span.from, span.to);
  const days = await db.getAllAsync<{ date: string; name: string }>(
    `SELECT se.date, d.name FROM session se JOIN routine_day d ON d.id = se.routine_day_id
     WHERE se.date BETWEEN ? AND ?`,
    span.from,
    span.to,
  );
  const weights = (await calorieWeights(db)) ?? [];
  const rest = await getNormalRest(db);
  const kcalOf = (date: string, at: string[]) => {
    const kg = bodyOn(weights, date);
    return kg === null ? 0 : (gymCalories(at, rest, kg)?.kcal ?? 0);
  };
  const names = new Map(days.map((d) => [d.date, routineText(d.name)]));
  const all: Activity[] = gymActivities(lifts, times, names, kcalOf, span);
  for (const { id: sport, effort } of OUTING_SPORTS)
    for (const outing of await listOutings(db, sport, span.from, span.to))
      all.push({
        sport,
        outing,
        date: outing.date,
        sec: outing.durationSec,
        kcal: outingCalories(outing, effort, weights) ?? 0,
      });
  return all.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
