// Dibujo de un recorrido, con o sin mapa debajo: el camino con el norte arriba, lo más rápido en rojo, el inicio y el final.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { getMapOn, saveMapOn } from '@/db/outings';
import { frameOf, placeIn } from '@/domain/map-frame';
import { type PathPoint, paintPath } from '@/domain/outing-path';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { useMapImage } from '@/map/use-map-image';
import { radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { MapSwitch, MapTrouble, RouteLegend } from '@/ui/map-parts';
import { Card, Txt } from '@/ui/primitives';

const HEIGHT = 290;
const PAD = { top: 20, right: 20, bottom: 20, left: 20 };

export function RouteDrawing({ path, onOpen }: { path: PathPoint[][]; onOpen: () => void }) {
  const c = useTheme();
  const k = useT().record;
  const fastColor = c.tone('#E03131');
  const [width, setWidth] = useState(0);
  const db = useSQLiteContext();
  const [mapOn, setMapOn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Cada vez que se vuelve aquí: el mapa en grande también lo prende y lo apaga.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      if (MAP) getMapOn(db).then((on) => alive && setMapOn(on));
      return () => {
        alive = false;
      };
    }, [db]),
  );

  const pieces = paintPath(path);
  const frame = frameOf(
    pieces.flatMap((p) => p.points),
    width,
    HEIGHT,
    PAD,
  );
  const map = useMapImage(mapOn ? frame : null, attempt, c.light);
  const lines = frame ? placeIn(frame, pieces) : [];
  const begin = lines[0]?.points[0];
  const end = lines.at(-1)?.points.at(-1);
  const text = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${k.route.label}. ${k.map.open}`}
        onPress={onOpen}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT, borderRadius: 16, overflow: 'hidden', backgroundColor: c.tone('#101010') }}>
        {map.uri ? <Image source={{ uri: map.uri }} style={{ position: 'absolute', width, height: HEIGHT }} /> : null}
        {width > 0 ? (
          <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
            {/* Sobre el mapa, lo demás resalta más: las calles también son grises. Lo rápido va encima, para que en una pista no lo tape otra vuelta. */}
            {[false, true].flatMap((fast) =>
              lines
                .filter((l) => l.fast === fast)
                .map((l, i) => (
                  <Polyline
                    key={`${fast}${i}`}
                    points={text(l.points)}
                    fill="none"
                    stroke={fast ? fastColor : c.tone(map.uri ? '#F2F2F2' : '#A3A3A3')}
                    strokeWidth={fast ? 5.5 : 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )),
            )}
            {end ? <Circle cx={end[0]} cy={end[1]} r={7} fill={c.text} stroke={c.surface} strokeWidth={2} /> : null}
            {begin ? (
              <Circle cx={begin[0]} cy={begin[1]} r={6} fill={c.surface} stroke={c.text} strokeWidth={3} />
            ) : null}
          </Svg>
        ) : null}
        <View
          style={{
            position: 'absolute',
            right: space.sm,
            bottom: space.sm,
            padding: 9,
            borderRadius: radius.sm,
            backgroundColor: c.surfaceRaised,
          }}>
          <Icon name="expand" size={18} />
        </View>
      </Pressable>
      <RouteLegend fast={lines.some((l) => l.fast)} />
      {map.uri && MAP ? (
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(MAP!.creditUrl)}>
          <Txt variant="small" style={{ color: c.textFaint, fontSize: 11, lineHeight: 15 }}>
            {MAP.credit}
          </Txt>
        </Pressable>
      ) : null}
      <MapTrouble state={map.state} onRetry={() => setAttempt((n) => n + 1)} />
      {MAP ? (
        <View style={{ marginBottom: -space.md, borderTopWidth: 1, borderTopColor: c.border }}>
          <MapSwitch
            on={mapOn}
            onChange={(on) => {
              setMapOn(on);
              saveMapOn(db, on);
            }}
          />
        </View>
      ) : null}
    </Card>
  );
}
