import {
  jumpAfterRest,
  adjustTimer,
  currentExercise,
  formatClock,
  nextSet,
  pairTurn,
  parseRestText,
  remainingSec,
  restFor,
  restsAfter,
  startTimer,
} from '../rest';
import type { ScheduledExercise } from '../routine';

const ex = (id: string, supersetGroup: number | null, restSec: number | null = null): ScheduledExercise => ({
  id,
  options: [{ exerciseId: id, exerciseName: id }],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 10,
  repsMax: 12,
  effort: { kind: 'fallo' },
  normalRestSec: 120,
  restSec,
  supersetGroup,
  note: '',
});

describe('por dónde seguir hoy', () => {
  const day = [ex('banca', null), ex('patada', 1), ex('extension', 1), ex('curl', null)];
  const at = (counts: Record<string, number>) =>
    currentExercise(day, Object.fromEntries(Object.entries(counts).map(([id, done]) => [id, { done }])))?.id ?? null;

  it('empieza por el primero y, si alguno quedó a medias, sigue con ese', () => {
    expect(at({})).toBe('banca');
    expect(at({ curl: 1 })).toBe('curl');
    expect(at({ banca: 3 })).toBe('patada');
  });

  it('en una biserie va al que le toca, y con todo hecho no hay ninguno', () => {
    expect(at({ banca: 3, patada: 1 })).toBe('extension');
    expect(at({ banca: 3, patada: 3, extension: 2 })).toBe('extension');
    expect(at({ banca: 3, patada: 3, extension: 3, curl: 3 })).toBeNull();
  });
});

describe('temporizador de descanso', () => {
  it('usa el tiempo elegido por la persona o, si no hay, el normal', () => {
    expect(restFor(ex('a', null))).toBe(120);
    expect(restFor(ex('a', null, 150))).toBe(150);
  });

  it('en una biserie descansa solo después del segundo ejercicio', () => {
    const day = [ex('fondos', null), ex('patada', 1), ex('extension', 1), ex('sobre-cabeza', null)];
    expect(restsAfter(day[0], day)).toBe(true);
    expect(restsAfter(day[1], day)).toBe(false);
    expect(restsAfter(day[2], day)).toBe(true);
  });

  it('cuenta hacia atrás a partir de la hora de fin, sin desfasarse', () => {
    const t = startTimer(120, 'x', null, 1_000_000);
    expect(remainingSec(t, 1_000_000)).toBe(120);
    expect(remainingSec(t, 1_000_000 + 30_500)).toBe(90);
    expect(remainingSec(t, 1_000_000 + 200_000)).toBe(0);
  });

  it('+30 s y −30 s mueven el final, sin bajar de 15 s de duración', () => {
    const t = startTimer(60, 'x', null, 0);
    expect(adjustTimer(t, 30)).toMatchObject({ durationSec: 90, endsAt: 90_000 });
    expect(adjustTimer(t, -30)).toMatchObject({ durationSec: 30, endsAt: 30_000 });
    expect(adjustTimer(adjustTimer(t, -30), -30)).toMatchObject({ durationSec: 15, endsAt: 15_000 });
  });

  it('muestra minutos y segundos', () => {
    expect(formatClock(120)).toBe('2:00');
    expect(formatClock(9)).toBe('0:09');
    expect(formatClock(750)).toBe('12:30');
  });

  it('lee el descanso escrito a mano', () => {
    expect(parseRestText('1:30')).toBe(90);
    expect(parseRestText('2:05')).toBe(125);
    expect(parseRestText('1.30')).toBe(90); // teclado numérico sin dos puntos
    expect(parseRestText('1,45')).toBe(105);
    expect(parseRestText('2.5')).toBe(150);
    expect(parseRestText('2')).toBe(120);
    expect(parseRestText('1,5')).toBe(90);
    expect(parseRestText('90')).toBe(90);
    expect(parseRestText('45')).toBe(45);
    expect(parseRestText('10')).toBe(600); // hasta 20 se entiende como minutos
    expect(parseRestText('5:00')).toBe(300);
    expect(parseRestText('21')).toBe(21);
    expect(parseRestText('0:05')).toBe(15); // nunca menos de 15 s
    expect(parseRestText('99:00')).toBe(1800); // nunca más de 30 min
    expect(parseRestText('1:75')).toBeNull();
    expect(parseRestText('0')).toBeNull();
    expect(parseRestText('abc')).toBeNull();
  });
});

