// Las salidas planeadas y hechas de cada deporte, para los widgets. Solo lee.
import type { SQLiteDatabase } from 'expo-sqlite';

import { weekOutings } from '@/domain/outing-plan';
import { OUTING_SPORTS, type SportId } from '@/domain/sports';
import { addDays, weekStartOf } from '@/domain/week';
import { type SportOutings, outlineOf } from '@/domain/widget-card';

import { getOutingPlan, getPlanChanges } from './outing-plan';
import { getTrack, lastOutings, listOutings } from './outings';

/** Con el deporte que se está viendo primero. */
export async function loadSportOutings(db: SQLiteDatabase, today: string, current: SportId): Promise<SportOutings[]> {
  const monday = weekStartOf(today);
  const sports = [...OUTING_SPORTS].sort((a, b) => Number(b.id === current) - Number(a.id === current));
  const all: SportOutings[] = [];
  for (const sport of sports) {
    const plan = await getOutingPlan(db, sport.id);
    const done = await listOutings(db, sport.id, monday, addDays(monday, 6));
    const planned = weekOutings(plan, await getPlanChanges(db, sport.id, today), done, today);
    // Las que siguen, para saber qué viene aunque ya no quede nada esta semana.
    for (const start of [addDays(monday, 7), addDays(monday, 14)])
      planned.push(...weekOutings(plan, await getPlanChanges(db, sport.id, start), [], start));
    const longest = done
      .filter((o) => o.date === today && o.hasPath)
      .sort((a, b) => (b.distanceM ?? 0) - (a.distanceM ?? 0))[0];
    const track = longest && (await getTrack(db, longest.id));
    const [last = null] = await lastOutings(db, sport.id, 1);
    all.push({ sport, planned, done, last, route: track ? outlineOf(track.path) : null });
  }
  return all;
}
