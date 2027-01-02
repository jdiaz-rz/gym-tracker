// La imagen de un entreno o de un mes para compartir: qué dice, cómo se acomoda y lo que se puede elegir. Funciones puras.
import type { Dict } from '@/i18n/es';

import { type Muscle, zoneOf } from './anatomy';
import type { FlatSide } from './body-2d';
import { type GymImageData, type GymItem, type Picked, sharedUnit } from './gym-image-pick';
import { type Focus, TEXTURES, TONES, type Texture, type Tone } from './image-scenes';
import { type BodyTint, isTint } from './level-rewards';
import { capitalize, longDate, setText, loadText } from './logging';
import { IMAGE_SIZES, type ImageShape, imageText, isColor } from './outing-image';
import { formatClock } from './rest';
import { fromKg } from './units';

export type GymStat = 'sets' | 'time' | 'kg' | 'records' | 'list' | 'sum' | 'tops' | 'total' | 'rank';
/** Con «Kilos movidos» y con «Peso máximo» se pueden mostrar datos distintos. */
const MOVED_STATS: GymStat[] = ['sets', 'time', 'kg', 'records', 'rank', 'list'];
const MAX_STATS: GymStat[] = ['sets', 'time', 'tops', 'sum', 'total', 'rank'];
export type GymWeight = 'movidos' | 'maximo';
/** Una textura (`image-scenes.ts`) o nada, para ponerla sobre una foto. */
export type GymBack = Texture | 'transparente';
/** La letra que se lee bien en cada fondo, si no se escoge otra. */
const textOn = ({ back, tone }: Pick<GymLook, 'back' | 'tone'>): string =>
  back !== 'transparente' && tone === 'blanco' ? '#0A0A0A' : '#FFFFFF';
/** Los músculos van en el rojo de la app o en un degradado ganado. */
export const bodyColorOn = ({ back, tone }: Pick<GymLook, 'back' | 'tone'>): string =>
  back !== 'transparente' && tone === 'blanco' ? '#A31E1E' : '#E03131';

export type GymLook = {
  back: GymBack;
  tone: Tone;
  /** Se ve el cuerpo. */
  body: boolean;
  /** Se ven la fecha y el nombre del día, en la de un entreno. La de un mes o un año siempre dice cuál es. */
  date: boolean;
  name: boolean;
  /** Con «Kilos movidos»: cada ejercicio lleva su peso. Sin él, la lista dice cuántas series. */
  loads: boolean;
  shape: ImageShape;
  weight: GymWeight;
  textColor: string;
  /** El degradado de los músculos; null: el color de siempre. */
  tint: BodyTint | null;
  /** El tono de lo que no se trabajó; null: el que mejor se ve en ese fondo. */
  figure: Tone | null;
  /** Se ve el nivel de la persona. */
  level: boolean;
  stats: Record<GymStat, boolean>;
};

const FIRST: GymLook = {
  back: 'angulos',
  tone: 'negro',
  body: true,
  date: true,
  name: true,
  loads: true,
  shape: 'historia',
  weight: 'movidos',
  textColor: '#FFFFFF',
  tint: null,
  figure: null,
  level: false,
  stats: {
    sets: true,
    time: true,
    kg: true,
    records: true,
    list: false,
    sum: true,
    tops: true,
    total: true,
    rank: true,
  },
};

/** Cambia el fondo o su tono. La letra que era la de ese fondo pasa a la del nuevo; la que se escogió se queda. */
export function withBack(look: GymLook, change: Partial<Pick<GymLook, 'back' | 'tone'>>): GymLook {
  const next = { ...look, ...change };
  return { ...next, textColor: look.textColor === textOn(look) ? textOn(next) : look.textColor };
}

/** El fondo guardado. Antes era un color liso: el claro pasa a la textura en blanco y los demás a la negra. */
function readBack(back: unknown, tone: unknown): Pick<GymLook, 'back' | 'tone'> {
  const known = back === 'transparente' ? back : TEXTURES.find((x) => x === back);
  return {
    back: known ?? FIRST.back,
    tone: TONES.find((x) => x === tone) ?? (back === 'claro' ? 'blanco' : FIRST.tone),
  };
}

