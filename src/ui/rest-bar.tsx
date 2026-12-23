// Barra flotante del descanso: tiempo que falta, −15 s / +15 s y cerrar. Tocarla abre el ejercicio que sigue. Sale en todas las pantallas, menos cuando ya
// se está viendo el panel de descanso de la hoja de un ejercicio.
import { useSegments } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { REST_STEP_SEC, WARN_BEFORE_SEC, formatClock, sheetOf } from '@/domain/rest';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

import { nextText } from './rest-alerts';
import { useOpenSheet, useRestJump } from './rest-jump';
import { useRestTimer } from './rest-timer';
import { Icon } from '@/ui/icon';

/** Alto de la pestaña inferior, para que la barra quede encima y no la tape. */
const TAB_BAR = 56;
/** Lo que ocupa la barra, con su separación. */
export const REST_BAR_HEIGHT = 76;
/** Espacio que las pantallas dejan al final para que la barra no tape su último contenido. */
export const REST_BAR_SPACE = 120;

export function RestBar() {
  const c = useTheme();
  const t = useT();
  const r = t.session.rest;
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  const { timer, remaining, adjust, stop, panelInView } = useRestTimer();
  const openSheet = useOpenSheet();
  useRestJump();
  if (!timer || panelInView) return null;

  const done = remaining === 0;
  const warn = !done && remaining <= WARN_BEFORE_SEC;
  const progress = timer.durationSec > 0 ? remaining / timer.durationSec : 0;
  const bottom = insets.bottom + space.sm + (segments[0] === '(tabs)' ? TAB_BAR : 0);
  // Últimos 10 s y final: toda la barra pasa al rojo de acento con texto blanco (el rojo oscuro
  // no se lee como color de texto sobre negro, así que se usa de fondo).
  const alert = done || warn;
  const fg = alert ? c.onAccent : c.text;
  const fgMuted = alert ? c.onAccent : c.textMuted;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View
        accessibilityLiveRegion="polite"
        style={[
          contentWidth,
          styles.bar,
          { backgroundColor: alert ? c.accent : c.surfaceRaised, borderColor: alert ? c.accent : c.border },
        ]}>
        <View style={[styles.track, { backgroundColor: alert ? 'rgba(0,0,0,0.35)' : c.border }]}>
          <View
            style={{
              width: `${Math.round(progress * 100)}%`,
              height: '100%',
              backgroundColor: alert ? c.onAccent : c.accent,
            }}
          />
        </View>
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${done ? r.done : r.left(formatClock(remaining))}. ${nextText(timer.next, t)}`}
            accessibilityHint={r.open}
            onPress={() => openSheet(sheetOf(timer))}
            style={({ pressed }) => [styles.open, { opacity: pressed ? 0.6 : 1 }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt variant="label" style={{ color: fgMuted }}>
                {done ? r.done : r.title}
              </Txt>
              <Txt variant="small" numberOfLines={1} style={{ color: fgMuted, opacity: alert ? 0.85 : 1 }}>
                {nextText(timer.next, t)}
              </Txt>
            </View>
            <Txt
              style={{
                fontSize: 30,
                lineHeight: 36,
                fontWeight: '600',
                color: fg,
                fontVariant: ['tabular-nums'],
              }}>
              {formatClock(remaining)}
            </Txt>
          </Pressable>
          {done ? null : (
            <>
              <Step
                label={`−${REST_STEP_SEC}`}
                a11y={r.minus}
                onAccent={alert}
                onPress={() => adjust(-REST_STEP_SEC)}
              />
              <Step label={`+${REST_STEP_SEC}`} a11y={r.plus} onAccent={alert} onPress={() => adjust(REST_STEP_SEC)} />
            </>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={done ? r.close : r.skip}
            onPress={stop}
            style={({ pressed }) => [styles.close, { opacity: pressed ? 0.6 : 1 }]}>
            <Icon name="close" size={22} color={fgMuted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Step({
  label,
  a11y,
  onAccent,
  onPress,
}: {
  label: string;
  a11y: string;
  onAccent: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        onAccent
          ? { borderColor: 'rgba(255,255,255,0.45)', backgroundColor: pressed ? 'rgba(0,0,0,0.25)' : 'transparent' }
          : { borderColor: c.border, backgroundColor: pressed ? c.border : c.surface },
      ]}>
      <Txt variant="small" style={{ fontWeight: '600', color: onAccent ? c.onAccent : c.text }}>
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
  open: { flex: 1, minWidth: 0, minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: space.sm },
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
