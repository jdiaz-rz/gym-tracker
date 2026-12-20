import { adjustTimer, formatClock, remainingSec, restFor, restsAfter, startTimer } from '../rest';
import type { ScheduledExercise } from '../routine';

const ex = (id: string, supersetGroup: number | null, restSec: number | null = null): ScheduledExercise => ({
  id,
  options: [{ exerciseId: id, exerciseName: id }],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 10,
  repsMax: 12,
  effort: { kind: 'fallo' },
  restMinSec: 60,
  restMaxSec: 90,
  restSec,
  supersetGroup,
  note: '',
});

describe('temporizador de descanso', () => {
  it('usa el tiempo elegido por la persona o, si no hay, el mínimo de la rutina', () => {
    expect(restFor(ex('a', null))).toBe(60);
    expect(restFor(ex('a', null, 150))).toBe(150);
  });

  it('en una biserie descansa solo después del segundo ejercicio', () => {
    const day = [ex('fondos', null), ex('patada', 1), ex('extension', 1), ex('sobre-cabeza', null)];
    expect(restsAfter(day[0], day)).toBe(true);
    expect(restsAfter(day[1], day)).toBe(false);
    expect(restsAfter(day[2], day)).toBe(true);
  });

  it('cuenta hacia atrás a partir de la hora de fin, sin desfasarse', () => {
    const t = startTimer(120, 'x', 'Press banca', 1_000_000);
    expect(remainingSec(t, 1_000_000)).toBe(120);
    expect(remainingSec(t, 1_000_000 + 30_500)).toBe(90);
    expect(remainingSec(t, 1_000_000 + 200_000)).toBe(0);
  });

  it('+30 s y −30 s mueven el final, sin bajar de 15 s de duración', () => {
    const t = startTimer(60, 'x', 'Peck deck', 0);
    expect(adjustTimer(t, 30)).toMatchObject({ durationSec: 90, endsAt: 90_000 });
    expect(adjustTimer(t, -30)).toMatchObject({ durationSec: 30, endsAt: 30_000 });
    expect(adjustTimer(adjustTimer(t, -30), -30)).toMatchObject({ durationSec: 15, endsAt: 15_000 });
  });

  it('muestra minutos y segundos', () => {
    expect(formatClock(120)).toBe('2:00');
    expect(formatClock(9)).toBe('0:09');
    expect(formatClock(750)).toBe('12:30');
  });
});
