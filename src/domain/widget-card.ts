// Las tarjetas que comparten los widgets de Hoy y de Tu salida, ya en palabras para cada tamaño. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { Muscle } from './anatomy';
import { capitalize } from './logging';
import { type OutingKind, type PlanValues, type WeekOuting, amountText } from './outing-plan';
import { type Outing, distanceText, durationText, speedParts, totalsOf } from './outings';
import { type OutingSport, type OutingSportId, type SportId } from './sports';
import { relativeDay } from './week';
import type { WidgetTall } from './widget-tall';

/** La figura pequeña de un ejercicio (`Picture` de `src/db/pictures.ts`). */
export type Drawn = { like: string; drawing: string | null };

export type Play = { label: string; url: string };

/** Lo que sigue: el próximo día (`when` encima) o el próximo ejercicio (`text` debajo, y su botón). */
export type Then = {
  when: string;
  name: string;
  text?: string;
  picture?: Drawn;
  /** Los del próximo día, para dibujarlos en iPhone. */
  muscles?: Muscle[];
  play?: Play;
};

/** El cuerpo encendido, de frente y de espaldas. `dim`: lo del resto de la semana, más apagado. */
export type WidgetBody = {
  lit: Muscle[];
  dim: Muscle[];
  /** Cuando solo cabe la mitad: desde qué altura del dibujo. */
  top: number;
};

export type WidgetIcon = 'check' | 'moon' | 'skip' | SportId;

/** Lo que va arriba a la derecha, con el ancho en dp (en el cuerpo, el de cada lado). */
export type Corner = { what: WidgetIcon | 'busto' | 'cuerpo' | 'recorrido'; size: number };

export type WidgetButton = Play & { kind: 'grabar' | 'borde' };

/** Cuánto va de cada pedazo de una barra. */
export type Parts = [done: number, total: number][];

/** Lo que dice un tamaño de dos filas, de arriba abajo. Lo que no aplica va vacío. */
export type WidgetPanel = {
  /** Al lado de `label`; sin él, van grandes. */
  marks: WidgetIcon[];
  label: string;
  title: string;
  /** El tamaño del título, en sp: baja solo si no cabe. */
  size: number;
  /** Lo que lo separa de lo de arriba, en dp. */
  gap: number;
  /** Debajo del título: en negrita y en gris. */
  strong: string;
  text: string;
  figures: { n: string; unit: string }[];
  rows: { icon: SportId; name: string; text: string }[];
  corner: Corner | null;
  /** Encima de la barra: en gris y, seguido, en negrita. */
  line: [plain: string, bold: string];
  parts: Parts;
  /** Debajo de la barra. */
  under: string;
  then: Then | null;
  divider: boolean;
  buttons: WidgetButton[];
};

/** Lo que dice un tamaño de una fila. */
export type WidgetLine = {
  icon: WidgetIcon | '';
  picture?: Drawn;
  title: string;
  text: string;
  /** A la derecha: lo que viene, o cómo va la semana. */
  side: { when: string; name: string } | null;
  parts: Parts;
  play: Play | null;
  button: WidgetButton | null;
};

/** Qué cuenta una tarjeta: en iPhone cada una se acomoda distinto. */
export type CardKind =
  'entrenar' | 'entrenado' | 'descanso' | 'saltado' | 'salir' | 'falta' | 'salio' | 'todo' | 'proxima' | 'sinPlan';

/** Lo que muestra un widget, ya en palabras para cada tamaño (ver `Card` en `modules/today-widget`). */
export type WidgetCard = {
  kind: CardKind;
  /** El deporte, si queda algo por hacer hoy además del gimnasio: va en rojo en los dos temas. */
  red: OutingSportId | null;
  /** Cuatro celdas de ancho, tres y dos. */
  wide: WidgetPanel;
  medium: WidgetPanel;
  square: WidgetPanel;
  /** Una fila, ancha y de dos celdas. */
  bar: WidgetLine;
  small: WidgetLine;
  /** Cuatro filas; solo en el widget de Hoy. */
  tall: WidgetTall | null;
  body: WidgetBody | null;
  /** Se ve apagado: ese día no se hizo. */
  faded: boolean;
  /** El dibujo del recorrido, de 0 a 1000. */
  route: number[][] | null;
  url: string;
};

const EMPTY_PANEL: WidgetPanel = {
  marks: [],
  label: '',
  title: '',
  size: 24,
  gap: 2,
  strong: '',
  text: '',
  figures: [],
  rows: [],
  corner: null,
  line: ['', ''],
  parts: [],
  under: '',
  then: null,
  divider: false,
  buttons: [],
};
const EMPTY_LINE: WidgetLine = { icon: '', title: '', text: '', side: null, parts: [], play: null, button: null };

type Sizes = {
  wide: Partial<WidgetPanel>;
  medium: Partial<WidgetPanel>;
  square: Partial<WidgetPanel>;
  bar: Partial<WidgetLine>;
  small: Partial<WidgetLine>;
};

/** Una tarjeta con lo que dice cada tamaño; lo que falte queda vacío. */
export const cardOf = (
  sizes: Sizes,
  more: Pick<WidgetCard, 'kind'> & Partial<Omit<WidgetCard, keyof Sizes>>,
): WidgetCard => ({
  red: null,
  tall: null,
  body: null,
  faded: false,
  route: null,
  url: 'gym://hoy',
  ...more,
  wide: { ...EMPTY_PANEL, ...sizes.wide },
  medium: { ...EMPTY_PANEL, ...sizes.medium },
  square: { ...EMPTY_PANEL, ...sizes.square },
  bar: { ...EMPTY_LINE, ...sizes.bar },
  small: { ...EMPTY_LINE, ...sizes.small },
});

