// Traer un recorrido de un archivo GPX. `salida`: a cuál se le pone; sin ella se pregunta. `deporte`: el de una nueva.
// `de`: otra app acaba de compartir el archivo.
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getOuting } from '@/db/outings';
import { type RouteHome, addFileRoute, attachRoute, findRouteHome } from '@/db/route-file';
import { type FileRoute, fitsOuting } from '@/domain/gpx';
import { capitalize, longDate } from '@/domain/logging';
import { type Outing, distanceText, durationText } from '@/domain/outings';
import { OUTING_SPORTS, type OutingSportId, outingSport } from '@/domain/sports';
import { weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { Warning, Wide } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Button, Card, SectionLabel, ScreenTitle, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RouteDrawing } from '@/ui/route-drawing';
import { type FileProblem, type FileRead, pickRoute, takeSharedRoute } from '@/ui/route-file';
import { HomeRow, NoRoute, RouteSteps } from '@/ui/route-file-parts';
import { RowsCard } from '@/ui/setting-rows';
import { clockRange } from '@/ui/summary-parts';
import { useBusy } from '@/ui/use-busy';

const NEW = 'nueva';
type Ready = { route: FileRoute; home: RouteHome; asked: Outing | null };

export default function RouteFileScreen() {
  const { salida, deporte, de } = useLocalSearchParams<{ salida?: string; deporte?: string; de?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.routeFile;
  const [ready, setReady] = useState<Ready | null>(null);
  const [problem, setProblem] = useState<FileProblem | null>(null);
  const [busy, setBusy] = useBusy();
  /** La salida elegida, o `NEW`. */
  const [chosen, setChosen] = useState(NEW);
  const [sport, setSport] = useState<OutingSportId>('caminata');

  const show = async (file: FileRead | null) => {
    if (file && !file.ok) {
      setProblem(file.problem);
      setReady(null);
    } else if (file) {
      const home = await findRouteHome(db, file.route);
      const asked = salida ? await getOuting(db, salida) : null;
      const best = asked ?? home.outings.find((o) => fitsOuting(file.route, o));
      setChosen(best?.id ?? NEW);
      setSport(outingSport(deporte)?.id ?? home.sport);
      setProblem(null);
      setReady({ route: file.route, home, asked });
    }
    setBusy(false);
  };

  useEffect(() => {
    if (!de) return;
    let alive = true;
    takeSharedRoute().then((file) => (alive ? show(file) : undefined));
    return () => {
      alive = false;
    };
    // Se lee una sola vez por cada archivo que llega.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [de]);

  const pick = async () => {
    setBusy(true);
    await show(await pickRoute().catch((): FileRead => ({ ok: false, problem: 'leer' })));
  };
  const open = (id: string) => router.replace({ pathname: '/recorrido/[id]', params: { id } });
  const save = async () => {
    if (!ready) return;
    setBusy(true);
    let id = chosen;
    if (chosen === NEW) id = await addFileRoute(db, sport, ready.route);
    else await attachRoute(db, chosen, ready.route);
    syncReminders(db);
    open(id);
  };

  const screen = (title: string, children: React.ReactNode, lead?: string) => (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{title}</ScreenTitle>
      {lead ? <Txt style={{ marginTop: space.xs, color: c.textSoft }}>{lead}</Txt> : null}
      <View style={{ height: space.lg }} />
      {children}
    </ScrollView>
  );

  if (!ready) {
    return screen(
      k.title,
      <>
        {problem ? (
          <Card style={{ padding: space.lg, marginBottom: space.sm }}>
            <Warning>{k.problems[problem]}</Warning>
          </Card>
        ) : null}
        <RouteSteps />
        <Wide style={{ marginTop: space.sm }}>
          <Button title={busy ? k.reading : problem ? k.other : k.pick} icon="import" disabled={busy} onPress={pick} />
        </Wide>
        <NoRoute />
      </>,
      k.lead,
    );
  }

  const { route, home, asked } = ready;
  const already = asked ? null : home.already;
  const options = asked ? [] : home.outings;
  const target = asked ?? options.find((o) => o.id === chosen);
  const measured = (distanceM: number | null, sec: number) =>
    distanceM === null ? durationText(sec) : t.sports.held.doneIn(distanceText(distanceM, t), durationText(sec));
  const dayAnd = (o: Pick<Outing, 'date' | 'distanceM' | 'durationSec'>) =>
    k.dayAnd(longDate(o.date, t), o.distanceM === null ? durationText(o.durationSec) : distanceText(o.distanceM, t));
  const day = t.common.weekdays[weekdayOfDate(route.date)];
  return screen(
    options.length && !already ? k.which : k.title,
    <>
      <RouteDrawing
        path={route.path}
        height={220}
        below={
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Amount text={distanceText(route.distanceM, t)} size={28} unitSize={15} strong />
              <Txt variant="small" muted>
                {durationText(route.durationSec)}
              </Txt>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Txt style={{ fontWeight: '600' }}>{capitalize(longDate(route.date, t))}</Txt>
              <Txt variant="small" muted>
                {clockRange(new Date(route.startedAt).toISOString(), new Date(route.endedAt).toISOString(), t)}
              </Txt>
            </View>
          </View>
        }
      />

      {already ? (
        <Txt style={{ marginTop: space.lg }}>{k.already}</Txt>
      ) : (
        <>
          {options.length ? (
            <RowsCard style={{ marginTop: space.sm }}>
              {options.map((o) => (
                <HomeRow
                  key={o.id}
                  title={k.onDay(t.sports.names[o.sport as OutingSportId], day)}
                  detail={measured(o.distanceM, o.durationSec)}
                  fits={fitsOuting(route, o)}
                  selected={chosen === o.id}
                  onPress={() => setChosen(o.id)}
                />
              ))}
              <HomeRow
                title={k.fresh}
                detail={k.freshDetail}
                selected={chosen === NEW}
                onPress={() => setChosen(NEW)}
              />
            </RowsCard>
          ) : null}
          {target ? null : (
            <>
              <SectionLabel>{k.sport}</SectionLabel>
              <Segments
                options={OUTING_SPORTS.map((s) => ({ value: s.id, label: t.sports.names[s.id] }))}
                value={sport}
                onChange={setSport}
              />
            </>
          )}
          {target && !fitsOuting(route, target) ? (
            <Card style={{ padding: space.lg, marginTop: space.sm }}>
              <Warning>{k.mismatch(dayAnd(route), dayAnd(target))}</Warning>
            </Card>
          ) : null}
        </>
      )}
      <Wide style={{ marginTop: space.lg, gap: space.sm }}>
        {already ? (
          <Button title={k.see} onPress={() => open(already.id)} />
        ) : (
          <Button title={target ? k.save : k.saveNew} disabled={busy} onPress={save} />
        )}
        <Button title={k.other} kind="secondary" disabled={busy} onPress={pick} />
      </Wide>
      {target && !already ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {k.keeps}
        </Txt>
      ) : null}
    </>,
  );
}
