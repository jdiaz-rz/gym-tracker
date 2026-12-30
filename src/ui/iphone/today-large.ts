// El tamaño grande del widget de Hoy en iPhone: dice lo mismo que el de cuatro filas de Android (`widget-tall.ts`).
import type { Figure } from '@/domain/figures-2d';
import type { OutingSportId } from '@/domain/sports';
import type { WidgetCard } from '@/domain/widget-card';
import { type WeekMark, type WidgetTall, shortList } from '@/domain/widget-tall';
import type { Dict } from '@/i18n/es';

import {
  type Face,
  type Node,
  check,
  col,
  divider,
  figures,
  pair,
  pic,
  pill,
  play,
  row,
  sets,
  soft,
  space,
  stretch,
  strong,
  tick,
  title,
  under,
  whole,
} from './pieces';
import type { On, Pictures } from './pictures';
import { BAR, buttonsOf, dimmed, doneIn, exerciseBox, outingBar, routeOf, titleIn } from './shared-faces';

/** Los ejercicios que caben. */
const ROWS = 4;

/** Rojo si se hizo algo; el de hoy lleva borde. */
function weekDay({ letter, mark, today }: WeekMark, draw: Pictures): Node {
  const inside =
    mark === 'check'
      ? row(0, [{ is: 'symbol', name: 'checkmark', size: 12, tone: 'onGo' }])
      : mark === 'moon'
        ? pic(draw.icon('moon', 48, 'plain'), 15)
        : mark === 'skip'
          ? pic(draw.icon('skip', 22, 'plain'), 20)
          : null;
  const size = today ? 34 : 30;
  const box = row(0, [inside], {
    w: size,
    h: size,
    at: 'center',
    fill: mark === 'check' ? 'go' : 'raised',
    round: today ? 11 : 9,
    ...(today && { ring: { tone: 'text', width: 2 } }),
  });
  return col(4, [today ? strong(letter, 13) : soft(letter, 13), row(0, [box], { h: 34 })], {
    wide: true,
    at: 'center',
    line: 'center',
  });
}

const weekRow = (week: WeekMark[], draw: Pictures) =>
  row(
    0,
    week.map((d) => weekDay(d, draw)),
    { pad: { leading: -4, trailing: -4 } },
  );

const pairsOf = ({ pairs }: WidgetTall, size: number, above = 0) =>
  col(
    0,
    [
      divider({ pad: { bottom: 10 } }),
      col(
        5,
        pairs.map((p) => (p.name ? pair(p.when, p.name, size) : soft(p.when, 14))),
      ),
    ],
    { pad: { top: above } },
  );

