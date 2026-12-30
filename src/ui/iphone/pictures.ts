// Junta los dibujos que necesitan los widgets de iPhone. Cada uno se arma una sola vez, y del tamaño más grande en que se
// use: un cuerpo son cientos de trazos, y encogerlo no cuesta nada.
import type { Figure } from '@/domain/figures-2d';
import type { OutingSportId } from '@/domain/sports';
import type { Drawn, Parts, WidgetBody } from '@/domain/widget-card';

import type { Art } from '../../../modules/widget-art';
import { pictureName } from '../widget-picture';
import {
  type ArtIcon,
  type Ground,
  bigMarkArt,
  bodyArt,
  bustArt,
  iconArt,
  imageArt,
  markArt,
  partsArt,
  routeArt,
  traceArt,
} from './art';
import type { CardGround, Pic } from './pieces';

/** `go`: encima de un cuadrito rojo, en una tarjeta que no lo es. */
export type On = 'plain' | 'red' | 'go';
const GROUNDS: Record<On, [CardGround, Ground][]> = {
  plain: [
    ['dark', 'dark'],
    ['light', 'light'],
    ['mono', 'mono'],
  ],
  red: [
    ['red', 'red'],
    ['mono', 'mono'],
  ],
  go: [
    ['dark', 'red'],
    ['light', 'red'],
    ['mono', 'mono'],
  ],
};
const RAISED: Partial<Record<Ground, string>> = { dark: '#262626', light: '#ececec' };
const ROUTE: Partial<Record<Ground, string>> = { dark: '#b32424', light: '#a31e1e', mono: '#ffffff' };

/** Lo más ancho que se ve cada cosa: los dos lados de medio cuerpo, los de uno entero, y uno solo. */
const HALVES = { width: 42, gap: 5 };
const WHOLES = { width: 62, gap: 6 };
const BUST = 52;
const MARK = 22;

export function pictures(cache: Map<string, Art>) {
  const used = new Map<string, Art>();
  const pic = (on: On, key: string, make: (ground: Ground) => Art): Pic => {
    const names: Pic['names'] = {};
    let size = { w: 0, h: 0 };
    for (const [card, ground] of GROUNDS[on]) {
      const id = `${key} ${ground}`;
      let art = cache.get(id);
      if (!art) cache.set(id, (art = make(ground)));
      used.set(art.name, art);
      names[card] = art.name;
      size = { w: art.width, h: art.height };
    }
    return { names, ...size };
  };
  const bodyKey = (figure: Figure, body: WidgetBody) => `${figure.front[0].d.slice(0, 24)} ${JSON.stringify(body)}`;
  return {
    used,
    icon: (name: ArtIcon, size: number, on: On) => pic(on, `${name} ${size}`, (g) => iconArt(name, size, g)),
    halves: (figure: Figure, body: WidgetBody) =>
      pic('plain', `medio ${bodyKey(figure, body)}`, (g) =>
        bodyArt(figure, body, g, { ...HALVES, sides: ['front', 'back'] }),
      ),
    wholes: (figure: Figure, body: WidgetBody) =>
      pic('plain', `entero ${bodyKey(figure, body)}`, (g) =>
        bodyArt(figure, body, g, { ...WHOLES, sides: ['front', 'back'], whole: true }),
      ),
    bust: (figure: Figure, body: WidgetBody, on: On) =>
      pic(on, `busto ${bodyKey(figure, body)}`, (g) => bustArt(figure, body, g, BUST)),
    /** La figura del ejercicio; null, si no tiene. Sirve sobre cualquier fondo. */
    exercise: (drawn: Drawn | undefined, size: number, on: On): Pic | null => {
      const image = pictureName(drawn);
      return image ? pic(on, `${image} ${size}`, () => imageArt(image, size)) : null;
    },
    route: (spans: number[][], size: number) =>
      pic('plain', `recorrido ${size} ${JSON.stringify(spans)}`, (g) => routeArt(spans, size, ROUTE[g]!)),
    parts: (parts: Parts, width: number, on: On, dull = false) =>
      pic(on, `barra ${width} ${dull} ${JSON.stringify(parts)}`, (g) => partsArt(parts, width, g as CardGround, dull)),
    logo: () => pic('plain', 'logo', (g) => markArt(MARK, ROUTE[g]!)),
    /** La marca enorme, asomada en la esquina. */
    bigMark: (size: number, right: number, bottom: number) =>
      pic('plain', `marca ${size}`, (g) => bigMarkArt(size, right, bottom, RAISED[g] ?? '#ffffff14')),
    trace: (sport: OutingSportId, size = 1): Pic => {
      const { names, ...all } = pic('red', `fondo ${sport} ${size}`, () => traceArt(sport, size));
      return { names: { red: names.red }, ...all };
    },
  };
}
export type Pictures = ReturnType<typeof pictures>;
