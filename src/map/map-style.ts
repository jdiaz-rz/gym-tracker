// El estilo del mapa, con las calles más claras: el oscuro original casi no las deja ver en la pantalla de un celular.
import { MAP } from './provider';

type Layer = { id: string; type: string; 'source-layer'?: string; paint?: Record<string, unknown> };
export type MapStyle = { layers: Layer[] } & Record<string, unknown>;

/** Colores por capa de los datos (OpenMapTiles, la que usan casi todos los proveedores). */
export function tuneStyle(style: MapStyle): MapStyle {
  return {
    ...style,
    layers: style.layers.map((layer) => {
      const from = layer['source-layer'];
      const paint = (change: Record<string, unknown>) => ({ ...layer, paint: { ...layer.paint, ...change } });
      if (layer.type === 'background') return paint({ 'background-color': '#101010' });
      if (from === 'water') return layer.type === 'fill' ? paint({ 'fill-color': '#1B2126' }) : layer;
      if (from === 'waterway') return paint({ 'line-color': '#232B31' });
      if (from === 'building') return paint({ 'fill-color': '#171717', 'fill-outline-color': '#212121' });
      // El original le pone un dibujo que el proveedor no manda.
      if (from === 'landcover')
        return layer.id === 'landcover_wood' ? { ...layer, paint: { 'fill-color': '#181C18' } } : layer;
      if (layer.id === 'landuse_park') return paint({ 'fill-color': '#181C18' });
      if (from === 'transportation' && layer.type === 'line') {
        if (layer.id.includes('rail')) return layer;
        if (layer.id.includes('casing')) return paint({ 'line-color': '#1D1D1D' });
        if (/motorway|major/.test(layer.id)) return paint({ 'line-color': '#484848' });
        return paint({ 'line-color': layer.id.includes('path') ? '#303030' : '#343434' });
      }
      if (layer.type === 'symbol' && layer.paint?.['text-color'])
        return paint({ 'text-color': '#8C8C8C', 'text-halo-color': 'rgba(12,12,12,0.85)' });
      return layer;
    }),
  };
}

let loaded: Promise<MapStyle> | null = null;

/** Se pide una vez por cada vez que se abre la app. */
export function loadStyle(): Promise<MapStyle> {
  if (!MAP) return Promise.reject(new Error('sin mapa'));
  loaded ??= fetch(MAP.styleUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`mapa ${r.status}`);
      return r.json() as Promise<MapStyle>;
    })
    .then(tuneStyle)
    .catch((e) => {
      loaded = null;
      throw e;
    });
  return loaded;
}
