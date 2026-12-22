import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLang, useT } from '@/i18n';
import { routineText } from '@/db/factory-names';
import { getRoutine } from '@/db/routine';
import { EXAMPLES } from '@/db/example-routines';
import { getRotation } from '@/db/rotation';
import {
  applyPendingRoutine,
  type From,
  type PendingRoutine,
  type RoutineSource,
  type RoutineSummary,
  cancelPendingRoutine,
  createRoutine,
  deleteRoutine,
  getPendingRoutine,
  listRoutines,
  sourceOfRoutine,
  sourceOfSeed,
  switchRoutine,
} from '@/db/routines';
import { localDate } from '@/domain/logging';
import { WEEKDAYS } from '@/domain/routine';
import type { Rotation } from '@/domain/rotation';
import { weekStartOf } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { AccentBar, Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RotationSection } from '@/ui/rotation-section';
import { SavedDaysSection } from '@/ui/saved-days-section';
import { SmallButton } from '@/ui/today-editor';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

type Open = { id: string; kind: 'usar' | 'borrar' } | null;
type Creating = null | 'menu' | 'copia' | 'ejemplo';

// Pestaña Rutinas: cuál está activa, cambiar a otra, editar, copiar, borrar y crear nuevas.
export default function MyRoutinesScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.list;
  const lang = useLang();
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const [list, setList] = useState<RoutineSummary[] | undefined>(undefined);
  const [pending, setPending] = useState<PendingRoutine | null>(null);
  const [rotation, setRotation] = useState<Rotation | null>(null);
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<Open>(null);
  const [creating, setCreating] = useState<Creating>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      // `version` cambia tras cada acción y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      (async () => {
        // Con turno de rutinas, el lunes ya debe figurar como activa la que toca.
        await applyPendingRoutine(db, localDate(new Date()));
        const [l, p, rot] = await Promise.all([listRoutines(db), getPendingRoutine(db), getRotation(db)]);
        if (alive) {
          setList(l);
          setPending(p);
          setRotation(rot);
        }
      })();
      return () => {
        alive = false;
      };
    }, [db, version]),
  );

  const today = useToday();
  const week = { weekStart: weekStartOf(today), today };
  const act = async (fn: () => Promise<void>, text: string | null = null) => {
    setBusy(true);
    try {
      await fn();
      setNotice(text);
      setOpen(null);
      setVersion((v) => v + 1);
    } finally {
      setBusy(false);
    }
  };
  const create = async (name: string, source: RoutineSource | null) => {
    setBusy(true);
    const id = await createRoutine(db, name, source);
    setBusy(false);
    setCreating(null);
    setVersion((v) => v + 1);
    router.push({ pathname: '/editar-rutina/[id]', params: { id } });
  };
  const copyOf = async (id: string) => (await getRoutine(db, id))!;

  if (!list) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg, paddingTop: insets.top + space.lg }}>
        <Txt muted>{t.today.screen.loading}</Txt>
      </View>
    );
  }
  const pendingName = list.find((r) => r.id === pending?.routineId)?.name;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          padding: space.lg,
          paddingTop: insets.top + space.lg,
          gap: space.md,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <View>
        <TopBar />
        <Txt variant="title" style={{ marginTop: space.xs }}>
          {t.titles.myRoutines}
        </Txt>
        <View style={{ marginTop: space.sm }}>
          <AccentBar />
        </View>
      </View>
      {pending && pendingName ? (
        <Card style={{ padding: space.md, gap: space.sm }}>
          <Txt>{k.fromMonday(Number(pending.from.slice(8)), pendingName)}</Txt>
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={k.dontChange} onPress={() => act(() => cancelPendingRoutine(db), k.keepCurrent)} />
          </View>
        </Card>
      ) : null}
      {notice ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {notice}
        </Txt>
      ) : null}

      {list.map((r) => {
        const isPending = pending?.routineId === r.id;
        const shown = open?.id === r.id ? open.kind : null;
        const days = WEEKDAYS.filter((w) => r.days.some((d) => d.weekday === w));
        return (
          <Card key={r.id} style={{ padding: space.md, gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Txt style={{ fontWeight: '700', flex: 1 }}>{r.name}</Txt>
              {r.active || isPending ? (
                <Txt variant="small" style={{ fontWeight: '700' }}>
                  {r.active ? k.active : k.fromNextMonday}
                </Txt>
              ) : null}
            </View>
            <Txt variant="small" muted>
              {r.mode === 'ciclo' && r.days.length
                ? `${t.routines.cycle.inOrder} · ${t.common.days(r.days.length)}`
                : days.length
                  ? `${days.map((w) => t.common.weekdaysShort[w]).join(' · ')} · ${t.common.days(days.length)}`
                  : k.noDays}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {!r.active && !isPending ? (
                <SmallButton title={k.use} accent onPress={() => setOpen({ id: r.id, kind: 'usar' })} />
              ) : null}
              <SmallButton
                title={k.edit}
                onPress={() => router.push({ pathname: '/editar-rutina/[id]', params: { id: r.id } })}
              />
              <SmallButton
                title={k.copy}
                disabled={busy}
                onPress={async () => {
                  const src = await copyOf(r.id);
                  await act(
                    async () => void (await createRoutine(db, k.copyOf(r.name), sourceOfRoutine(src))),
                    k.created(k.copyOf(r.name)),
                  );
                }}
              />
              {!r.active && !isPending ? (
                <SmallButton title={k.delete} onPress={() => setOpen({ id: r.id, kind: 'borrar' })} />
              ) : null}
            </View>
            {shown === 'usar' ? (
              <View style={{ gap: space.sm, marginTop: space.xs }}>
                <Txt style={{ fontWeight: '700' }}>{k.when}</Txt>
                <Txt variant="small" muted>
                  {k.whenNote}
                </Txt>
                {rotation ? (
                  <Txt variant="small" style={{ color: c.warning }}>
                    {t.routines.rotation.stopsRotation}
                  </Txt>
                ) : null}
                {(['proximo_lunes', 'esta_semana'] as From[]).map((from) => (
                  <Button
                    key={from}
                    title={from === 'proximo_lunes' ? k.nextMonday : k.fromToday}
                    kind={from === 'proximo_lunes' ? 'primary' : 'secondary'}
                    disabled={busy}
                    onPress={() =>
                      act(
                        () => switchRoutine(db, r.id, from, week),
                        from === 'proximo_lunes' ? k.startsMonday(r.name) : k.nowUsing(r.name),
                      )
                    }
                  />
                ))}
                <View style={{ flexDirection: 'row' }}>
                  <SmallButton title={t.common.cancel} onPress={() => setOpen(null)} />
                </View>
              </View>
            ) : null}
            {shown === 'borrar' ? (
              <View style={{ gap: space.sm, marginTop: space.xs }}>
                <Txt>{k.confirmDelete(r.name)}</Txt>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <SmallButton
                    title={k.yesDelete}
                    accent
                    disabled={busy}
                    onPress={() => act(() => deleteRoutine(db, r.id, localDate(new Date())), k.deleted(r.name))}
                  />
                  <SmallButton title={t.common.cancel} onPress={() => setOpen(null)} />
                </View>
              </View>
            ) : null}
          </Card>
        );
      })}

      {creating === null ? (
        <Button title={k.newRoutine} kind="secondary" onPress={() => setCreating('menu')} />
      ) : (
        <Card style={{ padding: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '700' }}>{k.newTitle}</Txt>
          {creating === 'menu' ? (
            <>
              <Button title={k.empty} kind="secondary" disabled={busy} onPress={() => create(k.defaultName, null)} />
              <Button title={k.copyMine} kind="secondary" onPress={() => setCreating('copia')} />
              <Button title={k.copyExample} kind="secondary" onPress={() => setCreating('ejemplo')} />
              <Button
                title={t.routines.ai.menu}
                kind="secondary"
                onPress={() => {
                  setCreating(null);
                  router.push('/rutina-ia');
                }}
              />
            </>
          ) : creating === 'copia' ? (
            list.map((r) => (
              <Button
                key={r.id}
                title={r.name}
                kind="secondary"
                disabled={busy}
                onPress={async () => create(k.copyOf(r.name), sourceOfRoutine(await copyOf(r.id)))}
              />
            ))
          ) : (
            EXAMPLES.map((e) => (
              <Button
                key={e.id}
                title={routineText(e.name, lang)}
                subtitle={e.days.map((d) => t.common.weekdaysShort[d.weekday]).join(' · ')}
                kind="secondary"
                disabled={busy}
                onPress={() => create(k.copyOf(routineText(e.name, lang)), sourceOfSeed(e))}
              />
            ))
          )}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setCreating(null)} />
          </View>
        </Card>
      )}
      <RotationSection
        routines={list}
        rotation={rotation}
        today={today}
        onChanged={(text) => {
          setNotice(text);
          setVersion((v) => v + 1);
        }}
      />
      <SavedDaysSection />
    </ScrollView>
  );
}
