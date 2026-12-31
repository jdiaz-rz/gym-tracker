// Antes de grabar una salida: cómo está la señal del GPS, el aviso de cada kilómetro y el botón de iniciar.
import * as Location from 'expo-location';
import { useSQLiteContext } from 'expo-sqlite';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { clearNextIntervals, getNextIntervals } from '@/db/intervals';
import { dueToday } from '@/db/outing-plan';
import {
  getAutoPause,
  getOutingVoice,
  getSplitAlerts,
  getTargetAlert,
  saveAutoPause,
  saveOutingVoice,
  saveSplitAlerts,
} from '@/db/outings';
import { type Intervals, aboutMinutes, intervalsText } from '@/domain/intervals';
import { localDate } from '@/domain/logging';
import { type PlanValues, whatText } from '@/domain/outing-plan';
import type { OutingSport, OutingSportId } from '@/domain/sports';
import { startRecording } from '@/gps/recorder';
import { CAN_SPEAK, say } from '@/gps/recorder-alerts';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { LegBars } from '@/ui/leg-bars';
import { Warning } from '@/ui/pieces';
import { KIND_ICON } from '@/ui/plan-kind';
import { CARD_BLEED, ScreenTitle, Txt } from '@/ui/primitives';
import { SaverWarning, useGpsSleeps } from '@/ui/saver-warning';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';

/** Con este error o menos (metros) la distancia sale bien desde el primer momento. */
const GOOD_ERROR = 20;

/** El error de la señal mientras se espera: null si la está buscando, undefined si falta el permiso. */
function useSignal(): number | null | undefined {
  const [error, setError] = useState<number | null>();
  useEffect(() => {
    let alive = true;
    let watch: Location.LocationSubscription | null = null;
    (async () => {
      // Solo si ya dio el permiso: pedirlo espera a que toque «Iniciar».
      if (!(await Location.getForegroundPermissionsAsync()).granted || !alive) return;
      setError(null);
      const started = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000 },
        ({ coords }) => alive && setError(coords.accuracy),
      );
      if (alive) watch = started;
      else started.remove();
    })().catch(() => undefined);
    return () => {
      alive = false;
      watch?.remove();
    };
  }, []);
  return error;
}

