// Qué pedazo del mundo cabe en un cuadro y en qué punto del cuadro cae cada lugar. Es la misma cuenta que hacen los
// mapas (Mercator, mosaicos de 512), para que el recorrido calce encima del mapa. Funciones puras.
import type { PathPoint, Piece } from './outing-path';

export type Place = { lat: number; lon: number };
export type Pad = { top: number; right: number; bottom: number; left: number };
/** El centro y el acercamiento del mapa que llena un cuadro de `width` × `height`. */
export type Frame = Place & { zoom: number; width: number; height: number };

const TILE = 512;
/** Un recorrido diminuto no se agranda hasta llenar el cuadro: se vería el error del GPS. */
const MAX_ZOOM = 17;
/** Hasta dónde se puede acercar con los dedos. */
export const MAX_MAP_ZOOM = 19;

/** Un lugar en el mundo plano, de 0 a 1, con el norte arriba. */
function flat({ lat, lon }: Place): [number, number] {
  const r = (lat * Math.PI) / 180;
  return [lon / 360 + 0.5, 0.5 - Math.log(Math.tan(Math.PI / 4 + r / 2)) / (2 * Math.PI)];
}

function round([x, y]: [number, number]): Place {
  return {
    lat: ((2 * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - Math.PI / 2) * 180) / Math.PI,
    lon: (x - 0.5) * 360,
  };
}

/** El cuadro donde caben todos los lugares, dejando libres los bordes `pad`. */
export function frameOf(places: Place[], width: number, height: number, pad: Pad): Frame | null {
  if (!places.length || width <= 0 || height <= 0) return null;
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of places) {
    const [x, y] = flat(p);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const inner = { w: width - pad.left - pad.right, h: height - pad.top - pad.bottom };
  const scale = Math.min(inner.w / (right - left), inner.h / (bottom - top), TILE * 2 ** MAX_ZOOM);
  // El recorrido va en la mitad de lo que queda libre, que no siempre es la mitad del cuadro.
  const middle: [number, number] = [
    (left + right) / 2 + (width / 2 - pad.left - inner.w / 2) / scale,
    (top + bottom) / 2 + (height / 2 - pad.top - inner.h / 2) / scale,
  ];
  return { ...round(middle), zoom: Math.log2(scale / TILE), width, height };
}

/** Los tramos del recorrido en puntos del cuadro. */
export function placeIn(frame: Frame, pieces: Piece[]): { fast: boolean; gap: boolean; points: [number, number][] }[] {
  const [cx, cy] = flat(frame);
  const scale = TILE * 2 ** frame.zoom;
  return pieces.map((piece) => ({
    fast: piece.fast,
    gap: piece.gap === true,
    points: piece.points.map((p) => {
      const [x, y] = flat(p);
      return [frame.width / 2 + (x - cx) * scale, frame.height / 2 + (y - cy) * scale];
    }),
  }));
}

/** Cuánto se quita al inicio y al final de lo que se comparte, para no mostrar dónde vive la persona. */
export const HIDDEN_END_M = 200;

/** El recorrido sin sus puntas. Vacío si no queda nada que mostrar. */
export function hideEnds(path: PathPoint[][], meters = HIDDEN_END_M): PathPoint[][] {
  const total = path.at(-1)?.at(-1)?.m ?? 0;
  return path
    .map((span) => span.filter((p) => p.m >= meters && p.m <= total - meters))
    .filter((span) => span.length > 1);
}
