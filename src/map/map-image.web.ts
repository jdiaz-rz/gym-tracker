// Una foto del mapa para poner debajo del recorrido, en la web.
import type { StyleSpecification } from 'maplibre-gl';

import type { Frame } from '@/domain/map-frame';

import { loadStyle } from './map-style';

export async function drawMap(frame: Frame, light: boolean): Promise<string> {
  const [style, { default: maplibre }] = await Promise.all([loadStyle(light), import('maplibre-gl')]);
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:-9999px;top:0;width:${frame.width}px;height:${frame.height}px`;
  document.body.appendChild(box);
  const map = new maplibre.Map({
    container: box,
    style: style as unknown as StyleSpecification,
    center: [frame.lon, frame.lat],
    zoom: frame.zoom,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    pixelRatio: 3,
    canvasContextAttributes: { preserveDrawingBuffer: true },
  });
  try {
    // Si un pedazo no llega, el mapa igual termina, pero con huecos: se toma como fallido.
    await new Promise((done, fail) => {
      map.once('idle', done);
      map.once('error', (e) => fail(e.error));
    });
    return map.getCanvas().toDataURL('image/png');
  } finally {
    map.remove();
    box.remove();
  }
}
