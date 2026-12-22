// Series de calentamiento: se anotan aparte de las que cuentan. Aquí, qué peso proponer. Funciones puras.
export type WarmupSet = {
  id: string;
  /** Fecha local AAAA-MM-DD. */
  date: string;
  exerciseId: string;
  variantId: string;
  weightKg: number;
  reps: number;
  /** Solo si antes fue una serie normal: se conserva por si vuelve a serlo. */
  rir: number | null;
  createdAt: string;
};

/** Parte del peso de trabajo: la primera, la mitad; de la segunda en adelante, tres cuartos. */
const share = (position: number) => (position === 0 ? 0.5 : 0.75);

/**
 * Peso para el calentamiento `position` (desde 0), en la unidad de la variante y redondeado a lo que se puede
 * poner. `bar`: lo que pesa la barra, si se sabe; nunca se propone menos. Si el peso de trabajo es menor que la
 * barra es que se anotan solo los discos, y entonces no cuenta.
 */
export function warmupLoad(work: number, position: number, increment: number, bar: number | null): number {
  const target = work * share(position);
  const rounded = increment > 0 ? Math.max(1, Math.round(target / increment)) * increment : target;
  const least = bar !== null && work >= bar ? bar : 0;
  return Math.round(Math.min(work, Math.max(least, rounded)) * 100) / 100;
}
