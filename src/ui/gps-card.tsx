// La tarjeta roja de Registrar: grabar una salida con el GPS o volver a la que está en curso.
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { distanceText } from '@/domain/outings';
import { isPaused } from '@/domain/recording';
import type { RecorderState } from '@/gps/recorder';
import { useT } from '@/i18n';
import { radius, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { BigAmount } from '@/ui/outing-list';
import { Txt } from '@/ui/primitives';

export function GpsCard({ recording, onPress }: { recording: RecorderState | null; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.record;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 140,
        padding: 18,
        borderRadius: radius.lg,
        overflow: 'hidden',
        backgroundColor: c.accent,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 12,
        opacity: pressed ? 0.85 : 1,
      })}>
      <View
        aria-hidden
        style={{
          position: 'absolute',
          right: -26,
          top: -58,
          width: 236,
          height: 264,
          transform: [{ rotate: '38deg' }],
          pointerEvents: 'none',
        }}>
        <Svg width={236} height={264} viewBox="40 0 260 290">
          <Path d={LOOP} fill="none" stroke="#96201F" strokeWidth={7} strokeLinejoin="round" />
        </Svg>
      </View>
      {recording ? (
        <View style={{ flexShrink: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LiveDot size={10} color={c.onAccent} still={isPaused(recording.rec)} />
            <Txt variant="small" style={{ fontWeight: '600', color: c.onAccent }}>
              {k.live(t.sports.names[recording.rec.sport], isPaused(recording.rec))}
            </Txt>
          </View>
          <BigAmount text={distanceText(recording.live.meters, t)} />
          <Txt variant="subheading" style={{ color: c.onAccent }}>
            {k.back}
          </Txt>
        </View>
      ) : (
        <View style={{ flexShrink: 1, gap: 22 }}>
          <Icon name="route" size={38} color={c.onAccent} mono="macizo" />
          <Txt variant="heading" style={{ fontSize: 24, lineHeight: 28, color: c.onAccent }}>
            {k.start}
          </Txt>
        </View>
      )}
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: c.onAccent,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name={recording ? 'forward' : 'go'} size={recording ? 24 : 20} color={c.accent} />
      </View>
    </Pressable>
  );
}

const LOOP =
  'M176 244C205 205 232 160 252 118C262 96 268 78 256 66C238 50 214 40 196 30C184 23 174 28 168 38C142 84 112 140 84 190C74 208 72 222 88 232C110 244 130 254 148 262C160 267 170 256 176 244';

/** El punto que late mientras se graba. `still`: en pausa, quieto. */
export function LiveDot({ size, color, still }: { size: number; color: string; still?: boolean }) {
  const light = useSharedValue(1);
  useEffect(() => {
    light.set(still ? 1 : withRepeat(withTiming(0.25, { duration: 800 }), -1, true));
  }, [light, still]);
  const look = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, look]} />
  );
}
