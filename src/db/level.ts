// El nivel, leído de lo anotado en todos los deportes. Lo único que se guarda es si se muestra.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Gain, gainsOf } from '@/domain/level';

import { getSetting } from './settings';
import { loadAchievements, loadStreak } from './streak';

export const LEVEL_SHOWN = 'level_shown';

export async function loadGains(db: SQLiteDatabase, today: string): Promise<Gain[]> {
  const { weeks, goals } = await loadStreak(db, today);
  const { earned } = await loadAchievements(db, weeks, today);
  const gym = await db.getAllAsync<{ date: string }>(
    `SELECT DISTINCT se.date FROM session se WHERE EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
  );
  const outings = await db.getAllAsync<{ date: string }>(`SELECT DISTINCT date FROM outing`);
  return gainsOf({ gym: gym.map((r) => r.date), outings: outings.map((r) => r.date), goals, earned, today });
}

export const isLevelShown = async (db: SQLiteDatabase) => (await getSetting(db, LEVEL_SHOWN)) !== '0';
