// Barra flotante del descanso: tiempo que falta, −30 s / +30 s y cerrar. Visible en todas las pantallas.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSegments } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { REST_STEP_SEC, WARN_BEFORE_SEC, formatClock } from '@/domain/rest';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

import { useRestTimer } from './rest-timer';

/** Alto de la pestaña inferior, para que la barra quede encima y no la tape. */
const TAB_BAR = 56;
/** Espacio que las pantallas dejan al final para que la barra no tape su último contenido. */
export const REST_BAR_SPACE = 120;

export function RestBar() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const { timer, remaining, adjust, stop } = useRestTimer();
  if (!timer) return null;

  const done = remaining === 0;
  const warn = !done && remaining <= WARN_BEFORE_SEC;
  const progress = timer.durationSec > 0 ? remaining / timer.durationSec : 0;
  const bottom = insets.bottom + space.sm + (segments[0] === '(tabs)' ? TAB_BAR : 0);
  const clockColor = done || warn ? c.warning : c.text;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View
        accessibilityLiveRegion="polite"
        style={[contentWidth, styles.bar, { backgroundColor: c.surfaceRaised, borderColor: c.border }]}>
        <View style={[styles.track, { backgroundColor: c.border }]}>
          <View
            style={{
              width: `${Math.round(progress * 100)}%`,
              height: '100%',
              backgroundColor: warn || done ? c.warning : c.accent,
            }}
          />
        </View>
        <View style={styles.row}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="label" muted>
              {done ? 'Descanso terminado' : 'Descanso'}
            </Txt>
            <Txt variant="small" muted numberOfLines={1}>
              {done ? `Siguiente serie: ${timer.exerciseName}` : timer.exerciseName}
            </Txt>
          </View>
          <Txt
            accessibilityLabel={done ? 'Descanso terminado' : `Faltan ${formatClock(remaining)}`}
            style={{
              fontSize: 30,
              lineHeight: 36,
              fontWeight: '800',
              color: clockColor,
              fontVariant: ['tabular-nums'],
            }}>
            {formatClock(remaining)}
          </Txt>
          {done ? null : (
            <>
              <Step label={`−${REST_STEP_SEC}`} a11y="Restar 30 segundos" onPress={() => adjust(-REST_STEP_SEC)} />
              <Step label={`+${REST_STEP_SEC}`} a11y="Sumar 30 segundos" onPress={() => adjust(REST_STEP_SEC)} />
            </>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={done ? 'Cerrar' : 'Saltar el descanso'}
            onPress={stop}
            style={({ pressed }) => [styles.close, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name="close" size={22} color={c.textMuted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Step({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        { borderColor: c.border, backgroundColor: pressed ? c.border : c.surface },
      ]}>
      <Txt variant="small" style={{ fontWeight: '700' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md },
  bar: {
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  track: { height: 3 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.lg,
    paddingRight: space.xs,
    paddingVertical: space.sm,
  },
  step: {
    minWidth: 44,
    height: 40,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
});
