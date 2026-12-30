// Lo que dice el widget de Hoy en cada tamaño del iPhone. Sale de las mismas tarjetas que en Android (`src/domain/widget.ts`),
// acomodadas a los dos tamaños de allá: el pequeño es un cuadro y el mediano, una fila ancha y más baja.
import type { Muscle } from '@/domain/anatomy';
import { type Figure, halfOf } from '@/domain/figures-2d';
import { durationText } from '@/domain/outings';
import { type PlanAmount, amountText } from '@/domain/outing-plan';
import type { RestTimer } from '@/domain/rest';
import { restWords } from '@/domain/rest-notice';
import { type OutingSport, type OutingSportId } from '@/domain/sports';
import { bodyOf } from '@/domain/widget';
import type { Then, WidgetBody, WidgetCard, WidgetIcon, WidgetPanel } from '@/domain/widget-card';
import type { Dict } from '@/i18n/es';

import type { Art } from '../../../modules/widget-art';
import { type ArtIcon, type Ground, bodyArt, iconArt, partsArt, routeArt } from './art';
import type { Face, Pic, TodayFaces } from './today-layout';

type CardGround = 'dark' | 'light' | 'red';
const PLAIN: CardGround[] = ['dark', 'light'];
const RED: CardGround[] = ['red'];
/** Los puntos de ancho de la barra en el tamaño mediano y en el pequeño; allá se estira lo que haga falta. */
const BAR = { small: 126, medium: 306 };

/** Junta los dibujos que hacen falta. Cada uno se arma una vez: un cuerpo son cientos de trazos. */
export function pictures(cache: Map<string, Art>) {
  const used = new Map<string, Art>();
  const pic = (grounds: CardGround[], key: string, make: (ground: Ground) => Art, width?: number): Pic => {
    const names: Partial<Record<CardGround, string>> = {};
    let size = { w: 0, h: 0 };
    for (const ground of grounds) {
      const id = `${key} ${ground}`;
      let art = cache.get(id);
      if (!art) cache.set(id, (art = make(ground)));
      used.set(art.name, art);
      names[ground] = art.name;
      size = { w: width ?? art.width, h: art.height };
    }
    return { names, ...size };
  };
  return {
    used,
    icon: (name: ArtIcon, size: number, grounds: CardGround[]) =>
      pic(grounds, `${name} ${size}`, (g) => iconArt(name, size, g)),
    body: (figure: Figure, body: WidgetBody, width: number, gap: number, grounds: CardGround[], whole = false) =>
      pic(grounds, `cuerpo ${figureKey(figure)} ${JSON.stringify(body)} ${width} ${whole}`, (g) =>
        bodyArt(figure, body, g, { width, gap, sides: ['front', 'back'], whole }),
      ),
    bust: (figure: Figure, body: WidgetBody, width: number) =>
      pic(RED, `busto ${figureKey(figure)} ${JSON.stringify(body)} ${width}`, (g) =>
        bodyArt(figure, body, g, { width, sides: [halfOf(figure, new Set(body.lit)).back ? 'back' : 'front'] }),
      ),
    route: (spans: number[][], size: number) =>
      pic(PLAIN, `recorrido ${size} ${JSON.stringify(spans)}`, () => routeArt(spans, size, '#b32424')),
    parts: (parts: [number, number][], width: number, grounds: CardGround[]) =>
      pic(grounds, `barra ${width} ${JSON.stringify(parts)}`, (g) => partsArt(parts, width, g as CardGround)),
  };
}
type Pictures = ReturnType<typeof pictures>;

/** Basta con algo que cambie de una figura a la otra. */
const figureKey = (figure: Figure) => figure.front[0].d.slice(0, 24);

const EMPTY: Omit<Face, 'url'> = {
  red: false,
  mark: null,
  marks: [],
  label: '',
  strong: false,
  title: '',
  size: 20,
  gap: 4,
  clock: null,
  progress: false,
  text: '',
  corner: null,
  cornerCheck: false,
  tall: false,
  faded: false,
  bar: null,
  line: ['', ''],
  figures: [],
  rows: [],
  foot: null,
  divider: false,
  play: null,
  buttons: [],
};

const artOf = (what: WidgetIcon) => (what === 'check' ? null : what) as ArtIcon | null;
/** Lo que viene: cuándo encima y el nombre debajo. */
const footOf = (then: Then | null) =>
  then && { when: then.when, name: then.name, text: then.when ? '' : (then.text ?? '') };

function smallFace(card: WidgetCard, figure: Figure, draw: Pictures): Face {
  const [p, q] = [card.square, card.medium];
  const grounds = card.red ? RED : PLAIN;
  const what = p.corner?.what;
  const check = p.marks.includes('check');
  const doneAtGym = check && what === 'busto';
  const going = !!p.then && !p.then.when;
  const moon = p.marks.includes('moon');
  const corner = (): Pic | null => {
    if (!what || what === 'check' || doneAtGym) return null;
    if (what === 'busto' || what === 'cuerpo') return card.body && draw.body(figure, card.body, 31, 4, grounds);
    if (what === 'recorrido') return card.route && draw.route(card.route, 34);
    return draw.icon(artOf(what)!, 30, grounds);
  };
  return {
    ...EMPTY,
    url: card.url,
    red: !!card.red,
    mark: check ? 'check' : null,
    marks: p.marks.filter((m) => m !== 'check').map((m) => draw.icon(artOf(m)!, moon ? 34 : 22, grounds)),
    label: doneAtGym ? q.label : p.label,
    title: p.title,
    size: Math.min(p.size, 24),
    gap: p.corner && !doneAtGym ? 5 : 8,
    // Con el nombre en dos renglones ya no cabe.
    text: going ? q.text.split(', ')[0] : p.title.includes('\n') ? '' : p.text,
    corner: corner(),
    cornerCheck: what === 'check',
    faded: card.faded,
    bar: p.parts.length ? draw.parts(p.parts, BAR.small, grounds) : null,
    foot: going ? null : footOf(p.then),
    // Se toca todo: el botón solo dice qué hace.
    buttons: p.buttons,
  };
}

