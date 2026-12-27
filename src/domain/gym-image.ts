// La imagen de un entreno o de un mes para compartir: qué dice, cómo se acomoda y lo que se puede elegir. Funciones puras.
import type { Dict } from '@/i18n/es';

import { type Muscle, zoneOf } from './anatomy';
import { capitalize, longDate, setText, loadText } from './logging';
import { IMAGE_SIZES, type ImageShape, imageText, isColor } from './outing-image';
import { bestSet } from './records';
import type { DayLift, DayRecord, RankNews } from './summary';

export type GymStat = 'sets' | 'time' | 'kg' | 'records' | 'rank' | 'list';
export const GYM_STATS: GymStat[] = ['sets', 'time', 'kg', 'records', 'rank', 'list'];
export type GymLook = {
  back: 'negro' | 'transparente';
  shape: ImageShape;
  textColor: string;
  bodyColor: string;
  stats: Record<GymStat, boolean>;
};

const FIRST: GymLook = {
  back: 'negro',
  shape: 'historia',
  textColor: '#FFFFFF',
  bodyColor: '#E03131',
  stats: { sets: true, time: true, kg: true, records: true, rank: true, list: false },
};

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
  return {
    back: saved.back === 'transparente' ? 'transparente' : 'negro',
    shape: saved.shape === 'cuadrada' ? 'cuadrada' : 'historia',
    textColor: isColor(saved.textColor) ? saved.textColor : FIRST.textColor,
    bodyColor: isColor(saved.bodyColor) ? saved.bodyColor : FIRST.bodyColor,
    stats: Object.fromEntries(GYM_STATS.map((id) => [id, stat(id)])) as Record<GymStat, boolean>,
  };
}

type Common = { sets: number; minutes: number; kg: number; muscles: Muscle[]; records: DayRecord[] };
export type GymImageData =
  | (Common & {
      kind: 'dia';
      date: string;
      /** El día de la rutina; null si no era de ninguna. */
      name: string | null;
      /** Solo si se subió de rango o se sacó el primero. */
      rank: RankNews | null;
      lifts: DayLift[];
    })
  | (Common & { kind: 'mes'; year: number; month: number; days: number });

/** Lo que se puede mostrar u ocultar: solo lo que hay. La lista completa no cabe en la cuadrada. */
export function statsOf(data: GymImageData, shape: ImageShape): GymStat[] {
  const has: Record<GymStat, boolean> = {
    sets: data.sets > 0,
    time: data.minutes > 0,
    kg: data.kg > 0,
    records: data.records.length > 0,
    rank: data.kind === 'dia' && data.rank !== null,
    list: data.kind === 'dia' && shape === 'historia',
  };
  return GYM_STATS.filter((id) => has[id]);
}

export type ImageLine = { name: string; value: string };
export type GymImageText = {
  /** La fecha, o el mes con su año. */
  kicker: string;
  title: string | null;
  /** «14» y «días entrenados», en grande. */
  big: { amount: string; unit: string } | null;
  note: string | null;
  linesTitle: string | null;
  lines: ImageLine[];
  stats: { label: string; value: string }[];
};

const MAX_RECORDS = 3;
const MAX_LIST = 10;

