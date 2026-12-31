// El apartado «Tu reloj» de Ajustes: conectarlo, lo último que llegó, los permisos que faltan, desconectarlo y borrar.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useEffect, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';

import { countWatchWorkouts, acceptWatch, isWatchOn, leaveWatch } from '@/db/watch';
import { type Arrived, lastArrived } from '@/db/watch-outings';
import type { UnusedWorkout } from '@/domain/watch';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, touch, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, SectionLabel, SmallButton, Txt } from '@/ui/primitives';
import { FoldRow } from '@/ui/rows';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { ArrivedRow, UnusedRow } from '@/ui/watch-arrived';
import { Rule, WatchCard, WatchHead, watchFigures } from '@/ui/watch-parts';
import { type WatchRead, lastSearch, lastUnused, readWatch, useWatchVersion } from '@/ui/watch-sync';

import { Watch, type WatchPermission } from '../../modules/watch';

/** Cuántos se muestran en «Lo último que llegó». */
const SHOWN = 5;
const PERMISSIONS: WatchPermission[] = ['entrenos', 'pulso', 'calorias', 'distancia', 'pasos'];
const SAMPLE = { avgBpm: 118, maxBpm: 138, kcal: 512 };

type State = {
  on: boolean;
  count: number;
  last: Arrived[];
  given: WatchPermission[];
  unused: UnusedWorkout[];
  /** Hace cuántos minutos se buscó; null si no se ha buscado desde que se abrió la app. */
  ago: number | null;
};

async function readState(db: SQLiteDatabase): Promise<State> {
  const [on, count, last] = await Promise.all([isWatchOn(db), countWatchWorkouts(db), lastArrived(db, SHOWN)]);
  const searched = lastSearch();
  return {
    on,
    count,
    last,
    given: Watch?.granted() ?? [],
    unused: on ? lastUnused() : [],
    ago: searched === null ? null : Math.floor((Date.now() - searched) / 60_000),
  };
}

