import { es as t } from '@/i18n/es';

import { FIGURES } from '../figures-2d';
import type { WeekOuting } from '../outing-plan';
import { outingSport } from '../sports';
import { type WidgetDay, WIDGET_DAYS, todayFaces } from '../widget';
import type { SportOutings } from '../widget-card';

// 2026-12-28 es lunes.
const MONDAY = '2026-12-28';
const legs: WidgetDay = {
  date: '2026-12-31',
  kind: 'entreno',
  name: 'Piernas',
  muscles: ['cuadriceps', 'gluteo'],
  parts: [[0, 20]],
  next: { id: 's', name: 'Sentadilla', set: 1, of: 20, plan: '20 × 4–6', picture: { like: 'x', drawing: null } },
};
const chest = (done: number, next: boolean, records = 2): WidgetDay => ({
  date: MONDAY,
  kind: 'entreno',
  name: 'Pecho',
  muscles: ['pecho'],
  parts: [
    [Math.min(done, 4), 4],
    [Math.max(done - 4, 0), 14],
  ],
  next: next ? { id: 'p 1', name: 'Press de banca', set: 3, of: 4, plan: '4 × 4–6' } : null,
  end: next ? undefined : { minutes: 65, records },
});
const rest = (date: string): WidgetDay => ({ date, kind: 'descanso', trained: null });
const due = (date: string, status: WeekOuting['status'] = 'pendiente'): WeekOuting => ({
  weekday: 1,
  date,
  values: { kind: 'suave', distanceM: 4000, durationSec: null },
  status,
  done: 0,
  moved: false,
  edited: false,
});
const running = (planned: WeekOuting[], ran = false): SportOutings => ({
  sport: outingSport('running')!,
  planned,
  done: ran
    ? [{ id: 'o', sport: 'running', date: MONDAY, durationSec: 1360, distanceM: 4100, climbM: null, hasPath: true }]
    : [],
  last: null,
  route: null,
});
const all = (days: WidgetDay[], ...outings: SportOutings[]) => todayFaces(days, outings, FIGURES.hombre, t);
const first = (...days: WidgetDay[]) => all(days)[0];

it('sin empezar dice cuánto es y el primero, sin avance', () => {
  expect(first(chest(0, true)).now).toMatchObject({
    label: 'Hoy',
    title: 'Pecho',
    count: '2 ejercicios, 18 series',
    parts: [],
    next: { name: 'Press de banca', text: 'Primero, 4 × 4–6', url: 'gym://sesion/p%201' },
    body: { lit: ['pecho'], back: false },
  });
});

it('a mitad dice la serie que sigue, sin el peso, y el avance por ejercicio', () => {
  expect(first(chest(6, true)).now).toMatchObject({
    count: '6 de 18 series',
    parts: [
      [4, 4],
      [2, 14],
    ],
    next: { text: 'Serie 3 de 4' },
  });
});

it('al terminar dice cómo le fue y el próximo entreno, con los récords solo si hubo', () => {
  const { card } = first(chest(18, false), legs);
  expect(card).toMatchObject({
    red: false,
    icon: 'check',
    big: { label: 'Listo por hoy', title: 'Pecho', text: '18 series, 1 h 5 min, ' },
    strong: '2 récords',
    square: { label: 'Listo' },
    bar: { text: '18 series, 1 h 5 min', small: '18 series', side: { when: 'El jueves', name: 'Piernas' } },
    then: { picture: { like: 'x' } },
    body: { lit: ['pecho'], view: 'entero' },
  });
  expect(first(chest(18, false, 0)).card).toMatchObject({ big: { text: '18 series, 1 h 5 min' }, strong: '' });
});

it('al descansar dice lo último que se entrenó y el próximo entreno, visto desde ese día', () => {
  const trained = { date: MONDAY, name: 'Pecho', sets: 18, muscles: ['pecho' as const], others: ['biceps' as const] };
  const days = all([{ date: '2026-12-29', kind: 'descanso', trained }, rest('2026-12-30'), legs]);
  expect(days[0].card).toMatchObject({
    icon: 'moon',
    big: { title: 'Descanso', text: 'Ayer: Pecho, 18 series' },
    square: { title: 'Día de descanso' },
    bar: { text: 'El jueves: Piernas' },
    body: { lit: ['pecho'], dim: ['biceps'] },
  });
  expect(days[1].card).toMatchObject({ big: { text: '' }, then: { line: 'Mañana: Piernas' }, body: null });
  expect(first(rest('2026-12-29')).card).toMatchObject({ then: null, line: 'Nada en los próximos días' });
});

it('un día de piernas muestra el cuerpo desde la cadera, y si se saltó, a todo el alto', () => {
  expect(first(legs).now!.body!.top).toBeGreaterThan(150);
  const skip = (name: string, muscles: ('pecho' | 'cuadriceps')[]) =>
    first({ date: MONDAY, kind: 'saltado', name, muscles }, legs).card;
  expect(skip('Pecho', ['pecho'])).toMatchObject({
    big: { title: 'Saltaste Pecho' },
    bar: { title: 'Saltaste Pecho', short: 'Día saltado', small: '' },
    body: { top: 4, view: 'alto' },
  });
  expect(skip('Pierna', ['cuadriceps'])).toMatchObject({ line: 'El jueves: Piernas', body: { top: 130 } });
});

it('si hoy ya no falta gimnasio pero toca salir, muestra la salida', () => {
  const plan = running([due(MONDAY)]);
  expect(all([rest(MONDAY), legs], plan)[0].card).toMatchObject({
    red: true,
    big: { label: 'Descansas del gimnasio, hoy toca', title: 'Suave, 4\u00a0km' },
    then: { name: 'Piernas' },
    play: { url: 'gym://grabar?deporte=running' },
  });
  expect(all([chest(18, false)], plan)[0].card!.big.label).toBe('Gimnasio listo, ahora toca');
  // Mientras falte el gimnasio, lo de hoy es el gimnasio.
  expect(all([chest(6, true)], plan)[0].now!.title).toBe('Pecho');
});

it('con las dos cosas hechas dice que todo está listo; con solo la salida, cómo fue', () => {
  const plan = running([due(MONDAY, 'hecha')], true);
  expect(all([chest(18, false), legs], plan)[0].card).toMatchObject({
    big: { title: 'Todo listo' },
    bar: { text: 'Gimnasio y 4,1\u00a0km', small: '2 de 2 hoy' },
    rows: [
      { icon: 'gym', name: 'Pecho', text: '18 series, 1 h 5 min' },
      { icon: 'running', name: '4,1\u00a0km', text: 'en 22:40' },
    ],
  });
  expect(all([rest(MONDAY), legs], plan)[0].card).toMatchObject({
    big: { title: '4,1\u00a0km', text: '22:40, a 5:32 min/km' },
    then: { name: 'Piernas' },
  });
});

it('deja listos solo los días que promete, y sin rutina ninguno', () => {
  expect(all(Array.from({ length: 14 }, (_, i) => rest(`2026-12-${10 + i}`)))).toHaveLength(WIDGET_DAYS);
  expect(all([])).toEqual([]);
});
