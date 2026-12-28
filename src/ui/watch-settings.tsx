// El apartado «Tu reloj» de Ajustes: qué se lee y para qué, conectarlo, lo último que llegó, desconectarlo y borrar.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { acceptWatch, countWatchWorkouts, isWatchOn, lastWatchWorkouts, leaveWatch } from '@/db/watch';
import { localDate, shortDate } from '@/domain/logging';
import { distanceText, durationText } from '@/domain/outings';
import type { UnusedWorkout, WatchWorkout } from '@/domain/watch';
import type { Dict } from '@/i18n/es';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { Icon, type IconName } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, SectionLabel, SmallButton, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { clockRange } from '@/ui/summary-parts';
import { type WatchRead, lastUnused, readWatch, useWatchVersion } from '@/ui/watch-sync';

import { Watch, type WatchPermission } from '../../modules/watch';

/** Cuántos se muestran en «Lo último que llegó». */
const SHOWN = 5;
const READS = { entrenos: 'watch', pulso: 'pulse', calorias: 'calories', pasos: 'walking' } as const;
const PERMISSIONS: WatchPermission[] = ['entrenos', 'pulso', 'calorias', 'distancia', 'pasos'];

type State = { on: boolean; count: number; last: WatchWorkout[]; missing: WatchPermission[]; unused: UnusedWorkout[] };

async function readState(db: SQLiteDatabase): Promise<State> {
  const [on, count, last] = await Promise.all([isWatchOn(db), countWatchWorkouts(db), lastWatchWorkouts(db, SHOWN)]);
  const given = Watch?.granted() ?? [];
  return { on, count, last, missing: PERMISSIONS.filter((p) => !given.includes(p)), unused: on ? lastUnused() : [] };
}

