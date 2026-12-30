// Dibujo de un recorrido, con o sin mapa debajo: el camino con el norte arriba, lo más rápido en rojo, el inicio y el final.
import { type ReactNode, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { frameOf, placeIn } from '@/domain/map-frame';
import { type PathPoint, type Piece, paintPath } from '@/domain/outing-path';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { useMapChoices } from '@/map/use-map-choices';
import { useMapImage } from '@/map/use-map-image';
import { radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { type KnownWay, KnownWayAsk, KnownWaySwitch } from '@/ui/known-way';
import { MapSwitches, MapTrouble, RouteLegend } from '@/ui/map-parts';
import { Card, Txt } from '@/ui/primitives';

const HEIGHT = 290;
const PAD = { top: 20, right: 20, bottom: 20, left: 20 };

export function RouteDrawing({
  path,
  height = HEIGHT,
  below,
  known,
  onOpen,
}: {
  path: PathPoint[][];
  height?: number;
  /** Lo que va debajo del dibujo en lugar de lo que es cada marca. */
  below?: ReactNode;
  /** El camino de otra salida con que se puede completar lo que falta. */
  known?: KnownWay;
  /** Verlo en grande. */
  onOpen?: () => void;
}) {
  const c = useTheme();
  const k = useT().record;
  const [width, setWidth] = useState(0);
  const choices = useMapChoices();
  const m = choices.colors;
  const [attempt, setAttempt] = useState(0);

  const pieces = paintPath(path);
  const asking = known?.offer && !known.offer.refused ? { ...known, offer: known.offer } : null;
  const others: Piece[] = (asking?.offer.fills ?? []).map((f) => ({ fast: false, gap: true, points: f.points }));
  const frame = frameOf(
    [...pieces, ...others].flatMap((p) => p.points),
    width,
    height,
    PAD,
  );
  const map = useMapImage(choices.on ? frame : null, attempt, m.light);
  const lines = frame ? placeIn(frame, pieces) : [];
  const begin = lines[0]?.points[0];
  const end = lines.at(-1)?.points.at(-1);
  const text = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Pressable
        accessibilityRole={onOpen ? 'button' : 'image'}
        accessibilityLabel={onOpen ? `${k.route.label}. ${k.map.open}` : k.route.label}
        disabled={!onOpen}
        onPress={onOpen}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: m.tone('#101010') }}>
        {map.uri ? <Image source={{ uri: map.uri }} style={{ position: 'absolute', width, height }} /> : null}
        {width > 0 ? (
          <Svg width={width} height={height} style={{ position: 'absolute' }}>
            {(frame ? placeIn(frame, others) : []).map((l, i) => (
              <Polyline
                key={i}
                points={text(l.points)}
                fill="none"
                stroke={m.text}
                strokeWidth={4}
                strokeDasharray="0.1 8"
                strokeLinecap="round"
              />
            ))}
            {/* Sobre el mapa, lo demás resalta más: las calles también son grises. Lo rápido va encima, para que en una pista no lo tape otra vuelta. */}
            {[false, true].flatMap((fast) =>
              lines
                .filter((l) => l.fast === fast)
                .map((l, i) => (
                  <Polyline
                    key={`${fast}${i}`}
                    points={text(l.points)}
                    fill="none"
                    stroke={fast ? m.tone('#E03131') : l.gap ? m.warning : m.tone(map.uri ? '#F2F2F2' : '#A3A3A3')}
                    strokeWidth={fast ? 5.5 : 4}
                    strokeDasharray={l.gap ? '0.1 8' : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )),
            )}
            {end ? <Circle cx={end[0]} cy={end[1]} r={7} fill={m.text} stroke={m.surface} strokeWidth={2} /> : null}
            {begin ? (
              <Circle cx={begin[0]} cy={begin[1]} r={6} fill={m.surface} stroke={m.text} strokeWidth={3} />
            ) : null}
          </Svg>
        ) : null}
        {onOpen ? (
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
        ) : null}
      </Pressable>
      {below ?? (
        <RouteLegend
          pieces={pieces}
          colors={m}
          ask={asking ? <KnownWayAsk {...asking} colors={m} /> : undefined}
          change={known ? <KnownWaySwitch {...known} filled={path.flat().some((p) => p.filled)} /> : undefined}
        />
      )}
      {map.uri && MAP ? (
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(MAP!.creditUrl)}>
          <Txt variant="small" style={{ color: c.textFaint, fontSize: 11, lineHeight: 15 }}>
            {MAP.credit}
          </Txt>
        </Pressable>
      ) : null}
      <MapTrouble state={map.state} onRetry={() => setAttempt((n) => n + 1)} />
      {MAP && onOpen ? (
        <View style={{ marginBottom: -space.md, borderTopWidth: 1, borderTopColor: c.border }}>
          <MapSwitches choices={choices} />
        </View>
      ) : null}
    </Card>
  );
}
