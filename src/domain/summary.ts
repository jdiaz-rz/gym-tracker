// Resumen de un entreno: cuánto duró, cuánto se movió y qué récords hubo. Funciones puras.
import { type Muscle } from './anatomy';
import { type HistSet, type Rule, bestSet, isNewRecord } from './records';
import { BEATS, type MuscleRank, RANKS, type Rank, atTop, beatsOf } from './ranks';
import { allEfforts } from './drops';
import { TIME_STEP } from './timed';
import type { WeightUnit } from './units';

type Lift = Pick<HistSet, 'weightKg' | 'reps' | 'drops'>;

/** Lo que se hizo hoy con una variante y lo que se había hecho antes. */
export type DayLift = {
  exerciseId: string;
  exerciseName: string;
  variantId: string;
  unit: WeightUnit;
  /** Lo que mueve el cuerpo, además de la carga anotada: cuenta en el total. */
  bodyKg: number;
  /** Se anota una mancuerna, pero se cargan dos. */
  pair: boolean;
  rule: Rule;
  sets: Lift[];
  before: HistSet[];
};

/** Una pausa más larga que esto no es del entreno: se fue y volvió. */
const LONG_PAUSE_MIN = 60;

/** Cuánto duró, de la primera a la última serie guardada, en minutos. `paused`: hubo una pausa larga que no se cuenta. */
export function workTime(times: string[]): { from: string; to: string; minutes: number; paused: boolean } | null {
  if (!times.length) return null;
  const sorted = [...times].sort();
  let minutes = 0;
  let paused = false;
  for (let i = 1; i < sorted.length; i++) {
    const gap = (Date.parse(sorted[i]) - Date.parse(sorted[i - 1])) / 60_000;
    if (gap > LONG_PAUSE_MIN) paused = true;
    else minutes += gap;
  }
  return { from: sorted[0], to: sorted[sorted.length - 1], minutes: Math.round(minutes), paused };
}

/** Kilos movidos en total: carga por repeticiones, con las dos mancuernas y con el cuerpo donde se mueve entero. Las bajadas de una descendente suman. Por tiempo no se cuentan. */
export function volumeKg(lifts: Pick<DayLift, 'sets' | 'pair' | 'bodyKg' | 'rule'>[]): number {
  let total = 0;
  for (const l of lifts) {
    if (l.rule.kind === 'tiempo') continue;
    for (const s of allEfforts(l.sets)) {
      const load = l.rule.kind === 'ayuda' ? Math.max(0, l.bodyKg - s.weightKg) : l.bodyKg + s.weightKg;
      total += load * s.reps * (l.pair ? 2 : 1);
    }
  }
  return total;
}

export type DayRecord = { lift: DayLift; now: Lift; before: Lift };

/** El récord de hoy en una variante: su mejor serie contra la mejor de los días anteriores. */
export function recordOf(lift: DayLift, date: string): DayRecord | null {
  const now = bestSet(lift.sets, lift.rule, date);
  const before = bestSet(lift.before, lift.rule, date);
  return now && before && isNewRecord(now, lift.before, true, lift.rule, date) ? { lift, now, before } : null;
}

/** Más de estas repeticiones ya no es «casi»; por tiempo, cada una vale 5 segundos. */
const CLOSE_REPS = 3;

/** El ejercicio al que le faltó menos para un récord, y cuántas repeticiones (o segundos) más hacían falta. */
export function closestToRecord(lifts: DayLift[], date: string): { lift: DayLift; reps: number } | null {
  let best: { lift: DayLift; reps: number } | null = null;
  let least = CLOSE_REPS + 1;
  for (const lift of lifts) {
    const top = bestSet(lift.sets, lift.rule, date);
    if (!top || !lift.before.length) continue;
    const each = lift.rule.kind === 'tiempo' ? TIME_STEP : 1;
    for (let n = 1; n < least; n++) {
      const reps = n * each;
      if (!isNewRecord({ ...top, reps: top.reps + reps }, lift.before, true, lift.rule, date)) continue;
      best = { lift, reps };
      least = n;
      break;
    }
  }
  return best;
}

/** Cómo quedó el rango de un músculo después de entrenarlo. */
export type RankNews = {
  muscle: Muscle;
  kind: 'subio' | 'primero' | 'igual' | 'bajo';
  rank: Rank;
  before: Rank | null;
  /** Cuánto del camino al siguiente lleva, de 0 a 1, y cuántos de cada 100 le faltan por superar. Null en lo más alto. */
  next: { rank: Rank; progress: number; missing: number } | null;
  now: MuscleRank;
};

function newsOf(muscle: Muscle, before: MuscleRank | null, now: MuscleRank): RankNews {
  const level = RANKS.indexOf(now.rank);
  const was = before ? RANKS.indexOf(before.rank) : null;
  return {
    muscle,
    kind: was === null ? 'primero' : level > was ? 'subio' : level < was ? 'bajo' : 'igual',
    rank: now.rank,
    before: before?.rank ?? null,
    next: atTop(now)
      ? null
      : { rank: RANKS[level + 1], progress: now.score - level, missing: BEATS[level + 1] - beatsOf(now.score) },
    now,
  };
}

/**
 * Los rangos que vale la pena contar: los que subieron o se sacaron hoy (el más alto primero) y, si no hubo, el del
 * músculo de hoy que está más cerca del siguiente.
 */
export function rankNews(
  muscles: Muscle[],
  before: Partial<Record<Muscle, MuscleRank | null>>,
  after: Partial<Record<Muscle, MuscleRank | null>>,
): RankNews[] {
  const all = [...new Set(muscles)].flatMap((m) => {
    const now = after[m];
    return now ? [newsOf(m, before[m] ?? null, now)] : [];
  });
  const fresh = all.filter((n) => n.kind === 'subio' || n.kind === 'primero');
  if (fresh.length) {
    const order = (n: RankNews) => (n.kind === 'subio' ? 100 : 0) + n.now.score;
    return fresh.sort((a, b) => order(b) - order(a));
  }
  const near = [...all].sort((a, b) => (b.next?.progress ?? -1) - (a.next?.progress ?? -1))[0];
  return near ? [near] : [];
}
