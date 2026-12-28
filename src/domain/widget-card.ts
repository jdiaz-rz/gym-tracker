// Las tarjetas que comparten los widgets de Hoy y de Tu salida, ya en palabras para cada tamaño. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { Muscle } from './anatomy';
import { capitalize } from './logging';
import { type PlanValues, type WeekOuting, amountText } from './outing-plan';
import { type Outing, distanceText, durationText, speedText, totalsOf } from './outings';
import { type OutingSport, type OutingSportId, type SportId } from './sports';
import { relativeDay } from './week';

/** La figura pequeña de un ejercicio (`Picture` de `src/db/pictures.ts`). */
export type Drawn = { like: string; drawing: string | null };

type Words = { label: string; title: string; text: string };

/** Lo que viene después. `line`: lo mismo en un renglón. */
export type Then = { when: string; name: string; line: string; picture?: Drawn };

/** El cuerpo encendido. `dim`: lo del resto de la semana, más apagado. */
export type WidgetBody = {
  lit: Muscle[];
  dim: Muscle[];
  /** Cuando solo cabe una parte: de qué lado y desde qué altura del dibujo. */
  back: boolean;
  top: number;
  /** Los dos lados enteros, o una mitad del alto de la tarjeta. */
  view: 'entero' | 'alto';
};

/** Una tarjeta (ver `Card` en `modules/today-widget`). Lo que no aplica va vacío. */
export type WidgetCard = {
  /** Lo que toca grabar: roja en los dos temas. */
  red: boolean;
  icon: 'check' | 'moon' | SportId;
  /** El deporte, cuando el icono dice otra cosa. */
  sport: OutingSportId | null;
  big: Words;
  /** Sigue a `big.text`, en negrita. */
  strong: string;
  square: Words;
  /** `short` y `small`: el título y el texto que caben en dos celdas de ancho. */
  bar: { title: string; short?: string; text: string; small: string; side: { when: string; name: string } | null };
  then: Then | null;
  /** Las salidas de la semana, una por pedazo de la barra. */
  progress: { text: string; short: string; parts: boolean[] } | null;
  /** Un renglón suelto abajo, si no hay `then` ni `progress`. */
  line: string;
  rows: { icon: SportId; name: string; text: string }[];
  body: WidgetBody | null;
  /** El dibujo del recorrido, de 0 a 1000. */
  route: number[][] | null;
  play: { label: string; url: string } | null;
  url: string;
};

const NO_WORDS: Words = { label: '', title: '', text: '' };
export const EMPTY_CARD: WidgetCard = {
  red: false,
  icon: 'check',
  sport: null,
  big: NO_WORDS,
  strong: '',
  square: NO_WORDS,
  bar: { title: '', text: '', small: '', side: null },
  then: null,
  progress: null,
  line: '',
  rows: [],
  body: null,
  route: null,
  play: null,
  url: 'gym://hoy',
};

export type Sport = OutingSport & { id: OutingSportId };

/** Lo de un deporte por salidas, para los widgets. */
export type SportOutings = {
  sport: Sport;
  /** Las planeadas de esta semana y las dos siguientes; vacío, sin plan. */
  planned: WeekOuting[];
  /** Las hechas esta semana. */
  done: Outing[];
  last: Outing | null;
  /** El dibujo de la de hoy (`outlineOf`). */
  route: number[][] | null;
};

/** "4 km" sin que se parta entre dos renglones. */
const whole = (text: string) => text.replace(/ /g, '\u00a0');

/** "Suave, 5 km"; en los otros deportes, lo normal es decir cuál: "Caminata, 3 km". */
export function dueText(sport: OutingSportId, v: PlanValues, t: Dict): string {
  const name = v.kind === 'suave' && sport !== 'running' ? t.sports.names[sport] : t.plan.kinds[v.kind];
  return t.plan.what(name, whole(amountText(v, t)));
}

export const recordUrl = (sport: OutingSportId) => `gym://grabar?deporte=${sport}`;
export const sportUrl = (sport: OutingSportId) => `gym://hoy?deporte=${sport}`;

