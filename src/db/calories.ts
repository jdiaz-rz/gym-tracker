// Calorías de un día y de las salidas. No se guardan: salen del peso, el tiempo y la distancia que ya están anotados.
import type { SQLiteDatabase } from 'expo-sqlite';

import { gymCalories, outingCalories } from '@/domain/calories';
import { type BodyWeight, bodyOn } from '@/domain/profile';
import { OUTING_SPORTS } from '@/domain/sports';

import { listOutings } from './outings';
import { listBodyWeights } from './profile';
import { getNormalRest } from './rest';
import { getSetting } from './settings';
import { listWarmups } from './warmup';

/** '0' = no se muestran. */
export const CALORIES_KEY = 'calories';

/** El peso con que se calculan (vacío si no se ha anotado), o null si la persona las quitó en Ajustes. */
export async function calorieWeights(db: SQLiteDatabase): Promise<BodyWeight[] | null> {
  return (await getSetting(db, CALORIES_KEY)) === '0' ? null : listBodyWeights(db);
}

export type DayCalories =
  | { kind: 'sin_peso' }
  /** `outings`: lo de las salidas de ese día, si hubo. */
  | { kind: 'listo'; gym: number; guessed: boolean; outings: number };

/** Lo de un día con entreno; null si no hubo series o si están apagadas. */
export async function loadDayCalories(db: SQLiteDatabase, date: string): Promise<DayCalories | null> {
  const weights = await calorieWeights(db);
  if (!weights) return null;
  const sets = await db.getAllAsync<{ at: string }>(
    `SELECT st.created_at AS at FROM exercise_set st JOIN session se ON se.id = st.session_id WHERE se.date = ?`,
    date,
  );
  if (!sets.length) return null;
  const kg = bodyOn(weights, date);
  if (kg === null) return { kind: 'sin_peso' };
  const times = [...sets.map((s) => s.at), ...(await listWarmups(db, date)).map((w) => w.createdAt)];
  const gym = gymCalories(times, await getNormalRest(db), kg)!;
  let outings = 0;
  for (const sport of OUTING_SPORTS) {
    for (const o of await listOutings(db, sport.id, date, date))
      outings += outingCalories(o, sport.effort, weights) ?? 0;
  }
  return { kind: 'listo', gym: gym.kcal, guessed: gym.guessed, outings };
}
