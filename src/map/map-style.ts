// El estilo del mapa, oscuro o claro, a partir del oscuro del proveedor: el original casi no deja ver las calles en la
// pantalla de un celular.
import { MAP } from './provider';

type Layer = { id: string; type: string; 'source-layer'?: string; paint?: Record<string, unknown> };
export type MapStyle = { layers: Layer[] } & Record<string, unknown>;

const DARK = {
  ground: '#101010',
  water: '#1B2126',
  river: '#232B31',
  building: '#171717',
  buildingEdge: '#212121',
  green: '#181C18',
  casing: '#1D1D1D',
  major: '#484848',
  minor: '#343434',
  path: '#303030',
  label: '#8C8C8C',
  halo: 'rgba(12,12,12,0.85)',
};
const LIGHT: typeof DARK = {
  ground: '#F9F9F9',
  water: '#CDDFEA',
  river: '#C3D7E4',
  building: '#F0F0F0',
  buildingEdge: '#E4E4E4',
  green: '#E6EDE4',
  casing: '#EDEDED',
  major: '#BCBCBC',
  minor: '#D8D8D8',
  path: '#D2D2D2',
  label: '#6A6A6A',
  halo: 'rgba(249,249,249,0.85)',
};

/** Colores por capa de los datos (OpenMapTiles, la que usan casi todos los proveedores). */
export function tuneStyle(style: MapStyle, light = false): MapStyle {
  const c = light ? LIGHT : DARK;
  return {
    ...style,
    layers: style.layers.map((layer) => {
      const from = layer['source-layer'];
      const paint = (change: Record<string, unknown>) => ({ ...layer, paint: { ...layer.paint, ...change } });
      if (layer.type === 'background') return paint({ 'background-color': c.ground });
      if (from === 'water') return layer.type === 'fill' ? paint({ 'fill-color': c.water }) : layer;
      if (from === 'waterway') return paint({ 'line-color': c.river });
      if (from === 'building') return paint({ 'fill-color': c.building, 'fill-outline-color': c.buildingEdge });
      // El original le pone un dibujo que el proveedor no manda.
      if (layer.id === 'landcover_wood') return { ...layer, paint: { 'fill-color': c.green } };
      if (layer.id === 'landuse_park') return paint({ 'fill-color': c.green });
      if (from === 'transportation' && layer.type === 'line') {
        if (layer.id.includes('rail'))
          return light ? paint({ 'line-color': layer.id.includes('dash') ? c.ground : c.minor }) : layer;
        if (layer.id.includes('casing')) return paint({ 'line-color': c.casing });
        if (/motorway|major/.test(layer.id)) return paint({ 'line-color': c.major });
        return paint({ 'line-color': layer.id.includes('path') ? c.path : c.minor });
      }
      if (layer.type === 'symbol' && layer.paint?.['text-color'])
        return paint({ 'text-color': c.label, 'text-halo-color': c.halo });
      // Lo que falta (pistas, límites, zonas) es casi negro en el original.
      if (light && layer.type === 'fill') return paint({ 'fill-color': c.ground });
      if (light && layer.type === 'line') return paint({ 'line-color': c.minor });
      return layer;
    }),
  };
}

/** Solo el fondo, sin calles: no le pide nada a nadie y funciona sin internet. */
export function plainStyle(light: boolean): MapStyle {
  const color = (light ? LIGHT : DARK).ground;
  const ground = { id: 'fondo', type: 'background', paint: { 'background-color': color } };
  return { version: 8, sources: {}, layers: [ground] };
}

let loaded: Promise<MapStyle> | null = null;

/** Se pide una vez por cada vez que se abre la app. */
export async function loadStyle(light: boolean): Promise<MapStyle> {
  if (!MAP) throw new Error('sin mapa');
  loaded ??= fetch(MAP.styleUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`mapa ${r.status}`);
      return r.json() as Promise<MapStyle>;
    })
    .catch((e) => {
      loaded = null;
      throw e;
    });
  return tuneStyle(await loaded, light);
}
