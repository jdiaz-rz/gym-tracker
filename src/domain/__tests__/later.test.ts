import { laterFor, putLater } from '../later';
import { currentExercise } from '../rest';
import { type Routine, type ScheduledExercise, optionOf } from '../routine';
import { baseItems, buildList, hasChanges } from '../today';

const ex = (id: string, supersetGroup: number | null = null): ScheduledExercise => ({
  id,
  options: [optionOf(id, id)],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 8,
  repsMax: 12,
  effort: { kind: 'fallo' },
  normalRestSec: 120,
  restSec: null,
  supersetGroup,
  note: '',
});
/** Un día con esos ejercicios, y dejar para después lo que se diga, una vez tras otra. */
const day = (exercises: ScheduledExercise[], sets: Record<string, number> = {}) => {
  const routine = { normalRestSec: 120, days: [{ id: 'd', name: '', weekday: null, exercises }] } as unknown as Routine;
  let items = baseItems(exercises.map((e) => e.id));
  const done = () => Object.fromEntries(exercises.map((e) => [e.id, { done: sets[e.id] ?? 0 }]));
  const list = () => buildList(items, routine, 'd');
  return {
    sets,
    order: () =>
      list()
        .map((e) => e.id)
        .join(' '),
    current: () => currentExercise(list(), done())?.id,
    changed: () => items.some(hasChanges),
    later: (id: string, busy: string[] = []) => {
      const plan = laterFor(list(), done(), id, busy);
      if (plan) items = putLater(items, list(), done(), plan);
      return plan?.next.id ?? null;
    },
  };
};

it('pasa un puesto atrás cada vez, hasta el final', () => {
  const d = day(['banca', 'inclinado', 'aperturas', 'remo'].map((id) => ex(id)));
  expect(d.later('banca')).toBe('inclinado');
  expect(d.order()).toBe('inclinado banca aperturas remo');
  expect(d.current()).toBe('inclinado');
  d.sets.inclinado = 3;
  expect(d.current()).toBe('banca');
  expect(d.later('banca')).toBe('aperturas');
  expect(d.order()).toBe('inclinado aperturas banca remo');
  d.sets.aperturas = 3;
  expect(d.later('banca')).toBe('remo');
  d.sets.remo = 3;
  expect(d.order()).toBe('inclinado aperturas remo banca');
  expect(d.later('banca')).toBeNull();
  expect(d.current()).toBe('banca');
});

it('salta los que ya se terminaron', () => {
  const d = day(
    ['a', 'b', 'c'].map((id) => ex(id)),
    { b: 3 },
  );
  expect(d.later('a')).toBe('c');
  expect(d.order()).toBe('c a b');
});

it('si el siguiente también está ocupado, pasa al otro y no se devuelve', () => {
  const d = day(['a', 'b', 'c', 'd'].map((id) => ex(id)));
  expect(d.later('a')).toBe('b');
  expect(d.later('b', ['a'])).toBe('c');
  expect(d.order()).toBe('c b a d');
  expect(d.current()).toBe('c');
  expect(d.later('c', ['a', 'b'])).toBe('d');
  // Todo está ocupado: se vuelve a empezar por el que sigue.
  expect(d.later('d', ['a', 'b', 'c'])).toBe('c');
});

it('con series hechas deja de ser lo que sigue, hasta que se le haga otra', () => {
  const d = day(
    ['a', 'b', 'c'].map((id) => ex(id)),
    { a: 1 },
  );
  expect(d.current()).toBe('a');
  expect(d.later('a')).toBe('b');
  expect(d.current()).toBe('b');
  d.sets.a = 2;
  expect(d.current()).toBe('a');
});

it('una biserie se mueve completa y se entra por el que le toca', () => {
  const d = day([ex('a', 1), ex('b', 1), ex('c'), ex('d', 2), ex('e', 2)], { a: 1, d: 1 });
  expect(d.later('b')).toBe('c');
  expect(d.order()).toBe('c a b d e');
  expect(d.current()).toBe('e');
  expect(d.later('c')).toBe('b');
  expect(d.order()).toBe('a b c d e');
});

it('si más abajo no falta nada, vuelve a lo que se dejó atrás sin cambiar el orden', () => {
  const d = day(
    ['a', 'b', 'c'].map((id) => ex(id)),
    { b: 1, c: 3 },
  );
  expect(d.later('b')).toBe('a');
  expect(d.order()).toBe('a b c');
  expect(d.current()).toBe('a');
});

it('lo ya terminado no se deja para después, y no es un cambio de la rutina', () => {
  const d = day(
    ['a', 'b'].map((id) => ex(id)),
    { a: 3 },
  );
  expect(d.later('a')).toBeNull();
  d.sets.a = 1;
  d.later('a');
  expect(d.changed()).toBe(false);
});
