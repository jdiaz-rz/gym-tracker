import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { getRoutine } from '@/db/routine';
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
  switchRoutine,
} from '@/db/routines';
import { localDate } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import type { Rotation } from '@/domain/rotation';
import { weekStartOf } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, Card, Txt, SmallButton, ScreenTitle } from '@/ui/primitives';
import { Icon } from '@/ui/icon';
import { FloatPanel, MenuRow, Wide } from '@/ui/pieces';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { type RoutinePanel, RoutineCard } from '@/ui/routine-card';
import { RotationSection } from '@/ui/rotation-section';
import { SavedDaysSection } from '@/ui/saved-days-section';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';

type Open = { id: string; kind: NonNullable<RoutinePanel> } | null;
type Creating = null | 'menu' | 'copia';

// Pestaña Rutinas: cuál está activa, cambiar a otra, editar, copiar, borrar y crear nuevas.
export default function MyRoutinesScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.list;
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const [list, setList] = useState<RoutineSummary[] | undefined>(undefined);
  /** Cada rutina completa, para ver los músculos de sus días. */
  const [full, setFull] = useState<Map<string, Routine>>(new Map());
  const [pending, setPending] = useState<PendingRoutine | null>(null);
  const [rotation, setRotation] = useState<Rotation | null>(null);
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<Open>(null);
  const [creating, setCreating] = useState<Creating>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  useFocusEffect(
    useCallback(() => {
      // `version` cambia tras cada acción y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      (async () => {
        // Con turno de rutinas, el lunes ya debe figurar como activa la que toca.
        await applyPendingRoutine(db, localDate(new Date()));
        const [l, p, rot] = await Promise.all([listRoutines(db), getPendingRoutine(db), getRotation(db)]);
        const all = await Promise.all(l.map((r) => getRoutine(db, r.id)));
        if (alive) {
          // La activa va primero.
          setList([...l].sort((a, b) => Number(b.active) - Number(a.active)));
          setFull(new Map(all.flatMap((r) => (r ? [[r.id, r]] : []))));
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
  const { state, reload } = useWeek(today);
  const week = { weekStart: weekStartOf(today), today };
  const act = async (fn: () => Promise<void>, text: string | null = null) => {
    setBusy(true);
    try {
      await fn();
      setNotice(text);
      setOpen(null);
      setVersion((v) => v + 1);
      reload();
      // El aviso sale arriba, y la que pasa a ser la activa también.
      scroll.current?.scrollTo({ y: 0, animated: true });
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
  const leaveTo = (path: '/ejemplos' | '/rutina-ia') => {
    setCreating(null);
    router.push(path);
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
      ref={scroll}
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          padding: space.xl,
          paddingTop: insets.top + space.md,
          gap: space.sm,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <View>
        <TopBar />
        <ScreenTitle style={{ marginTop: space.lg, marginBottom: space.md }}>{t.titles.myRoutines}</ScreenTitle>
      </View>
      {pending && pendingName ? (
        <Card style={{ padding: space.lg, flexDirection: 'row', gap: 14 }}>
          <Icon name="week" size={30} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: '600' }}>{k.fromMonday(Number(pending.from.slice(8)), pendingName)}</Txt>
            <Txt variant="small" muted style={{ marginTop: 3, marginBottom: space.md }}>
              {k.untilThen}
            </Txt>
            <View style={{ flexDirection: 'row' }}>
              <SmallButton title={k.dontChange} onPress={() => act(() => cancelPendingRoutine(db), k.keepCurrent)} />
            </View>
          </View>
        </Card>
      ) : null}
      {notice ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="check" size={20} color={c.text} />
          <Txt accessibilityRole="alert" variant="small" style={{ flex: 1 }}>
            {notice}
          </Txt>
        </View>
      ) : null}

      {list.map((r) => (
        <RoutineCard
          key={r.id}
          routine={r}
          full={full.get(r.id) ?? null}
          current={full.get(list.find((x) => x.active)?.id ?? '') ?? null}
          cycle={state?.week.cycle?.now}
          today={today}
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
              // Para el lunes ya lo dice la tarjeta de arriba.
              from === 'proximo_lunes' ? null : k.nowUsing(r.name),
            )
          }
          onDelete={() => act(() => deleteRoutine(db, r.id, localDate(new Date())), k.deleted(r.name))}
        />
      ))}

      {creating === null ? (
        <Wide style={{ marginTop: space.xs }}>
          <Button title={k.newRoutine} icon="add" onPress={() => setCreating('menu')} />
        </Wide>
      ) : (
        <FloatPanel
          title={creating === 'copia' ? k.whichCopy : k.newTitle}
          onClose={() => setCreating(null)}
          closeLabel={t.common.cancel}
          style={{ paddingVertical: 6 }}>
          {creating === 'menu' ? (
            <>
              <MenuRow first icon="add" title={k.empty} disabled={busy} onPress={() => create(k.defaultName, null)} />
              <MenuRow icon="copy" title={k.copyMine} onPress={() => setCreating('copia')} />
              <MenuRow icon="routines" title={k.copyExample} onPress={() => leaveTo('/ejemplos')} />
              <MenuRow icon="ai" title={t.routines.ai.menu} onPress={() => leaveTo('/rutina-ia')} />
            </>
          ) : (
            <>
              <Txt variant="small" muted style={{ marginBottom: space.xs }}>
                {k.copyNote}
              </Txt>
              {list.map((r, i) => (
                <MenuRow
                  key={r.id}
                  first={i === 0}
                  title={r.name}
                  detail={r.days.length ? t.common.days(r.days.length) : k.noDays}
                  end="copy"
                  disabled={busy}
                  onPress={async () => create(k.copyOf(r.name), sourceOfRoutine(await copyOf(r.id)))}
                />
              ))}
            </>
          )}
        </FloatPanel>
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
