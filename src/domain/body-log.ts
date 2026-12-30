// Medidas y fotos del cuerpo: qué se mide, cómo se lee y de qué fecha es una foto. Funciones puras.
import type { Dict } from '@/i18n/es';

import { parseLoad, withoutDot } from './logging';
import { MIN_AGE, ageOn } from './profile';

export const MEASURES = ['cintura', 'pecho', 'brazo', 'cadera', 'muslo', 'pantorrilla'] as const;
export type MeasureKind = (typeof MEASURES)[number];
export type Measure = { date: string; cm: number };
export type Measures = Record<MeasureKind, Measure[]>;

export const POSES = ['frente', 'lado', 'espalda'] as const;
export type Pose = (typeof POSES)[number];
/** Una foto sin su imagen, que se lee aparte: juntas pesarían mucho. */
export type BodyPhoto = { id: string; date: string; pose: Pose };

/** Límites para atajar un número mal escrito. */
const MIN_CM = 10;
const MAX_CM = 250;

/** Centímetros escritos por la persona; null si no se entiende o no puede ser. */
export function parseCm(text: string): number | null {
  const cm = parseLoad(text);
  return cm !== null && cm >= MIN_CM && cm <= MAX_CM ? Math.round(cm * 10) / 10 : null;
}

/** Medio centímetro más o menos, sin salirse de lo que puede ser. */
export const stepCm = (cm: number, by: number): number =>
  Math.min(MAX_CM, Math.max(MIN_CM, Math.round((cm + by / 2) * 10) / 10));

export const cmNumber = (cm: number, t: Dict): string =>
  String(Math.round(cm * 10) / 10).replace('.', t.common.decimal);

/** "Bajó 2,5 cm": del primero al que se mira. Solo cuenta lo que cambió, sin decir si está bien o mal. */
export function changeText(from: number, to: number, t: Dict): string {
  const diff = Math.round((to - from) * 10) / 10;
  if (diff === 0) return t.bodyLog.same;
  return t.bodyLog[diff > 0 ? 'up' : 'down'](cmNumber(Math.abs(diff), t));
}

/** Solo para mayores de edad, y hay que saber la fecha de nacimiento. */
export const isAdult = (birthDate: string | null, date: string): boolean =>
  birthDate !== null && ageOn(birthDate, date) >= MIN_AGE;

/** El día en que se tomó una foto de la galería, según lo que anotó la cámara; si no se sabe, hoy. */
export function photoDate(taken: unknown, today: string): string {
  const m = typeof taken === 'string' ? /^(\d{4})[:-](\d{2})[:-](\d{2})/.exec(taken) : null;
  if (!m) return today;
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  return date >= '1990-01-01' && date <= today && !Number.isNaN(Date.parse(date)) ? date : today;
}

/** "10 de nov", y con el año si no es el de hoy. */
export function shortDay(date: string, today: string, t: Dict): string {
  const [y, m, d] = date.split('-').map(Number);
  return withoutDot(
    new Date(y, m - 1, d).toLocaleDateString(t.common.locale, {
      day: 'numeric',
      month: 'short',
      year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
    }),
  );
}

/** Las fotos por fecha, de la más nueva a la más vieja. */
export function photoDays(photos: BodyPhoto[]): { date: string; photos: BodyPhoto[] }[] {
  const days = new Map<string, BodyPhoto[]>();
  for (const p of photos) days.set(p.date, [...(days.get(p.date) ?? []), p]);
  return [...days]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, list]) => ({
      date,
      photos: list.sort((a, b) => POSES.indexOf(a.pose) - POSES.indexOf(b.pose)),
    }));
}