function mediumFace(card: WidgetCard, figure: Figure, draw: Pictures, t: Dict): Face {
  const p: WidgetPanel = card.wide;
  const grounds = card.red ? RED : PLAIN;
  const resting = p.title === t.widget.rest;
  // El descanso lleva la luna, y abajo los músculos de lo que viene.
  const what = resting ? 'moon' : p.corner?.what;
  const marks = resting ? [] : p.marks;
  const next = resting && p.then?.muscles?.length ? bodyOf(p.then.muscles, figure) : null;
  const corner = (): Pic | null => {
    if (!what || what === 'check') return null;
    if (what === 'busto') return card.body && draw.body(figure, card.body, 38, 5, grounds);
    if (what === 'cuerpo') return card.body && draw.body(figure, card.body, 40, 5, grounds, true);
    if (what === 'recorrido') return card.route && draw.route(card.route, 110);
    return draw.icon(artOf(what)!, resting ? 46 : 42, grounds);
  };
  return {
    ...EMPTY,
    url: card.url,
    red: !!card.red,
    mark: marks.includes('check') ? 'check' : null,
    marks: marks.filter((m) => m !== 'check').map((m) => draw.icon(artOf(m)!, 18, grounds)),
    label: p.label,
    title: p.title,
    size: resting ? 25 : p.size > 30 ? 34 : Math.min(p.size, card.red ? 24 : 21),
    gap: marks.length ? 6 : 1,
    text: p.figures.length ? p.figures.map((f) => `${f.n} ${f.unit}`).join(', ') : p.text,
    corner: corner(),
    cornerCheck: what === 'check',
    tall: what === 'cuerpo' || what === 'recorrido',
    faded: card.faded,
    bar: p.parts.length ? draw.parts(p.parts, BAR.medium, grounds) : null,
    line: p.line,
    rows: p.rows.map((r) => ({ icon: draw.icon(r.icon, 20, grounds), name: r.name, text: r.text })),
    foot: p.then && { ...footOf(p.then)!, pic: next ? draw.body(figure, next, 28, 4, PLAIN) : undefined },
    divider: resting && !!p.then,
    play: p.then?.play ?? null,
    buttons: p.buttons,
  };
}

/** Un día cualquiera; sin nada que mostrar, pide abrir la app. */
export function dayFaces(card: WidgetCard | null, figure: Figure, draw: Pictures, t: Dict): Faces {
  if (card) return { small: smallFace(card, figure, draw), medium: mediumFace(card, figure, draw, t) };
  const face: Face = { ...EMPTY, url: 'gym://hoy', label: 'Fortka', title: t.widget.empty, size: 17 };
  return { small: face, medium: { ...face, size: 20 } };
}
export type Faces = Pick<TodayFaces, 'small' | 'medium'>;

/** Mientras corre el descanso. */
export function restFaces(timer: RestTimer, muscles: Muscle[], figure: Figure, draw: Pictures, t: Dict): Faces {
  const { from, to, name, set, url } = restWords(timer, t);
  const body = bodyOf(muscles, figure);
  const base: Face = {
    ...EMPTY,
    url,
    red: true,
    label: t.widget.resting,
    clock: { from, to, down: true, text: '' },
    progress: true,
    foot: { when: '', name, text: set },
  };
  return {
    small: { ...base, size: 42, gap: 6, corner: draw.icon('dumbbell', 22, RED) },
    medium: { ...base, size: 58, gap: 3, corner: body ? draw.bust(figure, body, 58) : draw.icon('dumbbell', 44, RED) },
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

/** Mientras se graba una salida: el tiempo avanza solo y lo demás cambia en cada parcial. */
export function outingFaces(o: WidgetOuting, draw: Pictures, t: Dict): Faces {
  const k = t.widget.outing.live;
  const { splits, sport } = o;
  const km = sport.splitM / 1000;
  const last = splits.length ? durationText(Math.round((splits.at(-1)! - (splits.at(-2) ?? 0)) / 1000)) : '--';
  const figure = (n: string, unit: string) => ({ n, unit });
  const done = figure(`${splits.length * km} km`, k.done);
  const base: Face = {
    ...EMPTY,
    url: 'gym://grabar',
    red: true,
    mark: o.paused ? 'pause' : 'dot',
    label: o.paused ? t.record.going.paused : t.record.going.recording,
    strong: true,
    clock: {
      from: o.at - o.movingMs,
      to: o.at - o.movingMs + 24 * 3600_000,
      down: false,
      text: o.paused ? durationText(Math.floor(o.movingMs / 1000)) : '',
    },
  };
  return {
    small: {
      ...base,
      size: 37,
      gap: 8,
      corner: draw.icon(sport.id, 26, RED),
      figures: [done, figure(last, k.lastShort(km))],
    },
    medium: {
      ...base,
      size: 54,
      gap: 6,
      corner: draw.icon(sport.id, 58, RED),
      figures: [done, figure(last, k.last(km)), ...(o.target ? [figure(amountText(o.target, t), k.goal)] : [])],
    },
  };
}
