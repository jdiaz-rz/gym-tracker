// Apartado temporal de Ajustes: la prueba del GPS con la pantalla apagada.
import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { formatClock } from '@/domain/rest';
import { longestGapSec, medianAccuracy, trackMeters } from '@/domain/track';
import { type GpsRun, type StartProblem, clearGpsRun, loadGpsRun, startGpsRun, stopGpsRun } from '@/gps/gps-test';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { prepareRestAlerts } from '@/ui/rest-alerts';

const REFRESH_MS = 2000;

export function GpsTestSection() {
  const t = useT();
  return Platform.OS === 'web' ? <Txt muted>{t.gps.onlyPhone}</Txt> : <GpsTest />;
}

function GpsTest() {
  const c = useTheme();
  const t = useT();
  const k = t.gps;
  const [run, setRun] = useState<GpsRun | null>();
  const [now, setNow] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const loaded = await loadGpsRun();
    setNow(Date.now());
    setRun(loaded);
  }, []);
  const running = !!run && run.stoppedAt === null;
  useEffect(() => {
    // La primera lectura espera un instante, como las siguientes.
    const first = setTimeout(refresh, 0);
    const timer = running ? setInterval(refresh, REFRESH_MS) : null;
    return () => {
      clearTimeout(first);
      if (timer) clearInterval(timer);
    };
  }, [refresh, running]);

  const act = async (work: () => Promise<StartProblem | null | void>) => {
    setBusy(true);
    setProblem(null);
    try {
      const why = await work();
      if (why) setProblem(k.problems[why]);
    } catch (e) {
      setProblem(k.problems.error(e instanceof Error ? e.message : String(e)));
    }
    await refresh();
    setBusy(false);
  };
  const start = () =>
    act(async () => {
      // El mismo permiso de los avisos del descanso: sin él, el aviso fijo no se ve.
      await prepareRestAlerts();
      return startGpsRun(k.notice);
    });

  if (run === undefined) return <Txt muted>{t.today.screen.loading}</Txt>;
  return (
    <View style={{ gap: space.lg }}>
      {run ? <Numbers run={run} now={now} title={running ? k.running : k.result} t={t} /> : <Intro t={t} />}
      {problem ? <Txt style={{ color: c.warning }}>{problem}</Txt> : null}
      {running ? (
        <Button title={k.stop} disabled={busy} onPress={() => act(stopGpsRun)} />
      ) : (
        <Button title={run ? k.again : k.start} disabled={busy} onPress={start} />
      )}
      {run && !running ? (
        <Button title={k.clear} kind="secondary" disabled={busy} onPress={() => act(clearGpsRun)} />
      ) : null}
    </View>
  );
}

function Intro({ t }: { t: Dict }) {
  return (
    <View style={{ gap: space.md }}>
      <Txt>{t.gps.intro}</Txt>
      {t.gps.steps.map((s, i) => (
        <Txt key={s}>{`${i + 1}. ${s}`}</Txt>
      ))}
      <Txt variant="small" muted>
        {t.gps.privacy}
      </Txt>
    </View>
  );
}

function Numbers({ run, now, title, t }: { run: GpsRun; now: number; title: string; t: Dict }) {
  const k = t.gps;
  const { points } = run;
  const end = run.stoppedAt ?? now;
  const accuracy = medianAccuracy(points);
  const delay = Math.max(0, ...points.map((p) => p.receivedAt - p.at)) / 1000;
  const rows = [
    [k.distance, `${(trackMeters(points) / 1000).toFixed(2).replace('.', t.common.decimal)} km`],
    [k.time, formatClock((end - run.startedAt) / 1000)],
    [k.points, String(points.length)],
    [k.away, String(points.filter((p) => p.away).length)],
    [k.gap, `${Math.round(longestGapSec(points, run.startedAt, end))} s`],
    [k.delay, `${Math.round(delay)} s`],
    [k.accuracy, accuracy === null ? '—' : `${Math.round(accuracy)} m`],
  ];
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt variant="heading">{title}</Txt>
      {points.length === 0 && run.stoppedAt === null ? <Txt muted>{k.waiting}</Txt> : null}
      {rows.map(([label, value]) => (
        <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
          <Txt muted style={{ flex: 1 }}>
            {label}
          </Txt>
          <Txt style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{value}</Txt>
        </View>
      ))}
    </Card>
  );
}
