// Lo que se repite en los widgets de iPhone: nada que mostrar, una salida que se graba y los trozos comunes.
import type { Figure } from '@/domain/figures-2d';
import { type PlanAmount, amountText } from '@/domain/outing-plan';
import { lastSplits } from '@/domain/outing-notices';
import { distanceText, durationText, speedParts } from '@/domain/outings';
import type { OutingSport, OutingSportId } from '@/domain/sports';
import { bodyOf } from '@/domain/widget';
import type { Muscle } from '@/domain/anatomy';
import type { Drawn, Parts, WidgetBody, WidgetCard, WidgetPanel } from '@/domain/widget-card';
import type { Dict } from '@/i18n/es';

import {
  type Faces,
  type Node,
  type Tone,
  col,
  divider,
  dot,
  figures,
  hint,
  pair,
  pause,
  pic,
  pill,
  row,
  soft,
  space,
  stretch,
  strong,
  title,
  whole,
} from './pieces';
import type { On, Pictures } from './pictures';

/** Los puntos de ancho de una barra; allá se estira lo que haga falta. */
export const BAR = { small: 126, medium: 306, beside: 190 };

/** Un título en los renglones que ya trae; `size` baja solo si no cabe. */
export const titleIn = (text: string, size: number, dress: { pad?: { top?: number } } = {}) =>
  title(text, size, { lines: text.includes('\n') ? 2 : 1, ...dress });

/** Lo que mide un reloj, para que lo de al lado no se corra. */
export const clockWidth = (size: number, ms: number) => Math.round(size * (ms >= 600_000 ? 2.95 : 2.35));

/** Un ejercicio en su cuadro: la figura o, si no tiene, el músculo. */
export function exerciseBox(
  { picture, muscles }: { picture?: Drawn; muscles: Muscle[] },
  size: number,
  { figure, draw, on }: { figure: Figure; draw: Pictures; on: On },
): Node | null {
  const drawing = draw.exercise(picture, 80, on);
  const body = drawing ? null : bodyOf(muscles, figure);
  if (!drawing && !body) return null;
  const inside = drawing ? pic(drawing, size) : pic(draw.bust(figure, body!, on), size * 0.64);
  return row(0, [inside], {
    w: size,
    h: size,
    at: 'center',
    fill: 'raised',
    round: Math.round(size * 0.27),
    first: true,
  });
}

/** Cómo va la semana en salidas: lo que dice encima de la barra. */
export const outingBar = (line: string, parts: Parts, draw: Pictures, on: On, width = BAR.medium) =>
  parts.length ? col(5, [soft(line, 13), stretch(draw.parts(parts, width, on))]) : null;

/** El botón de grabar y, si hay, el otro. */
export const buttonsOf = ({ buttons }: Pick<WidgetPanel, 'buttons'>, h: number, wide = true) =>
  buttons.length
    ? row(
        8,
        buttons.map((b) => pill({ ...b, go: b.kind === 'grabar', record: b.kind === 'grabar' }, h, wide)),
      )
    : null;

export const doneIn = (parts: Parts) => parts.filter(([done]) => done).length;
export const countOf = (parts: Parts, t: Dict) => t.widget.outing.count(doneIn(parts), parts.length);

/** Por qué no hay nada que mostrar: hace más de una semana que no se abre la app, o no hay rutina. */
export type Missing = 'stale' | 'noRoutine';

export function closedFaces(why: Missing, draw: Pictures, t: Dict): Faces {
  const { title: say, text } = t.widget[why];
  const url = why === 'stale' ? 'gym://hoy' : 'gym://rutinas';
  const face = (size: number, back: [number, number, number], detail: number) => ({
    url,
    red: false,
    back: { pic: draw.bigMark(...back), at: 'bottomTrailing' as const },
    body: whole(0, [
      row(8, [pic(draw.logo(), 20), strong('Fortka', 15)]),
      space(),
      title(say, size, { lines: 3, pad: { trailing: size > 30 ? 30 : 0 } }),
      detail > 0 && soft(text, detail, { lines: 2, pad: { top: 5 } }),
    ]),
  });
  return {
    systemSmall: face(17, [118, 26, 34], 0),
    systemMedium: face(20, [190, 30, 52], 14),
    systemLarge: face(31, [330, 60, 70], 15),
  };
}

export type WidgetOuting = {
  sport: OutingSport & { id: OutingSportId };
  at: number;
  movingMs: number;
  paused: boolean;
  /** ms al completar cada parcial. */
  splits: number[];
  target: PlanAmount | null;
};

/** Con más parciales que estos, la barra va de corrido. */
const MAX_PIECES = 12;

/** Lo que va de lo de hoy, contado por parciales completos. */
function goalOf({ sport, splits, target }: WidgetOuting, t: Dict) {
  const k = t.widget.outing.live;
  if (!target) return null;
  const goal = amountText(target, t);
  if (target.distanceM === null) return { long: goal, left: k.goal, parts: [] as Parts };
  const [done, all] = [splits.length * sport.splitM, target.distanceM];
  const left = Math.max(all - done, 0);
  const pieces = Math.ceil(all / sport.splitM);
  const parts: Parts =
    pieces > MAX_PIECES
      ? [[Math.min(done, all), all]]
      : Array.from({ length: pieces }, (_, i) => [i < splits.length ? 1 : 0, 1]);
  return {
    long: t.plan.part(`${done / 1000}`, goal),
    left: left ? k.missing(distanceText(left, t), left === 1000) : `${k.reached} ${k.reachedOf}`,
    parts,
  };
}

