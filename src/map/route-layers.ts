// El recorrido como capas del mapa que se mueve. Es lo mismo en el celular y en la web; cada uno lo pinta con su pieza.
import type { Frame, Place } from '@/domain/map-frame';
import type { Piece } from '@/domain/outing-path';

import type { MapStyle } from './map-style';

export type MapMark = 'begin' | 'end' | 'here';
export type MapColors = { line: string; fast: string; gap: string; ink: string; ground: string };
/** A dónde mirar. Sin `zoom` se queda con el acercamiento que tenga. */
export type MapTarget = Place & { zoom?: number };

export type RouteMapProps = {
  mapStyle: MapStyle;
  /** Lo que ya no cambia. */
  pieces: Piece[];
  /** Lo que crece mientras se graba: va aparte para no mandar todo el camino en cada punto. */
  tail: Place[];
  marks: Partial<Record<MapMark, Place>>;
  colors: MapColors;
  start: Frame;
  /** Cada valor nuevo mueve el mapa; en null se queda donde lo dejó la persona. */
  target: MapTarget | null;
  /** La persona lo movió con el dedo. */
  onMoved: () => void;
};

const at = (p: Place): [number, number] => [p.lon, p.lat];
const collection = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features,
});
const line = (points: Place[], fast = false, gap = false): GeoJSON.Feature => ({
  type: 'Feature',
  properties: { fast, gap },
  geometry: { type: 'LineString', coordinates: points.map(at) },
});

export const piecesData = (pieces: Piece[]) =>
  collection(pieces.filter((p) => p.points.length > 1).map((p) => line(p.points, p.fast, p.gap)));

export const tailData = (tail: Place[]) => collection(tail.length > 1 ? [line(tail)] : []);

export const marksData = (marks: RouteMapProps['marks']) =>
  collection(
    (['begin', 'end', 'here'] as const).flatMap((mark) => {
      const place = marks[mark];
      if (!place) return [];
      return [{ type: 'Feature', properties: { mark }, geometry: { type: 'Point', coordinates: at(place) } } as const];
    }),
  );

const ROUND = { 'line-cap': 'round', 'line-join': 'round' } as const;

/** De abajo hacia arriba: lo rápido tapa a lo demás, para que en una pista no lo esconda otra vuelta. */
export function routeLayers(c: MapColors) {
  const dot = (mark: MapMark, fill: string, edge: string, radius: number, width: number) =>
    ({
      id: `fortka-${mark}`,
      source: 'fortka-marks',
      type: 'circle',
      filter: ['==', ['get', 'mark'], mark],
      paint: {
        'circle-radius': radius,
        'circle-color': fill,
        'circle-stroke-color': edge,
        'circle-stroke-width': width,
      },
    }) as const;
  return {
    pieces: [
      {
        id: 'fortka-line',
        source: 'fortka-pieces',
        type: 'line',
        filter: ['all', ['==', ['get', 'fast'], false], ['==', ['get', 'gap'], false]],
        layout: ROUND,
        paint: { 'line-color': c.line, 'line-width': 4 },
      },
      {
        id: 'fortka-gap',
        source: 'fortka-pieces',
        type: 'line',
        filter: ['==', ['get', 'gap'], true],
        // De largo cero y punta redonda: puntos.
        layout: ROUND,
        paint: { 'line-color': c.gap, 'line-width': 4, 'line-dasharray': [0, 2.2] },
      },
      {
        id: 'fortka-fast',
        source: 'fortka-pieces',
        type: 'line',
        filter: ['==', ['get', 'fast'], true],
        layout: ROUND,
        paint: { 'line-color': c.fast, 'line-width': 5.5 },
      },
    ],
    tail: [
      {
        id: 'fortka-tail',
        source: 'fortka-tail',
        type: 'line',
        layout: ROUND,
        paint: { 'line-color': c.line, 'line-width': 4 },
      },
    ],
    marks: [
      dot('end', c.ink, c.ground, 6, 2),
      dot('begin', c.ground, c.ink, 5, 3),
      dot('here', c.fast, '#FFFFFF', 8, 3),
    ],
  } as const;
}
