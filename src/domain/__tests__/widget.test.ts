import { es as t } from '@/i18n/es';

import { FIGURES } from '../figures-2d';
import { type WidgetDay, WIDGET_DAYS, widgetContent } from '../widget';

// 2026-12-28 es lunes.
const legs: WidgetDay = {
  date: '2026-12-31',
  kind: 'entreno',
  name: 'Piernas',
  muscles: ['cuadriceps', 'gluteo'],
  parts: [[0, 20]],
  next: { id: 's', name: 'Sentadilla', set: 1, of: 20, plan: '20 × 4–6' },
};
const chest = (done: number, next: boolean): WidgetDay => ({
  date: '2026-12-28',
  kind: 'entreno',
  name: 'Pecho',
  muscles: ['pecho'],
  parts: [
    [Math.min(done, 4), 4],
    [Math.max(done - 4, 0), 14],
  ],
  next: next ? { id: 'p 1', name: 'Press de banca', set: 3, of: 4, plan: '4 × 4–6' } : null,
  end: next ? undefined : { minutes: 65, records: 2 },
});
const rest = (date: string, trained: boolean[] = []): WidgetDay => ({ date, kind: 'descanso', trained });
const all = (days: WidgetDay[]) => widgetContent(days, FIGURES.hombre, t).days;
const first = (...days: WidgetDay[]) => all(days)[0];

it('sin empezar dice cuánto es y el primero, sin avance', () => {
  expect(first(chest(0, true))).toMatchObject({
    label: 'Hoy',
    title: 'Pecho',
    count: '2 ejercicios, 18 series',
    parts: [],
    next: { name: 'Press de banca', text: 'Primero, 4 × 4–6', url: 'gym://sesion/p%201' },
    body: { lit: ['pecho'], back: false },
  });
});

it('a mitad dice la serie que sigue, sin el peso, y el avance por ejercicio', () => {
  expect(first(chest(6, true))).toMatchObject({
    count: '6 de 18 series',
    parts: [
      [4, 4],
      [2, 14],
    ],
    next: { text: 'Serie 3 de 4' },
  });
});

it('al terminar dice cómo le fue y el próximo entreno', () => {
  const face = first(chest(18, false), legs);
  expect(face).toMatchObject({ label: 'Listo por hoy', title: 'Pecho', text: 'El jueves: Piernas', next: null });
  expect(face.stats).toEqual([
    { value: '18', label: 'series' },
    { value: '1 h 5 min', label: 'entrenando' },
    { value: '2', label: 'récords' },
  ]);
});

it('al descansar dice la semana y el próximo entreno, visto desde ese día', () => {
  const days = all([rest('2026-12-29', [true]), rest('2026-12-30'), legs]);
  expect(days.map((d) => [d.title, d.text])).toEqual([
    ['Descanso', 'El jueves: Piernas'],
    ['Descanso', 'Mañana: Piernas'],
    ['Piernas', ''],
  ]);
  expect(days[0].week.map((w) => w.state)).toEqual(['hecho', 'hoy', '', '', '', '', '']);
  expect(first(rest('2026-12-29')).text).toBe('Nada en los próximos días');
});

it('un día de piernas muestra el cuerpo desde la cadera, también si se saltó', () => {
  expect(first(legs).body!.top).toBeGreaterThan(100);
  const skipped = first({ date: '2026-12-28', kind: 'saltado', name: 'Pecho', muscles: ['pecho'] });
  expect(skipped).toMatchObject({ title: 'Saltaste Pecho', next: null, body: { top: 4 } });
});

it('deja listos solo los días que promete, y sin rutina ninguno', () => {
  expect(all(Array.from({ length: 14 }, (_, i) => rest(`2026-12-${10 + i}`)))).toHaveLength(WIDGET_DAYS);
  expect(all([])).toEqual([]);
});
