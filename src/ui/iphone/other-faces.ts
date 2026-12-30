// Los otros widgets de iPhone: Tu semana, Tu salida cuando no se graba, y el descanso, que sale en el de Hoy.
import type { Muscle } from '@/domain/anatomy';
import type { Figure } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { restWords } from '@/domain/rest-notice';
import type { WidgetCard } from '@/domain/widget-card';
import type { WidgetWeek } from '@/domain/widget-week';
import type { Dict } from '@/i18n/es';

import {
  type Face,
  type Faces,
  type Node,
  check,
  col,
  hint,
  inLine,
  pic,
  pill,
  row,
  sets,
  soft,
  space,
  stretch,
  strong,
  title,
  under,
  whole,
} from './pieces';
import type { Pictures } from './pictures';
import { restButtons, restUrl } from './rest-buttons';
import {
  BAR,
  amountOf,
  buttonsOf,
  clockWidth,
  countOf,
  dueMedium,
  dueSmall,
  exerciseBox,
  outingBar,
  routeOf,
  titleIn,
} from './shared-faces';

export function weekFaces(w: WidgetWeek, draw: Pictures): Faces {
  const url = 'gym://todo';
  type Day = WidgetWeek['days'][number];
  /** Rojo si se cumplió la semana, gris si hubo algo y, si no, solo el borde. */
  const boxOf = (d: Day, done: boolean, round: number) => ({
    round,
    ...(done ? { fill: 'go' as const } : (d.active || d.today || d.icons.length > 0) && { fill: 'raised' as const }),
    ...(d.today
      ? { ring: { tone: 'text' as const, width: 2 } }
      : !d.active && !d.icons.length && { ring: { tone: 'rim' as const, width: 1 } }),
  });
  const letter = (d: Day, size: number) => (d.today ? strong(d.letter, size) : soft(d.letter, size));
  const centered = (kids: (Node | null)[], gap: number): Node =>
    col(gap, kids, { wide: true, at: 'center', line: 'center' });
  const small: Face = {
    url,
    red: false,
    body: whole(0, [
      w.complete
        ? row(2, [titleIn(w.title.replace(' ', '\n'), 18), space(), check(24)], { line: 'top' })
        : col(2, [soft(w.title, 14), row(6, [title(w.number, 32), soft(w.unit, 14)], { line: 'lastTextBaseline' })]),
      space(),
      row(
        5,
        w.sports.map((s) => pic(draw.icon(s, 30, 'plain'), 25)),
        { pad: { leading: -2 } },
      ),
      space(),
      row(
        4,
        w.days.map((d) => centered([{ is: 'box', h: 22, wide: true, ...boxOf(d, d.active, 5) }, letter(d, 11)], 3)),
      ),
    ]),
  };
  const medium: Face = {
    url,
    red: false,
    body: whole(0, [
      row(8, [
        title(w.title, 19),
        space(),
        soft(w.complete ? `${w.number} ${w.unit}` : w.count, 14, { first: true }),
        w.complete && check(22),
      ]),
      space(),
      row(
        6,
        w.days.map((d) => {
          const done = !!w.complete && d.active;
          return centered(
            [
              col(
                2,
                d.missed
                  ? [{ is: 'box', w: 10, h: 2, round: 1, fill: 'soft' }]
                  : d.icons.map((s) => pic(draw.icon(s, 30, done ? 'go' : 'plain'), s === 'moon' ? 24 : 30)),
                { h: 70, wide: true, at: 'center', line: 'center', ...boxOf(d, done, 11) },
              ),
              letter(d, 13),
            ],
            4,
          );
        }),
      ),
    ]),
  };
  return { systemSmall: small, systemMedium: medium };
}

