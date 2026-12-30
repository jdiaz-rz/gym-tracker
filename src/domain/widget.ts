// Lo que muestra el widget de Hoy en la pantalla de inicio, ya en palabras. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { Muscle } from './anatomy';
import { type Figure, isLegDay } from './figures-2d';
import { capitalize } from './logging';
import { durationText } from './outings';
import type { SportId } from './sports';
import {
  type Drawn,
  type SportOutings,
  type Then,
  type WidgetBody,
  type WidgetCard,
  cardOf,
  doneAmount,
  doneOn,
  dueCard,
  dueOn,
  figureOf,
  inTwo,
  lastBelow,
  outingDoneCard,
  partsOf,
  whenText,
} from './widget-card';
import { progressOf } from './widget-outing';
import {
  type Around,
  type GymToday,
  bothTall,
  dueTall,
  nowTall,
  ranTall,
  restTall,
  skippedTall,
  trainedTall,
} from './widget-tall';
import { type GymWeek, weekRow } from './widget-week';

export type WidgetNext = {
  /** El ejercicio programado, para abrir su hoja. */
  id: string;
  /** Cuál es de los de ese día. */
  at: number;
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
      /** Los ejercicios, en orden. */
      names: string[];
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

/** Cuántos días deja listos: el widget sigue cambiando solo aunque no se abra la app. */
export const WIDGET_DAYS = 7;
/** Los que se miran: el último también dice qué sigue. */
export const WIDGET_LOOK = WIDGET_DAYS + 7;

/** Desde dónde se ve medio cuerpo: desde la cabeza o, en un día de piernas, desde la cadera. */
const TOP = 8;
const LEGS_TOP = 176;

export function bodyOf(lit: Muscle[], figure: Figure, dim: Muscle[] = []): WidgetBody | null {
  if (!lit.length) return null;
  const legs = isLegDay(new Set(lit));
  return { lit, dim: dim.filter((m) => !lit.includes(m)), top: legs ? LEGS_TOP - figure.legsUp : TOP };
}

/** El próximo entreno, visto desde ese día. */
function thenOf(day: WidgetDay, after: WidgetDay[], t: Dict): Then | null {
  const later = after.find((d) => d.kind === 'entreno');
  if (later?.kind !== 'entreno') return null;
  const { name, muscles, next } = later;
  return { when: whenText(later.date, day.date, t), name, picture: next?.picture, muscles };
}

/** Lo que viene, donde no va la figura. */
const plain = (then: Then | null) => then && { when: then.when, name: then.name };

/** Lo que falta por entrenar hoy, con la serie que sigue. */
function nowCard(day: WidgetDay & { kind: 'entreno' }, next: WidgetNext, figure: Figure, t: Dict): WidgetCard {
  const k = t.widget;
  const [done, total] = [0, 1].map((i) => day.parts.reduce((n, p) => n + p[i], 0));
  const { parts } = day;
  const { name, picture } = next;
  const play = { label: k.open(name), url: `gym://sesion/${encodeURIComponent(next.id)}` };
  const set = capitalize(t.session.rest.nextSet(next.set, next.of));
  const text = done ? set : k.first(next.plan);
  const then = { when: '', name, text, play };
  const base = {
    label: k.today,
    title: day.name,
    text: done ? k.count(done, total) : `${t.common.exercises(parts.length)}, ${t.common.sets(total)}`,
    parts,
  };
  const list = day.names.map((n, i) => ({ name: n, done: parts[i][0], sets: parts[i][1], now: i === next.at }));
  const tall = nowTall({ ...base, name: day.name, list, soFar: k.count(done, total) }, { ...then, picture }, t);
  return cardOf(
    {
      wide: { ...base, corner: { what: 'busto', size: 56 }, then: { ...then, picture } },
      medium: { ...base, then },
      square: {
        label: k.today,
        title: inTwo(day.name),
        size: 20,
        gap: 24,
        corner: { what: 'busto', size: 34 },
        parts,
        then: { ...then, text: '' },
      },
      bar: { picture, title: name, text, parts, play },
      small: { title: name, text: done ? set : next.plan, play },
    },
    { kind: 'entrenar', tall, body: bodyOf(day.muscles, figure) },
  );
}

/** Ya se entrenó y nada más tocaba: cómo le fue y qué viene. */
function trainedCard(
  day: WidgetDay & { kind: 'entreno' },
  next: Then | null,
  around: Around,
  figure: Figure,
  t: Dict,
): WidgetCard {
  const k = t.widget;
  const sets = setsDone(day, t);
  const { minutes = 0, records = 0 } = day.end ?? {};
  const time = minutes ? k.inMinutes(minutes) : '';
  // Los récords solo salen si hubo alguno.
  const figures = [sets, minutes ? k.minutes(minutes) : '', records ? k.records(records) : ''].filter(Boolean);
  const then = plain(next);
  const base = { marks: ['check' as const], label: k.finished };
  const line: [string, string] = [then ? '' : k.nothingNext, ''];
  return cardOf(
    {
      wide: {
        ...base,
        title: day.name,
        size: 23,
        gap: 5,
        figures: figures.map(figureOf),
        corner: { what: 'cuerpo', size: 56 },
        then,
        line,
      },
      medium: {
        ...base,
        // Al lado de los cuerpos no cabe «Listo por hoy».
        label: k.finishedShort,
        title: inTwo(day.name),
        size: 22,
        gap: 8,
        text: [sets, time].filter(Boolean).join('\n'),
        corner: { what: 'cuerpo', size: 44 },
        then,
        line,
      },
      square: {
        marks: ['check'],
        title: inTwo(day.name),
        size: 20,
        gap: 17,
        text: sets,
        corner: { what: 'busto', size: 34 },
        then,
        divider: !!then,
      },
      bar: { icon: 'check', title: day.name, text: [sets, time].filter(Boolean).join(' '), side: then },
      small: { icon: 'check', title: k.finishedShort, text: sets },
    },
    { kind: 'entrenado', tall: trainedTall(day.name, figures, around, t), body: bodyOf(day.muscles, figure) },
  );
}

const setsDone = (day: WidgetDay & { kind: 'entreno' }, t: Dict) =>
  t.common.sets(day.parts.reduce((n, [done]) => n + done, 0));

/** El gimnasio y una salida el mismo día, los dos hechos. */
function bothCard(
  day: WidgetDay & { kind: 'entreno' },
  out: SportOutings,
  done: { distanceM: number; durationSec: number },
  next: Then | null,
  around: Around,
  t: Dict,
): WidgetCard {
  const k = t.widget;
  const sport = out.sport.id;
  const amount = doneAmount(done, t);
  const then = plain(next);
  const rows = [
    { icon: 'gym' as const, name: day.name, text: setsDone(day, t) },
    { icon: sport, name: amount, text: done.distanceM ? k.outing.inTime(durationText(done.durationSec)) : '' },
  ];
  const line: [string, string] = then ? [`${then.when}: `, then.name] : [k.nothingNext, ''];
  const title = k.allDone;
  const tall = bothTall({ name: day.name, sets: setsDone(day, t) }, out.sport, done, around, t);
  return cardOf(
    {
      wide: { title, size: 26, corner: { what: 'check', size: 34 }, rows, divider: true, line },
      medium: { title, corner: { what: 'check', size: 30 }, rows, line },
      square: {
        marks: ['gym', sport],
        title,
        size: 22,
        gap: 13,
        text: k.doneOf(2, 2),
        corner: { what: 'check', size: 26 },
        then,
        divider: !!then,
      },
      bar: { icon: 'check', title, text: k.gymAnd(amount), side: then },
      small: { icon: 'check', title, text: k.doneOf(2, 2) },
    },
    { kind: 'todo', tall },
  );
}

function restCard(
  date: string,
  trained: Trained | null,
  next: Then | null,
  around: Around,
  figure: Figure,
  t: Dict,
): WidgetCard {
  const k = t.widget;
  const before = trained && whenText(trained.date, date, t);
  const text = trained ? k.then(before!, trained.name ?? t.common.sets(trained.sets)) : '';
  const body = trained && bodyOf(trained.muscles, figure, trained.others);
  const then = plain(next);
  const line: [string, string] = [then ? '' : k.nothingNext, ''];
  const long = trained?.name ? `${text}, ${t.common.sets(trained.sets)}` : text;
  const base = { label: k.today, title: k.rest, size: 30, text, then: next, line };
  return cardOf(
    {
      wide: {
        ...base,
        gap: 4,
        ...(body
          ? { marks: ['moon' as const], corner: { what: 'cuerpo' as const, size: 56 } }
          : { corner: { what: 'moon' as const, size: 46 } }),
      },
      medium: { ...base, corner: { what: 'moon', size: 46 } },
      square: { marks: ['moon'], title: lastBelow(k.restDay), size: 20, gap: 11, then, divider: !!then },
      bar: { icon: 'moon', title: k.rest, text: k.notToday, side: then },
      small: { icon: 'moon', title: k.restDay },
    },
    { kind: 'descanso', tall: restTall(long, around, t), body },
  );
}

/** Se saltó: qué viene y, si fue sin querer, cómo deshacerlo (`src/app/hoy.tsx`). */
function skippedCard(
  name: string,
  muscles: Muscle[],
  next: Then | null,
  around: Around,
  figure: Figure,
  t: Dict,
): WidgetCard {
  const k = t.widget;
  const then = plain(next);
  const undo = { kind: 'borde' as const, label: k.undo, url: 'gym://hoy?hacer=deshacer' };
  const move = { kind: 'borde' as const, label: k.moveWeek, url: 'gym://hoy?hacer=mover' };
  const base = {
    marks: ['skip' as const],
    label: k.skipped,
    title: name,
    size: 23,
    gap: 5,
    text: then ? k.then(then.when, then.name) : k.nothingNext,
  };
  return cardOf(
    {
      wide: { ...base, corner: { what: 'busto', size: 56 }, buttons: [undo, move] },
      medium: { ...base, buttons: [undo] },
      square: { marks: ['skip'], label: k.skippedShort, title: inTwo(name), size: 20, gap: 14, then, divider: !!then },
      bar: { icon: 'skip', title: name, text: k.skipped, side: then },
      small: { icon: 'skip', title: k.skippedShort, text: k.forToday },
    },
    {
      kind: 'saltado',
      tall: skippedTall(name, [undo, move], around, t),
      body: bodyOf(muscles, figure),
      faded: true,
    },
  );
}

/** Lo que se hizo cada día de la semana y lo que toca en el gimnasio. */
export type WeekSeen = { byDate: Record<string, SportId[]>; gym: GymWeek | null };

function cardOn(
  day: WidgetDay,
  after: WidgetDay[],
  outings: SportOutings[],
  seen: WeekSeen,
  figure: Figure,
  t: Dict,
): WidgetCard {
  if (day.kind === 'entreno' && day.next) return nowCard(day, day.next, figure, t);
  const then = thenOf(day, after, t);
  const around = (s?: SportOutings): Around => ({
    next: plain(then),
    week: weekRow(day.date, seen, outings, day.kind === 'saltado', t),
    outings: s ? partsOf(progressOf(s, day.date)) : [],
  });
  // Del gimnasio ya no falta nada: si toca salir, eso es lo de hoy.
  for (const s of outings) {
    const due = dueOn(s, day.date);
    if (!due) continue;
    const gym = day.kind === 'entreno' ? 'hecho' : day.kind === 'descanso' ? 'descanso' : undefined;
    const now: GymToday = day.kind === 'entreno' ? { name: day.name, sets: setsDone(day, t) } : day.kind;
    return { ...dueCard(s, due, t, { gym, then: plain(then) }), tall: dueTall(s.sport, due, now, around(s), t) };
  }
  for (const s of outings) {
    const done = doneOn(s, day.date);
    if (!done) continue;
    if (day.kind === 'entreno') return bothCard(day, s, done, then, around(s), t);
    return {
      ...outingDoneCard(s, done, t, { then: plain(then) }),
      tall: ranTall(s.sport, done, !!s.route, around(s), t),
    };
  }
  if (day.kind === 'entreno') return trainedCard(day, then, around(), figure, t);
  if (day.kind === 'saltado') return skippedCard(day.name, day.muscles, then, around(), figure, t);
  return restCard(day.date, day.trained, then, around(), figure, t);
}

/** Lo que muestra cada uno de los próximos días; vacío sin rutina, y entonces invita a armarla. */
export const todayCards = (
  days: WidgetDay[],
  outings: SportOutings[],
  seen: WeekSeen,
  figure: Figure,
  t: Dict,
): WidgetCard[] =>
  days.slice(0, WIDGET_DAYS).map((d, i) => cardOn(d, days.slice(i + 1, i + 8), outings, seen, figure, t));
