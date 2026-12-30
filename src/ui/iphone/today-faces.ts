// Lo que dice el widget de Hoy en los dos tamaños más bajos del iPhone. Sale de las mismas tarjetas que en Android
// (`src/domain/widget.ts`); el grande está en `today-large.ts`.
import type { Figure } from '@/domain/figures-2d';
import type { WidgetCard } from '@/domain/widget-card';
import type { Dict } from '@/i18n/es';

import {
  type Face,
  type Faces,
  type Node,
  check,
  col,
  divider,
  figures,
  inLine,
  pic,
  play,
  row,
  soft,
  space,
  stretch,
  strong,
  tick,
  under,
  whole,
} from './pieces';
import type { Pictures } from './pictures';
import {
  BAR,
  amountOf,
  buttonsOf,
  countOf,
  dimmed,
  doneIn,
  dueMedium,
  dueSmall,
  exerciseBox,
  outingBar,
  routeOf,
  titleIn,
} from './shared-faces';
import { largeFace } from './today-large';

const plain = (card: WidgetCard, body: Node): Face => ({ url: card.url, red: false, body });

function smallFace(card: WidgetCard, figure: Figure, draw: Pictures, t: Dict): Face {
  const p = card.square;
  const bodies = card.body && pic(draw.halves(figure, card.body), 66, { first: true });
  const next = p.then?.when ? under(p.then.when, p.then.name) : soft(card.wide.line[0], 13, { lines: 2 });
  const top = (left: (Node | null)[], right: Node | null) => row(6, [...left, space(), right], { line: 'top' });
  switch (card.kind) {
    case 'salir':
    case 'falta':
      return dueSmall(card, draw);
    case 'entrenar':
      return plain(
        card,
        whole(0, [
          top([soft(p.label, 14)], bodies),
          titleIn(p.title, 20, { pad: { top: 4 } }),
          soft(card.wide.text.split(', ')[0], 14, { pad: { top: 3 } }),
          space(),
          stretch(draw.parts(p.parts, BAR.small, 'plain')),
        ]),
      );
    case 'entrenado':
      return plain(
        card,
        whole(0, [top([check(24)], bodies), titleIn(p.title, 20, { pad: { top: 3 } }), space(), next]),
      );
    case 'salio': {
      const parts = card.tall?.outings ?? p.parts;
      return plain(
        card,
        whole(0, [
          top([check(24)], routeOf(card, 36, draw)),
          amountOf(p.title, 28, 13),
          soft(p.text, 13, { pad: { top: 1 } }),
          space(),
          parts.length ? col(4, [stretch(draw.parts(parts, BAR.small, 'plain')), soft(countOf(parts, t), 13)]) : next,
        ]),
      );
    }
    case 'todo':
      return plain(
        card,
        whole(0, [
          top(
            card.wide.rows.map((r) => pic(draw.icon(r.icon, 42, 'plain'), 32)),
            check(24),
          ),
          titleIn(p.title, 20, { pad: { top: 4 } }),
          soft(p.text, 13, { pad: { top: 2 } }),
          space(),
          next,
        ]),
      );
    case 'saltado':
      return plain(
        card,
        whole(0, [
          row(7, [pic(draw.icon('skip', 22, 'plain')), soft(p.label, 14)]),
          titleIn(p.title, 20, { pad: { top: 10 } }),
          space(),
          next,
        ]),
      );
    default:
      return plain(
        card,
        whole(0, [pic(draw.icon('moon', 48, 'plain'), 34), titleIn(p.title, 20, { pad: { top: 7 } }), space(), next]),
      );
  }
}

