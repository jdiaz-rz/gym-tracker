// Lo que muestra el widget de Hoy en la pantalla de inicio, ya en palabras. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { Muscle } from './anatomy';
import { type Figure, halfOf } from './figures-2d';
import { capitalize } from './logging';
import { durationText } from './outings';
import {
  EMPTY_CARD,
  type Drawn,
  type SportOutings,
  type Then,
  type WidgetBody,
  type WidgetCard,
  doneAmount,
  doneOn,
  dueCard,
  dueOn,
  outingDoneCard,
  whenText,
} from './widget-card';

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
  | { kind: 'descanso'; trained: Trained | null }
);

/** Lo último que se entrenó antes de un descanso, y los músculos del resto de esa semana. */
export type Trained = { date: string; name: string | null; sets: number; muscles: Muscle[]; others: Muscle[] };

/** Lo que falta por entrenar hoy, con la serie que sigue. */
export type WidgetNow = {
  label: string;
  title: string;
  count: string;
  parts: [done: number, sets: number][];
  next: { name: string; text: string; url: string; open: string; picture?: Drawn };
  body: WidgetBody | null;
};

/** Una cara del widget de Hoy (ver `Face` en `modules/today-widget`): lo que falta o, si no falta nada, una tarjeta. */
export type WidgetFace = { date: string } & ({ now: WidgetNow; card: null } | { now: null; card: WidgetCard });

/** Cuántos días deja listos: el widget sigue cambiando solo aunque no se abra la app. */
export const WIDGET_DAYS = 7;
/** Los que se miran: el último también dice qué sigue. */
export const WIDGET_LOOK = WIDGET_DAYS + 7;

/** De dónde se ve el cuerpo: desde la cabeza o, en un día de piernas, desde la cadera (o la cintura, si va alto). */
const TOP = 4;
const LEGS_TOP = { entero: 176, alto: 130 };

function bodyOf(lit: Muscle[], figure: Figure, view: WidgetBody['view'], dim: Muscle[] = []): WidgetBody | null {
  if (!lit.length) return null;
  const { back, legs } = halfOf(figure, new Set(lit));
  return {
    lit,
    dim: dim.filter((m) => !lit.includes(m)),
    back,
    top: legs ? LEGS_TOP[view] - figure.legsUp : TOP,
    view,
  };
}

/** El próximo entreno, visto desde ese día. */
function thenOf(day: WidgetDay, after: WidgetDay[], t: Dict): Then | null {
  const later = after.find((d) => d.kind === 'entreno');
  if (later?.kind !== 'entreno') return null;
  const when = whenText(later.date, day.date, t);
  return { when, name: later.name, line: t.widget.then(when, later.name), picture: later.next?.picture };
}

function nowOf(day: WidgetDay & { kind: 'entreno' }, next: WidgetNext, figure: Figure, t: Dict): WidgetNow {
  const k = t.widget;
  const [done, total] = [0, 1].map((i) => day.parts.reduce((n, p) => n + p[i], 0));
  return {
    label: k.today,
    title: day.name,
    count: done ? k.count(done, total) : `${t.common.exercises(day.parts.length)}, ${t.common.sets(total)}`,
    // Sin empezar no hay avance que mostrar.
    parts: done ? day.parts : [],
    body: bodyOf(day.muscles, figure, 'entero'),
    next: {
      name: next.name,
      text: done ? capitalize(t.session.rest.nextSet(next.set, next.of)) : k.first(next.plan),
      url: `gym://sesion/${encodeURIComponent(next.id)}`,
      open: k.open(next.name),
      picture: next.picture,
    },
  };
}

