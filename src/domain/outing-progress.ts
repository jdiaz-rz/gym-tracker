// Progreso de un deporte por salidas: totales de cada semana y mejores marcas. Funciones puras.
import { type Outing, type OutingTotals, totalsOf } from './outings';
import type { OutingSport } from './sports';
import { addDays, weekStartOf } from './week';

/** Semanas que muestra la gráfica: unos tres meses. */
export const CHART_WEEKS = 12;

export type WeekTotals = OutingTotals & { monday: string };

/** Totales de las últimas semanas, de la más vieja a la de hoy. Las semanas sin salidas van en cero. */
export function weeklyTotals(outings: Outing[], today: string, weeks = CHART_WEEKS): WeekTotals[] {
  const current = weekStartOf(today);
  const byWeek = new Map<string, Outing[]>();
  for (const o of outings) {
    const monday = weekStartOf(o.date);
    byWeek.set(monday, [...(byWeek.get(monday) ?? []), o]);
  }
  return Array.from({ length: weeks }, (_, i) => {
    const monday = addDays(current, (i - weeks + 1) * 7);
    return { monday, ...totalsOf(byWeek.get(monday) ?? []) };
  });
}

export type Mark =
  | { kind: 'distancia' | 'tiempo' | 'subida'; outing: Outing }
  /** La más rápida entre las salidas de al menos `minM` metros. */
  | { kind: 'rapida'; minM: number; outing: Outing };

/** La salida con el valor más alto; si empatan, la primera que lo logró. Los nulos y ceros no cuentan. */
function best(outings: Outing[], value: (o: Outing) => number | null): Outing | null {
  let top: { outing: Outing; value: number } | null = null;
  for (const outing of outings) {
    const v = value(outing);
    if (!v) continue;
    if (!top || v > top.value || (v === top.value && outing.date < top.outing.date)) top = { outing, value: v };
  }
  return top?.outing ?? null;
}

/**
 * Mejores marcas de un deporte. Lo rápido se compara por distancias (la ficha dice cuáles), porque un ritmo de
 * 1 km no se compara con uno de 10. Solo salen las distancias que ya se alcanzaron, y solo cuenta lo que midió el GPS.
 */
export function bestMarks(all: Outing[], sport: OutingSport): Mark[] {
  const outings = all.map((o) => (o.filledM && o.distanceM ? { ...o, distanceM: o.distanceM - o.filledM } : o));
  const marks: Mark[] = [];
  const add = (kind: 'distancia' | 'tiempo' | 'subida', outing: Outing | null) => {
    if (outing) marks.push({ kind, outing });
  };
  if (sport.distance)
    add(
      'distancia',
      best(outings, (o) => o.distanceM),
    );
  add(
    'tiempo',
    best(outings, (o) => o.durationSec),
  );
  if (sport.climb)
    add(
      'subida',
      best(outings, (o) => o.climbM),
    );
  if (sport.speed) {
    for (const minM of sport.fastestOver) {
      const outing = best(outings, (o) => (o.distanceM && o.distanceM >= minM ? o.distanceM / o.durationSec : null));
      if (outing) marks.push({ kind: 'rapida', minM, outing });
    }
  }
  return marks;
}
