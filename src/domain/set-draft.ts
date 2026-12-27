// Series escritas en la hoja de hoy que todavía no se guardan con ✓: qué dicen, dónde van y cuáles avisar en Hoy.
import type { Dict } from '@/i18n/es';

import { type LoggedSet, loadText, parseCount, parseLoad } from './logging';
import type { ScheduledExercise } from './routine';
import { isTimed } from './routine';
import { parseHold } from './timed';
import { belongsTo } from './today';
import { type WeightUnit, toKg } from './units';

/** Lo escrito en los campos, tal cual. */
export type DraftText = { load: string; reps: string; rir: string };

export type SetDraft = DraftText & {
  /** `nueva:2` = la tercera serie, sin guardar (`calentamiento:0`, el primer calentamiento); si no, el id de la serie guardada que se está corrigiendo. */
  key: string;
  slotId: string;
  exerciseId: string;
  variantId: string;
  /** Unidad en que se escribió la carga. */
  unit: WeightUnit;
};

const NEW = 'nueva:';
/** Clave de una serie que falta, por su posición (desde 0). */
export const newKey = (position: number) => `${NEW}${position}`;
/** Posición de una serie que falta, o null si es la corrección de una guardada. */
export const positionOf = (key: string) => (key.startsWith(NEW) ? Number(key.slice(NEW.length)) : null);

const WARM = 'calentamiento:';
/** Clave de un calentamiento sin guardar, por su posición (desde 0). */
export const warmKey = (position: number) => `${WARM}${position}`;

/** El puesto de algo sin guardar, sea serie o calentamiento; null si es la corrección de algo guardado. */
export function placeOf(key: string): { kind: string; position: number } | null {
  const kind = [NEW, WARM].find((k) => key.startsWith(k));
  return kind ? { kind, position: Number(key.slice(kind.length)) } : null;
}

/** Primer puesto sin nada escrito desde `filled`: el que ocupa una serie que llega ya guardada. */
export function freeKey(drafts: { key: string }[], filled: number, keyAt: (position: number) => string): string {
  let p = filled;
  while (drafts.some((d) => d.key === keyAt(p))) p += 1;
  return keyAt(p);
}

/** Los valores escritos, o null si falta algo o no se entiende. `timed`: en vez de repeticiones hay un tiempo. */
export function draftValues(
  d: DraftText & { unit: WeightUnit },
  timed = false,
): { weightKg: number; reps: number; rir: number | null } | null {
  const load = parseLoad(d.load);
  const reps = timed ? parseHold(d.reps) : parseCount(d.reps, 1);
  const rir = d.rir.trim() === '' ? null : parseCount(d.rir, 0);
  if (load === null || reps === null || (d.rir.trim() !== '' && rir === null)) return null;
  return { weightKg: toKg(load, d.unit), reps, rir };
}

/** Si la variante cambió de unidad después de escribir, la misma carga en la unidad de ahora. */
export function inUnit(d: SetDraft, unit: WeightUnit, t: Dict): SetDraft {
  if (d.unit === unit) return d;
  const load = parseLoad(d.load);
  return { ...d, unit, load: load === null ? d.load : loadText(toKg(load, d.unit), unit, t) };
}

/**
 * Cómo quedan los borradores al guardar la serie `key` cuando ya había `filled` guardadas. La nueva ocupa el
 * primer lugar libre, así que las escritas antes que ella bajan un puesto.
 */
export function afterSaving<T extends { key: string }>(drafts: T[], key: string, filled: number): T[] {
  const saved = placeOf(key);
  return drafts
    .filter((d) => d.key !== key)
    .map((d) => {
      const p = placeOf(d.key);
      const pushed = p && saved && p.kind === saved.kind && p.position >= filled && p.position < saved.position;
      return pushed ? { ...d, key: `${p.kind}${p.position + 1}` } : d;
    });
}

/**
 * Al guardar una serie, las otras que faltan pasan a proponer su carga. Los borradores donde no se tocó la carga
 * (siguen con la propuesta) también; los que tienen una escrita por la persona se respetan. Devuelve los que cambian.
 */
export function followLoad(
  drafts: SetDraft[],
  saved: { key: string; variantId: string; load: string },
  proposed: (position: number) => string,
): SetDraft[] {
  return drafts.flatMap((d) => {
    const p = positionOf(d.key);
    const untouched = p !== null && d.key !== saved.key && d.variantId === saved.variantId && d.load === proposed(p);
    return untouched && d.load !== saved.load ? [{ ...d, load: saved.load }] : [];
  });
}

export type UnsavedSet = {
  draft: SetDraft;
  /** Número de la serie, desde 1. */
  number: number;
  values: ReturnType<typeof draftValues>;
  /** Las repeticiones son un tiempo. */
  timed: boolean;
};

/**
 * Lo que se avisa en Hoy de un ejercicio: series cambiadas y sin guardar (las repeticiones ya
 * vienen puestas) y correcciones de series guardadas. No avisa lo que ya no tiene lugar (se hizo con otra variante, o hoy son menos series).
 */
export function unsavedSets(ex: ScheduledExercise, sets: LoggedSet[], drafts: SetDraft[]): UnsavedSet[] {
  return drafts
    .filter((d) => d.slotId === ex.id && ex.options.some((o) => o.exerciseId === d.exerciseId))
    .flatMap((draft) => {
      const mine = sets.filter((s) => belongsTo(s, ex) && s.exerciseId === draft.exerciseId);
      const p = positionOf(draft.key);
      const index = p ?? mine.findIndex((s) => s.id === draft.key);
      const visible =
        p === null ? index >= 0 : p >= mine.length && p < ex.sets && (draft.reps + draft.load).trim() !== '';
      return visible ? [{ draft, number: index + 1, values: draftValues(draft, isTimed(ex)), timed: isTimed(ex) }] : [];
    })
    .sort((a, b) => a.number - b.number);
}
