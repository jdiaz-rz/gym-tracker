// Lee lo que se necesita para el resumen de un año. Se calcula al abrir, no se guarda.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { MonthLift } from '@/domain/month';
import { type OutingTotals, totalsOf } from '@/domain/outings';
import { OUTING_SPORTS, type OutingSportId } from '@/domain/sports';
import {
  type BodyRanks,
  type YearSummary,
  bodyStart,
  yearRange,
  yearSpan,
  yearSummary,
  yearToOffer,
} from '@/domain/year';

import { firstTrainingDate } from './calendar';
import { MONTH_OFFER_KEY, loadLifts } from './month';
import { listOutings } from './outings';
import { ranksAt } from './ranks';
import { getSetting, setSetting } from './settings';
import { loadStreak } from './streak';

export type YearBody = {
  now: BodyRanks;
  /** Cómo estaba al empezar, o en el primer mes; null si no hay contra qué comparar. */
  then: { kind: 'anio' | 'mes'; ranks: BodyRanks } | null;
};

export type YearData = {
  gym: YearSummary;
  lifts: MonthLift[];
  first: string | null;
  /** Null sin perfil: no hay rangos. */
  body: YearBody | null;
  /** Solo los deportes con salidas ese año. */
  outings: { sport: OutingSportId; totals: OutingTotals }[];
};

/** Null si el año no ha llegado. */
export async function loadYear(db: SQLiteDatabase, year: number, today: string): Promise<YearData | null> {
  const span = yearSpan(year, today);
  if (!span) return null;
  const { from, to } = yearRange(year);
  const first = await firstTrainingDate(db);
  // Todas las de antes también: dicen qué era récord en su momento.
  const { lifts, times } = await loadLifts(db, first && first < from ? first : from, to);
  const { weeks } = await loadStreak(db, today);
  const gym = yearSummary(lifts, times, weeks, first, year, today)!;
  const start = bodyStart(first, span);
  const ranks = await ranksAt(db, start ? [start.date, span.to] : [span.to]);
  const outings = [];
  for (const { id: sport } of OUTING_SPORTS) {
    const totals = totalsOf(await listOutings(db, sport, from, to));
    if (totals.count) outings.push({ sport, totals });
  }
  const body = ranks && { now: ranks.at(-1)!, then: start && { kind: start.kind, ranks: ranks[0] } };
  return { gym, lifts, first, body, outings };
}

const SEEN = 'year_seen';

/** Ya se vio el resumen de ese año, o se cerró su aviso. No borra uno más nuevo. */
export async function markYearSeen(db: SQLiteDatabase, year: number): Promise<void> {
  if (String(year) > ((await getSetting(db, SEEN)) ?? '')) await setSetting(db, SEEN, String(year));
}

/** El año que acabó, para ofrecer su resumen en enero: si se entrenó y todavía no se ha visto. */
export async function getYearOffer(db: SQLiteDatabase, today: string): Promise<number | null> {
  const year = yearToOffer(today);
  if (!year || (await getSetting(db, MONTH_OFFER_KEY)) === '0') return null;
  if (String(year) <= ((await getSetting(db, SEEN)) ?? '')) return null;
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT EXISTS (SELECT 1 FROM exercise_set st JOIN session se ON se.id = st.session_id
                    WHERE se.date LIKE ?) AS n`,
    `${year}-%`,
  );
  return row?.n === 1 ? year : null;
}