export function RecordStart({ sport }: { sport: OutingSport & { id: OutingSportId } }) {
  const c = useTheme();
  const t = useT();
  const k = t.record;
  const db = useSQLiteContext();
  const error = useSignal();
  const gpsSleeps = useGpsSleeps();
  const [alerts, setAlerts] = useState(true);
  const [autoPause, setAutoPause] = useState(false);
  const [voice, setVoice] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  /** Lo que toca hoy según el plan. */
  const [due, setDue] = useState<PlanValues | null>(null);
  const [intervals, setIntervals] = useState<Intervals | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useBusy();

  useEffect(() => {
    let alive = true;
    getSplitAlerts(db).then((on) => alive && setAlerts(on));
    getAutoPause(db, sport.id).then((on) => alive && setAutoPause(on));
    getOutingVoice(db).then((on) => alive && setVoice(on));
    dueToday(db, sport.id, localDate(new Date())).then((v) => alive && setDue(v));
    return () => {
      alive = false;
    };
  }, [db, sport.id]);

  // Al volver de armarlos.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      if (sport.intervals)
        getNextIntervals(db, sport.id, localDate(new Date())).then((plan) => alive && setIntervals(plan));
      return () => {
        alive = false;
      };
    }, [db, sport]),
  );

  /** Al prenderla habla una vez: así se sabe si se oye. */
  const switchVoice = async () => {
    setVoice(!voice);
    setNoVoice(false);
    saveOutingVoice(db, !voice);
    if (!voice) setNoVoice(!(await say(k.voice.sample)));
  };
  const start = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const targetAlert = await getTargetAlert(db);
      const why = await startRecording(sport.id, {
        alerts,
        // Quedarse quieto en un tramo suave lo dejaría detenido.
        autoPause: autoPause && !intervals,
        voice: voice && CAN_SPEAK,
        target: due,
        targetAlert,
        intervals,
      });
      if (why) setProblem(k.problems[why]);
      else await clearNextIntervals(db, sport.id);
    } catch (e) {
      setProblem(k.problems.error(e instanceof Error ? e.message : String(e)));
    }
    setBusy(false);
  };
  const ready = !!error && error <= GOOD_ERROR;
  const signal =
    error === undefined
      ? k.signal.unknown
      : error === null
        ? k.signal.searching
        : (ready ? k.signal.ready : k.signal.weak)(Math.max(1, Math.round(error)));

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: 18 }}>
        <ScreenTitle room={230} style={{ flex: 1 }}>
          {k.title.replace(' ', '\n')}
        </ScreenTitle>
        <View accessible accessibilityRole="image" accessibilityLabel={t.sports.names[sport.id]}>
          <Icon name={sport.icon} size={72} />
        </View>
      </View>
      {gpsSleeps ? <SaverWarning style={{ marginBottom: 20 }} /> : null}
      {due ? (
        <View
          accessible
          style={{
            marginHorizontal: -CARD_BLEED,
            paddingVertical: 18,
            paddingHorizontal: space.lg,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            backgroundColor: c.accent,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.lg,
          }}>
          <Icon name={KIND_ICON[due.kind]} size={34} color={c.onAccent} mono="macizo" />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="small" style={{ color: c.onAccentMuted }}>
              {t.plan.due}
            </Txt>
            <Txt variant="number" style={{ fontSize: 24, lineHeight: 29, color: c.onAccent }}>
              {whatText(due, t)}
            </Txt>
            <Txt variant="small" style={{ color: c.onAccentMuted }}>
              {t.plan.live.notice}
            </Txt>
          </View>
        </View>
      ) : null}
      <RowsCard style={due ? { borderTopLeftRadius: 0, borderTopRightRadius: 0 } : null}>
        <SettingRow icon="signal" title={k.signal.title} detail={signal} ready={ready} />
        {sport.intervals ? (
          <SettingRow
            icon="intervals"
            title={t.intervals.title}
            detail={
              intervals
                ? t.intervals.withTime(intervalsText(intervals, t), aboutMinutes(intervals, sport))
                : t.intervals.off
            }
            below={intervals ? <LegBars plan={intervals} height={44} /> : undefined}
            onPress={() => router.push({ pathname: '/intervalos', params: { deporte: sport.id } })}
          />
        ) : null}
        <SettingRow
          icon="vibration"
          title={k.alerts.title(sport.splitM / 1000)}
          detail={k.alerts.detail}
          on={alerts}
          onPress={() => {
            setAlerts(!alerts);
            saveSplitAlerts(db, !alerts);
          }}
        />
        {CAN_SPEAK ? (
          <SettingRow
            icon="voice"
            title={k.voice.title}
            detail={noVoice ? k.voice.missing : k.voice.detail[sport.speed ?? 'ritmo']}
            on={voice}
            onPress={switchVoice}
          />
        ) : null}
        {intervals ? (
          <SettingRow icon="autoPause" faint title={k.autoPause.title} detail={t.intervals.autoPauseOff} />
        ) : (
          <SettingRow
            icon="autoPause"
            title={k.autoPause.title}
            detail={k.autoPause.detail}
            on={autoPause}
            onPress={() => {
              setAutoPause(!autoPause);
              saveAutoPause(db, sport.id, !autoPause);
            }}
          />
        )}
      </RowsCard>
      {problem ? <Warning style={{ marginTop: space.lg }}>{problem}</Warning> : null}
      <View style={{ flex: 1, minHeight: 232, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            padding: 10,
            borderRadius: 93,
            borderWidth: 1,
            borderColor: c.tone('#4A1212'),
            backgroundColor: c.tone('#260A0A'),
          }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={start}
            style={({ pressed }) => ({
              width: 164,
              height: 164,
              borderRadius: 82,
              backgroundColor: c.accent,
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.sm,
              opacity: busy ? 0.5 : pressed ? 0.75 : 1,
            })}>
            <Icon name="go" size={38} color={c.onAccent} />
            <Txt variant="heading" style={{ fontSize: 21, letterSpacing: 0, color: c.onAccent }}>
              {k.go}
            </Txt>
          </Pressable>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="lock" size={28} />
        <View style={{ flex: 1, gap: 6 }}>
          {gpsSleeps ? null : <Txt style={{ fontWeight: '600' }}>{k.screenOff}</Txt>}
          <Txt variant="small" muted>
            {k.privacy}
          </Txt>
        </View>
      </View>
    </>
  );
}
