// Una salida grabándose: distancia, tiempo y ritmo en grande, los kilómetros hechos, y pausar o terminar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { addRecordedOuting } from '@/db/outings';
import { speedNow } from '@/domain/live-track';
import { localDate } from '@/domain/logging';
import { durationText, speedText } from '@/domain/outings';
import { targetProgress } from '@/domain/outing-reminder';
import { MIN_OUTING_M, isPaused, movingMs } from '@/domain/recording';
import { outingSport } from '@/domain/sports';
import { type RecorderState, endRecording, measureRecording, pauseRecording, resumeRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Amount, hugeSize } from '@/ui/amount';
import { BigButton } from '@/ui/big-button';
import { Confirm } from '@/ui/confirm';
import { LiveDot } from '@/ui/gps-card';
import { HoldButton } from '@/ui/hold-button';
import { Icon } from '@/ui/icon';
import { TextButton, Warning, Wide } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Button, SectionLabel, Txt } from '@/ui/primitives';
import { SplitRows } from '@/ui/split-rows';
import { Bar } from '@/ui/week-goal';
import { Window } from '@/ui/window';

/** Sin puntos por este rato, se avisa que no hay señal. */
const LOST_MS = 20_000;

/** La hora, que avanza sola mientras se ve la pantalla. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function RecordLive({ recording }: { recording: RecorderState }) {
  const c = useTheme();
  const t = useT();
  const k = t.record;
  const db = useSQLiteContext();
  const now = useNow();
  const { rec, live, lastAt, target } = recording;
  const sport = outingSport(rec.sport)!;
  const paused = isPaused(rec);
  const [asking, setAsking] = useState<'descartar' | 'corta' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ms = movingMs(rec, Math.max(now, rec.startedAt));
  const sec = Math.floor(ms / 1000);
  const mps = paused ? null : speedNow(live, ms);
  const goal = target && targetProgress(target, live.meters, ms, t);
  const none = '—';
  // Siempre con dos decimales, para que el número no salte de ancho.
  const amount = (live.meters / 1000).toFixed(2).replace('.', t.common.decimal);
  const speeds = sport.speed
    ? [
        {
          label: k.now[sport.speed],
          // Lo rápido que va en este momento, dicho como un kilómetro a ese paso.
          text: mps ? (speedText({ distanceM: 1000, durationSec: 1000 / mps }, sport, t) ?? none) : none,
        },
        {
          label: k.average[sport.speed],
          text:
            live.meters >= MIN_OUTING_M
              ? (speedText({ distanceM: live.meters, durationSec: sec }, sport, t) ?? none)
              : none,
        },
      ]
    : [];
  const signal = paused
    ? null
    : lastAt === null
      ? k.signal.searching
      : now - lastAt > LOST_MS && now - (rec.pauses.at(-1)?.to ?? 0) > LOST_MS
        ? k.signal.lost
        : null;

  const discard = async () => {
    setBusy(true);
    await endRecording();
    router.back();
  };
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
      const id = await addRecordedOuting(db, done.sport, localDate(new Date(done.startedAt)), done);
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
        <Icon name={sport.icon} size={46} />
      </View>

      <View accessible accessibilityLabel={`${k.distance}: ${amount} km`} style={{ marginTop: 20 }}>
        <Amount
          text={`${amount} km`}
          size={hugeSize(amount, 100)}
          unitSize={28}
          strong
          color={paused ? c.tone('#8F8F8F') : c.text}
        />
      </View>
      {goal ? (
        <View accessible style={{ marginTop: space.xs, marginBottom: space.md, gap: space.sm }}>
          <Bar part={goal.part} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {goal.reached ? <Icon name="check" size={20} color={c.accentBright} /> : null}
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
        <Amount text={durationText(sec)} size={56} unitSize={28} />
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
