// Los logros: metas redondas que se alcanzan una vez. Salen de lo anotado, con la fecha en que se consiguieron, y no se
// guardan: si se borra lo que los hizo, se van. Funciones puras.
import type { MonthLift } from './month';
import type { Outing } from './outings';
import { recordIds } from './records';
import { OUTING_SPORTS, type OutingSportId } from './sports';
import type { StreakWeek } from './streak';
import { volumeKg } from './summary';

export type AchievementKind = 'entrenos' | 'semanas' | 'records' | 'kilos' | OutingSportId;

const KM = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000];
const STEPS: Record<Exclude<AchievementKind, OutingSportId>, readonly number[]> = {
  entrenos: [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000],
  semanas: [4, 8, 12, 26, 52, 78, 104, 156, 208],
  records: [10, 25, 50, 100, 200, 300, 500, 1000],
  kilos: [10_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_000_000, 5_000_000],
};
const stepsFor = (kind: AchievementKind) => (kind in STEPS ? STEPS[kind as keyof typeof STEPS] : KM);

/** `id`: la salida con que se llegó. */
export type Earned = { kind: AchievementKind; step: number; date: string; id?: string };
export type Next = { kind: AchievementKind; step: number; now: number };
export type Achievements = {
  /** De los más nuevos a los más viejos. */
  earned: Earned[];
  /** El que sigue de cada uno en que ya hay algo. */
  next: Next[];
  /** Cada uno en que ya hay algo, con lo que se lleva y todos sus pasos. */
  rows: Row[];
};
export type Row = { kind: AchievementKind; now: number; steps: { step: number; date: string | null }[] };

/** Cuánto se llevaba en cada fecha, en orden. */
type Point = { date: string; total: number; id?: string };

function walk(kind: AchievementKind, points: Point[]): { earned: Earned[]; next: Next | null; row: Row | null } {
  const now = Math.max(0, ...points.map((p) => p.total));
  const earned = stepsFor(kind).flatMap((step) => {
    const hit = points.find((p) => p.total >= step);
    return hit ? [{ kind, step, date: hit.date, ...(hit.id && { id: hit.id }) }] : [];
  });
  const step = stepsFor(kind).find((s) => s > now);
  const steps = stepsFor(kind).map((s) => ({ step: s, date: earned.find((e) => e.step === s)?.date ?? null }));
  return {
    earned,
    next: step && now > 0 ? { kind, step, now } : null,
    row: now > 0 ? { kind, now, steps } : null,
  };
}

/** Los que caben en un renglón: hasta dos ganados, el que sigue y los de después. */
export function stepsShown<T extends { date: string | null }>(steps: T[], room = 5): T[] {
  const next = steps.findIndex((s) => !s.date);
  const from = next < 0 ? steps.length - room : Math.min(next - 2, steps.length - room);
  return steps.slice(Math.max(0, from), Math.max(0, from) + room);
}

/** Al que le falta menos, según lo que pide. */
export const nearestOf = (next: Next[]): Next | null =>
  next.reduce<Next | null>((best, n) => (!best || n.now / n.step > best.now / best.step ? n : best), null);

function adding(amounts: { date: string; n: number; id?: string }[]): Point[] {
  let total = 0;
  return amounts.map(({ n, ...rest }) => ({ ...rest, total: (total += n) }));
}

const byDate = <T extends { date: string }>(list: T[]) => list.sort((a, b) => a.date.localeCompare(b.date));

/** Los kilómetros de un deporte. `outings` de la más vieja a la más nueva. */
export const outingAchievements = (sport: OutingSportId, outings: Outing[]) =>
  walk(sport, adding(outings.map((o) => ({ date: o.date, id: o.id, n: (o.distanceM ?? 0) / 1000 }))));

function gymPoints(lifts: MonthLift[], weeks: StreakWeek[]): [AchievementKind, Point[]][] {
  const days = [...new Set(lifts.flatMap((l) => l.sets.map((s) => s.date)))].sort();
  const kg = new Map<string, number>();
  const records: { date: string; n: number }[] = [];
  for (const lift of lifts) {
    for (const s of lift.sets) {
      const moved = volumeKg([{ sets: [s], pair: lift.pair, rule: lift.rule, bodyKg: lift.bodyKg(s.date) }]);
      kg.set(s.date, (kg.get(s.date) ?? 0) + moved);
    }
    // Superar la marca tres veces el mismo día es un récord, como en los resúmenes.
    const broken = recordIds(lift.sets, lift.rule);
    const dates = new Set(lift.sets.filter((s) => broken.has(s.id)).map((s) => s.date));
    records.push(...[...dates].map((date) => ({ date, n: 1 })));
  }
  return [
    ['entrenos', adding(days.map((date) => ({ date, n: 1 })))],
    ['semanas', weeks.flatMap((w) => (w.metOn ? [{ date: w.metOn, total: w.streak }] : []))],
    ['records', adding(byDate(records))],
    ['kilos', adding(byDate([...kg].map(([date, n]) => ({ date, n }))))],
  ];
}

export function achievements(
  lifts: MonthLift[],
  weeks: StreakWeek[],
  outings: Partial<Record<OutingSportId, Outing[]>>,
): Achievements {
  const all = [
    ...gymPoints(lifts, weeks).map(([kind, points]) => walk(kind, points)),
    ...OUTING_SPORTS.map((s) => outingAchievements(s.id, outings[s.id] ?? [])),
  ];
  return {
    earned: byDate(all.flatMap((a) => a.earned)).reverse(),
    next: all.flatMap((a) => a.next ?? []),
    rows: all.flatMap((a) => a.row ?? []),
  };
}
