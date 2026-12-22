import type { Routine, ScheduledExercise } from '../routine';
import {
  addItem,
  baseItems,
  belongsTo,
  buildList,
  differsFromRoutine,
  moveBlock,
  removeItem,
  updateItem,
} from '../today';

const ex = (id: string, name: string, supersetGroup: number | null = null): ScheduledExercise => ({
  id,
  options: [{ exerciseId: name.toLowerCase(), exerciseName: name }],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 8,
  repsMax: 10,
  effort: { kind: 'fallo' },
  normalRestSec: 120,
  restSec: null,
  supersetGroup,
  note: '',
});

// Día 1: A, biserie (B+C), D. Día 2: E en biserie 1 con F.
const routine: Routine = {
  id: 'r',
  name: 'R',
  mode: 'semanal',
  normalRestSec: 120,
  days: [
    { id: 'd1', name: 'Día 1', weekday: 1, exercises: [ex('a', 'A'), ex('b', 'B', 1), ex('c', 'C', 1), ex('d', 'D')] },
    { id: 'd2', name: 'Día 2', weekday: 2, exercises: [ex('e', 'E', 1), ex('f', 'F', 1)] },
  ],
};
const ids = (list: ScheduledExercise[]) => list.map((e) => e.id);

describe('lista de hoy', () => {
  it('sin cambios es el día tal cual', () => {
    const items = baseItems(['a', 'b', 'c', 'd']);
    expect(ids(buildList(items, routine, 'd1'))).toEqual(['a', 'b', 'c', 'd']);
    expect(differsFromRoutine(items, ['a', 'b', 'c', 'd'])).toBe(false);
  });

  it('aplica cambios solo de hoy: otro ejercicio y otras series', () => {
    let items = baseItems(['a', 'b', 'c', 'd']);
    items = updateItem(items, 'r:a', { exerciseId: 'z', exerciseName: 'Z', sets: 4, repsMin: 6, repsMax: 8 });
    const [a] = buildList(items, routine, 'd1');
    expect(a.id).toBe('a'); // sigue siendo el mismo ejercicio programado
    expect(a.options).toEqual([{ exerciseId: 'z', exerciseName: 'Z' }]);
    expect([a.sets, a.repsMin, a.repsMax]).toEqual([4, 6, 8]);
    expect(differsFromRoutine(items, ['a', 'b', 'c', 'd'])).toBe(true);
  });

  it('mueve bloques enteros: la biserie va junta', () => {
    const items = baseItems(['a', 'b', 'c', 'd']);
    const list = buildList(items, routine, 'd1');
    const down = moveBlock(items, list, 0, 1); // A baja por debajo de la biserie
    expect(down.map((i) => i.scheduledId)).toEqual(['b', 'c', 'a', 'd']);
    const up = moveBlock(items, list, 2, -1); // tocar C mueve la biserie entera
    expect(up.map((i) => i.scheduledId)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveBlock(items, list, 0, -1)).toBe(items); // el primero no sube más
    expect(differsFromRoutine(down, ['a', 'b', 'c', 'd'])).toBe(true);
  });

  it('agrega y quita ejercicios', () => {
    let items = baseItems(['a', 'b', 'c', 'd']);
    items = removeItem(items, 'r:d');
    items = addItem(items, 'x1', 'curl', 'Curl');
    const list = buildList(items, routine, 'd1');
    expect(ids(list)).toEqual(['a', 'b', 'c', 'hoy:x1']);
    expect(list[3]).toMatchObject({ adhoc: true, sets: 3, repsMin: 8, repsMax: 12 });
  });

  it('las biseries de otro día no se mezclan con las de hoy', () => {
    const list = buildList(baseItems(['a', 'b', 'c', 'e', 'f']), routine, 'd1');
    expect(list[1].supersetGroup).toBe(1);
    expect(list[3].supersetGroup).toBe(list[4].supersetGroup);
    expect(list[3].supersetGroup).not.toBe(1);
  });

  it('reconoce las series de cada ejercicio, también las de uno agregado solo hoy', () => {
    const [, , , adhoc] = buildList(addItem(baseItems(['a', 'b', 'c']), 'x1', 'curl', 'Curl'), routine, 'd1');
    expect(belongsTo({ scheduledExerciseId: null, exerciseId: 'curl' }, adhoc)).toBe(true);
    expect(belongsTo({ scheduledExerciseId: 'a', exerciseId: 'curl' }, adhoc)).toBe(false);
    const a = routine.days[0].exercises[0];
    expect(belongsTo({ scheduledExerciseId: 'a', exerciseId: 'a' }, a)).toBe(true);
  });
});
