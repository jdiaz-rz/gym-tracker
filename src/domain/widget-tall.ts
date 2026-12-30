// El tamaño más grande del widget de Hoy: cuatro filas en Android y el grande de iPhone. Dice lo de los otros tamaños con
// más detalle: los ejercicios, la semana y las salidas. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { WeekOuting } from './outing-plan';
import { type Outing, durationText, speedParts } from './outings';
import type { SportId } from './sports';
import {
  type Corner,
  type Parts,
  type Sport,
  type Then,
  type WidgetButton,
  type WidgetIcon,
  doneAmount,
  dueText,
  figureOf,
  inTwo,
  lastBelow,
  noteOf,
  recordButton,
} from './widget-card';

/** Un día de la semana. Con chulo va en rojo; vacío, falta o pasó sin entrenar. */
export type WeekMark = { letter: string; mark: 'check' | 'moon' | 'skip' | ''; today: boolean };
/** Un ejercicio de hoy. `now`: el que sigue. */
export type TallExercise = { name: string; done: number; sets: number; now: boolean };
type Pair = { when: string; name: string };

/** De arriba abajo. Lo que no aplica va vacío. */
export type WidgetTall = {
  marks: WidgetIcon[];
  label: string;
  title: string;
  /** Más pequeño, al lado del título: «km». */
  unit: string;
  size: number;
  text: string;
  /** Lo que viene, justo debajo del título. */
  under: Pair | null;
  figures: { n: string; unit: string }[];
  corner: Corner | null;
  /** Lo de hoy: un pedazo por ejercicio, y la lista. */
  parts: Parts;
  list: TallExercise[];
  /** «Y 3 más» */
  more: string;
  rows: { icon: SportId; name: string; text: string; done: boolean }[];
  /** Las salidas de la semana. */
  line: string;
  outings: Parts;
  week: WeekMark[];
  pairs: Pair[];
  then: Then | null;
  /** Mientras se descansa: «Llevas hoy», «6 de 26 series». */
  soFar: Pair | null;
  buttons: WidgetButton[];
};

const EMPTY: WidgetTall = {
  marks: [],
  label: '',
  title: '',
  unit: '',
  size: 27,
  text: '',
  under: null,
  figures: [],
  corner: null,
  parts: [],
  list: [],
  more: '',
  rows: [],
  line: '',
  outings: [],
  week: [],
  pairs: [],
  then: null,
  soFar: null,
  buttons: [],
};

/** Lo que no cambia con el estado: qué viene, cómo va la semana y las salidas planeadas. */
export type Around = { next: Pair | null; week: WeekMark[]; outings: Parts };

const doneIn = (parts: Parts) => parts.filter(([done]) => done).length;
const nextPairs = ({ next }: Around, t: Dict): Pair[] => [next ?? { when: t.widget.nothingNext, name: '' }];
const weekOutings = ({ outings }: Around, t: Dict) => ({
  line: outings.length ? t.widget.outing.ofWeek(doneIn(outings), outings.length) : '',
  outings,
});
const turnOuting = ({ outings }: Around, t: Dict) => ({
  line: outings.length ? t.widget.outing.turn(doneIn(outings) + 1, outings.length) : '',
  outings,
});

/** Los que caben, con el que sigue a la vista. */
export function shortList(list: TallExercise[], most: number, t: Dict): Pick<WidgetTall, 'list' | 'more'> {
  if (list.length <= most) return { list, more: '' };
  const at = list.findIndex((e) => e.now);
  const from = Math.min(Math.max(at - 1, 0), list.length - most);
  return { list: list.slice(from, from + most), more: t.widget.more(list.length - most) };
}

/** Falta por entrenar. `text`: cuánto va o cuánto es. */
export const nowTall = (
  day: { name: string; text: string; list: TallExercise[]; parts: Parts; soFar: string },
  then: Then,
  t: Dict,
): WidgetTall => ({
  ...EMPTY,
  label: t.widget.today,
  title: day.name,
  size: 23,
  text: day.text,
  corner: { what: 'busto', size: 40 },
  parts: day.parts,
  list: day.list,
  then,
  soFar: { when: t.widget.soFar, name: day.soFar },
});

