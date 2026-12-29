// Lo que lleva la imagen de un entreno (AAAA-MM-DD), un mes (AAAA-MM) o un año (AAAA), y cómo la quiere la persona.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { readMonth } from '@/domain/calendar';
import { type GymLook, readGymLook } from '@/domain/gym-image';
import type { GymImageData, GymItem } from '@/domain/gym-image-pick';
import { type MonthLift, type Span, inside, monthRises, monthSpan } from '@/domain/month';
import { bestSet, topSet } from '@/domain/records';
import { type DayLift, type DayRecord, recordOf, volumeKg } from '@/domain/summary';
import { readYear, yearRises, yearSpan } from '@/domain/year';

import { loadDayHistory } from './calendar';
import { variantName } from './factory-names';
import { loadMonth } from './month';
import { getSetting, setSetting } from './settings';
import { loadSummary } from './summary';
import { loadYear } from './year';

type Done = Pick<DayLift, 'exerciseId' | 'exerciseName' | 'variantId' | 'unit' | 'rule' | 'sets'> & { kg: number };
type Extra = { id: string; name: string; primary_muscle: Muscle; secondary_muscles: string };

/** Los ejercicios como los usa la imagen. El que se hizo con dos equipos lleva el equipo en el nombre. */
async function itemsOf(db: SQLiteDatabase, lifts: Done[], date: string): Promise<GymItem[]> {
  const rows = await db.getAllAsync<Extra>(
    `SELECT v.id, v.name, e.primary_muscle, e.secondary_muscles FROM variant v JOIN exercise e ON e.id = v.exercise_id
     WHERE v.id IN (${lifts.map(() => '?').join(',')})`,
    ...lifts.map((l) => l.variantId),
  );
  const extra = new Map(rows.map((r) => [r.id, r]));
  return lifts.flatMap((l) => {
    const more = extra.get(l.variantId);
    if (!more) return [];
    const twice = lifts.filter((o) => o.exerciseId === l.exerciseId).length > 1;
    const assisted = l.rule.kind === 'ayuda';
    return [
      {
        id: l.variantId,
        name: twice ? `${l.exerciseName} (${variantName(l.variantId, more.name)})` : l.exerciseName,
        unit: l.unit,
        assisted,
        timed: l.rule.kind === 'tiempo',
        primary: more.primary_muscle,
        secondary: more.secondary_muscles.split('|').filter(isMuscle),
        sets: l.sets.length,
        kg: l.kg,
        best: bestSet(l.sets, l.rule, date) ?? l.sets[0] ?? null,
        top: topSet(l.sets, assisted),
      },
    ];
  });
}

/** Lo hecho entre dos fechas, del ejercicio con más series al que menos. */
const doneIn = (lifts: MonthLift[], span: Span): Done[] =>
  lifts
    .flatMap((l) => {
      const sets = l.sets.filter((s) => inside(span, s.date));
      const kg = sets.reduce((n, s) => n + volumeKg([{ ...l, sets: [s], bodyKg: l.bodyKg(s.date) }]), 0);
      return sets.length ? [{ ...l, sets, kg }] : [];
    })
    .sort((a, b) => b.sets.length - a.sets.length);

const recordsOf = (rises: DayRecord[]) => rises.map((r) => ({ id: r.lift.variantId, set: r.now }));

/** Null si ese día, ese mes o ese año no tiene series. */
export async function loadGymImage(db: SQLiteDatabase, key: string, today: string): Promise<GymImageData | null> {
  const at = readMonth(key);
  if (at) {
    const month = await loadMonth(db, at.year, at.month, today);
    const span = monthSpan(at.year, at.month, today);
    if (!month?.gym.now.days || !span) return null;
    return {
      kind: 'mes',
      ...at,
      days: month.gym.now.days,
      minutes: month.gym.now.minutes,
      items: await itemsOf(db, doneIn(month.lifts, span), span.to),
      records: recordsOf(monthRises(month.lifts, at, today)),
    };
  }
  const year = readYear(key);
  if (year) {
    const data = await loadYear(db, year, today);
    const span = yearSpan(year, today);
    if (!data?.gym.now.days || !span) return null;
    return {
      kind: 'anio',
      year,
      days: data.gym.now.days,
      minutes: data.gym.now.minutes,
      items: await itemsOf(db, doneIn(data.lifts, span), span.to),
      records: recordsOf(yearRises(data.lifts, year, today)),
    };
  }
  const day = await loadSummary(db, key);
  if (!day.lifts.length) return null;
  const { dayName } = await loadDayHistory(db, key);
  const done = day.lifts.map((l) => ({ ...l, kg: volumeKg([l]) }));
  return {
    kind: 'dia',
    date: key,
    name: dayName,
    minutes: day.time?.minutes ?? 0,
    items: await itemsOf(db, done, key),
    records: day.lifts.flatMap((l) => {
      const record = recordOf(l, key);
      return record ? [{ id: l.variantId, set: record.now }] : [];
    }),
    ranks: day.ranks.filter((r) => r.kind === 'subio' || r.kind === 'primero'),
  };
}

const LOOK = 'gym_image';
export const getGymLook = async (db: SQLiteDatabase): Promise<GymLook> => readGymLook(await getSetting(db, LOOK));
export const saveGymLook = (db: SQLiteDatabase, look: GymLook) => setSetting(db, LOOK, JSON.stringify(look));