/** Lo que la persona eligió la última vez. Lo que falte o no se entienda queda como viene de fábrica. */
export function readGymLook(text: string | null): GymLook {
  let saved: Partial<GymLook> = {};
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    if (value && typeof value === 'object') saved = value;
  } catch {
    // Dañado: se empieza de nuevo.
  }
  const stat = (id: GymStat) => {
    const on: unknown = saved.stats?.[id];
    return typeof on === 'boolean' ? on : FIRST.stats[id];
  };
  const ground = readBack(saved.back, saved.tone);
  return {
    ...ground,
    body: saved.body !== false,
    date: saved.date !== false,
    name: saved.name !== false,
    loads: saved.loads !== false,
    shape: saved.shape === 'cuadrada' ? 'cuadrada' : 'historia',
    weight: saved.weight === 'maximo' ? 'maximo' : 'movidos',
    textColor: isColor(saved.textColor) ? saved.textColor : textOn(ground),
    tint: isTint(saved.tint) ? saved.tint : null,
    figure: TONES.find((x) => x === saved.figure) ?? null,
    level: saved.level === true,
    stats: Object.fromEntries((Object.keys(FIRST.stats) as GymStat[]).map((id) => [id, stat(id)])) as Record<
      GymStat,
      boolean
    >,
  };
}

/** Lo que se puede mostrar u ocultar: solo lo que hay. La mejor serie de cada ejercicio no cabe en la cuadrada. */
export function statsOf(data: GymImageData, picked: Picked, look: GymLook): GymStat[] {
  // Con solo los tres del powerlifting, la suma y el total serían la misma cifra.
  const same = picked.total !== null && look.stats.total && picked.sum?.count === 3;
  const has: Record<GymStat, boolean> = {
    sets: picked.sets > 0,
    time: data.minutes > 0,
    kg: picked.kg > 0,
    records: picked.records.length > 0,
    list: picked.items.length > 0 && look.shape === 'historia',
    sum: picked.sum !== null && !same,
    tops: picked.tops.length > 0,
    total: picked.total !== null,
    rank: picked.rank !== null,
  };
  return (look.weight === 'maximo' ? MAX_STATS : MOVED_STATS).filter((id) => has[id]);
}

export type ImageLine = { name: string; value: string; strong?: boolean };
export type GymImageText = {
  /** La fecha, el mes con su año o el año. */
  kicker: string | null;
  title: string | null;
  /** «14» y «días entrenados», en grande. */
  big: { amount: string; unit: string } | null;
  note: string | null;
  linesTitle: string | null;
  lines: ImageLine[];
  stats: { label: string; value: string }[];
};

const MAX_RECORDS = 3;
/** Renglones de ejercicios que caben, con el «y 4 más». El total ocupa uno. */
const MAX_LIST: Record<ImageShape, number> = { historia: 10, cuadrada: 4 };