export const trainedTall = (name: string, figures: string[], around: Around, t: Dict): WidgetTall => ({
  ...EMPTY,
  marks: ['check'],
  label: t.widget.finished,
  title: inTwo(name),
  figures: figures.map(figureOf),
  corner: { what: 'cuerpo', size: 68 },
  week: around.week,
  pairs: nextPairs(around, t),
});

/** `before`: lo último que se entrenó. */
export const restTall = (before: string, around: Around, t: Dict): WidgetTall => ({
  ...EMPTY,
  marks: ['moon'],
  title: lastBelow(t.widget.restDay),
  text: before,
  corner: before ? { what: 'cuerpo', size: 71 } : null,
  week: around.week,
  pairs: nextPairs(around, t),
});

export const skippedTall = (name: string, buttons: WidgetButton[], around: Around, t: Dict): WidgetTall => ({
  ...EMPTY,
  marks: ['skip'],
  label: t.widget.skipped,
  title: inTwo(name),
  under: nextPairs(around, t)[0],
  corner: { what: 'cuerpo', size: 68 },
  week: around.week,
  buttons,
});

/** Lo del gimnasio de hoy, cuando ya no es lo que falta. */
export type GymToday = { name: string; sets: string } | 'descanso' | 'saltado';

export function dueTall(sport: Sport, due: WeekOuting, gym: GymToday, around: Around, t: Dict): WidgetTall {
  const k = t.widget.outing;
  const what = dueText(sport.id, due.values, t);
  const base = { ...EMPTY, ...turnOuting(around, t), buttons: [recordButton(sport.id, t)] };
  if (typeof gym === 'object')
    return {
      ...base,
      marks: ['check'],
      label: k.gymDone,
      title: lastTwoBelow(k.missing),
      size: 29,
      corner: { what: sport.id, size: 52 },
      rows: [
        { icon: 'gym', name: gym.name, text: gym.sets, done: true },
        { icon: sport.id, name: what, text: t.widget.toDo, done: false },
      ],
    };
  return {
    ...base,
    label: t.plan.due,
    title: inTwo(what),
    size: 40,
    text: k.notes[noteOf(sport.id, due.values.kind)],
    corner: { what: sport.id, size: 64 },
    pairs: [
      { when: t.sports.names.gym, name: gym === 'descanso' ? t.widget.restToday : t.widget.skippedShort },
      ...(around.next ? [around.next] : []),
    ],
  };
}

type Ran = Pick<Outing, 'durationSec'> & { distanceM: number };

/** "4,1 km" con la unidad aparte; el tiempo de una salida sin distancia va solo. */
function amountParts(ran: Ran, t: Dict) {
  const [title, unit = ''] = doneAmount(ran, t).split('\u00a0');
  return { title, unit };
}

export function ranTall(sport: Sport, ran: Ran, hasRoute: boolean, around: Around, t: Dict): WidgetTall {
  const speed = speedParts(ran, sport, t);
  return {
    ...EMPTY,
    ...weekOutings(around, t),
    ...amountParts(ran, t),
    marks: ['check'],
    label: t.widget.outing.done,
    size: 50,
    figures: [
      ...(ran.distanceM ? [{ n: durationText(ran.durationSec), unit: t.widget.outing.live.time }] : []),
      ...(speed ? [{ n: speed.value, unit: speed.short }] : []),
    ],
    corner: hasRoute ? { what: 'recorrido', size: 118 } : { what: sport.id, size: 64 },
    week: around.week,
    pairs: nextPairs(around, t),
  };
}

export const bothTall = (
  gym: { name: string; sets: string },
  sport: Sport,
  ran: Ran,
  around: Around,
  t: Dict,
): WidgetTall => ({
  ...EMPTY,
  ...weekOutings(around, t),
  title: t.widget.allDone,
  size: 28,
  text: t.widget.doneOf(2, 2),
  corner: { what: 'check', size: 36 },
  rows: [
    { icon: 'gym', name: gym.name, text: gym.sets, done: false },
    {
      icon: sport.id,
      name: doneAmount(ran, t),
      text: ran.distanceM ? t.widget.outing.inTime(durationText(ran.durationSec)) : '',
      done: false,
    },
  ],
  week: around.week,
  pairs: nextPairs(around, t),
});

/** "Te falta la salida" con las dos últimas palabras en otro renglón. */
const lastTwoBelow = (text: string) => text.replace(/ (\S+ \S+)$/, '\n$1');