/** Un nombre doble en dos renglones: "Pecho/Espalda" o "Suave, 4 km". */
export const inTwo = (name: string) => name.replace(/\s*\/\s*/g, '/\n').replace(', ', ',\n');

/** "Día de descanso" con la última palabra en otro renglón. */
export const lastBelow = (text: string) => text.replace(/ (\S+)$/, '\n$1');

/** "26 series" en número y palabra. */
export const figureOf = (text: string) => {
  const [n, ...unit] = text.split(' ');
  return { n, unit: unit.join(' ') };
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

export const recordButton = (sport: OutingSportId, t: Dict): WidgetButton => ({
  kind: 'grabar',
  label: t.widget.outing.record,
  url: recordUrl(sport),
});

/** Cómo va la semana en salidas: una cumplida por pedazo. */
export const partsOf = (done: boolean[]): Parts => done.map((d) => [d ? 1 : 0, 1]);
const doneIn = (parts: Parts) => parts.filter(([done]) => done).length;

/** Cómo hacerla: en los otros deportes, lo normal no es un tipo. */
export const noteOf = (sport: OutingSportId, kind: OutingKind) =>
  kind === 'suave' && sport !== 'running' ? sport : kind;

/** Toca salir hoy: roja y con el botón de grabar. `gym`: cómo va el gimnasio, en el widget de Hoy. */
export function dueCard(
  { sport }: SportOutings,
  due: WeekOuting,
  t: Dict,
  { gym, then = null, parts = [] }: { gym?: 'hecho' | 'descanso'; then?: Then | null; parts?: Parts },
): WidgetCard {
  const k = t.widget.outing;
  const what = dueText(sport.id, due.values, t);
  const button = recordButton(sport.id, t);
  const more = { kind: gym === 'hecho' ? ('falta' as const) : ('salir' as const), red: sport.id, url: button.url };
  const icon = sport.id;
  const line: [string, string] = [parts.length ? k.turn(doneIn(parts) + 1, parts.length) : '', ''];
  if (gym === 'hecho') {
    const base = { marks: ['check' as const], label: k.gymDone, title: k.missing, text: what, buttons: [button] };
    return cardOf(
      {
        wide: { ...base, corner: { what: icon, size: 38 }, then },
        medium: { ...base, corner: { what: icon, size: 38 }, size: 22 },
        square: { label: k.missingShort, title: inTwo(what), corner: { what: icon, size: 34 }, buttons: [button] },
        bar: { icon, title: k.missing, text: what, button },
        small: { icon, title: k.missingShort, text: what },
      },
      more,
    );
  }
  const own = noteOf(sport.id, due.values.kind);
  const base = { label: t.plan.due, title: what, corner: { what: icon, size: 44 }, buttons: [button] };
  return cardOf(
    {
      wide: { ...base, size: 28, text: gym ? k.gymRest : k.notes[own], line, parts, then },
      medium: { ...base, text: gym ? k.gymRestShort : k.shortNotes[own] },
      square: { ...base, title: inTwo(what), corner: { what: icon, size: 34 } },
      bar: { icon, title: what, text: t.plan.due, button },
      small: { icon, title: what, text: t.plan.due },
    },
    more,
  );
}

/** Lo de la semana debajo de una salida hecha: cómo va el plan y qué sigue o, sin plan, cuánto se lleva. */
export type WeekSoFar = { parts: Parts; line: [string, string]; total: { long: string; short: string } };

/** Ya salió hoy: cuánto, en cuánto y por dónde. En el widget de Hoy, `then` dice lo que viene. */
export function outingDoneCard(
  { sport, route }: SportOutings,
  done: { distanceM: number; durationSec: number },
  t: Dict,
  { then, week }: { then?: Then | null; week?: WeekSoFar },
): WidgetCard {
  const k = t.widget.outing;
  const title = doneAmount(done, t);
  const time = durationText(done.durationSec);
  const speed = speedParts(done, sport, t);
  const short = done.distanceM ? k.inTime(time) : '';
  const text = speed ? k.timeAt(time, `${speed.value} ${speed.short}`) : short;
  const parts = week?.parts ?? [];
  const base = { marks: ['check' as const], label: k.done, title };
  const corner = (size: number) => (route ? ({ what: 'recorrido', size } as const) : { what: sport.id, size: 44 });
  const below = (total: string) => (week && !parts.length ? { when: k.thisWeek, name: total } : (then ?? null));
  const plan = parts.length ? { parts, line: week!.line } : {};
  return cardOf(
    {
      wide: { ...base, size: 38, gap: 5, text, corner: corner(128), ...plan, then: below(week?.total.long ?? '') },
      medium: {
        ...base,
        size: 36,
        gap: 8,
        text: short,
        corner: corner(66),
        ...plan,
        then: below(week?.total.long ?? ''),
      },
      square: {
        marks: ['check'],
        title,
        size: 28,
        gap: 20,
        text: short,
        corner: corner(route ? 50 : 34),
        parts,
        under: parts.length ? k.count(doneIn(parts), parts.length) : '',
        then: below(week?.total.short ?? ''),
        divider: !week && !!then,
      },
      bar: {
        icon: 'check',
        title,
        text,
        side: week
          ? { when: k.week, name: parts.length ? t.plan.part(`${doneIn(parts)}`, `${parts.length}`) : week.total.short }
          : (then ?? null),
      },
      small: { icon: 'check', title, text: short },
    },
    { kind: 'salio', route, url: sportUrl(sport.id) },
  );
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