function mediumFace(card: WidgetCard, figure: Figure, draw: Pictures, t: Dict): Face {
  const p = card.wide;
  const body = card.body && (card.faded ? dimmed(card.body) : card.body);
  const halves = (width: number) => body && pic(draw.halves(figure, body), width, { first: true });
  const nothing = soft(p.line[0], 14);
  const next = p.then?.when ? inLine(`${p.then.when}:`, p.then.name) : nothing;
  switch (card.kind) {
    case 'salir':
      return dueMedium(card, card.tall?.line ?? '', card.tall?.outings ?? [], draw);
    case 'falta':
      return {
        ...dueSmall(card, draw),
        body: whole(0, [
          row(
            10,
            [
              col(3, [row(7, [tick(13), strong(p.label, 14)]), titleIn(p.title, 22), soft(p.text, 15)]),
              space(),
              pic(draw.icon(card.red!, 58, 'red'), 44),
            ],
            { line: 'top' },
          ),
          space(),
          row(12, [p.then ? under(p.then.when, p.then.name, 16) : null, space(), buttonsOf(p, 40, false)]),
        ]),
      };
    case 'entrenar': {
      const { then } = p;
      const started = doneIn(p.parts) > 0;
      return plain(
        card,
        whole(0, [
          row(
            10,
            [col(1, [soft(p.label, 14), titleIn(p.title, 21), soft(p.text.split(', ')[0], 14)]), space(), halves(81)],
            { line: 'top' },
          ),
          space(),
          stretch(draw.parts(p.parts, BAR.medium, 'plain')),
          space(),
          row(11, [
            exerciseBox({ picture: then!.picture, muscles: card.body?.lit ?? [] }, 40, { figure, draw, on: 'plain' }),
            col(0, [strong(then!.name, 15), soft(started ? then!.text! : t.widget.firstShort, 13)], { wide: true }),
            play(then!.play!.url, 38),
          ]),
        ]),
      );
    }
    case 'entrenado':
      return plain(
        card,
        row(
          12,
          [
            col(
              0,
              [
                row(7, [check(20), soft(p.label, 14)]),
                titleIn(p.title, 20, { pad: { top: 3 } }),
                figures(p.figures, 22)!,
                space(),
                next,
              ],
              { wide: true, tall: true, at: 'topLeading' },
            ),
            card.body && pic(draw.wholes(figure, card.body), 91, { first: true }),
          ],
          { line: 'top', wide: true, tall: true, at: 'topLeading' },
        ),
      );
    case 'salio': {
      const parts = card.tall?.outings ?? [];
      return plain(
        card,
        whole(0, [
          row(
            10,
            [
              col(3, [row(7, [check(20), soft(p.label, 14)]), amountOf(p.title, 34, 15), soft(p.text, 14)]),
              space(),
              routeOf(card, 72, draw),
            ],
            { line: 'top' },
          ),
          space(),
          row(
            24,
            [
              col(0, [p.then?.when ? under(p.then.when, p.then.name) : nothing], { wide: true }),
              parts.length > 0 && col(0, [outingBar(countOf(parts, t), parts, draw, 'plain', 124)], { w: 124 }),
            ],
            { line: 'bottom' },
          ),
        ]),
      );
    }
    case 'todo':
      return plain(
        card,
        whole(0, [
          row(12, [titleIn(p.title, 22), space(), check(28)]),
          space(),
          col(
            4,
            p.rows.map((r) =>
              row(11, [
                pic(draw.icon(r.icon, 42, 'plain'), 27),
                strong(r.name, 16),
                space(),
                soft(r.text, 14, { first: true }),
              ]),
            ),
          ),
          space(),
          divider({ pad: { bottom: 7 } }),
          p.line[1] ? inLine(p.line[0].trim(), p.line[1]) : nothing,
        ]),
      );
    case 'saltado':
      return plain(
        card,
        whole(0, [
          row(
            10,
            [
              col(2, [
                row(7, [pic(draw.icon('skip', 22, 'plain')), soft(p.label, 14)]),
                titleIn(p.title, 21),
                card.tall?.under?.name ? inLine(`${card.tall.under.when}:`, card.tall.under.name) : soft(p.text, 14),
              ]),
              space(),
              halves(89),
            ],
            { line: 'top' },
          ),
          space(),
          buttonsOf(p, 38),
        ]),
      );
    default:
      return plain(
        card,
        whole(0, [
          row(
            10,
            [
              col(2, [soft(p.label, 14), titleIn(p.title, 25), soft(p.text, 14)]),
              space(),
              pic(draw.icon('moon', 48, 'plain')),
            ],
            { line: 'top' },
          ),
          space(),
          divider({ pad: { bottom: 9 } }),
          p.then
            ? row(11, [
                exerciseBox({ picture: p.then.picture, muscles: p.then.muscles ?? [] }, 36, {
                  figure,
                  draw,
                  on: 'plain',
                }),
                under(p.then.when, p.then.name),
              ])
            : nothing,
        ]),
      );
  }
}

export const dayFaces = (card: WidgetCard, figure: Figure, draw: Pictures, t: Dict): Faces => ({
  systemSmall: smallFace(card, figure, draw, t),
  systemMedium: mediumFace(card, figure, draw, t),
  systemLarge: largeFace(card, figure, draw, t),
});