export function largeFace(card: WidgetCard, figure: Figure, draw: Pictures, t: Dict): Face {
  const p = card.tall!;
  const red = !!card.red;
  const on: On = red ? 'red' : 'plain';
  const face = (body: Node): Face => ({
    url: card.url,
    red,
    ...(red && { back: { pic: draw.trace(card.red!, 1.45), at: 'topTrailing' as const } }),
    body,
  });
  /** Lo de la izquierda y los dos cuerpos enteros al lado. */
  const beside = (left: (Node | null)[], width = 130) => {
    const body = card.body && (card.faded ? dimmed(card.body) : card.body);
    const bodies = body && pic(draw.wholes(figure, body), width, { first: true });
    return row(12, [col(0, left, { wide: true, tall: true, at: 'topLeading' }), bodies], {
      line: 'top',
      ...(bodies && { h: bodies.h }),
    });
  };
  const bottom = [space(4), weekRow(p.week, draw), pairsOf(p, 16, 14)];
  const label = (mark: Node | null) => row(8, [mark, soft(p.label, 14)]);

  switch (card.kind) {
    case 'entrenar': {
      const { list, more } = shortList(p.list, ROWS, t);
      const then = p.then!;
      return face(
        whole(0, [
          row(
            10,
            [
              col(2, [soft(p.label, 14), titleIn(p.title, 23), soft(p.text, 14)]),
              space(),
              card.body && pic(draw.halves(figure, card.body), 85, { first: true }),
            ],
            { line: 'top' },
          ),
          stretch(draw.parts(p.parts, BAR.medium, on), 8, { pad: { top: 12, bottom: 8 } }),
          ...list.flatMap((e, i) => {
            const all = e.done >= e.sets;
            const name = e.now && !all ? strong(e.name, 15) : soft(e.name, 15, { tone: all ? 'soft' : 'text' });
            return [i > 0 && divider(), row(10, [name, space(), sets(e.done, e.sets, e.now)], { h: 30 })];
          }),
          soft(more, 14, { pad: { top: 2 } }),
          space(),
          row(12, [
            exerciseBox({ picture: then.picture, muscles: card.body?.lit ?? [] }, 48, { figure, draw, on }),
            col(
              1,
              [strong(then.name, 16, { lines: 2 }), soft(doneIn(p.parts) ? then.text! : t.widget.firstShort, 14)],
              {
                wide: true,
              },
            ),
            play(then.play!.url, 46),
          ]),
        ]),
      );
    }
    case 'entrenado':
      return face(
        whole(0, [
          beside([
            label(check(22)),
            titleIn(p.title, 27, { pad: { top: 9 } }),
            space(),
            figures(p.figures, 25, { gap: 16 }),
          ]),
          ...bottom,
        ]),
      );
    case 'saltado':
      return face(
        whole(0, [
          beside(
            [
              label(pic(draw.icon('skip', 22, on))),
              titleIn(p.title, 27, { pad: { top: 9 } }),
              p.under &&
                col(0, [p.under.name ? under(p.under.when, p.under.name, 17) : soft(p.under.when, 14, { lines: 2 })], {
                  pad: { top: 12 },
                }),
            ],
            118,
          ),
          space(4),
          weekRow(p.week, draw),
          space(),
          buttonsOf(p, 46),
        ]),
      );
    case 'salir':
      return face(
        whole(0, [
          row(10, [col(3, [soft(p.label, 15), titleIn(p.title, 40)]), space(), pic(draw.icon(card.red!, 64, on))], {
            line: 'top',
          }),
          soft(p.text, 15, { pad: { top: 8 }, lines: 2 }),
          space(),
          outingBar(p.line, p.outings, draw, on),
          space(),
          pairsOf(p, 15),
          space(),
          recordWide(p),
        ]),
      );
    case 'falta':
      return face(
        whole(0, [
          row(
            10,
            [
              col(10, [row(7, [tick(13), strong(p.label, 14)]), titleIn(p.title, 29)]),
              space(),
              pic(draw.icon(card.red!, 64, on), 52),
            ],
            { line: 'top' },
          ),
          space(),
          ...p.rows.flatMap((r, i) => [
            i > 0 && divider(),
            row(
              12,
              [
                pic(draw.icon(r.icon, 42, on), 32),
                strong(r.name, 16),
                space(),
                soft(r.text, 14, { first: true }),
                r.done && tick(12),
              ],
              { pad: { top: 9, bottom: 9 } },
            ),
          ]),
          space(),
          outingBar(p.line, p.outings, draw, on),
          space(),
          recordWide(p),
        ]),
      );
    case 'salio':
      return face(
        whole(0, [
          row(
            10,
            [
              col(0, [
                label(check(22)),
                row(4, [title(p.title, 50), title(p.unit, 21)], { line: 'lastTextBaseline', pad: { top: 8 } }),
                col(0, [figures(p.figures, 20)], { pad: { top: 14 } }),
              ]),
              space(),
              routeOf(card, 118, draw),
            ],
            { line: 'top' },
          ),
          p.outings.length > 0 && space(),
          outingBar(p.line, p.outings, draw, on),
          ...bottom,
        ]),
      );
    case 'todo':
      return face(
        whole(0, [
          row(12, [titleIn(p.title, 28), space(), check(36)]),
          soft(p.text, 14, { pad: { top: 2 } }),
          space(),
          col(
            10,
            p.rows.map((r) =>
              row(11, [
                pic(draw.icon(r.icon as OutingSportId, 42, on)),
                strong(r.name, 16),
                space(),
                soft(r.text, 14, { first: true }),
              ]),
            ),
          ),
          p.outings.length > 0 && space(),
          outingBar(p.line, p.outings, draw, on),
          ...bottom,
        ]),
      );
    default:
      return face(
        whole(0, [
          beside([
            pic(draw.icon('moon', 48, on), 38),
            titleIn(p.title, 27, { pad: { top: 11 } }),
            soft(p.text.replace(/, (?=[^,]*$)/, ',\n'), 14, { lines: 3, pad: { top: 8 } }),
          ]),
          ...bottom,
        ]),
      );
  }
}

const recordWide = ({ buttons }: WidgetTall) =>
  buttons[0] ? pill({ ...buttons[0], go: true, record: true }, 48) : null;
