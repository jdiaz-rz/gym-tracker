// Una salida grabándose: distancia, tiempo y ritmo en grande, los kilómetros hechos, y pausar o terminar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { addRecordedOuting } from '@/db/outings';
import { localDate } from '@/domain/logging';
import { durationText, speedText } from '@/domain/outings';
import { targetProgress } from '@/domain/outing-reminder';
import { MIN_OUTING_M } from '@/domain/recording';
import { type RecorderState, endRecording, measureRecording, pauseRecording, resumeRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Amount, hugeSize } from '@/ui/amount';
import { BigButton } from '@/ui/big-button';
import { Confirm } from '@/ui/confirm';
import { LiveDot } from '@/ui/gps-card';
import { HoldButton } from '@/ui/hold-button';
import { Icon } from '@/ui/icon';
import { IntervalLive } from '@/ui/interval-live';
import { TextButton, Warning, Wide } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Button, Card, CheckMark, SectionLabel, SmallButton, Txt } from '@/ui/primitives';
import { SplitRows } from '@/ui/split-rows';
import { NO_NUMBER, useLiveNumbers } from '@/ui/use-live-numbers';
import { Bar } from '@/ui/week-goal';
import { Window } from '@/ui/window';
import { SaverWarning, useGpsSleeps } from '@/ui/saver-warning';