export function WatchSettings() {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.watch;
  const version = useWatchVersion();
  const [state, setState] = useState<State | null>(null);
  const [result, setResult] = useState<WatchRead | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<'desconectar' | 'borrar' | null>(null);

  // Los permisos se cambian fuera de la app: se miran también al volver.
  useEffect(() => {
    let alive = true;
    const read = () => readState(db).then((s) => alive && setState(s));
    read();
    const listener = AppState.addEventListener('change', (now) => now === 'active' && read());
    return () => {
      alive = false;
      listener.remove();
    };
  }, [db, version]);

  if (!state) return null;
  if (!Watch) return <Txt muted>{k.unavailable}</Txt>;
  const watch = Watch;
  const load = async () => setState(await readState(db));

  const search = async () => {
    setBusy(true);
    setResult(await readWatch(db));
    await load();
    setBusy(false);
  };
  /** Pregunta en Android y busca. Si Android ya no pregunta, abre su pantalla de permisos. */
  const allow = async () => {
    setBusy(true);
    const before = watch.granted().length;
    await watch.ask().catch(() => undefined);
    if (state.on && watch.granted().length === before) watch.manage();
    await search();
  };
  const connect = async () => {
    setBusy(true);
    await acceptWatch(db, new Date().toISOString());
    await allow();
  };
  const leave = async (erase: boolean) => {
    await leaveWatch(db, new Date().toISOString(), erase);
    setAsking(null);
    setResult(null);
    await load();
  };

  const eraser = state.count ? (
    asking === 'borrar' ? (
      <Confirm
        loose
        text={k.eraseAsk}
        loses={k.eraseLoses}
        keeps={k.eraseKeeps}
        note={k.eraseNote}
        yes={t.common.delete}
        onYes={() => leave(true)}
        onNo={() => setAsking(null)}
      />
    ) : (
      <SmallButton title={k.erase} onPress={() => setAsking('borrar')} />
    )
  ) : null;

  if (!state.on)
    return (
      <View>
        <Txt muted>{k.intro}</Txt>
        <SectionLabel>{k.reads}</SectionLabel>
        <Card style={{ padding: space.lg, gap: space.md }}>
          {(Object.keys(READS) as (keyof typeof READS)[]).map((what) => (
            <Line key={what} icon={READS[what]} text={k.list[what]} />
          ))}
          <Txt variant="small" muted>
            {k.never}
          </Txt>
        </Card>
        <SectionLabel>{k.why}</SectionLabel>
        <Txt muted>{k.whyText}</Txt>
        <SectionLabel>{k.where}</SectionLabel>
        <Txt muted>{k.whereText}</Txt>
        <Wide style={{ marginTop: space.xl, gap: space.md }}>
          <Warning>{k.first}</Warning>
          <Button title={k.connect} disabled={busy} onPress={connect} />
          <Txt variant="small" muted style={{ paddingHorizontal: space.md }}>
            {k.connectHint}
          </Txt>
          {eraser}
        </Wide>
      </View>
    );

  const blocked = state.missing.includes('entrenos');
  const missing = state.missing.map((p) => k.names[p]);
  return (
    <View>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Icon name="watch" size={34} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading">{k.on}</Txt>
            <Txt variant="small" muted>
              {busy ? k.searching : !state.count && state.unused.length ? k.unused.only : k.found(state.count)}
            </Txt>
          </View>
        </View>
        {blocked || missing.length ? (
          <>
            <Warning>{blocked ? k.noPermission : k.missing(t.allSports.joined(missing))}</Warning>
            {blocked ? (
              <Button title={k.allow} disabled={busy} onPress={allow} />
            ) : (
              <SmallButton title={k.allow} disabled={busy} onPress={allow} />
            )}
          </>
        ) : null}
        {blocked ? null : (
          <>
            {result === 'falla' ? <Warning>{k.failed}</Warning> : null}
            {result === 'listo' && !state.count && !state.unused.length ? <Warning>{k.none}</Warning> : null}
            <Txt variant="small" muted>
              {k.late}
            </Txt>
            <SmallButton title={k.search} disabled={busy} onPress={search} />
          </>
        )}
      </Card>

      {state.last.length ? (
        <>
          <SectionLabel>{k.last}</SectionLabel>
          <RowsCard>
            {state.last.map((w) => (
              <WorkoutRow key={w.id} workout={w} />
            ))}
          </RowsCard>
        </>
      ) : null}

      {state.unused.length ? (
        <>
          <SectionLabel>{k.unused.title}</SectionLabel>
          <RowsCard>
            {state.unused.slice(0, SHOWN).map((w) => (
              <View key={w.id} style={{ paddingVertical: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
                  <Txt variant="subheading" style={{ flex: 1 }}>
                    {w.kind ? t.sports.names[w.kind] : k.unused.name(w.type)}
                  </Txt>
                  <Txt variant="small" muted>
                    {shortDate(localDate(new Date(w.startedAt)), t)}
                  </Txt>
                </View>
                <Txt variant="small" muted>
                  {clockRange(new Date(w.startedAt).toISOString(), new Date(w.endedAt).toISOString(), t)}
                </Txt>
                <Txt variant="small" muted>
                  {k.unused[w.why]}
                </Txt>
              </View>
            ))}
          </RowsCard>
        </>
      ) : null}

      <RowsCard style={{ marginTop: space.xl }}>
        <SettingRow icon="lock" title={k.manage} detail={k.manageHint} onPress={() => watch.manage()} />
      </RowsCard>
      <Wide style={{ marginTop: space.md, gap: space.sm }}>
        {asking === 'desconectar' ? (
          <Confirm
            loose
            text={k.leaveAsk}
            keeps={k.leaveKeeps}
            note={k.leaveNote}
            yes={k.leave}
            onYes={() => leave(false)}
            onNo={() => setAsking(null)}
          />
        ) : (
          <SmallButton title={k.leave} onPress={() => setAsking('desconectar')} />
        )}
        {eraser}
      </Wide>
    </View>
  );
}

function Line({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Icon name={icon} size={24} />
      <Txt style={{ flex: 1 }}>{text}</Txt>
    </View>
  );
}

const amount = (n: number, t: Dict) => n.toLocaleString(t.common.locale);

function WorkoutRow({ workout: w }: { workout: WatchWorkout }) {
  const c = useTheme();
  const t = useT();
  const k = t.watch;
  const facts: { icon: IconName; text: string | null }[] = [
    { icon: 'rest', text: durationText(Math.round((w.endedAt - w.startedAt) / 1000)) },
    { icon: 'pulse', text: w.avgBpm === null ? null : k.bpm(w.avgBpm, w.maxBpm) },
    { icon: 'calories', text: w.kcal === null ? null : k.kcal(amount(w.kcal, t)) },
    { icon: 'route', text: w.distanceM === null ? (w.hasRoute ? k.withRoute : null) : distanceText(w.distanceM, t) },
    { icon: 'walking', text: w.steps === null ? null : k.steps(amount(w.steps, t)) },
    { icon: 'map', text: w.distanceM !== null && w.hasRoute ? k.withRoute : null },
  ];
  return (
    <View style={{ paddingVertical: 14, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
        <Txt variant="subheading" style={{ flex: 1 }}>
          {t.sports.names[w.kind]}
        </Txt>
        <Txt variant="small" muted>
          {shortDate(localDate(new Date(w.startedAt)), t)}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: space.xs }}>
        {facts.map((f) =>
          f.text ? (
            <View key={f.icon} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Icon name={f.icon} size={17} />
              <Txt variant="small" style={{ color: c.textSoft }}>
                {f.text}
              </Txt>
            </View>
          ) : null,
        )}
      </View>
    </View>
  );
}