export function gymImageText(data: GymImageData, picked: Picked, look: GymLook, t: Dict): GymImageText {
  const k = t.gymImage;
  const on = new Set(statsOf(data, picked, look).filter((id) => look.stats[id]));
  const lineOf = ({ item, set }: { item: GymItem; set: { weightKg: number; reps: number } }): ImageLine => ({
    name: item.name,
    value: setText(
      loadText(set.weightKg, item.unit, t),
      item.unit,
      item.timed ? formatClock(set.reps) : String(set.reps),
      t,
      item.timed,
    ),
  });
  const cut = (all: ImageLine[]): ImageLine[] => {
    const max = MAX_LIST[look.shape] - (on.has('total') ? 1 : 0);
    if (all.length <= max) return all;
    return [...all.slice(0, max - 1), { name: k.more(all.length - max + 1), value: '' }];
  };
  const unit = sharedUnit(picked.tops.map((top) => top.item));
  const weight = (kg: number) => `${(Math.round(fromKg(kg, unit) * 10) / 10).toLocaleString(t.common.locale)} ${unit}`;
  let lines: ImageLine[] = [];
  let linesTitle: string | null = null;
  if (on.has('tops')) {
    lines = cut(picked.tops.map(lineOf));
    linesTitle = k.maxTitle;
  } else if (on.has('list')) {
    // Con la lista ya salen los ejercicios de los récords.
    lines = cut(
      look.loads
        ? picked.items.flatMap((item) => (item.best ? [lineOf({ item, set: item.best })] : []))
        : picked.items.map((item) => ({ name: item.name, value: `${item.sets} ${t.summary.setsLabel(item.sets)}` })),
    );
    linesTitle = look.loads ? k.bestSets : k.exercises;
  } else if (on.has('records')) {
    lines = picked.records
      .slice(0, MAX_RECORDS)
      .map((r) => (look.loads ? lineOf(r) : { name: r.item.name, value: '' }));
    linesTitle = data.kind === 'dia' ? k.records(picked.records.length) : t.month.risen;
  }
  if (on.has('total')) lines.push({ name: k.total, value: weight(picked.total ?? 0), strong: true });
  const time = data.minutes < 600 ? data.minutes : Math.round(data.minutes / 60) * 60;
  return {
    kicker:
      data.kind === 'dia'
        ? look.date
          ? capitalize(longDate(data.date, t))
          : null
        : data.kind === 'mes'
          ? `${t.common.months[data.month - 1]} ${data.year}`
          : t.year.image(data.year),
    title: data.kind === 'dia' && look.name ? (data.name ?? t.summary.workout).replace(/\s*\/\s*/g, '/') : null,
    big: data.kind === 'dia' ? null : { amount: String(data.days), unit: t.month.days(data.days) },
    note:
      picked.rank && on.has('rank')
        ? (picked.rank.kind === 'primero' ? k.firstRank : k.rankUp)(
            t.ranks.names[picked.rank.rank],
            t.labels.muscles[picked.rank.muscle],
          )
        : null,
    linesTitle: lines.length ? linesTitle : null,
    lines,
    stats: [
      on.has('sets') ? { label: capitalize(t.summary.setsLabel(picked.sets)), value: String(picked.sets) } : null,
      on.has('time') ? { label: t.month.rows.minutes, value: t.month.time(Math.floor(time / 60), time % 60) } : null,
      on.has('kg') ? { label: k.moved, value: `${picked.kg.toLocaleString(t.common.locale)} kg` } : null,
      on.has('sum') && picked.sum ? { label: k.sum(picked.sum.count), value: weight(picked.sum.kg) } : null,
    ].filter((s) => s !== null),
  };
}

const TEXT: Record<
  ImageShape,
  { top: number; kicker: number; title: number; big: number; unit: number; note: number; line: number; gap: number }
> = {
  historia: { top: 56, kicker: 16, title: 44, big: 72, unit: 22, note: 17, line: 17, gap: 24 },
  cuadrada: { top: 36, kicker: 12, title: 30, big: 46, unit: 16, note: 12.5, line: 12.5, gap: 13 },
};
/** Lo que ocupa una letra, en partes de su tamaño: la ancha de los títulos, la de los nombres y la de los números. */
const [WIDE, NAME, VALUE] = [0.66, 0.51, 0.56];
/** Lo que se separan los datos de abajo, en partes de su tamaño. */
const APART = 1.1;
const TIGHT = 0.45;
/** Lo que ocupa una letra de esos números. */
const NUMBER = 0.6;
const LABEL = 0.55;
/** Lo mínimo a que se achica un renglón antes de cortar el nombre. */
const SHRINK = 0.75;
/** Con más renglones que estos van más pequeños, para que el cuerpo no quede diminuto. */
const MANY = 7;
const CLOSER = 0.82;

export type Box = { x: number; y: number; width: number; height: number };

