// Plan de salidas de cada deporte y lo que cambia solo una semana. Las reglas están en domain/outing-plan.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type AdviceState, NO_ADVICE, type PlanAdvice } from '@/domain/outing-advice';
import {
  type OutingKind,
  type PlanChange,
  type PlanValues,
  type PlannedOuting,
  collides,
  weekOutings,
} from '@/domain/outing-plan';
import { type Clock, clockCode, readClock } from '@/domain/outing-reminder';
import type { Weekday } from '@/domain/routine';
import type { OutingSportId } from '@/domain/sports';
import { weekStartOf } from '@/domain/week';

import { listOutings } from './outings';
import { getSetting, setSetting } from './settings';

/** Migración 31. Una salida por día de la semana; la segunda tabla guarda solo lo que se aparta del plan. */
export async function createOutingPlan(db: SQLiteDatabase): Promise<void> {
  const amount = `CHECK (distance_m > 0), duration_sec INTEGER CHECK (duration_sec > 0)`;
  await db.execAsync(`
    CREATE TABLE outing_plan (
      sport TEXT NOT NULL,
      weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
      kind TEXT NOT NULL,
      distance_m INTEGER ${amount},
      since TEXT NOT NULL,
      PRIMARY KEY (sport, weekday),
      CHECK ((distance_m IS NULL) <> (duration_sec IS NULL))
    );
    CREATE TABLE outing_plan_change (
      sport TEXT NOT NULL,
      week_start TEXT NOT NULL,
      weekday INTEGER NOT NULL,
      date TEXT,
      skipped INTEGER NOT NULL DEFAULT 0,
      kind TEXT,
      distance_m INTEGER ${amount},
      PRIMARY KEY (sport, week_start, weekday),
      FOREIGN KEY (sport, weekday) REFERENCES outing_plan (sport, weekday) ON DELETE CASCADE
    );
  `);
}

type Amount = { kind: OutingKind; distance_m: number | null; duration_sec: number | null };
const valuesOf = (r: Amount) => ({ kind: r.kind, distanceM: r.distance_m, durationSec: r.duration_sec }) as PlanValues;

export async function getOutingPlan(db: SQLiteDatabase, sport: OutingSportId): Promise<PlannedOuting[]> {
  const rows = await db.getAllAsync<Amount & { weekday: Weekday; since: string }>(
    `SELECT weekday, kind, distance_m, duration_sec, since FROM outing_plan WHERE sport = ? ORDER BY weekday`,
    sport,
  );
  return rows.map((r) => ({ ...valuesOf(r), weekday: r.weekday, since: r.since }));
}

/** Lo que cambió en la semana de esa fecha. */
export async function getPlanChanges(db: SQLiteDatabase, sport: OutingSportId, today: string): Promise<PlanChange[]> {
  const rows = await db.getAllAsync<
    Omit<Amount, 'kind'> & { kind: OutingKind | null; weekday: Weekday; date: string | null; skipped: number }
  >(
    `SELECT weekday, date, skipped, kind, distance_m, duration_sec FROM outing_plan_change
     WHERE sport = ? AND week_start = ?`,
    sport,
    weekStartOf(today),
  );
  return rows.map((r) => ({
    weekday: r.weekday,
    date: r.date,
    skipped: r.skipped === 1,
    values: r.kind === null ? null : valuesOf({ ...r, kind: r.kind }),
  }));
}

/**
 * Pone o cambia lo que toca un día, para todas las semanas. Lo que se había cambiado solo esta semana en ese
 * día se olvida, salvo a qué fecha se movió.
 */
export async function savePlanned(
  db: SQLiteDatabase,
  sport: OutingSportId,
  weekday: Weekday,
  v: PlanValues,
  today: string,
): Promise<void> {
  await db.withTransactionAsync(() => put(db, sport, weekday, v, today));
}

/** Lo mismo para varios días a la vez. */
export async function savePlannedDays(
  db: SQLiteDatabase,
  sport: OutingSportId,
  days: (PlanValues & { weekday: Weekday })[],
  today: string,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const d of days) await put(db, sport, d.weekday, d, today);
  });
}

