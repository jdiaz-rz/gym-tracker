// El descanso corriendo, arriba de las series en la hoja de un ejercicio: el tiempo en grande dentro de su aro.
// En los últimos segundos todo el panel pasa a rojo.
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { REST_STEP_SEC, WARN_BEFORE_SEC, formatClock } from '@/domain/rest';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { NextLine, REST_ALERT, RestStep } from '@/ui/rest-parts';
import { useRestTimer } from '@/ui/rest-timer';

const SIZE = 196;
const R = 90;
const LENGTH = 2 * Math.PI * R;
const STEP = { width: 68, height: 50 };

export function RestRunning({
  here,
  load,
}: {
  /** El ejercicio que se está viendo. */
  here: string;
  /** Con qué peso toca la próxima serie de este ejercicio. */
  load: string | null;
}) {
  const c = useTheme();
  const t = useT();
  const r = t.session.rest;
  const { timer, remaining, adjust, stop } = useRestTimer();
  if (!timer) return null;
  const done = remaining === 0;
  const alert = remaining <= WARN_BEFORE_SEC;
  const share = timer.durationSec > 0 ? Math.min(1, remaining / timer.durationSec) : 0;
  const soft = alert ? REST_ALERT.text : c.textMuted;
  return (
    <Card
      style={{
        marginTop: space.sm,
        paddingTop: 22,
        paddingHorizontal: space.lg,
        paddingBottom: space.lg,
        backgroundColor: alert ? c.accent : c.surface,
      }}>
      <ZoneContext value={alert ? 'red' : 'card'}>
        {' '}
        <View
          style={{ width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={SIZE} height={SIZE} viewBox="0 0 196 196" style={{ position: 'absolute' }}>
            <Circle
              cx={98}
              cy={98}
              r={R}
              fill="none"
              stroke={alert ? REST_ALERT.track : c.tone('#262626')}
              strokeWidth={12}
            />
            <Circle
              cx={98}
              cy={98}
              r={R}
              fill="none"
              stroke={alert ? c.onAccent : c.accentBright}
              strokeWidth={12}
              strokeLinecap="round"
              strokeDasharray={[LENGTH * share, LENGTH]}
              opacity={share > 0 ? 1 : 0}
              transform="rotate(-90 98 98)"
            />
          </Svg>
          <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: soft }}>
            {done ? r.done : r.running}
          </Txt>
          <Txt
            variant="hero"
            accessibilityLabel={r.left(formatClock(remaining))}
            style={{ fontSize: 58, lineHeight: 62, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>
            {formatClock(remaining)}
          </Txt>
        </View>
        <View style={{ marginTop: 18 }}>
          <NextLine center next={timer.next} here={timer.next?.id === here} load={load} alert={alert} />
        </View>
        <View style={{ marginTop: space.lg }}>
          {done ? (
            <Button kind="light" title={r.goOn} onPress={stop} />
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <RestStep sign={-1} label={r.minus} alert={alert} size={STEP} onPress={() => adjust(-REST_STEP_SEC)} />
              <Pressable
                accessibilityRole="button"
                onPress={stop}
                style={({ pressed }) => ({
                  flex: 1,
                  height: STEP.height,
                  borderRadius: radius.md,
                  backgroundColor: alert ? REST_ALERT.control : c.control,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Txt style={{ fontWeight: '600', color: alert ? c.onAccent : c.tone('#FFFFFF') }}>{r.stop}</Txt>
              </Pressable>
              <RestStep sign={1} label={r.plus} alert={alert} size={STEP} onPress={() => adjust(REST_STEP_SEC)} />
            </View>
          )}
        </View>
      </ZoneContext>{' '}
    </Card>
  );
}
