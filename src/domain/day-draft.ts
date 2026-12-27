// Borrador de un día de rutina mientras se edita "para siempre": nada se guarda hasta tocar Guardar.
// Funciones puras, sin base de datos.
import type { Dict } from '@/i18n/es';

import { type RoutineDay, type ScheduledExercise, type Weekday, isTimed, optionOf } from './routine';
import { defaultsFor } from './timed';
import { type Picked, moveBlock, placeBlock } from './today';

/** Prefijo de los ejercicios agregados en el borrador (todavía no existen en la rutina). */
export const NEW_PREFIX = 'nuevo:';

export type DayDraft = { name: string; weekday: Weekday | null; exercises: ScheduledExercise[] };

/** Otro día de la misma rutina (para saber qué días de la semana están ocupados). */
export type Sibling = { id: string; name: string; weekday: Weekday | null };

export function draftOf(day: RoutineDay): DayDraft {
  return { name: day.name, weekday: day.weekday, exercises: day.exercises };
}

export function isNew(ex: ScheduledExercise): boolean {
  return ex.id.startsWith(NEW_PREFIX);
}

export function moveDraftBlock(list: ScheduledExercise[], index: number, dir: -1 | 1): ScheduledExercise[] {
  return moveBlock(list, list, index, dir);
}

/** Lleva un bloque a otro puesto, como al arrastrarlo. */
export function placeDraftBlock(list: ScheduledExercise[], from: number, to: number): ScheduledExercise[] {
  return placeBlock(list, list, from, to);
}

export function updateDraftExercise(
  list: ScheduledExercise[],
  id: string,
  patch: Partial<Omit<ScheduledExercise, 'id'>>,
): ScheduledExercise[] {
  return list.map((e) => (e.id === id ? { ...e, ...patch } : e));
}

/** Cambia el ejercicio (o las opciones) por uno solo. Se conserva lo demás, salvo el rango si se mide distinto. */
export function replaceDraftExercise(list: ScheduledExercise[], id: string, e: Picked): ScheduledExercise[] {
  const was = list.find((x) => x.id === id);
  const { repsMin, repsMax } = defaultsFor(e.timed);
  return updateDraftExercise(list, id, {
    options: [optionOf(e.id, e.name, e.timed)],
    optionMode: 'elegir',
    ...(was && isTimed(was) !== !!e.timed ? { repsMin, repsMax } : null),
  });
}

/** Quita un ejercicio; si era parte de una biserie, su pareja queda como ejercicio normal. */
export function removeDraftExercise(list: ScheduledExercise[], id: string): ScheduledExercise[] {
  const gone = list.find((e) => e.id === id);
  const rest = list.filter((e) => e.id !== id);
  if (gone?.supersetGroup == null) return rest;
  const partners = rest.filter((e) => e.supersetGroup === gone.supersetGroup);
  return partners.length === 1 ? updateDraftExercise(rest, partners[0].id, { supersetGroup: null }) : rest;
}

export function addDraftExercise(
  list: ScheduledExercise[],
  key: string,
  e: Picked,
  normalRestSec: number,
): ScheduledExercise[] {
  return [
    ...list,
    {
      id: `${NEW_PREFIX}${key}`,
      options: [optionOf(e.id, e.name, e.timed)],
      optionMode: 'elegir',
      ...defaultsFor(e.timed),
      effort: { kind: 'fallo' },
      normalRestSec,
      restSec: null,
      supersetGroup: null,
      note: '',
    },
  ];
}

const nextGroup = (list: ScheduledExercise[]) => Math.max(0, ...list.map((e) => e.supersetGroup ?? 0)) + 1;

export type PairChoice = { id: string; name: string; exerciseIds: string[] };

/** Ejercicios de la lista que pueden ir en biserie con ese: los demás que no estén ya en una. */
export function pairChoices(list: ScheduledExercise[], exId: string): PairChoice[] {
  return list
    .filter((e) => e.id !== exId && e.supersetGroup === null)
    .map((e) => ({
      id: e.id,
      name: e.options.map((o) => o.exerciseName).join(' / '),
      exerciseIds: e.options.map((o) => o.exerciseId),
    }));
}

/** Une en biserie dos ejercicios de la lista. El segundo queda pegado al primero. */
export function pairDraft(list: ScheduledExercise[], firstId: string, secondId: string): ScheduledExercise[] {
  const supersetGroup = nextGroup(list);
  const second = list.find((e) => e.id === secondId);
  if (!second || firstId === secondId) return list;
  return list
    .filter((e) => e.id !== secondId)
    .flatMap((e) =>
      e.id === firstId
        ? [
            { ...e, supersetGroup },
            { ...second, supersetGroup },
          ]
        : [e],
    );
}

/** Separa una biserie: los dos quedan como ejercicios normales, en el mismo orden. */
export function unpairDraft(list: ScheduledExercise[], group: number): ScheduledExercise[] {
  return list.map((e) => (e.supersetGroup === group ? { ...e, supersetGroup: null } : e));
}

/** ¿El borrador es distinto del día guardado? */
export function draftChanged(day: RoutineDay, draft: DayDraft): boolean {
  return JSON.stringify(draftOf(day)) !== JSON.stringify({ ...draft, name: draft.name.trim() });
}

/** El día que ya está en ese día de la semana (sin contar el que se edita): al elegirlo, se intercambian. */
export function occupant(siblings: Sibling[], dayId: string, weekday: Weekday | null): Sibling | null {
  if (weekday === null) return null;
  return siblings.find((s) => s.id !== dayId && s.weekday === weekday) ?? null;
}

/** Qué impide guardar, o null si se puede. */
export function draftProblem(draft: DayDraft, t: Dict): string | null {
  if (!draft.name.trim()) return t.errors.needName;
  if (draft.exercises.length === 0) return t.errors.needExercise;
  return null;
}

/** Aviso del intercambio de días de la semana, p. ej. "Pierna pasa al miércoles." */
export function swapText(other: Sibling, oldWeekday: Weekday | null, t: Dict): string {
  return oldWeekday === null
    ? t.dayEdit.swapNoWeekday(other.name)
    : t.dayEdit.swapTo(other.name, t.common.toWeekday(t.common.weekdays[oldWeekday]));
}
