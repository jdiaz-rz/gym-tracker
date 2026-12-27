// Lo que lleva la imagen de un entreno (AAAA-MM-DD) o de un mes (AAAA-MM), y cómo la quiere la persona.
import type { SQLiteDatabase } from 'expo-sqlite';

import { readMonth } from '@/domain/calendar';
import { type GymImageData, type GymLook, readGymLook } from '@/domain/gym-image';
import { muscleEdges } from '@/domain/month';
import { recordOf, volumeKg } from '@/domain/summary';

import { loadDayHistory } from './calendar';
import { loadMonth } from './month';
import { getSetting, setSetting } from './settings';
import { loadSummary } from './summary';

/** Null si ese día o ese mes no tiene series. */
export async function loadGymImage(db: SQLiteDatabase, key: string, today: string): Promise<GymImageData | null> {
  const at = readMonth(key);
  if (at) {
    const month = await loadMonth(db, at.year, at.month, today);
    if (!month?.gym.now.days) return null;
    const { now, risen, work } = month.gym;
    const muscles = muscleEdges(work)
      .most.slice(0, 3)
      .map((m) => m.muscle);
    return {
      kind: 'mes',
      ...at,
      days: now.days,
      sets: now.sets,
      minutes: now.minutes,
      kg: now.kg,
      muscles,
      records: risen,
    };
  }
  const day = await loadSummary(db, key);
  if (!day.lifts.length) return null;
  const { dayName } = await loadDayHistory(db, key);
  return {
    kind: 'dia',
    date: key,
    name: dayName,
    sets: day.lifts.reduce((n, l) => n + l.sets.length, 0),
    minutes: day.time?.minutes ?? 0,
    kg: Math.round(volumeKg(day.lifts)),
    muscles: day.muscles,
    records: day.lifts.flatMap((l) => recordOf(l, key) ?? []),
    rank: day.ranks.find((r) => r.kind === 'subio' || r.kind === 'primero') ?? null,
    lifts: day.lifts,
  };
}

const LOOK = 'gym_image';
export const getGymLook = async (db: SQLiteDatabase): Promise<GymLook> => readGymLook(await getSetting(db, LOOK));
export const saveGymLook = (db: SQLiteDatabase, look: GymLook) => setSetting(db, LOOK, JSON.stringify(look));