/** Ya se entrenó: cómo le fue y qué viene; con una salida ese día, las dos cosas. */
function trainedCard(
  day: WidgetDay & { kind: 'entreno' },
  outings: SportOutings[],
  then: Then | null,
  figure: Figure,
  t: Dict,
): WidgetCard {
  const k = t.widget;
  const sets = t.common.sets(day.parts.reduce((n, [done]) => n + done, 0));
  const { minutes = 0, records = 0 } = day.end ?? {};
  const time = minutes ? t.month.time(Math.floor(minutes / 60), minutes % 60) : '';
  const text = [sets, time].filter(Boolean).join(', ');
  const out = outings.flatMap((s) => {
    const done = doneOn(s, day.date);
    return done ? [{ icon: s.sport.id, done, name: doneAmount(done, t) }] : [];
  })[0];
  if (out) {
    const title = k.allDone;
    return {
      ...EMPTY_CARD,
      sport: out.icon,
      big: { label: '', title, text: '' },
      square: { label: '', title, text: '' },
      bar: { title, text: k.gymAnd(out.name), small: k.doneOf(2, 2), side: then },
      rows: [
        { icon: 'gym', name: day.name, text },
        {
          icon: out.icon,
          name: out.name,
          text: out.done.distanceM ? k.outing.inTime(durationText(out.done.durationSec)) : '',
        },
      ],
      then,
    };
  }
  return {
    ...EMPTY_CARD,
    // Los récords solo salen si hubo alguno.
    big: { label: k.finished, title: day.name, text: records ? `${text}, ` : text },
    strong: records ? k.records(records) : '',
    square: { label: t.common.done, title: day.name, text: '' },
    bar: { title: day.name, text, small: sets, side: then },
    then,
    line: then ? '' : k.nothingNext,
    body: bodyOf(day.muscles, figure, 'entero'),
  };
}

function restCard(date: string, trained: Trained | null, then: Then | null, figure: Figure, t: Dict): WidgetCard {
  const k = t.widget;
  const next = then?.line ?? k.nothingNext;
  const sets = trained && t.common.sets(trained.sets);
  const text = trained
    ? k.then(whenText(trained.date, date, t), trained.name ? `${trained.name}, ${sets}` : sets!)
    : '';
  return {
    ...EMPTY_CARD,
    icon: 'moon',
    big: { label: k.today, title: k.rest, text },
    square: { label: k.today, title: k.restDay, text: '' },
    bar: { title: k.restDay, text: next, small: '', side: null },
    then,
    line: then ? '' : k.nothingNext,
    body: trained && bodyOf(trained.muscles, figure, 'entero', trained.others),
  };
}

function skippedCard(name: string, muscles: Muscle[], then: Then | null, figure: Figure, t: Dict): WidgetCard {
  const k = t.widget;
  const title = k.skipped(name);
  const next = then?.line ?? k.nothingNext;
  return {
    ...EMPTY_CARD,
    icon: 'moon',
    big: { label: k.today, title, text: '' },
    square: { label: k.today, title, text: '' },
    bar: { title, short: k.skippedDay, text: next, small: '', side: null },
    then,
    line: next,
    body: bodyOf(muscles, figure, 'alto'),
  };
}

function faceOf(
  day: WidgetDay,
  after: WidgetDay[],
  outings: SportOutings[],
  figure: Figure,
  t: Dict,
): Omit<WidgetFace, 'date'> {
  const k = t.widget;
  if (day.kind === 'entreno' && day.next) return { now: nowOf(day, day.next, figure, t), card: null };
  const then = thenOf(day, after, t);
  // Del gimnasio ya no falta nada: si toca salir, eso es lo de hoy.
  for (const s of outings) {
    const due = dueOn(s, day.date);
    if (!due) continue;
    const label = day.kind === 'entreno' ? k.outing.gymDone : day.kind === 'descanso' ? k.outing.gymRest : undefined;
    return { now: null, card: dueCard(s, due, t, { label, then, progress: null }) };
  }
  if (day.kind === 'entreno') return { now: null, card: trainedCard(day, outings, then, figure, t) };
  for (const s of outings) {
    const done = doneOn(s, day.date);
    if (done) return { now: null, card: outingDoneCard(s, done, t, { then, progress: null }) };
  }
  if (day.kind === 'saltado') return { now: null, card: skippedCard(day.name, day.muscles, then, figure, t) };
  return { now: null, card: restCard(day.date, day.trained, then, figure, t) };
}

/** Las caras de los próximos días; vacío sin rutina, y entonces pide abrir la app. */
export const todayFaces = (days: WidgetDay[], outings: SportOutings[], figure: Figure, t: Dict): WidgetFace[] =>
  days
    .slice(0, WIDGET_DAYS)
    .map((d, i) => ({ date: d.date, ...faceOf(d, days.slice(i + 1, i + 8), outings, figure, t) }) as WidgetFace);