/** Lo que toca y aún no se hace ese día. */
export const dueOn = ({ planned }: SportOutings, date: string): WeekOuting | null =>
  planned.find((w) => w.date === date && w.status === 'pendiente') ?? null;

/** Lo que se salió ese día. */
export function doneOn({ done }: SportOutings, date: string) {
  const that = totalsOf(done.filter((o) => o.date === date));
  return that.count ? that : null;
}

/** "4,1 km" o, si no se midió, el tiempo. */
export const doneAmount = (o: { distanceM: number; durationSec: number }, t: Dict) =>
  whole(o.distanceM ? distanceText(o.distanceM, t) : durationText(o.durationSec));

/** Toca salir hoy: roja y con el botón de grabar. */
export function dueCard(
  { sport }: SportOutings,
  due: WeekOuting,
  t: Dict,
  more: Pick<WidgetCard, 'then' | 'progress'> & { label?: string },
): WidgetCard {
  const k = t.widget.outing;
  const { kind } = due.values;
  const title = dueText(sport.id, due.values, t);
  const url = recordUrl(sport.id);
  const note = kind === 'suave' && sport.id !== 'running' ? k.easyNotes[sport.id] : k.notes[kind];
  return {
    ...EMPTY_CARD,
    red: true,
    icon: sport.id,
    big: { label: more.label ?? t.plan.due, title, text: more.then ? '' : note },
    square: { label: t.plan.due, title, text: '' },
    bar: { title, text: t.plan.due, small: t.plan.due, side: null },
    then: more.then,
    progress: more.progress,
    play: { label: k.record, url },
    url,
  };
}

/** Ya salió hoy: cuánto, en cuánto y por dónde. */
export function outingDoneCard(
  { sport, route }: SportOutings,
  done: { distanceM: number; durationSec: number },
  t: Dict,
  more: Pick<WidgetCard, 'then' | 'progress'>,
): WidgetCard {
  const k = t.widget;
  const title = doneAmount(done, t);
  const time = durationText(done.durationSec);
  const speed = speedText(done, sport, t);
  const text = speed ? k.outing.timeAt(time, speed) : done.distanceM ? k.outing.inTime(time) : '';
  const short = done.distanceM ? k.outing.inTime(time) : '';
  const parts = more.progress?.parts;
  const side = parts && {
    when: k.outing.week,
    name: t.plan.part(`${parts.filter(Boolean).length}`, `${parts.length}`),
  };
  return {
    ...EMPTY_CARD,
    sport: sport.id,
    big: { label: k.finished, title, text },
    square: { label: t.common.done, title, text: short },
    bar: { title, text, small: short, side: side ?? more.then },
    ...more,
    route,
    url: sportUrl(sport.id),
  };
}

/** Los puntos que alcanzan para un dibujo tan pequeño. */
const MAX_POINTS = 120;

/**
 * La forma de un recorrido en un cuadro de 0 a 1000, sin deformarlo: una lista de x e y por tramo. No dice dónde fue.
 */
export function outlineOf(path: { lat: number; lon: number }[][]): number[][] | null {
  const all = path.flat();
  if (all.length < 2) return null;
  const squeeze = Math.cos((all[0].lat * Math.PI) / 180);
  const spots = path.map((span) => span.map((p) => [p.lon * squeeze, -p.lat]));
  const range = (i: number) => {
    const values = spots.flatMap((span) => span.map((p) => p[i]));
    const min = values.reduce((a, b) => Math.min(a, b));
    return { min, size: values.reduce((a, b) => Math.max(a, b)) - min };
  };
  const [x, y] = [range(0), range(1)];
  const size = Math.max(x.size, y.size);
  if (!size) return null;
  const every = Math.max(1, Math.ceil(all.length / MAX_POINTS));
  const spans = spots.map((span) =>
    span
      .filter((_, i) => i % every === 0 || i === span.length - 1)
      .flatMap((p) => [Math.round(((p[0] - x.min) / size) * 1000), Math.round(((p[1] - y.min) / size) * 1000)]),
  );
  return spans.filter((s) => s.length > 2);
}

/** "Mañana" / "El jueves" */
export const whenText = (date: string, today: string, t: Dict) => capitalize(relativeDay(date, today, t));
