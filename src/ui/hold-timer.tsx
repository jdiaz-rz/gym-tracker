// El cronómetro de una serie por tiempo, en toda la pantalla: 5 segundos para ponerse en posición y luego cuenta hasta
// tocar en cualquier parte. Al llegar al mínimo todo pasa a rojo, para saberlo sin leer. Vibra al empezar, al mínimo y al
// tope, pero no se detiene solo.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import type { RepRange } from '@/domain/routine';
import { formatClock } from '@/domain/rest';
import { formatSeconds, holdAt } from '@/domain/timed';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { AppModal } from '@/ui/app-modal';
import { Txt } from '@/ui/primitives';
import { buzz } from '@/ui/rest-alerts';

const START = [0, 200];
const LEAST = [0, 150, 120, 150];
const TOP = [0, 700, 200, 700];
const AWAKE = 'serie-por-tiempo';
/** Un toque recién abierto es el mismo de «Empezar» repetido, no uno para parar. */
const SETTLE_MS = 700;
const LINE = 14;

export function HoldTimer({
  startedAt,
  range,
  exercise,
  title,
  onSkip,
  onStop,
  onCancel,
}: {
  /** Cuándo se tocó Empezar, en milisegundos. */
  startedAt: number;
  /** Lo que toca hoy, en segundos. */
  range: RepRange;
  exercise: string;
  /** Qué serie es. */
  title: string;
  /** Empezar a contar ya, sin esperar los 5 segundos. */
  onSkip: () => void;
  onStop: (sec: number) => void;
  onCancel: () => void;
}) {
  const c = useTheme();
  const k = useT().session.hold;
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [opened] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const hold = holdAt(startedAt, now);
  const { repsMin: least, repsMax: top } = range;
  const sec = hold.phase === 'cuenta' ? hold.sec : null;
  const stage = sec === null ? 0 : sec >= top ? 3 : sec >= least ? 2 : 1;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    // Con la pantalla apagada el celular no avisaría: se deja prendida mientras cuenta.
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    return () => {
      clearInterval(timer);
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (stage > 0) buzz([START, LEAST, TOP][stage - 1]);
  }, [stage]);

  const touch = () => {
    const at = Date.now();
    if (at - opened < SETTLE_MS) return;
    const end = holdAt(startedAt, at);
    if (end.phase === 'listo') onSkip();
    else if (end.sec > 0) onStop(end.sec);
  };
  /** Atrás: mientras cuenta conserva lo que lleva; antes de contar, se sale. */
  const back = () => {
    const end = holdAt(startedAt, Date.now());
    if (end.phase === 'cuenta' && end.sec > 0) onStop(end.sec);
    else onCancel();
  };

  const red = stage >= 2;
  const ink = red ? c.onAccent : c.text;
  const shown = sec === null ? String((hold as { left: number }).left) : sec < 60 ? String(sec) : formatClock(sec);
  const says =
    sec === null
      ? k.ready
      : stage === 1
        ? (least < top ? k.left : k.leftOne)(formatSeconds(least - sec))
        : stage === 2
          ? k.done(formatSeconds(top - sec))
          : k.atTop(formatSeconds(top));

  const size = Math.min(366, window.width - 24, window.height - 380);
  const radius = (size - LINE - 12) / 2;
  const round = 2 * Math.PI * radius;
  // El aro va un poco más allá del tope, para que se vea que se puede pasar.
  const full = top * 1.25;
  const arc = (from: number, to: number, color: string) => (
    <Circle
      cx={size / 2}
      cy={size / 2}
      r={radius}
      fill="none"
      stroke={color}
      strokeWidth={LINE}
      strokeDasharray={[((to - from) / full) * round, round]}
      strokeDashoffset={-(from / full) * round}
    />
  );
  return (
    <AppModal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={back}>
      <ZoneContext value={red ? 'red' : 'page'}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}. ${says}. ${sec === null ? k.startNow : k.stop}`}
          onPress={touch}
          style={{
            flex: 1,
            paddingTop: insets.top + 26,
            paddingBottom: insets.bottom + 24,
            paddingHorizontal: space.md,
            backgroundColor: red ? c.accent : c.background,
            alignItems: 'center',
          }}>
          <Txt variant="heading" style={{ textAlign: 'center' }}>
            {exercise}
          </Txt>
          <Txt
            variant="subheading"
            style={{ marginTop: 2, fontWeight: '400', color: red ? c.onAccentMuted : c.textMuted }}>
            {title}
          </Txt>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
              <Svg
                width={size}
                height={size}
                style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
                aria-hidden>
                <Circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={red ? '#5A0E0E' : c.control}
                  strokeWidth={LINE}
                />
                {arc(least < top ? least : top - full * 0.01, top, red ? '#9C2A2A' : c.tone('#5A1A1A'))}
                {sec ? arc(0, Math.min(sec, full), ink) : null}
              </Svg>
              <Txt
                variant="number"
                numberOfLines={1}
                maxFontSizeMultiplier={1}
                style={{
                  fontSize: size * (shown.length > 2 ? 0.29 : 0.4),
                  lineHeight: size * 0.44,
                  color: ink,
                  fontVariant: ['tabular-nums'],
                }}>
                {shown}
              </Txt>
              <Txt variant="heading" style={{ color: ink }}>
                {sec === null ? k.toStart : sec < 60 ? k.seconds : k.minutes}
              </Txt>
            </View>
          </View>
          <Txt
            variant="heading"
            style={{ minHeight: 60, fontSize: 24, lineHeight: 30, color: ink, textAlign: 'center' }}>
            {says}
          </Txt>
          <View
            style={{
              width: '100%',
              maxWidth: 480,
              minHeight: 74,
              marginTop: 22,
              paddingHorizontal: space.md,
              borderWidth: 2,
              borderColor: red ? '#C98A8A' : c.tone('#5A5A5A'),
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Txt variant="subheading" style={{ fontSize: 18, color: ink, textAlign: 'center' }}>
              {sec === null ? k.startNow : k.stop}
            </Txt>
          </View>
        </Pressable>
      </ZoneContext>
    </AppModal>
  );
}