/** Cambia el plan entero por otro. */
export async function replacePlan(
  db: SQLiteDatabase,
  sport: OutingSportId,
  days: (PlanValues & { weekday: Weekday })[],
  today: string,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM outing_plan WHERE sport = ?`, sport);
    for (const d of days) await put(db, sport, d.weekday, d, today);
  });
}

async function put(db: SQLiteDatabase, sport: OutingSportId, weekday: Weekday, v: PlanValues, today: string) {
  const week = weekStartOf(today);
  await db.runAsync(
    `INSERT INTO outing_plan (sport, weekday, kind, distance_m, duration_sec, since) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (sport, weekday) DO UPDATE SET
       kind = excluded.kind, distance_m = excluded.distance_m, duration_sec = excluded.duration_sec`,
    sport,
    weekday,
    v.kind,
    v.distanceM,
    v.durationSec,
    today,
  );
  await db.runAsync(
    `UPDATE outing_plan_change SET kind = NULL, distance_m = NULL, duration_sec = NULL
     WHERE sport = ? AND week_start = ? AND weekday = ?`,
    sport,
    week,
    weekday,
  );
  const plan = await getOutingPlan(db, sport);
  if (collides(weekOutings(plan, await getPlanChanges(db, sport, today), [], today)))
    await db.runAsync(`UPDATE outing_plan_change SET date = NULL WHERE sport = ? AND week_start = ?`, sport, week);
}

export async function removePlanned(db: SQLiteDatabase, sport: OutingSportId, weekday: Weekday): Promise<void> {
  await db.runAsync(`DELETE FROM outing_plan WHERE sport = ? AND weekday = ?`, sport, weekday);
}

/** Cambia algo solo esta semana; lo que no se pasa queda como estaba. */
export async function changeThisWeek(
  db: SQLiteDatabase,
  sport: OutingSportId,
  weekday: Weekday,
  today: string,
  change: Partial<Omit<PlanChange, 'weekday'>>,
): Promise<void> {
  const before = (await getPlanChanges(db, sport, today)).find((x) => x.weekday === weekday);
  const next = { date: null, skipped: false, values: null, ...before, ...change };
  await db.runAsync(
    `INSERT OR REPLACE INTO outing_plan_change (sport, week_start, weekday, date, skipped, kind, distance_m, duration_sec)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    sport,
    weekStartOf(today),
    weekday,
    next.date,
    next.skipped ? 1 : 0,
    next.values?.kind ?? null,
    next.values?.distanceM ?? null,
    next.values?.durationSec ?? null,
  );
}

/** Cuánto toca en varios días, solo esta semana. */
export async function setThisWeek(
  db: SQLiteDatabase,
  sport: OutingSportId,
  days: { weekday: Weekday; to: PlanValues }[],
  today: string,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const d of days) await changeThisWeek(db, sport, d.weekday, today, { values: d.to });
  });
}

/** Salta (o recupera) varias salidas de esta semana a la vez. */
export async function skipThisWeek(
  db: SQLiteDatabase,
  sport: OutingSportId,
  weekdays: Weekday[],
  today: string,
  skipped: boolean,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const d of weekdays) await changeThisWeek(db, sport, d, today, { skipped });
  });
}

const apartKey = (sport: OutingSportId) => `outing_apart_${sport}`;

/** Salidas de esta semana que la persona dijo que no eran del plan. */
export async function getApart(db: SQLiteDatabase, sport: OutingSportId, today: string): Promise<string[]> {
  const [week, ...ids] = ((await getSetting(db, apartKey(sport))) ?? '').split(' ');
  return week === weekStartOf(today) ? ids : [];
}

export async function addApart(db: SQLiteDatabase, sport: OutingSportId, id: string, today: string): Promise<void> {
  const ids = await getApart(db, sport, today);
  await setSetting(db, apartKey(sport), [weekStartOf(today), ...ids, id].join(' '));
}

const reminderKey = (sport: OutingSportId) => `outing_reminder_${sport}`;

/** A qué hora se recuerdan las salidas de un deporte; null si está apagado, como viene. */
export async function getReminder(db: SQLiteDatabase, sport: OutingSportId): Promise<Clock | null> {
  return readClock(await getSetting(db, reminderKey(sport)));
}

export async function saveReminder(db: SQLiteDatabase, sport: OutingSportId, at: Clock | null): Promise<void> {
  await setSetting(db, reminderKey(sport), at ? clockCode(at) : '');
}

/** Cuánto toca hoy, si está por hacer: con eso se avisa mientras se graba. */
export async function dueToday(db: SQLiteDatabase, sport: OutingSportId, today: string): Promise<PlanValues | null> {
  const [plan, changes, outings] = await Promise.all([
    getOutingPlan(db, sport),
    getPlanChanges(db, sport, today),
    listOutings(db, sport, today, today),
  ]);
  const due = weekOutings(plan, changes, outings, today).find((w) => w.date === today);
  return due?.status === 'pendiente' ? due.values : null;
}

const adviceKey = (sport: OutingSportId) => `outing_advice_${sport}`;

/** Qué sugerencias del plan ya se respondieron. */
export async function getAdviceState(db: SQLiteDatabase, sport: OutingSportId): Promise<AdviceState> {
  const saved = await getSetting(db, adviceKey(sport));
  return saved ? { ...NO_ADVICE, ...(JSON.parse(saved) as Partial<AdviceState>) } : NO_ADVICE;
}

/** Aplica una sugerencia, o la deja pasar; en los dos casos no se vuelve a hacer. */
export async function answerAdvice(
  db: SQLiteDatabase,
  sport: OutingSportId,
  advice: PlanAdvice,
  accepted: boolean,
  lastDate: string | null,
  today: string,
): Promise<void> {
  if (accepted && advice.kind === 'suave') await setThisWeek(db, sport, advice.days, today);
  else if (accepted)
    await savePlannedDays(
      db,
      sport,
      advice.days.map((d) => ({ ...d.to, weekday: d.weekday })),
      today,
    );
  const monday = weekStartOf(today);
  const before = await getAdviceState(db, sport);
  await setSetting(
    db,
    adviceKey(sport),
    JSON.stringify({
      week: monday,
      // Al volver de una pausa se empieza a contar otra vez.
      soft: advice.kind === 'subir' ? before.soft : monday,
      back: advice.kind === 'volver' ? lastDate : before.back,
    } satisfies AdviceState),
  );
}
