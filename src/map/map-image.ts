// Una foto del mapa para poner debajo del recorrido, en el celular. En la web la hace `map-image.web.ts`.
import type { Frame } from '@/domain/map-frame';

import { loadStyle } from './map-style';

export async function drawMap(frame: Frame, light: boolean): Promise<string> {
  const style = await loadStyle(light);
  // Al usarlo y no al abrir la app: en Expo Go esta pieza no existe, y ahí solo falla el mapa.
  const { StaticMapImageManager } = await import('@maplibre/maplibre-react-native');
  return StaticMapImageManager.createImage({
    mapStyle: style,
    center: [frame.lon, frame.lat],
    zoom: frame.zoom,
    width: Math.round(frame.width),
    height: Math.round(frame.height),
    output: 'base64',
    logo: false,
  });
}