export function RecordLive({ recording }: { recording: RecorderState }) {
  const c = useTheme();
  const t = useT();
  const k = t.record;
  const db = useSQLiteContext();
  const { live, target, intervals, ends } = recording;
  const { sport, paused, ms, sec, km: amount, speed, signal } = useLiveNumbers(recording);
  const [asking, setAsking] = useState<'descartar' | 'corta' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const goal = target && targetProgress(target, live.meters, ms, t);
  const speeds = sport.speed
    ? [
        {
          label: k.now[sport.speed],
          text: speed,
        },
        {
          label: k.average[sport.speed],
          text:
            live.meters >= MIN_OUTING_M
              ? (speedText({ distanceM: live.meters, durationSec: sec }, sport, t) ?? NO_NUMBER)
              : NO_NUMBER,
        },
      ]
    : [];
  const discard = async () => {
    setBusy(true);
    await endRecording();
    router.back();
  };
  const gpsSleeps = useGpsSleeps();
  const finish = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const done = await measureRecording();
      if (!done) return;
      if (done.distanceM < MIN_OUTING_M) {
        setAsking('corta');
        setBusy(false);
        return;
      }
      const id = await addRecordedOuting(db, done.sport, localDate(new Date(done.startedAt)), done, done.intervals);
      // Primero se cambia de pantalla: al vaciar la grabación, esta volvería a la de iniciar.
      syncReminders(db);
      router.replace({ pathname: '/recorrido/[id]', params: { id } });
      await endRecording();
    } catch (e) {
      setProblem(k.problems.save(e instanceof Error ? e.message : String(e)));
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        {paused ? (
          <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: c.warning }} />
        ) : (
          <LiveDot size={14} color={c.tone('#E03131')} />
        )}
        <Txt
          accessibilityLiveRegion="polite"
          variant="heading"
          style={{ flex: 1, fontSize: 24, lineHeight: 30, color: paused ? c.warning : c.text }}>
          {paused ? k.paused : k.recording}
        </Txt>
        <SmallButton
          icon="map"
          title={k.map.title}
          label={k.map.open}
          onPress={() => router.push({ pathname: '/mapa/[id]', params: { id: 'grabando' } })}
        />
        <Icon name={sport.icon} size={46} />
      </View>

      {gpsSleeps ? <SaverWarning style={{ marginTop: space.lg }} /> : null}
      {intervals ? (
        <View style={{ marginTop: space.lg, marginHorizontal: -space.md }}>
          <IntervalLive plan={intervals} ends={ends} now={{ ms, m: live.meters }} paused={paused} />
        </View>
      ) : null}
      <View accessible accessibilityLabel={`${k.distance}: ${amount} km`} style={{ marginTop: 20 }}>
        <Amount
          text={`${amount} km`}
          // Con intervalos, lo grande es lo que falta del tramo.
          size={intervals ? 48 : hugeSize(amount, 100)}
          unitSize={28}
          strong
          color={paused ? c.tone('#8F8F8F') : c.text}
        />
      </View>
      {goal ? (
        <View accessible style={{ marginTop: space.xs, marginBottom: space.md, gap: space.sm }}>
          <Bar part={goal.part} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {goal.reached ? <CheckMark on size={24} /> : null}
            <Txt accessibilityLiveRegion={goal.reached ? 'polite' : 'none'} style={{ flex: 1, fontWeight: '600' }}>
              {goal.text}
            </Txt>
          </View>
        </View>
      ) : null}
      <View accessible style={{ marginTop: space.sm, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border }}>
        <Txt variant="small" muted>
          {k.time}
        </Txt>
        <Amount text={durationText(sec)} size={intervals ? 34 : 56} unitSize={intervals ? 20 : 28} />
      </View>
      {speeds.length ? (
        <View
          style={{
            marginTop: space.lg,
            paddingTop: space.lg,
            borderTopWidth: 1,
            borderTopColor: c.border,
            flexDirection: 'row',
            gap: space.md,
          }}>
          {speeds.map((s) => (
            <View key={s.label} accessible style={{ flex: 1, gap: 2 }}>
              <Txt variant="small" muted>
                {s.label}
              </Txt>
              <Amount text={s.text} size={28} unitSize={14} />
            </View>
          ))}
        </View>
      ) : null}
      {signal ? <Warning style={{ marginTop: space.lg }}>{signal}</Warning> : null}

      <View style={{ marginTop: space.xl, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm, marginHorizontal: -space.md }}>
          <BigButton
            title={paused ? k.resume : k.pause}
            icon={paused ? 'go' : 'pause'}
            disabled={busy}
            onPress={paused ? resumeRecording : pauseRecording}
          />
          <HoldButton title={k.finish} icon="stop" hint={k.hold} disabled={busy} onDone={finish} />
        </View>
        {recording.rec.pauses.at(-1)?.auto && paused ? (
          // Debajo de los botones: sale sola, y arriba los movería justo al ir a tocarlos.
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: space.lg }}>
            <Icon name="pause" size={26} color={c.warning} mono />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '600' }}>{k.autoPause.stopped}</Txt>
              <Txt variant="small" muted>
                {k.autoPause.live}
              </Txt>
            </View>
          </Card>
        ) : null}
        <Txt variant="small" muted style={{ textAlign: 'center' }}>
          {k.hold}
        </Txt>
        {problem ? <Warning>{problem}</Warning> : null}
        {asking === 'descartar' ? (
          <Wide>
            <Confirm text={k.discardAsk} yes={k.discardYes} onYes={discard} onNo={() => setAsking(null)} />
          </Wide>
        ) : paused ? (
          <TextButton title={k.discard} onPress={() => setAsking('descartar')} />
        ) : null}
      </View>

      {live.splits.length ? (
        <View>
          <SectionLabel>{k.route.splits(sport.splitM / 1000)}</SectionLabel>
          <SplitRows
            sport={sport}
            newestFirst
            splits={live.splits.map((end, i) => ({
              toM: (i + 1) * sport.splitM,
              lengthM: sport.splitM,
              sec: (end - (live.splits[i - 1] ?? 0)) / 1000,
            }))}
          />
        </View>
      ) : null}

      <Window title={k.short.title} visible={asking === 'corta'} onClose={() => setAsking(null)}>
        <View style={{ marginTop: space.sm, gap: space.md }}>
          <Txt>{k.short.text}</Txt>
          <Button title={k.short.stay} onPress={() => setAsking(null)} />
          <Button title={k.discard} kind="secondary" onPress={discard} />
        </View>
      </Window>
    </View>
  );
}
