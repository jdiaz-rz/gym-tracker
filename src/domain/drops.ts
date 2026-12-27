// Series descendentes: al terminar una serie se baja el peso y se sigue sin descansar. Todo cuenta como una sola
// serie: las bajadas cuelgan de ella y solo suman en los kilos movidos. Funciones puras.
import type { Dict } from '@/i18n/es';

import { loadText, setText, summarizeSets } from './logging';
import type { WeightUnit } from './units';

/** Una bajada: con qué peso siguió y cuántas repeticiones. Va con la misma variante de su serie. */
export type Drop = { id: string; weightKg: number; reps: number };

export const MAX_DROPS = 3;
/** Lo que queda del peso en cada bajada. */
const KEPT = 0.8;

type WithDrops = { weightKg: number; reps: number; drops?: Drop[] };

/** Cada tanda por aparte, la serie y sus bajadas: para sumar kilos. */
export const allEfforts = (sets: WithDrops[]): { weightKg: number; reps: number }[] =>
  sets.flatMap((s) => [s, ...(s.drops ?? [])]);

/**
 * Peso para la siguiente bajada, en la unidad de la variante: un 20 % menos, redondeado a lo que se puede poner y al
 * menos un aumento más abajo. `bar`: lo que pesa la barra, si se sabe. null si ya no hay a dónde bajar.
 */
export function dropLoad(load: number, increment: number, bar: number | null): number | null {
  const step = increment > 0 ? increment : 1;
  const target = Math.min(Math.round((load * KEPT) / step) * step, load - step);
  const least = bar !== null && load >= bar ? bar : 0;
  const next = Math.round(Math.max(least, target) * 100) / 100;
  return next < load ? next : null;
}

/** «64 kg × 6, 50 kg × 5». */
export const dropsText = (drops: Drop[], unit: WeightUnit, t: Dict): string =>
  drops.map((d) => setText(loadText(d.weightKg, unit, t), unit, String(d.reps), t)).join(', ');

/** Como `summarizeSets`, y debajo un renglón por cada serie que bajó de peso. */
export function summarizeWithDrops(sets: WithDrops[], unit: WeightUnit, t: Dict, timed = false): string {
  const lines = sets.flatMap((s) => (s.drops?.length ? [t.drops.then(dropsText(s.drops, unit, t))] : []));
  return [summarizeSets(sets, unit, t, timed), ...lines].join('\n');
}
