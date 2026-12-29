// En qué tramo va una salida con intervalos: a toda la pantalla mientras se mueve, roja en los rápidos, y en una tarjeta
// cuando está en pausa o ya terminó todos.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type Intervals, type Mark, legAmount, legName, legNow, legsOf } from '@/domain/intervals';
import type { PlanAmount } from '@/domain/outing-plan';
import { durationText } from '@/domain/outings';
import { type RecorderState, checkLeg, pauseRecording, skipLeg } from '@/gps/recorder';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { ZoneContext, contentWidth, palettes, radius, space, useTheme } from '@/theme';
import { Amount, hugeSize } from '@/ui/amount';
import { Icon } from '@/ui/icon';
import { LegBars } from '@/ui/leg-bars';
import { Card, CheckMark, IconButton, Txt } from '@/ui/primitives';
import { useGpsSleeps } from '@/ui/saver-warning';
import { useLiveNumbers } from '@/ui/use-live-numbers';

/** Lo que falta: «0:42», «180 m» o «1,20 km». */
function leftText({ distanceM, durationSec }: PlanAmount, t: Dict): string {
  if (distanceM === null) return durationText(durationSec);
  if (distanceM < 1000) return `${distanceM} m`;
  return `${(distanceM / 1000).toFixed(2).replace('.', t.common.decimal)} km`;
}

/** Si va en un tramo: moviéndose y con alguno por terminar. */
export const legRunning = (recording: RecorderState, paused: boolean): boolean =>
  !!recording.intervals && !paused && recording.ends.length < legsOf(recording.intervals).length;

