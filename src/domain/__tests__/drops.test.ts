import { es as t } from '@/i18n/es';

import { deloadExercise } from '../deload';
import { dropLoad, summarizeWithDrops } from '../drops';
import { type ScheduledExercise, endsDropping } from '../routine';
import { volumeKg } from '../summary';
import { type TodayItem, NO_CHANGES, buildList, dropUnchanged, hasChanges } from '../today';

const ex: ScheduledExercise = {
  id: 'a',
  options: [{ exerciseId: 'press', exerciseName: 'Press' }],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 8,
  repsMax: 10,
  effort: { kind: 'fallo' },
  normalRestSec: 120,
  restSec: null,
  supersetGroup: null,
  note: '',
  dropLast: true,
};
const day = { id: 'd', name: 'Día', weekday: 1 as const, exercises: [ex] };
const routine = { id: 'r', name: 'R', mode: 'semanal' as const, normalRestSec: 120, days: [day] };
const item: TodayItem = { id: 'r:a', scheduledId: 'a', ...NO_CHANGES };

describe('peso de cada bajada', () => {
  it.each([
    // [peso, aumento, barra, siguiente]
    [100, 2.5, 20, 80],
    [80, 2.5, 20, 65],
    [22.5, 2.5, null, 17.5],
    // Con pasos grandes baja al menos uno.
    [10, 5, null, 5],
    [5, 2.5, null, 2.5],
    // Nunca menos que la barra sola, y con la barra sola no hay a dónde bajar.
    [22.5, 2.5, 20, 20],
    [20, 2.5, 20, null],
    // Un lastre se puede quitar del todo.
    [5, 5, null, 0],
    [0, 2.5, null, null],
  ])('de %s (de %s en %s) baja a %s', (load, step, bar, next) => {
    expect(dropLoad(load, step, bar as number | null)).toBe(next);
  });
});

const drops = [
  { id: 'x', weightKg: 64, reps: 6 },
  { id: 'y', weightKg: 50, reps: 5 },
];

it('el historial dice la serie y, debajo, cómo siguió', () => {
  const sets = [
    { weightKg: 80, reps: 8 },
    { weightKg: 80, reps: 7, drops },
  ];
  expect(summarizeWithDrops(sets, 'kg', t)).toBe('80 kg × 8, 7\nBajando: 64 kg × 6, 50 kg × 5');
  expect(summarizeWithDrops(sets.slice(0, 1), 'kg', t)).toBe('80 kg × 8');
});

it('las bajadas suman en los kilos movidos', () => {
  const lift = { pair: false, bodyKg: 0, rule: { kind: 'carga' as const }, sets: [{ weightKg: 80, reps: 8, drops }] };
  expect(volumeKg([lift])).toBe(640 + 384 + 250);
  expect(volumeKg([{ ...lift, pair: true }])).toBe(2 * 1274);
});

describe('terminar bajando', () => {
  it('sale de la rutina, y hoy se puede quitar o poner', () => {
    expect(buildList([item], routine, 'd')[0].dropLast).toBe(true);
    const off = { ...item, dropLast: false };
    expect(hasChanges(off)).toBe(true);
    expect(buildList([off], routine, 'd')[0].dropLast).toBeUndefined();
    // Volver a como está en la rutina deja de ser un cambio.
    expect(hasChanges(dropUnchanged([{ ...item, dropLast: true }], routine, 'd')[0])).toBe(false);
  });

  it('no se ofrece en los que van por tiempo ni en una semana de descarga', () => {
    expect(endsDropping(ex)).toBe(true);
    expect(endsDropping({ ...ex, options: [{ exerciseId: 'plancha', exerciseName: 'Plancha', timed: true }] })).toBe(
      false,
    );
    expect(endsDropping(deloadExercise(ex))).toBe(false);
  });
});