export function outingDayFaces(card: WidgetCard, draw: Pictures, t: Dict): Faces {
  const [p, q] = [card.square, card.wide];
  const face = (body: Node): Face => ({ url: card.url, red: false, body });
  const icon = (size: number) =>
    pic(draw.icon(p.corner?.what === 'recorrido' ? 'running' : sportOf(card), 58, 'plain'), size);
  if (card.red) return { systemSmall: dueSmall(card, draw), systemMedium: dueMedium(card, q.line[0], q.parts, draw) };
  if (card.kind === 'salio')
    return {
      systemSmall: face(
        whole(0, [
          row(6, [check(24), space(), routeOf(card, 36, draw)], { line: 'top' }),
          amountOf(p.title, 28, 13),
          soft(p.text, 13, { pad: { top: 1 } }),
          space(),
          p.parts.length
            ? col(4, [stretch(draw.parts(p.parts, BAR.small, 'plain')), soft(countOf(p.parts, t), 13)])
            : p.then && under(p.then.when, p.then.name),
        ]),
      ),
      systemMedium: face(
        row(
          12,
          [
            col(
              0,
              [
                row(7, [check(20), soft(q.label, 14)]),
                amountOf(q.title, 34, 15),
                soft(q.text, 14, { pad: { top: 2 } }),
                space(),
                q.parts.length
                  ? col(6, [
                      q.line[1] ? inLine(q.line[0].trim(), q.line[1]) : soft(q.line[0], 14),
                      stretch(draw.parts(q.parts, BAR.beside, 'plain')),
                    ])
                  : q.then && under(q.then.when, q.then.name),
              ],
              { wide: true, tall: true, at: 'topLeading' },
            ),
            routeOf(card, 104, draw),
          ],
          { line: 'top', wide: true, tall: true, at: 'topLeading' },
        ),
      ),
    };
  if (card.kind === 'proxima')
    return {
      systemSmall: face(
        whole(0, [
          row(6, [soft(p.label, 14), space(), icon(34)], { line: 'top' }),
          title(p.title, 22),
          strong(p.strong, 15, { pad: { top: 1 } }),
          space(),
          p.parts.length > 0 && col(4, [stretch(draw.parts(p.parts, BAR.small, 'plain')), soft(p.under, 13)]),
        ]),
      ),
      systemMedium: face(
        whole(0, [
          row(10, [col(1, [soft(q.label, 14), title(q.title, 26), strong(q.strong, 16)]), space(), icon(46)], {
            line: 'top',
          }),
          space(),
          outingBar(q.line[0], q.parts, draw, 'plain'),
        ]),
      ),
    };
  return {
    systemSmall: face(
      whole(0, [
        icon(36),
        titleIn(p.title, 22, { pad: { top: 4 } }),
        space(),
        p.buttons[0] && hint(p.buttons[0].label),
      ]),
    ),
    systemMedium: face(
      whole(0, [
        row(10, [col(3, [title(q.title, 24), soft(q.text, 14)]), space(), icon(46)], { line: 'top' }),
        space(),
        buttonsOf(q, 40),
      ]),
    ),
  };
}

/** El deporte de una tarjeta que no es roja: es su icono. */
const sportOf = (card: WidgetCard) => {
  const what = card.wide.corner?.what;
  return what === 'ciclismo' || what === 'caminata' ? what : 'running';
};

/** Mientras corre el descanso. `card`: la de hoy, que ya sabe qué figura le va al que sigue. */
export function restFaces(
  timer: RestTimer,
  muscles: Muscle[],
  card: WidgetCard | null,
  figure: Figure,
  draw: Pictures,
  t: Dict,
): Faces {
  const { from, to, name, set, url } = restWords(timer, t);
  const { next } = timer;
  const label = soft(next ? t.widget.turnIn : t.widget.resting, 14);
  const clock = (size: number, dress: Pick<Node, 'pad' | 'w'>): Node => ({
    is: 'clock',
    from,
    to,
    down: true,
    size,
    tone: 'text',
    ...dress,
  });
  const bar = (thick: number, top = 0): Node => ({ is: 'timebar', from, to, thick, pad: { top } });
  const picture = card?.bar.title === name ? card.bar.picture : undefined;
  const box = (size: number) => exerciseBox({ picture, muscles }, size, { figure, draw, on: 'red' });
  const buttons = (h: number) =>
    row(
      8,
      restButtons(t).map((b) => pill({ label: b.label, url: restUrl(url, b.does), go: b.does === 'saltar' }, h)),
    );
  const face = (body: Node): Face => ({ url, red: true, body });
  const dumbbell = (size: number) => pic(draw.icon('dumbbell', 26, 'red'), size);
  return {
    systemSmall: face(
      whole(0, [
        row(8, [label, space(), dumbbell(22)]),
        clock(42, { pad: { top: 2 } }),
        bar(7, 6),
        space(),
        // Con el nombre en dos renglones ya no cabe la serie.
        strong(name, name.length > LONG_NAME ? 14 : 15, { lines: name.length > LONG_NAME ? 2 : 1 }),
        name.length > LONG_NAME ? null : soft(set, 13),
      ]),
    ),
    systemMedium: face(
      whole(0, [
        row(12, [
          col(0, [label, clock(40, { w: clockWidth(40, to - from) })], { first: true }),
          col(1, [strong(name, name.length > LONG_NAME ? 14 : 15, { lines: 2 }), soft(set, 13, { first: true })], {
            wide: true,
          }),
          box(50),
        ]),
        space(),
        bar(6),
        space(),
        buttons(36),
      ]),
    ),
    systemLarge: face(
      whole(0, [
        row(8, [{ ...label, size: 15 } as Node, space(), dumbbell(26)]),
        clock(86, {}),
        bar(8, 6),
        space(),
        row(14, [
          box(80),
          col(
            8,
            [
              strong(name, 19, { lines: 2 }),
              next && row(10, [sets(next.set - 1, next.of, true, 16, 8), soft(set, 14)]),
            ],
            { wide: true },
          ),
        ]),
        space(),
        buttons(48),
      ]),
    ),
  };
}
/** Con más letras, el nombre no cabe en un renglón del pequeño. */
const LONG_NAME = 17;
