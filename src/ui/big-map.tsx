// El recorrido en grande, en un mapa que se mueve y se acerca. Sin las calles funciona igual, y sin internet.
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentType, type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMapOn, saveMapOn } from '@/db/outings';
import { type Frame, type Place, frameOf } from '@/domain/map-frame';
import type { Piece } from '@/domain/outing-path';
import { useT } from '@/i18n';
import { type MapStyle, loadStyle, plainStyle } from '@/map/map-style';
import { MAP } from '@/map/provider';
import type { MapMark, RouteMapProps } from '@/map/route-layers';
import { contentWidth, space, useTheme } from '@/theme';
import { MapSwitch, MapTrouble } from '@/ui/map-parts';
import { Warning } from '@/ui/pieces';
import { SmallButton, Txt } from '@/ui/primitives';

const PAD = { top: 40, right: 40, bottom: 56, left: 40 };
/** Mientras se graba se ven unas cuadras alrededor. */
const FOLLOW_ZOOM = 16;

/** Con la pantalla apagada el mapa se quita: no gasta batería y al volver aparece donde va la persona. */
function useShown(): boolean {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const watch = AppState.addEventListener('change', (state) => setShown(state !== 'background'));
    return () => watch.remove();
  }, []);
  return shown;
}

/** Las calles, si están prendidas; mientras llegan o si fallan, el fondo solo. */
function useStreets(on: boolean, light: boolean, attempt: number) {
  const key = on ? `${light}#${attempt}` : null;
  const [got, setGot] = useState<{ key: string; style: MapStyle | null } | null>(null);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    loadStyle(light).then(
      (style) => alive && setGot({ key, style }),
      () => alive && setGot({ key, style: null }),
    );
    return () => {
      alive = false;
    };
  }, [key, light]);
  const [plain, setPlain] = useState({ light, style: plainStyle(light) });
  if (plain.light !== light) setPlain({ light, style: plainStyle(light) });
  if (!key) return { state: 'off', style: plain.style } as const;
  if (got?.key !== key) return { state: 'loading', style: plain.style } as const;
  return got.style
    ? ({ state: 'ready', style: got.style } as const)
    : ({ state: 'failed', style: plain.style } as const);
}

export function BigMap({
  pieces,
  tail = [],
  marks,
  follow,
  children,
}: {
  pieces: Piece[];
  tail?: Place[];
  marks: Partial<Record<MapMark, Place>>;
  /** Mientras se graba: el mapa va detrás de este lugar hasta que la persona lo mueva. */
  follow?: Place;
  /** Lo que va debajo del mapa. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.record.map;
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [on, setOn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [moved, setMoved] = useState(false);
  // Al usarla y no al abrir la app: en Expo Go esta pieza no existe, y ahí solo falla esta pantalla.
  const [piece, setPiece] = useState<{ Map: ComponentType<RouteMapProps> | null } | null>(null);
  const shown = useShown();
  useEffect(() => {
    let alive = true;
    if (MAP) getMapOn(db).then((value) => alive && setOn(value));
    import('@/map/route-map').then(
      (m) => alive && setPiece({ Map: m.default }),
      () => alive && setPiece({ Map: null }),
    );
    return () => {
      alive = false;
    };
  }, [db]);
  const streets = useStreets(on, c.light, attempt);

  const whole = frameOf(
    pieces.flatMap((p) => p.points),
    size.width,
    size.height,
    PAD,
  );
  const start: Frame | null = follow ? { ...follow, zoom: FOLLOW_ZOOM, ...size } : whole;
  const target = moved ? null : follow ? follow : whole;
  const RouteMap = piece?.Map;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        accessibilityLabel={k.label}
        style={{ flex: 1, minHeight: 200, overflow: 'hidden', backgroundColor: c.tone('#101010') }}>
        {piece && !RouteMap ? <Warning style={{ margin: space.xl }}>{k.broken}</Warning> : null}
        {!piece ? <ActivityIndicator style={{ flex: 1 }} color={c.textMuted} /> : null}
        {RouteMap && shown && start && size.width > 0 ? (
          <RouteMap
            mapStyle={streets.style}
            pieces={pieces}
            tail={tail}
            marks={marks}
            colors={{
              line: c.tone(streets.state === 'ready' ? '#F2F2F2' : '#A3A3A3'),
              fast: c.tone('#E03131'),
              ink: c.text,
              ground: c.surface,
            }}
            start={start}
            target={target}
            onMoved={() => setMoved(true)}
          />
        ) : null}
        {moved ? (
          <View style={{ position: 'absolute', right: space.md, bottom: space.md }}>
            <SmallButton
              light
              icon={follow ? 'map' : 'expand'}
              title={follow ? k.here : k.all}
              onPress={() => setMoved(false)}
            />
          </View>
        ) : null}
      </View>
      <View style={[contentWidth, { paddingHorizontal: space.xl, paddingBottom: insets.bottom + space.sm }]}>
        {streets.state === 'ready' && MAP ? (
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(MAP!.creditUrl)}>
            <Txt variant="small" style={{ paddingTop: 6, color: c.textFaint, fontSize: 11, lineHeight: 15 }}>
              {MAP.credit}
            </Txt>
          </Pressable>
        ) : null}
        <View style={{ paddingTop: space.md, gap: space.md }}>
          {children}
          <MapTrouble state={streets.state} onRetry={() => setAttempt((n) => n + 1)} />
        </View>
        <MapSwitch
          on={on}
          big={follow ? 'live' : 'saved'}
          onChange={(value) => {
            setOn(value);
            saveMapOn(db, value);
          }}
        />
      </View>
    </View>
  );
}
