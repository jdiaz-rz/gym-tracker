// El recorrido en un mapa que se mueve y se acerca, en la web.
import maplibre, { type GeoJSONSource, type LayerSpecification, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';

import { MAX_MAP_ZOOM } from '@/domain/map-frame';

import { type RouteMapProps, marksData, piecesData, routeLayers, tailData } from './route-layers';

export default function RouteMap(props: RouteMapProps) {
  const { mapStyle, pieces, tail, marks, colors, start, target, onMoved } = props;
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibre.Map | null>(null);
  const first = useRef({ start, onMoved });
  useEffect(() => {
    first.current.onMoved = onMoved;
  }, [onMoved]);

  useEffect(() => {
    const { lat, lon, zoom } = first.current.start;
    const made = new maplibre.Map({
      container: box.current!,
      center: [lon, lat],
      zoom,
      maxZoom: MAX_MAP_ZOOM,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    });
    made.touchZoomRotate.disableRotation();
    // Si ya se estaba moviendo solo, `movestart` no vuelve a salir: por eso se escucha cada gesto.
    for (const gesture of ['dragstart', 'zoomstart'] as const)
      made.on(gesture, (e) => e.originalEvent && first.current.onMoved());
    setMap(made);
    return () => made.remove();
  }, []);

  // El recorrido va dentro del estilo: al cambiarlo, el mapa solo toca lo que cambió.
  const layers = routeLayers(colors);
  const data = { pieces: piecesData(pieces), tail: tailData(tail), marks: marksData(marks) };
  const drawn = useRef<unknown>(null);
  useEffect(() => {
    if (!map) return;
    const look = JSON.stringify([mapStyle, layers]);
    if (drawn.current === look && map.getSource('fortka-tail')) {
      for (const [id, value] of Object.entries(data))
        (map.getSource(`fortka-${id}`) as GeoJSONSource | undefined)?.setData(value);
      return;
    }
    drawn.current = look;
    const style = mapStyle as unknown as StyleSpecification;
    map.setStyle({
      ...style,
      sources: {
        ...style.sources,
        ...Object.fromEntries(
          Object.entries(data).map(([id, value]) => [`fortka-${id}`, { type: 'geojson', data: value }]),
        ),
      },
      layers: [...style.layers, ...(Object.values(layers).flat() as unknown as LayerSpecification[])],
    });
  });

  const { lat, lon, zoom } = target ?? {};
  useEffect(() => {
    if (map && lat !== undefined && lon !== undefined)
      map.easeTo({ center: [lon, lat], ...(zoom === undefined ? null : { zoom }), duration: 600 });
  }, [map, lat, lon, zoom]);

  return <div ref={box} style={{ width: '100%', height: '100%' }} />;
}
