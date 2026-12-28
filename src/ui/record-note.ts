// Lo que dice el aviso de un récord nuevo: la fuerza estimada o, si no se calcula, la serie.
import { type Variant, isAssisted } from '@/domain/catalog';
import { summarizeSets } from '@/domain/logging';
import { type HistSet, strengthOf } from '@/domain/records';
import type { Dict } from '@/i18n/es';

import type { RecordNote } from './record-card';
import { scopedText } from './use-body-scope';

export type Lift = Pick<HistSet, 'weightKg' | 'reps'>;

type Of = {
  rule: Parameters<typeof strengthOf>[1];
  date: string;
  bodyKg: Parameters<typeof scopedText>[1];
  scope: Parameters<typeof scopedText>[2];
  variant: Variant;
};

export function recordNoteOf(now: Lift, before: Lift, of: Of, t: Dict): RecordNote {
  const { rule, date, bodyKg, scope, variant } = of;
  const [a, b] = [now, before].map((s) => strengthOf(s, rule, date));
  if (a !== null && b !== null) {
    const text = (kg: number) => scopedText(kg, bodyKg, scope, variant.unit, t);
    return { what: t.session.sheet.recordStrength, now: text(a), before: text(b) };
  }
  const sets = (s: Lift) => summarizeSets([s], variant.unit, t, variant.timed);
  return { what: (isAssisted(variant) ? t.assisted : t.added).record, now: sets(now), before: sets(before) };
}