/** Mientras se graba una salida: el tiempo avanza solo y lo demás cambia en cada parcial. */
export function outingFaces(o: WidgetOuting, draw: Pictures, t: Dict): Faces {
  const k = t.widget.outing.live;
  const { splits, sport, paused } = o;
  const on: On = paused ? 'plain' : 'red';
  const km = sport.splitM / 1000;
  const bySpeed = sport.speed === 'velocidad';
  const done = { n: `${splits.length * km} km`, unit: k.done };
  const latest = lastSplits(sport, splits, t).list;
  const last = latest.at(-1)?.n ?? '--';
  const long = o.movingMs >= 3600_000;
  const tone: Tone = paused ? 'dim' : 'text';
  const time = (size: number, top: number): Node | null =>
    paused
      ? title(durationText(Math.floor(o.movingMs / 1000)), size, { tone, pad: { top } })
      : {
          is: 'clock',
          from: o.at - o.movingMs,
          to: o.at - o.movingMs + 24 * 3600_000,
          down: false,
          size,
          tone,
          pad: { top },
        };
  const head = row(7, [
    paused ? pause(12) : dot(),
    strong(paused ? t.record.going.paused : t.record.going.recording, 14, { tone: paused ? 'wait' : 'text' }),
  ]);
  const face = (size: number, body: Node) => ({
    url: 'gym://grabar',
    red: !paused,
    ...(!paused && { back: { pic: draw.trace(sport.id, size), at: 'topTrailing' as const } }),
    body,
  });
  const goal = goalOf(o, t);
  const average = splits.length
    ? speedParts({ distanceM: splits.length * sport.splitM, durationSec: splits.at(-1)! / 1000 }, sport, t)
    : null;
  return {
    systemSmall: face(
      1,
      whole(0, [
        row(4, [head, space(), pic(draw.icon(sport.id, 58, on), 28)]),
        time(long ? 29 : 37, 6),
        space(),
        figures([done, { n: last, unit: bySpeed ? 'km/h' : k.lastShort(km) }], 17, { even: true }),
      ]),
    ),
    systemMedium: face(
      1,
      whole(0, [
        row(12, [col(0, [head, time(long ? 46 : 54, 5)], { wide: true }), pic(draw.icon(sport.id, 58, on))], {
          line: 'top',
        }),
        space(),
        figures(
          [
            done,
            { n: last, unit: bySpeed ? k.lastSpeed(km) : k.last(km) },
            ...(o.target ? [{ n: amountText(o.target, t), unit: k.goal }] : []),
          ],
          18,
          { even: true },
        ),
      ]),
    ),
    systemLarge: face(
      1.45,
      whole(0, [
        row(12, [head, space(), pic(draw.icon(sport.id, 58, on), 44)]),
        time(long ? 62 : 78, 2),
        soft(k.moving, 14, { pad: { top: 3 } }),
        space(),
        goal
          ? col(8, [
              row(12, [strong(goal.long, 16), space(), soft(goal.left, 14)]),
              goal.parts.length ? stretch(draw.parts(goal.parts, BAR.medium, on, paused), 8) : null,
            ])
          : row(12, [strong(done.n, 16), space(), soft(k.done, 14)]),
        latest.length > 0 && space(),
        figures(latest, 21, { even: true }),
        average && space(),
        average && divider(),
        average && col(0, [pair(k.average, `${average.value} ${average.short}`)], { pad: { top: 10 } }),
      ]),
    ),
  };
}

/** Toca salir: en los dos pequeños dice lo mismo en Hoy y en Tu salida. */
export function dueSmall(card: WidgetCard, draw: Pictures) {
  const { label, title: say, buttons } = card.square;
  const sport = card.red!;
  return {
    url: card.url,
    red: true,
    back: { pic: draw.trace(sport), at: 'topTrailing' as const },
    body: whole(0, [
      row(8, [soft(label, 14), space(), pic(draw.icon(sport, 58, 'red'), 34)], { line: 'top' }),
      titleIn(say, say.split('\n')[0].length > 7 ? 20 : 24, { pad: { top: 1 } }),
      space(),
      buttons[0] && hint(buttons[0].label),
    ]),
  };
}

/** Toca salir, en el mediano. `detail`: la nota o qué pasa con el gimnasio. */
export function dueMedium(card: WidgetCard, line: string, parts: Parts, draw: Pictures) {
  const { label, title: say, text, buttons } = card.wide;
  const sport = card.red!;
  return {
    url: card.url,
    red: true,
    back: { pic: draw.trace(sport), at: 'topTrailing' as const },
    body: whole(0, [
      row(10, [col(1, [soft(label, 14), titleIn(say, 24)]), space(), pic(draw.icon(sport, 58, 'red'), 43)], {
        line: 'top',
      }),
      soft(text, 14, { pad: { top: 2 } }),
      space(),
      row(
        14,
        [col(0, [outingBar(line, parts, draw, 'red', BAR.beside)], { wide: true }), buttonsOf({ buttons }, 40, false)],
        {
          line: 'bottom',
        },
      ),
    ]),
  };
}

/** Lo que se saltó: los mismos músculos, apagados. */
export const dimmed = (body: WidgetBody): WidgetBody => ({ ...body, lit: [], dim: [...body.lit, ...body.dim] });

/** El recorrido de hoy, o el deporte si no quedó dibujado. */
export const routeOf = (card: WidgetCard, size: number, draw: Pictures) =>
  card.route
    ? pic(draw.route(card.route, size), size, { first: true })
    : card.wide.corner && card.wide.corner.what !== 'recorrido'
      ? pic(draw.icon(card.wide.corner.what as OutingSportId, 58, 'plain'), Math.min(size, 46))
      : null;

/** «4,1 km», con la unidad más pequeña. */
export function amountOf(amount: string, size: number, unitSize: number) {
  const [n, unit = ''] = amount.split('\u00a0');
  return row(3, [title(n, size), title(unit, unitSize)], { line: 'lastTextBaseline' });
}
