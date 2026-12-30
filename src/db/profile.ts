// Perfil en la base: el peso corporal va en su tabla (uno por fecha); lo demás son ajustes.
// Todo se queda en el celular y va en la copia de seguridad.
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  type BodyWeight,
  type Goal,
  type Level,
  type Profile,
  type Sex,
  parseGoal,
  parseLevel,
  parseSex,
} from '@/domain/profile';
import type { WeightUnit } from '@/domain/units';

import { editSnapshot } from './backup';
import { getSetting, setSetting } from './settings';

const KEYS = {
  goal: 'profile_goal',
  level: 'profile_level',
  unit: 'profile_unit',
  sex: 'profile_sex',
  birthDate: 'profile_birth_date',
  /** Antes solo se guardaba el año. Ya no se lee: se borra al cambiar la fecha o borrar el perfil. */
  oldBirthYear: 'profile_birth_year',
} as const;

async function setOrClear(db: SQLiteDatabase, key: string, value: string | null): Promise<void> {
  if (value === null) await db.runAsync(`DELETE FROM setting WHERE key = ?`, key);
  else await setSetting(db, key, value);
}

export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const [goal, level, unit, sex, birthDate, weights] = await Promise.all([
    getSetting(db, KEYS.goal),
    getSetting(db, KEYS.level),
    getSetting(db, KEYS.unit),
    getSetting(db, KEYS.sex),
    getSetting(db, KEYS.birthDate),
    listBodyWeights(db),
  ]);
  return {
    goal: parseGoal(goal),
    level: parseLevel(level),
    sex: parseSex(sex),
    birthDate,
    unit: unit === 'lb' ? 'lb' : 'kg',
    weight: weights.at(-1) ?? null,
  };
}

export const setGoal = (db: SQLiteDatabase, goal: Goal | null) => setOrClear(db, KEYS.goal, goal);
export const setLevel = (db: SQLiteDatabase, level: Level | null) => setOrClear(db, KEYS.level, level);
export const setSex = (db: SQLiteDatabase, sex: Sex | null) => setOrClear(db, KEYS.sex, sex);
export async function setBirthDate(db: SQLiteDatabase, date: string | null): Promise<void> {
  await setOrClear(db, KEYS.birthDate, date);
  await setOrClear(db, KEYS.oldBirthYear, null);
}
export const setBodyUnit = (db: SQLiteDatabase, unit: WeightUnit) => setSetting(db, KEYS.unit, unit);

/** Todo el historial de peso corporal, del más antiguo al más reciente. */
export async function listBodyWeights(db: SQLiteDatabase): Promise<BodyWeight[]> {
  const rows = await db.getAllAsync<{ date: string; weight_kg: number }>(
    `SELECT date, weight_kg FROM body_weight ORDER BY date`,
  );
  return rows.map((r) => ({ date: r.date, kg: r.weight_kg }));
}

/** Anota el peso de una fecha; si ya había uno ese día, lo corrige. */
export async function logBodyWeight(db: SQLiteDatabase, date: string, kg: number): Promise<void> {
  await db.runAsync(
    `INSERT INTO body_weight (date, weight_kg, created_at) VALUES (?, ?, ?)
     ON CONFLICT (date) DO UPDATE SET weight_kg = excluded.weight_kg`,
    date,
    kg,
    new Date().toISOString(),
  );
}

export async function deleteBodyWeight(db: SQLiteDatabase, date: string): Promise<void> {
  await db.runAsync(`DELETE FROM body_weight WHERE date = ?`, date);
}

/** Borra todo el historial de peso, también de lo guardado para «Deshacer importación». */
export async function deleteBodyWeights(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM body_weight`);
    await editSnapshot(db, (tables) => {
      tables.body_weight = [];
    });
  });
}

/**
 * Borra el perfil completo. También lo saca de lo guardado para "Deshacer importación", que si no lo traería
 * de vuelta. Los archivos de copia ya exportados no se pueden tocar desde aquí.
 */
export async function deleteProfile(db: SQLiteDatabase): Promise<void> {
  const keys: string[] = Object.values(KEYS);
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM body_weight`);
    for (const key of keys) await db.runAsync(`DELETE FROM setting WHERE key = ?`, key);
    await editSnapshot(db, (tables) => {
      tables.body_weight = [];
      tables.setting = (tables.setting ?? []).filter((r) => !keys.includes(String(r.key)));
    });
  });
}
