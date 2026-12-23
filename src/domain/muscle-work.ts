// Cuánto se trabajó cada músculo y si va más fuerte: lo que pinta el cuerpo de Progreso. Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';
import { type Rule, strengthOf } from './records';

/** Días que mira el color del cuerpo, contando hoy. */
export const WORK_DAYS = 7;
/** Se compara lo de los últimos 30 días con los 60 anteriores. */
export const RECENT_DAYS = 30;
export const CHANGE_DAYS = 90;

/** Series de un músculo: directas (es el principal del ejercicio) y de apoyo (es secundario). */
export type Work = { direct: number; support: number };

export function workByMuscle(sets: { primary: Muscle; secondary: Muscle[] }[]): Record<Muscle, Work> {
  const work = Object.fromEntries(MUSCLES.map((m) => [m, { direct: 0, support: 0 }])) as Record<Muscle, Work>;
  for (const s of sets) {
    work[s.primary].direct++;
    for (const m of new Set(s.secondary)) if (m !== s.primary) work[m].support++;
  }
  return work;
}

/** De 0 (nada) a 3 (10 series o más). Dos de apoyo cuentan como una directa. */
export type WorkLevel = 0 | 1 | 2 | 3;
export function levelOf({ direct, support }: Work): WorkLevel {
  const total = direct + support / 2;
  if (total === 0) return 0;
  return total < 5 ? 1 : total < 10 ? 2 : 3;
}

export type DatedLift = { variantId: string; date: string; weightKg: number; reps: number; rule: Rule };

/**
 * Cuánto cambió la fuerza estimada (0,05 = 5 % más): la mejor desde `since` contra la mejor de antes, en cada
 * variante que se hizo en los dos tiempos, y el promedio de todas. `null` si no hay con qué comparar.
 */
export function strengthChange(lifts: DatedLift[], since: string): number | null {
  const best = new Map<string, { before: number; now: number }>();
  for (const l of lifts) {
    const kg = strengthOf(l, l.rule, l.date);
    if (kg === null) continue;
    const b = best.get(l.variantId) ?? { before: 0, now: 0 };
    if (l.date >= since) b.now = Math.max(b.now, kg);
    else b.before = Math.max(b.before, kg);
    best.set(l.variantId, b);
  }
  const ratios = [...best.values()].filter((b) => b.before > 0 && b.now > 0).map((b) => b.now / b.before - 1);
  return ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
}

export type Trend = 'sube' | 'igual' | 'baja';
/** Menos de 2 % para cualquier lado es lo mismo: puede ser solo un buen o un mal día. */
export const trendOf = (change: number): Trend => (change >= 0.02 ? 'sube' : change <= -0.02 ? 'baja' : 'igual');
