// Lo que muestra el widget de Hoy en la pantalla de inicio, ya en palabras. Funciones puras.
import type { Dict } from '@/i18n/es';

import { capitalize } from './logging';
import { relativeDay } from './week';

/** Lo que toca una fecha si no cambia nada más. */
export type WidgetDay = { date: string } & (
  | {
      kind: 'entreno';
      name: string;
      done: number;
      total: number;
      /** El ejercicio que sigue; null, ya está todo. */ next: string | null;
    }
  | { kind: 'saltado'; name: string }
  | { kind: 'descanso' }
);

/** Una cara del widget (ver `Face` en `modules/today-widget`). Sin barra, `total` es 0. */
export type WidgetFace = {
  date: string;
  label: string;
  title: string;
  text: string;
  count: string;
  done: number;
  total: number;
};
export type WidgetContent = { days: WidgetFace[] };

/** Cuántos días deja listos: el widget sigue cambiando solo aunque no se abra la app. */
export const WIDGET_DAYS = 7;
/** Los que se miran: el último también dice qué sigue. */
export const WIDGET_LOOK = WIDGET_DAYS + 7;

function faceOf(day: WidgetDay, after: WidgetDay[], t: Dict): WidgetFace {
  const k = t.widget;
  const next = after.find((d) => d.kind === 'entreno');
  const upcoming =
    next?.kind === 'entreno' ? k.then(capitalize(relativeDay(next.date, day.date, t)), next.name) : k.nothingNext;
  const face = { date: day.date, label: k.today, count: '', done: 0, total: 0 };
  if (day.kind === 'descanso') return { ...face, title: k.rest, text: upcoming };
  if (day.kind === 'saltado') return { ...face, title: k.skipped(day.name), text: upcoming };
  const { name, done, total } = day;
  if (day.next === null)
    return { ...face, title: name, text: `${k.finished} ${upcoming}`, count: t.common.sets(done), done, total };
  return {
    ...face,
    title: name,
    text: done ? k.next(day.next) : k.first(day.next),
    count: done ? k.count(done, total) : t.common.sets(total),
    done,
    total,
  };
}

/** Las caras de los próximos días; vacío sin rutina, y entonces pide abrir la app. */
export const widgetContent = (days: WidgetDay[], t: Dict): WidgetContent => ({
  days: days.slice(0, WIDGET_DAYS).map((d, i) => faceOf(d, days.slice(i + 1, i + 8), t)),
});