export function WatchSettings({
  toTop,
}: {
  /** Arriba está lo que falta: al conectar, la pantalla vuelve allá. */ toTop: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.watch;
  const version = useWatchVersion();
  const [state, setState] = useState<State | null>(null);
  const [result, setResult] = useState<WatchRead | null>(null);
  const [busy, setBusy] = useBusy();
  const [noSamsung, setNoSamsung] = useState(false);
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
    toTop();
  };
  const leave = async (erase: boolean) => {
    await leaveWatch(db, new Date().toISOString(), erase);
    setAsking(null);
    setResult(null);
    await load();
  };

  const about = (
    <RowsCard>
      <FoldRow icon="watch" title={k.reads.title} detail={k.reads.note}>
        {k.reads.list.map((what) => (
          <View key={what} style={{ flexDirection: 'row', gap: space.sm }}>
            <Icon name="check" size={20} />
            <Txt style={{ flex: 1 }}>{what}</Txt>
          </View>
        ))}
        <Txt variant="small" muted>
          {k.reads.why}
        </Txt>
        <Txt variant="small" muted>
          {k.reads.never}
        </Txt>
      </FoldRow>
      <FoldRow icon="lock" title={k.where.title} detail={k.where.note}>
        <Txt variant="small" muted>
          {k.where.text}
        </Txt>
      </FoldRow>
    </RowsCard>
  );
  const eraser = !state.count ? null : asking === 'borrar' ? (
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
    <Pressable
      accessibilityRole="button"
      onPress={() => setAsking('borrar')}
      style={({ pressed }) => ({
        minHeight: touch,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon name="trash" size={22} />
      <Txt variant="small" style={{ fontWeight: '600' }}>
        {k.erase}
      </Txt>
    </Pressable>
  );

  if (!state.on)
    return (
      <View>
        <Txt muted>{k.intro}</Txt>
        <WatchCard
          title={k.sample.title}
          note={k.sample.note}
          figures={watchFigures(SAMPLE, t)}
          style={{ marginTop: space.lg }}
        />
        <SectionLabel>{k.steps.title}</SectionLabel>
        <Card style={{ paddingTop: space.xs, paddingHorizontal: space.lg, paddingBottom: space.lg }}>
          <Step n={1} title={k.steps.share} text={k.steps.shareText}>
            <SmallButton title={k.steps.open} onPress={() => setNoSamsung(!watch.openSamsungHealth())} />
            {noSamsung ? <Warning>{k.steps.notFound}</Warning> : null}
          </Step>
          <Rule />
          <Step n={2} title={k.steps.read} text={k.steps.readText} />
          <Rule />
          <Step n={3} title={k.steps.train} text={k.steps.trainText} />
          <Button title={k.connect} disabled={busy} onPress={connect} />
        </Card>
        <View style={{ marginVertical: space.sm }}>{about}</View>
        <Wide>{eraser}</Wide>
      </View>
    );

  const missing = PERMISSIONS.filter((p) => !state.given.includes(p));
  const blocked = missing.includes('entrenos');
  const lacking = blocked ? (['entrenos'] as const) : missing;
  const news =
    result === 'falla'
      ? k.failed
      : result === 'listo' && !state.count && !state.unused.length && !missing.length
        ? k.none
        : null;
  return (
    <View style={{ gap: space.sm }}>
      {missing.length ? (
        <MissingPermission
          title={k.missing(t.allSports.joined(lacking.map((p) => k.ofNames[p])))}
          note={
            blocked
              ? k.noPermission
              : state.given.length > 1
                ? k.rest(
                    t.allSports.joined(PERMISSIONS.slice(1).flatMap((p) => (missing.includes(p) ? [] : [k.names[p]]))),
                  )
                : null
          }
          busy={busy}
          onAllow={allow}
        />
      ) : null}
      {blocked ? null : (
        <Card style={{ padding: space.lg, gap: space.md }}>
          <WatchHead
            title={k.on}
            note={busy ? k.searching : state.ago === null ? k.notSearched : k.searched(state.ago)}>
            <SmallButton title={k.search} disabled={busy} onPress={search} />
          </WatchHead>
          {news ? <Warning>{news}</Warning> : null}
        </Card>
      )}

      {state.last.length ? (
        <View>
          <SectionLabel>{k.last}</SectionLabel>
          <RowsCard>
            {state.last.map((w) => (
              <ArrivedRow key={w.id} workout={w} given={state.given} />
            ))}
          </RowsCard>
        </View>
      ) : null}
      {state.unused.length ? <UnusedRow unused={state.unused.slice(0, SHOWN)} /> : null}

      {about}
      <RowsCard>
        <SettingRow icon="settings" title={k.manage} detail={k.manageHint} onPress={() => watch.manage()} />
      </RowsCard>
      <Wide style={{ gap: space.sm }}>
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
          <Button kind="secondary" title={k.leave} onPress={() => setAsking('desconectar')} />
        )}
        {eraser}
      </Wide>
    </View>
  );
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children?: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: 14, flexDirection: 'row', gap: 14 }}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: c.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Txt style={{ fontWeight: '700', color: c.onAccent }}>{n}</Txt>
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {text}
        </Txt>
        {children ? <View style={{ marginTop: space.sm, gap: space.sm }}>{children}</View> : null}
      </View>
    </View>
  );
}

function MissingPermission({
  title,
  note,
  busy,
  onAllow,
}: {
  title: string;
  note: string | null;
  busy: boolean;
  onAllow: () => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <Card style={{ padding: space.lg, gap: 14, borderWidth: 1, borderColor: c.warning, borderRadius: radius.lg }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="urgent" size={30} color={c.warning} mono />
        <View style={{ flex: 1, gap: 1 }}>
          <Txt variant="subheading">{title}</Txt>
          {note ? (
            <Txt variant="small" muted>
              {note}
            </Txt>
          ) : null}
        </View>
      </View>
      <ZoneContext value="card">
        <Button title={t.watch.allow} disabled={busy} onPress={onAllow} />
      </ZoneContext>
    </Card>
  );
}