export function LegScreen({
  recording,
  plan,
  onDark,
}: {
  recording: RecorderState;
  plan: Intervals;
  /** Dejar la pantalla casi negra: se ofrece si apagarla apaga el GPS. */
  onDark: () => void;
}) {
  const t = useT();
  const k = t.intervals;
  const insets = useSafeAreaInsets();
  const { sport, ms, sec, km, speed, signal } = useLiveNumbers(recording);
  const gpsSleeps = useGpsSleeps();
  const legs = legsOf(plan);
  const at = legNow(legs, recording.ends, { ms, m: recording.live.meters });
  const due = at !== null && at.left.durationSec === 0;
  useEffect(() => {
    if (due) checkLeg();
  }, [due]);
  if (!at) return null;

  // Siempre oscura o roja: el color dice en qué tramo va sin leer nada.
  const fast = at.leg.kind === 'rapido';
  const c = palettes.dark;
  const soft = fast ? c.onAccentMuted : c.textMuted;
  const left = leftText(at.left, t);
  const warning = signal ?? (gpsSleeps ? t.record.saver.title : null);
  const stats = [
    { label: t.record.distance, text: `${km} km` },
    { label: t.record.time, text: durationText(sec) },
    ...(sport.speed ? [{ label: t.record.now[sport.speed], text: speed }] : []),
  ];
  return (
    <ZoneContext value="red">
      <View style={{ flex: 1, backgroundColor: fast ? c.accent : c.background }}>
        <View
          style={[
            contentWidth,
            {
              flex: 1,
              paddingTop: insets.top + space.sm,
              paddingBottom: insets.bottom + space.xl,
              paddingHorizontal: 20,
            },
          ]}>
          <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name={sport.icon} size={32} color="#FFFFFF" mono="macizo" />
            <Txt style={{ flex: 1, fontWeight: '600', color: '#FFFFFF' }}>{t.record.recording}</Txt>
            <Txt style={{ color: soft }}>{k.progress(recording.ends.length + 1, legs.length)}</Txt>
            <IconButton
              icon="map"
              label={t.record.map.open}
              color="#FFFFFF"
              onPress={() => router.push({ pathname: '/mapa/[id]', params: { id: 'grabando' } })}
            />
          </View>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Txt
              accessibilityLiveRegion="polite"
              variant="title"
              style={{ fontSize: 34, lineHeight: 41, color: '#FFFFFF' }}>
              {legName(at.leg, plan.reps, t)}
            </Txt>
            <View accessible accessibilityLabel={`${left} ${k.left}`}>
              <Amount
                text={left}
                size={hugeSize(left, left.includes(' ') ? 96 : 132)}
                unitSize={40}
                strong
                color="#FFFFFF"
                unitColor="#FFFFFF"
              />
            </View>
            <Txt variant="heading" style={{ marginTop: space.md, fontWeight: '400', letterSpacing: 0, color: soft }}>
              {at.next ? k.next(legName(at.next, plan.reps, t), legAmount(at.next.amount, t)) : k.last}
            </Txt>
          </View>
          {warning ? (
            <View style={{ marginBottom: space.lg, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="urgent" size={22} color="#FFFFFF" mono />
              <Txt variant="small" style={{ flex: 1, color: '#FFFFFF' }}>
                {warning}
              </Txt>
              {gpsSleeps ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.record.saver.dark}
                  accessibilityHint={t.record.saver.darkNote}
                  onPress={onDark}
                  style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <Txt variant="small" style={{ fontWeight: '600', textDecorationLine: 'underline', color: '#FFFFFF' }}>
                    {t.record.dark.short}
                  </Txt>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <LegBars
            plan={plan}
            height={54}
            done={recording.ends.length + at.part}
            on="#FFFFFF"
            off={fast ? '#540E0E' : '#333333'}
          />
          <View
            style={{
              marginTop: space.xl,
              paddingTop: space.lg,
              borderTopWidth: 1,
              borderTopColor: fast ? '#A04545' : '#333333',
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: space.sm,
            }}>
            {stats.map((s) => (
              <View key={s.label} accessible style={{ flexShrink: 1 }}>
                <Amount text={s.text} size={26} unitSize={14} strong color="#FFFFFF" unitColor="#FFFFFF" />
                <Txt variant="small" style={{ color: soft }}>
                  {s.label}
                </Txt>
              </View>
            ))}
          </View>
          <View style={{ marginTop: space.xxl, flexDirection: 'row', gap: 10 }}>
            <LegButton title={k.pause} solid onPress={pauseRecording} />
            <LegButton title={k.skip} onPress={skipLeg} />
          </View>
        </View>
      </View>
    </ZoneContext>
  );
}

function LegButton({ title, solid, onPress }: { title: string; solid?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 66,
        borderRadius: radius.lg - 4,
        borderWidth: solid ? 0 : 2,
        borderColor: 'rgba(255,255,255,0.35)',
        backgroundColor: solid ? '#FFFFFF' : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
      })}>
      <Txt variant="subheading" style={{ color: solid ? '#0A0A0A' : '#FFFFFF' }}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** En pausa: en cuál quedó. Con todos hechos: que la salida sigue. */
export function IntervalCard({ plan, ends, now }: { plan: Intervals; ends: Mark[]; now: Mark }) {
  const c = useTheme();
  const t = useT();
  const k = t.intervals;
  const legs = legsOf(plan);
  const at = legNow(legs, ends, now);
  if (!at)
    return (
      <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <CheckMark on size={30} />
        <View style={{ flex: 1 }}>
          <Txt accessibilityLiveRegion="polite" variant="subheading">
            {k.done}
          </Txt>
          <Txt variant="small" muted>
            {k.doneWhat}
          </Txt>
        </View>
      </Card>
    );
  return (
    <Card style={{ padding: space.lg, gap: 14 }}>
      <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
        <Txt variant="subheading" style={{ flex: 1 }}>
          {legName(at.leg, plan.reps, t)}
        </Txt>
        <Txt muted>{k.missing(leftText(at.left, t))}</Txt>
      </View>
      <LegBars
        plan={plan}
        height={40}
        done={ends.length + at.part}
        on={c.text}
        off={c.tone('#333333')}
        label={k.progress(ends.length + 1, legs.length)}
      />
    </Card>
  );
}
