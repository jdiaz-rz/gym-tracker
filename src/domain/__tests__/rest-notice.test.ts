import { es } from '@/i18n/es';

import { endText, liveText, warnText, withPlan } from '../rest-notice';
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

describe('lo que dicen los avisos', () => {
  it('la cuenta a la vista dice qué sigue, y con cuánto si se sabe', () => {
    const next = { id: 'x', exerciseName: 'Press de pecho', set: 3, of: 3 };
    const title = 'Press de pecho, serie 3 de 3';
    expect(liveText({ ...next, load: '60 kg', reps: 'de 8 a 10 reps' }, es)).toEqual({
      title,
      body: '60 kg, de 8 a 10 reps',
    });
    expect(liveText({ ...next, load: null, reps: 'de 8 a 10 reps' }, es).body).toBe('De 8 a 10 reps');
    expect(liveText(next, es)).toEqual({ title, body: '' });
    expect(liveText(null, es)).toEqual({ title: 'Ya hiciste todo lo de hoy.', body: '' });
  });
  const next = { id: 'x', exerciseName: 'Press de pecho', set: 3, of: 3 };
  it('dice qué toca y con cuánto', () => {
    const full = { ...next, load: '60 kg', reps: es.session.rest.repsOf('8', '10') };
    expect(warnText(full, es)).toEqual({
      title: 'Alístate: Press de pecho, 60 kg',
      body: 'Quedan 10 segundos de descanso.',
    });
    expect(endText(full, es)).toEqual({
      title: 'Press de pecho, serie 3 de 3',
      body: 'Se acabó el descanso. 60 kg, de 8 a 10 reps.',
    });
    expect(endText({ ...full, load: null }, es).body).toBe('Se acabó el descanso. De 8 a 10 reps.');
  });
  it('toma las repeticiones de la rutina, y en los que van por tiempo, los segundos', () => {
    const plank = {
      ...ex('x', null),
      repsMin: 30,
      repsMax: 60,
      options: [{ exerciseId: 'x', exerciseName: 'x', timed: true }],
    };
    expect(withPlan(next, [ex('x', null)], '60 kg', es)).toMatchObject({ load: '60 kg', reps: 'de 10 a 12 reps' });
    expect(withPlan(next, [plank], null, es).reps).not.toContain('reps');
  });
  it('sin peso ni repeticiones, o sin nada que siga, no deja huecos', () => {
    expect(warnText({ ...next, load: null }, es).title).toBe('Alístate: Press de pecho');
    expect(endText(next, es).body).toBe('Se acabó el descanso.');
    expect(endText(null, es)).toEqual({ title: es.session.rest.done, body: es.session.rest.allDone });
  });
});
