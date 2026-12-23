import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLang, useT } from '@/i18n';
import { routineText } from '@/db/factory-names';
import { getRoutine } from '@/db/routine';
import { EXAMPLES } from '@/db/example-routines';
import { getRotation } from '@/db/rotation';
import {
  applyPendingRoutine,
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
import type { Routine } from '@/domain/routine';
import type { Rotation } from '@/domain/rotation';
import { weekStartOf } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, CARD_BLEED, Card, Txt, SmallButton, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { type RoutinePanel, RoutineCard } from '@/ui/routine-card';
import { RotationSection } from '@/ui/rotation-section';
import { SavedDaysSection } from '@/ui/saved-days-section';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

type Open = { id: string; kind: NonNullable<RoutinePanel> } | null;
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
  /** La activa completa, para ver los músculos de cada día. */
  const [active, setActive] = useState<Routine | null>(null);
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
        const now = l.find((r) => r.active);
        const full = now ? await getRoutine(db, now.id) : null;
        if (alive) {
          setList(l);
          setActive(full);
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
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl, paddingTop: insets.top + space.md }}>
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
          padding: space.xl,
          paddingTop: insets.top + space.md,
          gap: space.md,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <View>
        <TopBar />
        <ScreenTitle style={{ marginTop: space.lg, marginBottom: space.md }}>{t.titles.myRoutines}</ScreenTitle>
      </View>
      {pending && pendingName ? (
        <Card style={{ padding: space.lg, gap: space.md }}>
          <Txt>{k.fromMonday(Number(pending.from.slice(8)), pendingName)}</Txt>
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={k.dontChange} onPress={() => act(() => cancelPendingRoutine(db), k.keepCurrent)} />
          </View>
        </Card>
      ) : null}
      {notice ? (
        <Txt variant="small" muted>
          {notice}
        </Txt>
      ) : null}

      {list.map((r) => (
        <RoutineCard
          key={r.id}
          routine={r}
          full={r.active ? active : null}
          isPending={pending?.routineId === r.id}
          rotating={rotation !== null}
          busy={busy}
          panel={open?.id === r.id ? open.kind : null}
          onPanel={(kind) => setOpen(kind && { id: r.id, kind })}
          onCopy={async () => {
            const src = await copyOf(r.id);
            await act(
              async () => void (await createRoutine(db, k.copyOf(r.name), sourceOfRoutine(src))),
              k.created(k.copyOf(r.name)),
            );
          }}
          onUse={(from) =>
            act(
              () => switchRoutine(db, r.id, from, week),
              from === 'proximo_lunes' ? k.startsMonday(r.name) : k.nowUsing(r.name),
            )
          }
          onDelete={() => act(() => deleteRoutine(db, r.id, localDate(new Date())), k.deleted(r.name))}
        />
      ))}

      {creating === null ? (
        <Wide>
          <Button title={k.newRoutine} icon="add" onPress={() => setCreating('menu')} />
        </Wide>
      ) : (
        <Card style={{ padding: space.lg, gap: space.sm }}>
          <Txt variant="subheading" style={{ marginBottom: space.xs }}>
            {k.newTitle}
          </Txt>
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
                subtitle={e.days.map((d) => t.common.weekdaysShort[d.weekday]).join(', ')}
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

/** Un botón tan ancho como los paneles. */
const Wide = ({ children }: { children: ReactNode }) => (
  <View style={{ marginHorizontal: -CARD_BLEED }}>{children}</View>
);
