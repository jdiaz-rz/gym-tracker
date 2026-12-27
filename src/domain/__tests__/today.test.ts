import type { Routine, ScheduledExercise } from '../routine';
import {
  addItem,
  baseItems,
  belongsTo,
  buildList,
  differsFromRoutine,
  dropUnchanged,
  gluePairs,
  moveBlock,
  pairItems,
  placeBlock,
  removeItem,
  unpairItems,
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
    // Arrastrar: D al primer puesto, y la biserie entera al último.
    expect(placeBlock(items, list, 2, 0).map((i) => i.scheduledId)).toEqual(['d', 'a', 'b', 'c']);
    expect(placeBlock(items, list, 1, 2).map((i) => i.scheduledId)).toEqual(['a', 'd', 'b', 'c']);
  });

  it('agrega y quita ejercicios', () => {
    let items = baseItems(['a', 'b', 'c', 'd']);
    items = removeItem(items, 'r:d');
    items = addItem(items, 'x1', { id: 'curl', name: 'Curl' });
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

  it('une dos en biserie solo hoy, también con uno agregado', () => {
    let items = pairItems(addItem(baseItems(['a', 'b', 'c', 'd']), 'x1', { id: 'curl', name: 'Curl' }), 'r:a', 'x1');
    const list = buildList(items, routine, 'd1');
    expect(ids(list)).toEqual(['a', 'hoy:x1', 'b', 'c', 'd']);
    expect(list[0].supersetGroup).not.toBeNull();
    expect(list[0].supersetGroup).toBe(list[1].supersetGroup);
    expect(list[2].supersetGroup).toBe(1);
    // Al quitar uno, el otro queda suelto.
    items = removeItem(items, 'x1');
    expect(buildList(items, routine, 'd1')[0].supersetGroup).toBeNull();
  });

  it('separa una biserie hoy y, si era solo de hoy, la deja sin cambios', () => {
    const base = baseItems(['a', 'b', 'c', 'd']);
    const apart = unpairItems(base, ['r:b', 'r:c'], routine);
    expect(buildList(apart, routine, 'd1').map((e) => e.supersetGroup)).toEqual([null, null, null, null]);
    expect(differsFromRoutine(apart, ['a', 'b', 'c', 'd'])).toBe(true);
    const undone = unpairItems(pairItems(baseItems(['a', 'd']), 'r:a', 'r:d'), ['r:a', 'r:d'], routine);
    expect(differsFromRoutine(undone, ['a', 'd'])).toBe(false);
  });

  it('una biserie con un ejercicio de otro día no se ofrece para la rutina', () => {
    const items = pairItems(baseItems(['a', 'b', 'c', 'd', 'e']), 'r:d', 'r:e');
    expect(differsFromRoutine(items, ['a', 'b', 'c', 'd'])).toBe(false);
  });

  it('junta las biseries que quedaron separadas en la lista', () => {
    const items = gluePairs(baseItems(['b', 'a', 'c', 'd']), routine, 'd1');
    expect(items.map((i) => i.scheduledId)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('un cambio que vuelve al valor de la rutina deja de contar', () => {
    const own = ['a', 'b', 'c', 'd'];
    const same = { exerciseId: 'a', exerciseName: 'A', sets: 3, repsMin: 8, repsMax: 10, restSec: 120 };
    let items = updateItem(baseItems(own), 'r:a', { ...same, effort: { kind: 'fallo' } });
    // Separar una biserie y volver a unirla también la deja como estaba.
    items = pairItems(unpairItems(items, ['r:b', 'r:c'], routine), 'r:b', 'r:c');
    expect(differsFromRoutine(items, own)).toBe(true);
    expect(dropUnchanged(items, routine, 'd1')).toEqual(baseItems(own));
  });

  it('lo que sí es distinto se conserva', () => {
    let items = updateItem(baseItems(['a', 'b', 'c', 'd']), 'r:a', { repsMin: 8, repsMax: 12, restSec: 180, sets: 3 });
    items = pairItems(unpairItems(items, ['r:b', 'r:c'], routine), 'r:b', 'r:d');
    const [a, b, d, c] = dropUnchanged(items, routine, 'd1');
    expect(a).toMatchObject({ repsMin: 8, repsMax: 12, restSec: 180, sets: null });
    expect([b.pair, d.pair, c.pair]).toEqual([1, 1, 0]);
  });

  it('reconoce las series de cada ejercicio, también las de uno agregado solo hoy', () => {
    const [, , , adhoc] = buildList(
      addItem(baseItems(['a', 'b', 'c']), 'x1', { id: 'curl', name: 'Curl' }),
      routine,
      'd1',
    );
    expect(belongsTo({ scheduledExerciseId: null, exerciseId: 'curl' }, adhoc)).toBe(true);
    expect(belongsTo({ scheduledExerciseId: 'a', exerciseId: 'curl' }, adhoc)).toBe(false);
    const a = routine.days[0].exercises[0];
    expect(belongsTo({ scheduledExerciseId: 'a', exerciseId: 'a' }, a)).toBe(true);
  });
});
