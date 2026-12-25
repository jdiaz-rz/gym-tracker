// El recorrido en un mapa que se mueve y se acerca con los dedos, en el celular. En la web lo hace `route-map.web.tsx`.
import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  type LayerProps,
  Map as MapLibre,
  type MapProps,
} from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';

import { MAX_MAP_ZOOM } from '@/domain/map-frame';

import { type RouteMapProps, marksData, piecesData, routeLayers, tailData } from './route-layers';

export default function RouteMap(props: RouteMapProps) {
  const { mapStyle, pieces, tail, marks, colors, start, target, onMoved } = props;
  const camera = useRef<CameraRef>(null);
  const layers = routeLayers(colors);
  const { lat, lon, zoom } = target ?? {};
  useEffect(() => {
    // Recién abierto ya está mirando ahí, y la pieza todavía puede no estar lista.
    if (lat === undefined || lon === undefined) return;
    try {
      camera.current?.easeTo({ center: [lon, lat], zoom, duration: 600 });
    } catch {}
  }, [lat, lon, zoom]);
  const draw = (list: readonly unknown[]) =>
    (list as (LayerProps & { id: string })[]).map((layer) => <Layer key={layer.id} {...layer} />);
  return (
    <MapLibre
      // La otra forma de dibujar deja un hueco negro mientras cambia la pantalla.
      androidView="texture"
      mapStyle={mapStyle as unknown as MapProps['mapStyle']}
      attribution={false}
      logo={false}
      compass={false}
      touchRotate={false}
      touchPitch={false}
      onRegionWillChange={(e) => e.nativeEvent.userInteraction && onMoved()}>
      <Camera
        ref={camera}
        initialViewState={{ center: [start.lon, start.lat], zoom: start.zoom }}
        maxZoom={MAX_MAP_ZOOM}
      />
      <GeoJSONSource id="fortka-pieces" data={piecesData(pieces)}>
        {draw(layers.pieces)}
      </GeoJSONSource>
      <GeoJSONSource id="fortka-tail" data={tailData(tail)}>
        {draw(layers.tail)}
      </GeoJSONSource>
      <GeoJSONSource id="fortka-marks" data={marksData(marks)}>
        {draw(layers.marks)}
      </GeoJSONSource>
    </MapLibre>
  );
}
