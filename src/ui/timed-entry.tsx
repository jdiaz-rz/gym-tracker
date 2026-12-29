// Los números de una serie que se mide por tiempo: un botón redondo para empezar a contar y, al parar (o al escribirlo a
// mano), el tiempo en grande para ajustarlo y guardar.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { RepRange } from '@/domain/routine';
import { formatClock } from '@/domain/rest';
import { READY_SEC, bareHold, formatSeconds, formatTimeRange, parseHold, stepHold } from '@/domain/timed';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { HoldTimer } from '@/ui/hold-timer';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { Button, Txt, withTypeface } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import type { SetItem } from '@/ui/set-entry';

const STEPS = [-5, -1, 1, 5];

export function TimedEntry({
  exercise,
  title,
  item,
  range,
  time,
  onTime,
  onSubmit,
  loaded,
  load,
  note,
  save,
}: {
  exercise: string;
  title: string;
  item: SetItem;
  range: RepRange;
  /** El tiempo escrito. */
  time: string;
  onTime: (text: string) => void;
  onSubmit: () => void;
  /** Se hace con peso: se pide siempre. Si no, solo cuando se agrega. */
  loaded: boolean;
  load: ReactNode;
  note: ReactNode;
  save: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.session.hold;
  const rest = useRestTimer();
  /** Cuándo arrancó el cronómetro; null si no está contando. */
  const [startedAt, setStartedAt] = useState<number | null>(null);
  /** Ya se contó, o se va a escribir a mano. */
  const [ready, setReady] = useState(item.saved || time !== item.initial.reps);
  const [asksLoad, setAsksLoad] = useState(loaded);
  const { warmup, number, repsHint } = item;

  const start = () => {
    // Ya empezó la serie: el descanso que quede corriendo sobra.
    rest.stop();
    setStartedAt(Date.now());
  };
  const sec = parseHold(time);
  const { repsMin: least, repsMax: top } = range;
  const short = sec !== null && sec < least;
  const about =
    warmup || sec === null
      ? null
      : short
        ? k.under(formatSeconds(least - sec))
        : sec >= top && least < top
          ? k.over(formatSeconds(top))
          : k.within(formatTimeRange(least, top));
  const shown = bareHold(time);
  const digits = Math.max(1, (shown || String(repsHint)).length);

  return (
    <View>
      {asksLoad ? <View style={{ marginBottom: space.lg }}>{load}</View> : null}
      {ready ? (
        <>
          <View style={{ paddingTop: space.xs, paddingBottom: space.lg, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Input
                value={shown}
                onChangeText={onTime}
                onSubmitEditing={onSubmit}
                keyboardType="decimal-pad"
                placeholder={bareHold(formatClock(repsHint))}
                placeholderTextColor={c.tone('#4A4A4A')}
                accessibilityLabel={(warmup ? k.warmupTimeOf : k.timeOf)(number)}
                selectTextOnFocus
                style={withTypeface(
                  {
                    width: 20 + digits * 54,
                    height: 96,
                    padding: 0,
                    color: c.tone('#FFFFFF'),
                    fontSize: 84,
                    letterSpacing: -1.7,
                    textAlign: 'right',
                  },
                  600,
                  118,
                )}
              />
              {shown.includes(':') ? null : (
                <Txt variant="number" style={{ fontSize: 40, lineHeight: 96 }}>
                  {' s'}
                </Txt>
              )}
            </View>
            {about ? (
              <Txt
                style={{
                  marginTop: -6,
                  fontWeight: '600',
                  textAlign: 'center',
                  color: short ? c.warning : c.textMuted,
                }}>
                {about}
              </Txt>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {STEPS.map((by) => (
              <Pressable
                key={by}
                accessibilityRole="button"
                accessibilityLabel={(by < 0 ? k.lessBy : k.moreBy)(Math.abs(by))}
                onPress={() => onTime(stepHold(time, repsHint, Math.sign(by), Math.abs(by)))}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 54,
                  borderRadius: 14,
                  backgroundColor: pressed ? c.border : c.control,
                  alignItems: 'center',
                  justifyContent: 'center',
                })}>
                <Txt
                  style={{
                    fontSize: 16,
                    fontWeight: '600',
                  }}>{`${by < 0 ? '−' : '+'}${formatSeconds(Math.abs(by))}`}</Txt>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <View style={{ paddingTop: 18, alignItems: 'center' }}>
          <View
            style={{
              padding: 9,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: c.tone('#4A1212'),
              backgroundColor: c.tone('#260A0A'),
            }}>
            <Pressable
              accessibilityRole="button"
              onPress={start}
              style={({ pressed }) => ({
                width: 176,
                height: 176,
                borderRadius: 88,
                backgroundColor: c.accent,
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.sm,
                opacity: pressed ? 0.7 : 1,
              })}>
              <Icon name="play" size={38} color={c.onAccent} mono />
              <Txt variant="heading" style={{ fontSize: 22, color: c.onAccent }}>
                {k.start}
              </Txt>
            </Pressable>
          </View>
          <Txt style={{ marginTop: space.lg, color: c.textSoft, textAlign: 'center' }}>{k.readyNote(READY_SEC)}</Txt>
        </View>
      )}
      {note}
      {asksLoad ? null : <TextButton small title={k.addLoad} onPress={() => setAsksLoad(true)} />}
      <View style={{ marginTop: asksLoad ? space.md : space.xs, gap: space.sm }}>
        {ready ? save : <Button icon="edit" kind="secondary" title={k.byHand} onPress={() => setReady(true)} />}
        {ready && !item.saved ? <Button icon="resetView" kind="secondary" title={k.again} onPress={start} /> : null}
      </View>
      {startedAt !== null ? (
        <HoldTimer
          startedAt={startedAt}
          range={range}
          exercise={exercise}
          title={title}
          onSkip={() => setStartedAt(Date.now() - READY_SEC * 1000)}
          onCancel={() => setStartedAt(null)}
          onStop={(n) => {
            setStartedAt(null);
            setReady(true);
            onTime(formatClock(n));
          }}
        />
      ) : null}
    </View>
  );
}