export function gymImageText(data: GymImageData, look: GymLook, t: Dict): GymImageText {
  const k = t.gymImage;
  const on = new Set(statsOf(data, look.shape).filter((id) => look.stats[id]));
  const lineOf = (lift: DayLift, set: { weightKg: number; reps: number }): ImageLine => ({
    name: lift.exerciseName,
    value: setText(loadText(set.weightKg, lift.unit, t), lift.unit, String(set.reps), t),
  });
  let lines: ImageLine[] = [];
  let linesTitle: string | null = null;
  if (data.kind === 'dia' && on.has('list')) {
    // Con la lista ya salen los ejercicios de los récords.
    const all = data.lifts.flatMap((l) => {
      const best = bestSet(l.sets, l.rule, data.date) ?? l.sets[0];
      return best ? [lineOf(l, best)] : [];
    });
    lines = all.length > MAX_LIST ? all.slice(0, MAX_LIST - 1) : all;
    if (lines.length < all.length) lines.push({ name: k.more(all.length - lines.length), value: '' });
    linesTitle = k.bestSets;
  } else if (on.has('records')) {
    lines = data.records.slice(0, MAX_RECORDS).map((r) => lineOf(r.lift, r.now));
    linesTitle = data.kind === 'mes' ? t.month.risen : k.records(data.records.length);
  }
  const time = data.minutes < 600 ? data.minutes : Math.round(data.minutes / 60) * 60;
  return {
    kicker:
      data.kind === 'dia' ? capitalize(longDate(data.date, t)) : `${t.common.months[data.month - 1]} ${data.year}`,
    title: data.kind === 'dia' ? (data.name ?? t.summary.workout).replace(/\s*\/\s*/g, '/') : null,
    big: data.kind === 'mes' ? { amount: String(data.days), unit: t.month.days(data.days) } : null,
    note:
      data.kind === 'dia' && data.rank && on.has('rank')
        ? (data.rank.kind === 'primero' ? k.firstRank : k.rankUp)(
            t.ranks.names[data.rank.rank],
            t.labels.muscles[data.rank.muscle],
          )
        : null,
    linesTitle: lines.length ? linesTitle : null,
    lines,
    stats: [
      on.has('sets') ? { label: capitalize(t.summary.setsLabel(data.sets)), value: String(data.sets) } : null,
      on.has('time') ? { label: t.month.rows.minutes, value: t.month.time(Math.floor(time / 60), time % 60) } : null,
      on.has('kg') ? { label: k.moved, value: `${data.kg.toLocaleString(t.common.locale)} kg` } : null,
    ].filter((s) => s !== null),
  };
}

const TEXT: Record<
  ImageShape,
  { top: number; kicker: number; title: number; big: number; unit: number; note: number; line: number; gap: number }
> = {
  historia: { top: 56, kicker: 16, title: 44, big: 72, unit: 22, note: 17, line: 17, gap: 24 },
  cuadrada: { top: 20, kicker: 12, title: 30, big: 46, unit: 16, note: 12.5, line: 12.5, gap: 13 },
};
/** Lo que ocupa una letra, en partes de su tamaño: la ancha de los títulos, la de los nombres y la de los números. */
const [WIDE, NAME, VALUE] = [0.66, 0.51, 0.56];
/** Lo que se separan los datos de abajo, en partes de su tamaño. */
const APART = 1.1;
/** Lo que ocupa una letra de esos números. */
const NUMBER = 0.6;
/** Lo mínimo a que se achica un renglón antes de cortar el nombre. */
const SHRINK = 0.75;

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
    Math.max(v.value.length * NUMBER * stats.value, v.label.length * NAME * stats.label),
  );
  const used = widths.reduce((n, w) => n + w, 0);
  const gaps = Math.max(1, widths.length - 1);
  const gap = Math.min(APART * stats.value, (room - used) / gaps);
  const starts = widths.map((_, i) => side + widths.slice(0, i).reduce((x, w) => x + w + gap, 0));
  let y = text.stats.length ? stats.top - s.gap : stats.top;

  const longest = Math.max(1, ...text.lines.map((l) => l.name.length * NAME + l.value.length * VALUE + 1));
  const line = Math.max(s.line * SHRINK, Math.min(s.line, room / longest));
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
  y -= (text.big ? bigSize : titleSize) * (text.big ? 0.95 : 1.05);
  const kickerSize = Math.min(s.kicker, room / (text.kicker.length * NAME));
  const kickerY = y;
  y -= kickerSize + s.gap;
  const body: Box = { x: side, y: s.top, width: room, height: Math.max(0, y - s.top) };
  return {
    ...{ side, right: width - side, stats: { ...stats, starts }, line, lines, linesTitleY, noteSize, noteY },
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
