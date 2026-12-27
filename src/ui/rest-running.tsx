// El descanso corriendo, arriba de las series en la hoja de un ejercicio: el tiempo en grande dentro de su aro.
// En los últimos segundos todo el panel pasa a rojo, y al terminar se quita solo.
import { Pressable, View } from 'react-native';

import { REST_STEP_SEC, WARN_BEFORE_SEC, formatClock } from '@/domain/rest';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { ClockRing } from '@/ui/clock-ring';
import { Card, Txt } from '@/ui/primitives';
import { NextLine, REST_ALERT, RestStep } from '@/ui/rest-parts';
import { useRestTimer } from '@/ui/rest-timer';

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
  if (!timer || remaining === 0) return null;
  const alert = remaining <= WARN_BEFORE_SEC;
  const share = timer.durationSec > 0 ? Math.min(1, remaining / timer.durationSec) : 0;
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
        <ClockRing
          label={r.running}
          clock={formatClock(remaining)}
          a11y={r.left(formatClock(remaining))}
          share={share}
          color={alert ? c.onAccent : c.accentBright}
          track={alert ? REST_ALERT.track : c.tone('#262626')}
          soft={alert ? REST_ALERT.text : c.textMuted}
        />
        <View style={{ marginTop: 18 }}>
          <NextLine center next={timer.next} here={timer.next?.id === here} load={load} alert={alert} />
        </View>
        <View style={{ marginTop: space.lg }}>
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
        </View>
      </ZoneContext>
    </Card>
  );
}
