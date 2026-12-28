// Unidades de carga. Se persiste siempre en kg y se convierte solo al mostrar (ADR 0003).

export type WeightUnit = 'kg' | 'lb';

export const KG_PER_LB = 0.45359237;

export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}

export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

/** A una carga que se pueda poner en esa variante. */
export const roundLoad = (kg: number, v: { unit: WeightUnit; increment: number }): number =>
  toKg(Math.max(1, Math.round(fromKg(kg, v.unit) / v.increment)) * v.increment, v.unit);

/** Redondea a 1 decimal y quita el ".0" (20 → "20", 20.25 → "20.3"). */
export function formatWeight(kg: number, unit: WeightUnit): string {
  const value = Math.round(fromKg(kg, unit) * 10) / 10;
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return `${text} ${unit}`;
}

export function otherUnit(unit: WeightUnit): WeightUnit {
  return unit === 'kg' ? 'lb' : 'kg';
}
