// Descanso normal: el tiempo que vale para todo ejercicio que no tenga uno propio.
import type { SQLiteDatabase } from 'expo-sqlite';

import { NORMAL_REST_SEC, clampRest } from '@/domain/rest';

import { getSetting, setSetting } from './settings';

const KEY = 'rest_normal';

/**
 * Los descansos eran un rango (columnas `rest_min_sec` y `rest_max_sec`, que ya no se leen). Este es el par que se
 * escribe para llenarlas; junto con el otro rango de fábrica significa "sin tiempo propio".
 */
export const NO_OWN_REST = [60, 90] as const;

export async function getNormalRest(db: SQLiteDatabase): Promise<number> {
  const sec = Number(await getSetting(db, KEY));
  return sec > 0 ? clampRest(sec) : NORMAL_REST_SEC;
}

export async function setNormalRest(db: SQLiteDatabase, sec: number): Promise<void> {
  await setSetting(db, KEY, String(clampRest(sec)));
}

/**
 * Deja un tiempo fijo donde la persona había traído un rango suyo (con una IA): el menor, que era el que usaba el
 * temporizador. Los rangos de fábrica pasan al descanso normal. Se repite al importar una copia vieja.
 */
export async function fixRestRanges(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(
    `UPDATE scheduled_exercise SET rest_sec = rest_min_sec
     WHERE rest_sec IS NULL
       AND NOT (rest_min_sec = 60 AND rest_max_sec = 90) AND NOT (rest_min_sec = 120 AND rest_max_sec = 180)`,
  );
}
