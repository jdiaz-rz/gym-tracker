// El récord de un ejercicio en una línea: primero la carga más alta; la fuerza estimada se ve al abrirlo.
import type { ExerciseRecord } from '@/db/progress';
import { loadText } from '@/domain/logging';
import { formatClock } from '@/domain/rest';
import type { Dict } from '@/i18n/es';

export function bestText(r: ExerciseRecord, t: Dict): string {
  const load = `${loadText(r.heaviestKg, r.variant.unit, t)} ${r.variant.unit}`;
  if (r.assisted) return t.assisted.help(load);
  if (r.heaviestKg <= 0) return r.timed ? formatClock(r.maxReps) : t.progress.screen.reps(r.maxReps);
  return r.added ? t.added.onlyAdded(load) : load;
}
