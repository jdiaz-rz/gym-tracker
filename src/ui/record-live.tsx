// Una salida grabándose: distancia, tiempo y ritmo en grande, los kilómetros hechos, y pausar o terminar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { addRecordedOuting } from '@/db/outings';
import { speedNow } from '@/domain/live-track';
import { localDate } from '@/domain/logging';
import { durationText, speedText } from '@/domain/outings';
import { MIN_OUTING_M, isPaused, movingMs } from '@/domain/recording';
import { outingSport } from '@/domain/sports';
import { type RecorderState, endRecording, measureRecording, pauseRecording, resumeRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { HoldButton } from '@/ui/hold-button';
import { Icon } from '@/ui/icon';
import { TextButton, Warning } from '@/ui/pieces';
import { Button, Card, SectionLabel, Txt } from '@/ui/primitives';
import { SplitRows } from '@/ui/split-rows';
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
  const { rec, live, lastAt } = recording;
  const sport = outingSport(rec.sport)!;
  const paused = isPaused(rec);
  const [asking, setAsking] = useState<'descartar' | 'corta' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ms = movingMs(rec, Math.max(now, rec.startedAt));
  const sec = Math.floor(ms / 1000);
  const mps = paused ? null : speedNow(live, ms);
  const none = '—';
  // Siempre con dos decimales, para que el número no salte de ancho.
  const amount = (live.meters / 1000).toFixed(2).replace('.', t.common.decimal);
  const stats = [
    { label: k.time, text: durationText(sec) },
    ...(sport.speed
      ? [
          {
            label: k.now[sport.speed],
            // Lo rápido que va en este momento, dicho como un kilómetro a ese paso.
            text: mps ? speedText({ distanceM: 1000, durationSec: 1000 / mps }, sport, t) : none,
          },
          {
            label: k.average[sport.speed],
            text:
              live.meters >= MIN_OUTING_M ? speedText({ distanceM: live.meters, durationSec: sec }, sport, t) : none,
          },
        ]
      : []),
  ];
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
      router.replace({ pathname: '/recorrido/[id]', params: { id } });
      await endRecording();
    } catch (e) {
      setProblem(k.problems.save(e instanceof Error ? e.message : String(e)));
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, gap: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name={sport.icon} size={40} />
        <Txt accessibilityLiveRegion="polite" variant="heading" style={{ flex: 1 }}>
          {paused ? k.paused : k.recording}
        </Txt>
      </View>

      <Card style={{ padding: space.lg, gap: space.xl }}>
        <View accessible accessibilityLabel={`${k.distance}: ${amount} km`}>
          <Txt
            variant="number"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontSize: 76, lineHeight: 84, letterSpacing: -2, color: paused ? c.textMuted : c.text }}>
            {amount}
            <Txt variant="number" style={{ fontSize: 28, lineHeight: 84, letterSpacing: 0, color: c.textMuted }}>
              {' km'}
            </Txt>
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: space.lg }}>
          {stats.map((s, i) => (
            <View key={s.label} accessible style={{ flexGrow: 1, flexBasis: i ? '40%' : '100%' }}>
              <Txt variant="small" muted>
                {s.label}
              </Txt>
              <Txt
                variant="number"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={i ? { fontSize: 22, lineHeight: 28, letterSpacing: 0 } : { fontSize: 44, lineHeight: 50 }}>
                {s.text}
              </Txt>
            </View>
          ))}
        </View>
      </Card>
      {signal ? <Warning>{signal}</Warning> : null}

      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm, marginHorizontal: -space.md }}>
          <View style={{ flex: 1 }}>
            <Button
              title={paused ? k.resume : k.pause}
              kind="light"
              disabled={busy}
              onPress={paused ? resumeRecording : pauseRecording}
            />
          </View>
          <HoldButton title={k.finish} hint={k.hold} disabled={busy} onDone={finish} />
        </View>
        <Txt variant="small" muted style={{ textAlign: 'center' }}>
          {k.hold}
        </Txt>
        {problem ? <Warning>{problem}</Warning> : null}
        {asking === 'descartar' ? (
          <Confirm text={k.discardAsk} yes={k.discardYes} onYes={discard} onNo={() => setAsking(null)} />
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
          <Button title={k.discard} kind="filled" onPress={discard} />
        </View>
      </Window>
    </View>
  );
}
