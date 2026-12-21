import {
  type Rotation,
  nextChange,
  parseRotation,
  repeatsNextWeek,
  routineForWeek,
  startRotation,
  toggleRepeatNextWeek,
  withoutRoutine,
} from '../rotation';

// Lunes seguidos de diciembre de 2026 y enero de 2027.
const W = ['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'];

const ab = (a = 1, b = 1): Rotation =>
  startRotation(
    [
      { routineId: 'A', weeks: a },
      { routineId: 'B', weeks: b },
    ],
    'A',
    W[1],
  );

describe('turno de rutinas', () => {
  it('una semana cada una, empezando por la activa', () => {
    expect(W.map((w) => routineForWeek(ab(), w))).toEqual([null, 'A', 'B', 'A', 'B', 'A', 'B']);
  });

  it('empieza con la activa aunque no sea la primera de la lista', () => {
    const r = startRotation(
      [
        { routineId: 'A', weeks: 1 },
        { routineId: 'B', weeks: 1 },
        { routineId: 'C', weeks: 1 },
      ],
      'B',
      W[1],
    );
    expect(W.slice(1, 5).map((w) => routineForWeek(r, w))).toEqual(['B', 'C', 'A', 'B']);
  });

  it('por bloques de varias semanas', () => {
    expect(W.slice(1).map((w) => routineForWeek(ab(2, 3), w))).toEqual(['A', 'A', 'B', 'B', 'B', 'A']);
  });

  it('el próximo cambio dice qué rutina y desde qué lunes', () => {
    expect(nextChange(ab(), W[1])).toEqual({ routineId: 'B', from: W[2] });
    expect(nextChange(ab(2, 3), W[1])).toEqual({ routineId: 'B', from: W[3] });
    expect(nextChange(ab(2, 3), W[3])).toEqual({ routineId: 'A', from: W[6] });
  });

  it('repetir la próxima semana corre el turno una semana, y se puede deshacer', () => {
    const r = toggleRepeatNextWeek(ab(), W[1]);
    expect(repeatsNextWeek(r, W[1])).toBe(true);
    expect(W.slice(1, 6).map((w) => routineForWeek(r, w))).toEqual(['A', 'A', 'B', 'A', 'B']);
    expect(nextChange(r, W[1])).toEqual({ routineId: 'B', from: W[3] });
    expect(toggleRepeatNextWeek(r, W[1])).toEqual(ab());
  });

  it('sacar una rutina sigue con la de ahora; si queda una sola, se apaga', () => {
    const abc = startRotation(
      [
        { routineId: 'A', weeks: 1 },
        { routineId: 'B', weeks: 1 },
        { routineId: 'C', weeks: 1 },
      ],
      'A',
      W[0],
    );
    expect(routineForWeek(abc, W[1])).toBe('B');
    const r = withoutRoutine(abc, 'A', W[1])!;
    expect([W[1], W[2], W[3]].map((w) => routineForWeek(r, w))).toEqual(['B', 'C', 'B']);
    expect(withoutRoutine(ab(), 'B', W[1])).toBeNull();
  });

  it('lee lo guardado y descarta lo que no sirve', () => {
    expect(parseRotation(JSON.stringify(ab(2, 1)))).toEqual(ab(2, 1));
    expect(parseRotation(null)).toBeNull();
    expect(parseRotation('{roto')).toBeNull();
    expect(parseRotation(JSON.stringify({ start: W[1], items: [{ routineId: 'A', weeks: 1 }] }))).toBeNull();
    expect(parseRotation(JSON.stringify({ ...ab(), items: [...ab().items, { routineId: 'C', weeks: 0 }] }))).toEqual(
      ab(),
    );
  });
});
