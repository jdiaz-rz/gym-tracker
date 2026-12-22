import {
  draftChanged,
  draftOf,
  draftProblem,
  occupant,
  pairDraft,
  removeDraftExercise,
  unpairDraft,
} from '../day-draft';
import type { RoutineDay, ScheduledExercise } from '../routine';
import { es } from '@/i18n/es';

const ex = (id: string, group: number | null = null): ScheduledExercise => ({
  id,
  options: [{ exerciseId: id, exerciseName: id.toUpperCase() }],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 8,
  repsMax: 10,
  effort: { kind: 'fallo' },
  normalRestSec: 120,
  restSec: null,
  supersetGroup: group,
  note: '',
});
const day: RoutineDay = { id: 'd1', name: 'Pierna', weekday: 3, exercises: [ex('a'), ex('b', 1), ex('c', 1)] };

describe('borrador de un día', () => {
  it('al quitar uno de una biserie, el otro queda normal', () => {
    const list = removeDraftExercise(day.exercises, 'b');
    expect(list.map((e) => [e.id, e.supersetGroup])).toEqual([
      ['a', null],
      ['c', null],
    ]);
  });

  it('une dos ejercicios en una biserie nueva sin tocar las que hay', () => {
    const list = pairDraft([...day.exercises, ex('d'), ex('e')], 'a', 'e');
    expect(list.map((e) => [e.id, e.supersetGroup])).toEqual([
      ['a', 2],
      ['e', 2],
      ['b', 1],
      ['c', 1],
      ['d', null],
    ]);
  });

  it('separar una biserie deja los dos como estaban, en su orden', () => {
    expect(unpairDraft(day.exercises, 1).map((e) => [e.id, e.supersetGroup])).toEqual([
      ['a', null],
      ['b', null],
      ['c', null],
    ]);
  });

  it('sabe si cambió y qué impide guardar', () => {
    expect(draftChanged(day, draftOf(day))).toBe(false);
    expect(draftChanged(day, { ...draftOf(day), weekday: 4 })).toBe(true);
    expect(draftProblem({ ...draftOf(day), name: '  ' }, es)).toBe('Ponle un nombre al día.');
    expect(draftProblem({ ...draftOf(day), exercises: [] }, es)).toBe('Agrega al menos un ejercicio.');
    expect(draftProblem(draftOf(day), es)).toBeNull();
  });

  it('encuentra el día que ya ocupa ese día de la semana', () => {
    const sib = [
      { id: 'd1', name: 'Pierna', weekday: 3 as const },
      { id: 'd2', name: 'Brazo', weekday: 5 as const },
    ];
    expect(occupant(sib, 'd1', 5)?.id).toBe('d2');
    expect(occupant(sib, 'd1', 3)).toBeNull();
    expect(occupant(sib, 'd1', 6)).toBeNull();
  });
});