/** Dónde y de qué tamaño va cada letra, de abajo hacia arriba, y lo que queda libre encima para el cuerpo. */
export function gymImageLayout(shape: ImageShape, text: GymImageText) {
  const { width } = IMAGE_SIZES[shape];
  const s = TEXT[shape];
  const stats = imageText(
    shape,
    null,
    text.stats.map((v) => v.value),
  );
  const { side } = stats;
  const room = width - 2 * side;
  // Cada dato ocupa lo más ancho entre su nombre y su número: «Series» puede ser más largo que «6».
  const widths = text.stats.map((v) =>
    Math.max(v.value.length * NUMBER * stats.value, v.label.length * LABEL * stats.label),
  );
  const used = widths.reduce((n, w) => n + w, 0);
  const gaps = Math.max(1, widths.length - 1);
  // Si no caben, se achican todos por igual y queda un espacio mínimo entre ellos.
  const fit = Math.min(1, (room - gaps * TIGHT * stats.value) / Math.max(1, used));
  const gap = Math.min(APART * stats.value, (room - used * fit) / gaps);
  const starts = widths.map((_, i) => side + widths.slice(0, i).reduce((x, w) => x + w * fit + gap, 0));
  const row = { ...stats, starts, value: stats.value * fit, label: stats.label * fit };
  let y = text.stats.length ? stats.top - s.gap : stats.top;

  const longest = Math.max(1, ...text.lines.map((l) => l.name.length * NAME + l.value.length * VALUE + 1));
  const most = text.lines.length > MANY ? s.line * CLOSER : s.line;
  const line = Math.max(s.line * SHRINK, Math.min(most, room / longest));
  const lines = text.lines.map((l) => {
    const fits = Math.floor((room / line - 1 - l.value.length * VALUE) / NAME);
    return { ...l, name: l.name.length > fits ? `${l.name.slice(0, fits - 1).trimEnd()}…` : l.name, y: 0 };
  });
  for (const l of [...lines].reverse()) {
    l.y = y;
    y -= line * 1.5;
  }
  const linesTitleY = y;
  if (text.linesTitle) y -= stats.label + s.gap * 0.8;

  const noteSize = Math.min(s.note, room / Math.max(1, (text.note?.length ?? 0) * VALUE));
  const noteY = y;
  if (text.note) y -= noteSize + s.gap * 0.6;

  const titleSize = Math.min(s.title, room / Math.max(1, (text.title?.length ?? 0) * WIDE));
  const unitRoom = (text.big?.unit.length ?? 0) * s.unit * NAME;
  const bigSize = Math.min(s.big, (room - unitRoom) / Math.max(1, (text.big?.amount.length ?? 0) * WIDE + 0.2));
  const titleY = y;
  if (text.big) y -= bigSize * 0.95;
  else if (text.title) y -= titleSize * 1.05;
  const kickerSize = Math.min(s.kicker, room / Math.max(1, (text.kicker?.length ?? 0) * NAME));
  const kickerY = y;
  if (text.kicker) y -= kickerSize;
  y -= s.gap;
  const body: Box = { x: side, y: s.top, width: room, height: Math.max(0, y - s.top) };
  return {
    ...{ side, right: width - side, stats: row, line, lines, linesTitle: stats.label, linesTitleY, noteSize, noteY },
    ...{ titleSize, titleY, bigSize, unit: s.unit, kickerSize, kickerY, body },
  };
}

/** Qué parte del cuerpo se ve cuando hay poco alto: la mitad donde están los músculos, o todo si hay de las dos. */
export function bodyPart(muscles: Muscle[]): 'arriba' | 'abajo' | 'todo' {
  const legs = muscles.filter((m) => zoneOf(m) === 'piernas').length;
  return legs === 0 ? 'arriba' : legs === muscles.length ? 'abajo' : 'todo';
}

/** Los tres tonos de un músculo a partir de un color: el suyo, la cara con luz y la que queda en sombra. */
export function tonesOf(hex: string): { base: string; light: string; shade: string } {
  const mix = (to: number, part: number) =>
    `#${[1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16))
      .map((v) =>
        Math.round(v + (to - v) * part)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`.toUpperCase();
  return { base: hex, light: mix(255, 0.18), shade: mix(0, 0.32) };
}

/** Desde qué altura hasta cuál llegan unos músculos en el dibujo del cuerpo: ahí empieza y termina el degradado. */
export function heightOf(sides: FlatSide[], muscles: Muscle[]): { from: number; to: number } {
  const ys = sides
    .flat()
    .filter((p) => p.muscle !== null && muscles.includes(p.muscle))
    .flatMap((p) => [...p.d.matchAll(/-?[\d.]+[ ,]+(-?[\d.]+)/g)].map((m) => Number(m[1])));
  return ys.length ? { from: Math.min(...ys), to: Math.max(...ys) } : { from: 0, to: 1 };
}

/** De dónde sale el dibujo del fondo: el centro del cuerpo, o de su sitio si no se ve. */
export const focusOf = (box: Box): Focus => ({
  x: box.x + box.width / 2,
  y: box.y + Math.max(box.height, 140) / 2,
  r: Math.min(box.width, Math.max(box.height, 140)) / 2,
});
