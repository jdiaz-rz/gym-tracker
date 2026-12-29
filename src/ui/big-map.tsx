// El recorrido en grande, en un mapa que se mueve y se acerca. Sin las calles funciona igual, y sin internet.
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ComponentType, type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type Frame, type Place, frameOf } from '@/domain/map-frame';
import type { Piece } from '@/domain/outing-path';
import { useT } from '@/i18n';
import { type MapStyle, loadStyle, plainStyle } from '@/map/map-style';
import { MAP } from '@/map/provider';
import { useMapChoices } from '@/map/use-map-choices';
import type { MapMark, RouteMapProps } from '@/map/route-layers';
import { type Palette, contentWidth, space, touch, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { MapChips, MapTrouble } from '@/ui/map-parts';
import { Warning } from '@/ui/pieces';
import { Txt } from '@/ui/primitives';

/** Lo que el panel de abajo tapa del mapa, por sus esquinas redondas. */
const OVERLAP = 26;
/** Arriba flota el botón de volver. */
const PAD = { top: 100, right: 40, bottom: OVERLAP + 40, left: 40 };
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
  top,
  children,
  legend,
}: {
  pieces: Piece[];
  tail?: Place[];
  marks: Partial<Record<MapMark, Place>>;
  /** Mientras se graba: el mapa va detrás de este lugar hasta que la persona lo mueva. */
  follow?: Place;
  /** Al lado del botón de volver. */
  top?: ReactNode;
  /** Lo que va debajo del mapa. */
  children?: ReactNode;
  /** Qué es cada marca, con los colores del mapa. */
  legend?: (colors: Palette) => ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.record.map;
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const choices = useMapChoices();
  const m = choices.colors;
  const [attempt, setAttempt] = useState(0);
  const [moved, setMoved] = useState(false);
  // Al usarla y no al abrir la app: en Expo Go esta pieza no existe, y ahí solo falla esta pantalla.
  const [piece, setPiece] = useState<{ Map: ComponentType<RouteMapProps> | null } | null>(null);
  const shown = useShown();
  useEffect(() => {
    let alive = true;
    import('@/map/route-map').then(
      (m) => alive && setPiece({ Map: m.default }),
      () => alive && setPiece({ Map: null }),
    );
    return () => {
      alive = false;
    };
  }, []);
  const streets = useStreets(choices.on, m.light, attempt);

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
        style={{ flex: 1, minHeight: 200, overflow: 'hidden', backgroundColor: m.tone('#101010') }}>
        {piece && !RouteMap ? <Warning style={{ margin: space.xl }}>{k.broken}</Warning> : null}
        {!piece ? <ActivityIndicator style={{ flex: 1 }} color={c.textMuted} /> : null}
        {RouteMap && shown && start && size.width > 0 ? (
          <RouteMap
            mapStyle={streets.style}
            pieces={pieces}
            tail={tail}
            marks={marks}
            colors={{
              line: m.tone(streets.state === 'ready' ? '#F2F2F2' : '#A3A3A3'),
              fast: m.tone('#E03131'),
              gap: m.warning,
              ink: m.text,
              ground: m.surface,
            }}
            start={start}
            target={target}
            onMoved={() => setMoved(true)}
          />
        ) : null}
        <View style={{ position: 'absolute', right: space.lg, bottom: OVERLAP + space.md }}>
          <RoundButton
            icon={follow ? 'center' : 'expand'}
            label={follow ? k.here : k.all}
            onPress={() => setMoved(false)}
          />
        </View>
      </View>
      {/* La hora y la batería van sobre el mapa. */}
      <StatusBar style={m.light ? 'dark' : 'light'} />
      <MapTop>{top}</MapTop>
      <View
        style={{
          marginTop: -OVERLAP,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          borderWidth: 1,
          borderBottomWidth: 0,
          borderColor: c.tone('#333333'),
          backgroundColor: c.surface,
        }}>
        <View
          style={[
            contentWidth,
            { paddingTop: 18, paddingHorizontal: 20, paddingBottom: insets.bottom + space.lg, gap: space.lg },
          ]}>
          {children}
          {legend?.(m)}
          <MapTrouble state={streets.state} onRetry={() => setAttempt((n) => n + 1)} />
          <View style={{ paddingTop: space.lg, borderTopWidth: 1, borderTopColor: c.border }}>
            <MapChips choices={choices} live={!!follow} />
            {streets.state === 'ready' && MAP ? (
              <Pressable accessibilityRole="link" onPress={() => Linking.openURL(MAP!.creditUrl)}>
                <Txt variant="small" style={{ paddingTop: 10, color: c.textFaint, fontSize: 11, lineHeight: 15 }}>
                  {MAP.credit}
                </Txt>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

/** Lo que flota arriba del mapa: volver y, mientras se graba, cómo va. */
export function MapTop({ children }: { children?: ReactNode }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        top: insets.top + space.md,
        left: space.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        pointerEvents: 'box-none',
      }}>
      <RoundButton
        icon="back"
        label={t.common.back}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      {children}
    </View>
  );
}

/** Un letrero que flota al lado del botón de volver. */
export function MapPill({ children }: { children: ReactNode }) {
  const c = useTheme();
  return (
    <View
      style={{
        height: touch,
        paddingHorizontal: 18,
        borderRadius: touch / 2,
        borderWidth: 1,
        borderColor: c.tone('#333333'),
        backgroundColor: c.surface,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}>
      {children}
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        borderRadius: touch / 2,
        borderWidth: 1,
        borderColor: c.tone('#333333'),
        backgroundColor: c.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}>
      <Icon name={icon} size={24} />
    </Pressable>
  );
}
