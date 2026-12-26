// Calorías aproximadas: lo que se gasta de más por moverse, sin lo que se gastaría en reposo en ese rato.
// Cada actividad gasta un múltiplo de lo que se gasta quieto (1), según el Compendio de Actividades Físicas 2024
// (pacompendium.com). Son promedios de mucha gente: siempre se muestran como aproximadas y redondeadas.
import type { Outing } from './outings';
import { type BodyWeight, bodyOn } from './profile';
import { workTime } from './summary';

/** Gasto a cada velocidad: [km/h, veces lo que se gasta quieto]. Entre dos puntos se saca el intermedio. */
export type EffortBySpeed = readonly (readonly [number, number])[];

/** Hasta unos 6 km/h son los valores de caminar; de ahí en adelante, los de correr. En plano. */
export const ON_FOOT: EffortBySpeed = [
  [2.7, 2.3],
  [3.5, 2.8],
  [4, 3],
  [5, 3.8],
  [6, 4.8],
  [6.6, 6.5],
  [7.3, 7.8],
  [8.2, 8.5],
  [9.1, 9],
  [9.9, 9.3],
  [10.8, 10.5],
  [11.3, 11],
  [12.1, 11.8],
  [12.9, 12],
  [13.8, 12.5],
  [14.5, 13],
  [15.2, 14.8],
  [16.1, 14.8],
  [17.7, 16.8],
  [19.3, 18.5],
  [20.9, 19.8],
];

/** Caminar, también muy rápido: a la misma velocidad gasta menos que correr. En plano. */
export const WALKING: EffortBySpeed = [
  [2.7, 2.3],
  [3.5, 2.8],
  [4, 3],
  [5, 3.8],
  [6, 4.8],
  [6.8, 5.5],
  [7.6, 7],
  [8.4, 8.5],
];

/** En plano y sin viento: con mucha subida se queda corto. */
export const BY_BIKE: EffortBySpeed = [
  [8.9, 3.5],
  [15.1, 5.8],
  [17.6, 6.8],
  [20.8, 8],
  [24.1, 10],
  [28.2, 12],
  [32.2, 16.8],
];

/**
 * Pesas con varios ejercicios de 8 a 15 repeticiones, contando los descansos. En un laboratorio, 34 minutos así dieron
 * 3,4 (Sensors 2026, 26(8), 2526); un reloj marcó casi el doble de lo medido.
 */
const LIFTING = 3.5;
/** Lo que dura una serie. */
const SET_SEC = 40;

export function effortAt(kmh: number, table: EffortBySpeed): number {
  const next = table.findIndex(([speed]) => speed >= kmh);
  if (next === 0) return table[0][1];
  if (next === -1) return table[table.length - 1][1];
  const [s0, e0] = table[next - 1];
  const [s1, e1] = table[next];
  return e0 + ((e1 - e0) * (kmh - s0)) / (s1 - s0);
}

/** Sin el 1 de estar quieto. Una caloría por kilo y por hora es lo que se gasta en reposo. */
const spent = (effort: number, kg: number, sec: number) => ((effort - 1) * kg * sec) / 3600;

/** Lo de una salida, o null sin distancia o sin un peso anotado. */
export function outingCalories(
  o: Pick<Outing, 'date' | 'distanceM' | 'durationSec'>,
  table: EffortBySpeed | null,
  weights: BodyWeight[],
): number | null {
  const kg = bodyOn(weights, o.date);
  if (kg === null || !table || !o.distanceM || o.durationSec <= 0) return null;
  return spent(effortAt((o.distanceM / o.durationSec) * 3.6, table), kg, o.durationSec);
}

/**
 * Lo de un entreno. `times`: cuándo se guardó cada serie. Si se anotaron todas juntas, ese tiempo no dice nada: se usa lo
 * que suele durar ese número de series con el descanso de la persona (`guessed`).
 */
export function gymCalories(times: string[], restSec: number, kg: number): { kcal: number; guessed: boolean } | null {
  const time = workTime(times);
  if (!time) return null;
  const usual = times.length * SET_SEC + (times.length - 1) * restSec;
  // La mitad: las biseries y quien descansa poco van más rápido de lo usual, y eso sí es de verdad.
  const guessed = time.minutes * 60 < usual / 2;
  return { kcal: spent(LIFTING, kg, guessed ? usual : time.minutes * 60), guessed };
}

/** Como se muestra: de 10 en 10. Más exacto sería inventar. */
export const roundCalories = (kcal: number): number => Math.round(kcal / 10) * 10;
