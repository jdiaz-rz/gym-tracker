import { es as t } from '@/i18n/es';

import { type WidgetDay, WIDGET_DAYS, widgetContent } from '../widget';

// 2026-12-28 es lunes.
const legs: WidgetDay = {
  date: '2026-12-31',
  kind: 'entreno',
  name: 'Piernas',
  done: 0,
  total: 20,
  next: 'Sentadilla',
};
const chest = (done: number, next: string | null): WidgetDay => ({
  date: '2026-12-28',
  kind: 'entreno',
  name: 'Pecho',
  done,
  total: 18,
  next,
});
const first = (...days: WidgetDay[]) => widgetContent(days, t).days[0];

it('dice qué toca, y al empezar, cuántas series van y qué sigue', () => {
  expect(first(chest(0, 'Press de banca'))).toMatchObject({
    label: 'Hoy',
    title: 'Pecho',
    text: 'Primero: Press de banca',
    count: '18 series',
    done: 0,
    total: 18,
  });
  expect(first(chest(6, 'Press inclinado'))).toMatchObject({
    text: 'Sigue: Press inclinado',
    count: '6 de 18 series',
    done: 6,
  });
});

it('al terminar, al descansar y al saltarlo dice el próximo entreno, visto desde ese día', () => {
  expect(first(chest(18, null), legs)).toMatchObject({ title: 'Pecho', text: 'Terminado. El jueves: Piernas' });
  const rest = (date: string): WidgetDay => ({ date, kind: 'descanso' });
  const { days } = widgetContent([rest('2026-12-29'), rest('2026-12-30'), legs], t);
  expect(days.map((d) => [d.title, d.text, d.total])).toEqual([
    ['Descanso', 'El jueves: Piernas', 0],
    ['Descanso', 'Mañana: Piernas', 0],
    ['Piernas', 'Primero: Sentadilla', 20],
  ]);
  expect(first({ date: '2026-12-28', kind: 'saltado', name: 'Pecho' }).title).toBe('Saltaste Pecho');
  expect(first(rest('2026-12-29')).text).toBe('Nada en los próximos días');
});

it('deja listos solo los días que promete, y sin rutina ninguno', () => {
  const many = Array.from({ length: 14 }, (_, i): WidgetDay => ({ date: `2026-12-${10 + i}`, kind: 'descanso' }));
  expect(widgetContent(many, t).days).toHaveLength(WIDGET_DAYS);
  expect(widgetContent([], t).days).toEqual([]);
});
