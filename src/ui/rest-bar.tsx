// Barra flotante del descanso: tiempo que falta, −15 s / +15 s y cerrar. Tocarla abre el ejercicio que sigue. Sale en todas
// las pantallas, menos cuando ya se está viendo el panel de descanso de la hoja de un ejercicio. Al terminar, el aviso sale
// siempre: el panel grande se quita.
import { useSegments } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { REST_STEP_SEC, WARN_BEFORE_SEC, formatClock, sheetOf } from '@/domain/rest';
import { ZoneContext, contentWidth, radius, space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

import { nextText } from './rest-alerts';
import { useOpenSheet, useRestEnd } from './rest-jump';
import { useRestTimer } from './rest-timer';
import { Icon } from '@/ui/icon';
import { NextLine, REST_ALERT, RestStep } from '@/ui/rest-parts';

/** Alto de la pestaña inferior, para que la barra quede encima y no la tape. */
const TAB_BAR = 56;
/** Lo que ocupa la barra, con su separación. */
export const REST_BAR_HEIGHT = 104;
/** Espacio que las pantallas dejan al final para que la barra no tape su último contenido. */
export const REST_BAR_SPACE = 136;

/** Dónde empieza la barra, desde abajo. */
function useBarBottom() {
  const insets = useSafeAreaInsets();
  const segments = useSegments();
  return insets.bottom + space.sm + (segments[0] === '(tabs)' ? TAB_BAR : 0);
}

/** Dónde va otro aviso flotante, desde abajo: encima de la barra cuando está a la vista. */
export function useAboveBar() {
  const { timer, remaining, panelInView } = useRestTimer();
  const hidden = !timer || (panelInView && remaining !== 0);
  return useBarBottom() + (hidden ? 0 : REST_BAR_HEIGHT);
}

export function RestBar() {
  const c = useTheme();
  const t = useT();
  const r = t.session.rest;
  const bottom = useBarBottom();
  const { timer, remaining, adjust, stop, panelInView } = useRestTimer();
  const openSheet = useOpenSheet();
  useRestEnd();
  const done = remaining === 0;
  if (!timer || (panelInView && !done)) return null;

  const warn = !done && remaining <= WARN_BEFORE_SEC;
  const progress = timer.durationSec > 0 ? remaining / timer.durationSec : 0;
  // Últimos 10 s y final: toda la barra pasa a rojo con texto blanco.
  const alert = done || warn;
  const soft = alert ? REST_ALERT.text : c.textMuted;
  const open = () => openSheet(sheetOf(timer));
  const spoken = `${done ? r.done : r.left(formatClock(remaining))}. ${nextText(timer.next, t)}`;
  const close = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={done ? r.close : r.skip}
      onPress={stop}
      hitSlop={4}
      style={({ pressed }) => [styles.close, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name="close" size={24} color={soft} />
    </Pressable>
  );

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <ZoneContext value={alert ? 'red' : 'page'}>
        <View
          accessibilityLiveRegion="polite"
          style={[
            contentWidth,
            styles.bar,
            {
              backgroundColor: alert ? REST_ALERT.bar : c.floating,
              borderColor: alert ? REST_ALERT.border : c.tone('#333333'),
            },
          ]}>
          <View style={[styles.track, { backgroundColor: alert ? REST_ALERT.track : c.tone('#262626') }]}>
            <View
              style={{
                width: `${Math.min(100, Math.round(progress * 100))}%`,
                height: '100%',
                backgroundColor: alert ? c.onAccent : c.accentBright,
              }}
            />
          </View>
          {done ? (
            <View style={styles.done}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={spoken}
                accessibilityHint={r.open}
                onPress={open}
                style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Icon name="check" size={22} color={c.onAccent} />
                  <Txt variant="subheading">{r.done}</Txt>
                </View>
                <View style={{ marginTop: 2 }}>
                  <NextLine next={timer.next} alert />
                </View>
              </Pressable>
              {close}
            </View>
          ) : (
            <View style={styles.running}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={spoken}
                  accessibilityHint={r.open}
                  onPress={open}
                  style={({ pressed }) => [styles.time, { opacity: pressed ? 0.6 : 1 }]}>
                  <Icon name="rest" size={26} color={alert ? c.onAccent : c.accentBright} mono={alert} />
                  <Txt variant="number" style={{ fontSize: 32, lineHeight: 36, fontVariant: ['tabular-nums'] }}>
                    {formatClock(remaining)}
                  </Txt>
                </Pressable>
                <RestStep sign={-1} label={r.minus} alert={alert} size={STEP} onPress={() => adjust(-REST_STEP_SEC)} />
                <RestStep sign={1} label={r.plus} alert={alert} size={STEP} onPress={() => adjust(REST_STEP_SEC)} />
                {close}
              </View>
              <Pressable accessible={false} onPress={open} style={{ marginTop: space.xs }}>
                <NextLine next={timer.next} alert={alert} />
              </Pressable>
            </View>
          )}
        </View>
      </ZoneContext>
    </View>
  );
}

const STEP = { width: 50, height: 44 };

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md },
  bar: {
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 14,
    elevation: 10,
  },
  track: { height: 4 },
  running: { paddingTop: 10, paddingBottom: space.md, paddingLeft: space.lg, paddingRight: 14 },
  time: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  done: {
    paddingTop: space.md,
    paddingBottom: 14,
    paddingLeft: space.lg,
    paddingRight: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  close: { width: 40, height: 44, marginRight: -6, alignItems: 'center', justifyContent: 'center' },
});