describe('qué serie sigue después del descanso', () => {
  // Cada ejercicio tiene 3 series.
  const day = [ex('banca', null), ex('patada', 1), ex('extension', 1), ex('curl', null)];
  const done = (n: Record<string, number>) =>
    Object.fromEntries(Object.entries(n).map(([id, d]) => [id, { done: d, exerciseId: id }]));

  it('otra del mismo mientras falten series', () => {
    expect(nextSet(day, done({ banca: 1 }), 'banca')).toEqual({ id: 'banca', exerciseName: 'banca', set: 2, of: 3 });
  });

  it('el siguiente ejercicio al terminar todas sus series', () => {
    expect(nextSet(day, done({ banca: 3 }), 'banca')).toEqual({ id: 'patada', exerciseName: 'patada', set: 1, of: 3 });
  });

  it('en biserie vuelve al primero y, al terminarla, pasa al siguiente', () => {
    expect(nextSet(day, done({ banca: 3, patada: 1, extension: 1 }), 'extension')?.exerciseName).toBe('patada');
    expect(nextSet(day, done({ banca: 3, patada: 3, extension: 3 }), 'extension')?.exerciseName).toBe('curl');
  });

  it('salta los que ya están hechos y vuelve a los que se dejaron atrás', () => {
    expect(nextSet(day, done({ patada: 3, extension: 3, banca: 3 }), 'banca')?.exerciseName).toBe('curl');
    expect(nextSet(day, done({ patada: 3, extension: 3, curl: 3, banca: 1 }), 'curl')).toEqual({
      id: 'banca',
      exerciseName: 'banca',
      set: 2,
      of: 3,
    });
  });

  it('null cuando ya no queda nada', () => {
    expect(nextSet(day, done({ banca: 3, patada: 3, extension: 3, curl: 3 }), 'curl')).toBeNull();
  });
});

describe('turnos de una biserie', () => {
  const a = { ...ex('a', 1), sets: 3 };
  const b = { ...ex('b', 1), sets: 3 };
  const list = [ex('solo', null), a, b];
  const turn = (na: number, nb: number, exercises = list) => {
    const p = pairTurn(exercises, { a: { done: na }, b: { done: nb } }, 'a')!;
    return [p.turn, p.between];
  };

  it('va y vuelve, y solo se descansa al completar la vuelta', () => {
    expect(turn(0, 0)).toEqual(['a', false]);
    expect(turn(1, 0)).toEqual(['b', true]);
    expect(turn(1, 1)).toEqual(['a', false]);
    expect(turn(3, 2)).toEqual(['b', true]);
    expect(turn(3, 3)).toEqual([null, false]);
  });

  it('si se empieza por el segundo, sigue el primero', () => {
    expect(turn(0, 1)).toEqual(['a', true]);
  });

  it('con distinto número de series, el que sobra se hace con su descanso', () => {
    const uneven = [a, { ...b, sets: 2 }];
    expect(turn(2, 2, uneven)).toEqual(['a', false]);
    expect(turn(3, 2, uneven)).toEqual([null, false]);
    expect(turn(1, 2, uneven)).toEqual(['a', true]);
  });

  it('el descanso es el del último y fuera de una biserie no aplica', () => {
    expect(pairTurn(list, {}, 'a')?.last.id).toBe('b');
    expect(pairTurn(list, {}, 'solo')).toBeNull();
    expect(pairTurn([a], {}, 'a')).toBeNull();
  });
});

describe('al acabarse el descanso', () => {
  const next = { id: 'curl', exerciseName: 'curl', set: 1, of: 3 };
  const timer = startTimer(120, 'banca', next, 0);

  it('pasa al que sigue desde Hoy o desde la hoja donde empezó', () => {
    expect(jumpAfterRest(timer, { at: 'sheet', id: 'banca' })).toBe('curl');
    expect(jumpAfterRest(timer, { at: 'today' })).toBe('curl');
  });

  it('no se mueve si sigue el mismo ejercicio o ya se está en él', () => {
    expect(jumpAfterRest({ ...timer, next: { ...next, id: 'banca' } }, { at: 'sheet', id: 'banca' })).toBeNull();
    expect(jumpAfterRest(timer, { at: 'sheet', id: 'curl' })).toBeNull();
  });

  it('no interrumpe si la persona se fue a otra cosa, ni si ya no queda nada', () => {
    expect(jumpAfterRest(timer, { at: 'other' })).toBeNull();
    expect(jumpAfterRest(timer, { at: 'sheet', id: 'remo' })).toBeNull();
    expect(jumpAfterRest({ ...timer, next: null }, { at: 'today' })).toBeNull();
  });

  it('en una biserie cuenta la hoja donde se guardó la serie', () => {
    const pair = startTimer(120, 'extension', next, 0, 'patada');
    expect(jumpAfterRest(pair, { at: 'sheet', id: 'patada' })).toBe('curl');
  });
});
