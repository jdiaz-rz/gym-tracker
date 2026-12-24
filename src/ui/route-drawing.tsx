// Dibujo de un recorrido, con o sin mapa debajo: el camino con el norte arriba, lo más rápido en rojo, el inicio y el final.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { getMapOn, saveMapOn } from '@/db/outings';
import { frameOf, placeIn } from '@/domain/map-frame';
import { type PathPoint, paintPath } from '@/domain/outing-path';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { useMapImage } from '@/map/use-map-image';
import { space, useTheme } from '@/theme';
import { MapSwitch, MapTrouble } from '@/ui/map-parts';
import { Card, Txt } from '@/ui/primitives';

const HEIGHT = 290;
const PAD = { top: 20, right: 20, bottom: 20, left: 20 };
const SLOW = '#A3A3A3';
/** Encima del mapa, casi blanco: las calles también son grises. */
const SLOW_ON_MAP = '#F2F2F2';
const FAST = '#E03131';

export function RouteDrawing({ path }: { path: PathPoint[][] }) {
  const c = useTheme();
  const k = useT().record.route;
  const [width, setWidth] = useState(0);
  const db = useSQLiteContext();
  const [mapOn, setMapOn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    if (MAP) getMapOn(db).then((on) => alive && setMapOn(on));
    return () => {
      alive = false;
    };
  }, [db]);

  const pieces = paintPath(path);
  const frame = frameOf(
    pieces.flatMap((p) => p.points),
    width,
    HEIGHT,
    PAD,
  );
  const map = useMapImage(mapOn ? frame : null, attempt);
  const lines = frame ? placeIn(frame, pieces) : [];
  const begin = lines[0]?.points[0];
  const end = lines.at(-1)?.points.at(-1);
  const hasFast = lines.some((l) => l.fast);
  const text = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={k.label}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT, borderRadius: 16, overflow: 'hidden', backgroundColor: '#101010' }}>
        {map.uri ? <Image source={{ uri: map.uri }} style={{ position: 'absolute', width, height: HEIGHT }} /> : null}
        {width > 0 ? (
          <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
            {/* Lo rápido va encima, para que en una pista no lo tape otra vuelta. */}
            {[false, true].flatMap((fast) =>
              lines
                .filter((l) => l.fast === fast)
                .map((l, i) => (
                  <Polyline
                    key={`${fast}${i}`}
                    points={text(l.points)}
                    fill="none"
                    stroke={fast ? FAST : map.uri ? SLOW_ON_MAP : SLOW}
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
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
        <Legend text={k.begin} style={{ borderRadius: 6, borderWidth: 2.5, borderColor: c.text }} />
        <Legend text={k.end} style={{ borderRadius: 6, backgroundColor: c.text }} />
        {hasFast ? (
          <Legend text={k.fast} style={{ width: 18, height: 6, borderRadius: 3, backgroundColor: FAST }} />
        ) : null}
      </View>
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

function Legend({ text, style }: { text: string; style: object }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={[{ width: 12, height: 12 }, style]} />
      <Txt variant="small" muted>
        {text}
      </Txt>
    </View>
  );
}
