// Cuánto se trabajó cada músculo: lo que pinta el cuerpo de Progreso en «Esta semana». Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';

/** Días que mira el color del cuerpo, contando hoy. */
export const WORK_DAYS = 7;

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
