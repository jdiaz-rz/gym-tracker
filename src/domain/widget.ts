// Lo que muestra el widget de Hoy en la pantalla de inicio, ya en palabras. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { Muscle } from './anatomy';
import { type Figure, halfOf } from './figures-2d';
import { capitalize } from './logging';
import { relativeDay, weekdayOfDate } from './week';

/** La figura pequeña de un ejercicio (`Picture` de `src/db/pictures.ts`). */
type Drawn = { like: string; drawing: string | null };

export type WidgetNext = {
  /** El ejercicio programado, para abrir su hoja. */
  id: string;
  name: string;
  set: number;
  of: number;
  /** "4 × 4–6" */
  plan: string;
  picture?: Drawn;
};

/** Lo que toca una fecha si no cambia nada más. */
export type WidgetDay = { date: string } & (
  | {
      kind: 'entreno';
      name: string;
      muscles: Muscle[];
      /** Series hechas y las que van, por ejercicio. */
      parts: [done: number, sets: number][];
      /** Por dónde sigue; null, ya está todo. */
      next: WidgetNext | null;
      /** Cómo le fue, si ya terminó. */
      end?: { minutes: number; records: number };
    }
  | { kind: 'saltado'; name: string; muscles: Muscle[] }
  /** `trained`: qué días de esa semana se entrenó, de lunes a domingo. */
  | { kind: 'descanso'; trained: boolean[] }
);

/** Una cara del widget (ver `Face` en `modules/today-widget`). Lo que no aplica va vacío. */
export type WidgetFace = {
  date: string;
  label: string;
  title: string;
  count: string;
  /** El renglón de abajo, si no hay nada que seguir. */
  text: string;
  parts: [done: number, sets: number][];
  next: { name: string; text: string; url: string; open: string; picture?: Drawn } | null;
  /** Los músculos encendidos, de qué lado y desde qué altura del dibujo se ve. */
  body: { lit: Muscle[]; back: boolean; top: number } | null;
  /** Ya terminó: sus números. */
  stats: { value: string; label: string }[];
  week: { letter: string; state: 'hecho' | 'hoy' | '' }[];
};
export type WidgetContent = { days: WidgetFace[] };

/** Cuántos días deja listos: el widget sigue cambiando solo aunque no se abra la app. */
export const WIDGET_DAYS = 7;
/** Los que se miran: el último también dice qué sigue. */
export const WIDGET_LOOK = WIDGET_DAYS + 7;

/** De dónde se ve el cuerpo: desde la cabeza o, en un día de piernas, desde la cadera. */
const TOP = 4;
const LEGS_TOP = 176;

function bodyOf(muscles: Muscle[], figure: Figure): WidgetFace['body'] {
  if (!muscles.length) return null;
  const { back, legs } = halfOf(figure, new Set(muscles));
  return { lit: muscles, back, top: legs ? LEGS_TOP - figure.legsUp : TOP };
}

function faceOf(day: WidgetDay, after: WidgetDay[], figure: Figure, t: Dict): WidgetFace {
  const k = t.widget;
  const later = after.find((d) => d.kind === 'entreno');
  const upcoming =
    later?.kind === 'entreno' ? k.then(capitalize(relativeDay(later.date, day.date, t)), later.name) : k.nothingNext;
  const face: WidgetFace = {
    date: day.date,
    label: k.today,
    title: '',
    count: '',
    text: upcoming,
    parts: [],
    next: null,
    body: null,
    stats: [],
    week: [],
  };
  if (day.kind === 'descanso') {
    const at = weekdayOfDate(day.date) - 1;
    const week = t.common.weekdayInitials.map((letter, i) => ({
      letter,
      state: day.trained[i] ? ('hecho' as const) : i === at ? ('hoy' as const) : ('' as const),
    }));
    return { ...face, title: k.rest, week };
  }
  if (day.kind === 'saltado') return { ...face, title: k.skipped(day.name), body: bodyOf(day.muscles, figure) };
  const { name, parts, next, end } = day;
  const [done, total] = [0, 1].map((i) => parts.reduce((n, p) => n + p[i], 0));
  if (!next) {
    const stats = [{ value: String(done), label: t.summary.setsLabel(done) }];
    if (end?.minutes) {
      const value = t.month.time(Math.floor(end.minutes / 60), end.minutes % 60);
      stats.push({ value, label: t.month.timeLabel });
    }
    if (end?.records) stats.push({ value: String(end.records), label: k.records(end.records) });
    return { ...face, label: k.finished, title: name, count: t.common.sets(done), stats };
  }
  return {
    ...face,
    title: name,
    count: done ? k.count(done, total) : `${t.common.exercises(parts.length)}, ${t.common.sets(total)}`,
    text: '',
    // Sin empezar no hay avance que mostrar.
    parts: done ? parts : [],
    body: bodyOf(day.muscles, figure),
    next: {
      name: next.name,
      text: done ? capitalize(t.session.rest.nextSet(next.set, next.of)) : k.first(next.plan),
      url: `gym://sesion/${encodeURIComponent(next.id)}`,
      open: k.open(next.name),
      picture: next.picture,
    },
  };
}

/** Las caras de los próximos días; vacío sin rutina, y entonces pide abrir la app. */
export const widgetContent = (days: WidgetDay[], figure: Figure, t: Dict): WidgetContent => ({
  days: days.slice(0, WIDGET_DAYS).map((d, i) => faceOf(d, days.slice(i + 1, i + 8), figure, t)),
});
