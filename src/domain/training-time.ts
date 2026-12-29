// Cuánto se lleva entrenando desde la primera vez: meses completos y las semanas que sobran. Función pura.
import { addDays } from './week';

/** El mismo día `n` meses después; en un mes más corto, su último día. */
function monthsLater(date: string, n: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const at = new Date(Date.UTC(year, month - 1 + n, 1));
  const last = new Date(Date.UTC(year, month + n, 0)).getUTCDate();
  return `${at.toISOString().slice(0, 8)}${String(Math.min(day, last)).padStart(2, '0')}`;
}

export function trainingFor(from: string, today: string): { months: number; weeks: number } {
  let months = 0;
  while (monthsLater(from, months + 1) <= today) months++;
  const rest = monthsLater(from, months);
  let weeks = 0;
  while (addDays(rest, (weeks + 1) * 7) <= today) weeks++;
  return { months, weeks };
}
