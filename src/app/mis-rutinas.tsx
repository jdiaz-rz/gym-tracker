import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getRoutine } from '@/db/routine';
import {
  EXAMPLES,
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
import { weekStartOf } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { SHORT_WEEKDAY } from '@/ui/day-editor';
import { Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { SavedDaysSection } from '@/ui/saved-days-section';
import { SmallButton } from '@/ui/today-editor';

type Open = { id: string; kind: 'usar' | 'borrar' } | null;
type Creating = null | 'menu' | 'copia' | 'ejemplo';

// Mis rutinas: cuál está activa, cambiar a otra, editar, copiar, borrar y crear nuevas.
export default function MyRoutinesScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const [list, setList] = useState<RoutineSummary[] | undefined>(undefined);
  const [pending, setPending] = useState<PendingRoutine | null>(null);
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
        const [l, p] = await Promise.all([listRoutines(db), getPendingRoutine(db)]);
        if (alive) {
          setList(l);
          setPending(p);
        }
      })();
      return () => {
        alive = false;
      };
    }, [db, version]),
  );

  const today = localDate(new Date());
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
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>Cargando…</Txt>
      </View>
    );
  }
  const pendingName = list.find((r) => r.id === pending?.routineId)?.name;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.lg, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      {pending && pendingName ? (
        <Card style={{ padding: space.md, gap: space.sm }}>
          <Txt>
            Desde el lunes {Number(pending.from.slice(8))} usarás «{pendingName}».
          </Txt>
          <View style={{ flexDirection: 'row' }}>
            <SmallButton
              title="No cambiar"
              onPress={() => act(() => cancelPendingRoutine(db), 'Sigues con tu rutina de ahora.')}
            />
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
                  {r.active ? 'Activa' : 'Desde el lunes'}
                </Txt>
              ) : null}
            </View>
            <Txt variant="small" muted>
              {days.length
                ? `${days.map((w) => SHORT_WEEKDAY[w]).join(' · ')} · ${days.length} ${days.length === 1 ? 'día' : 'días'}`
                : 'Sin días todavía'}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {!r.active && !isPending ? (
                <SmallButton title="Usar esta" accent onPress={() => setOpen({ id: r.id, kind: 'usar' })} />
              ) : null}
              <SmallButton
                title="Editar"
                onPress={() => router.push({ pathname: '/editar-rutina/[id]', params: { id: r.id } })}
              />
              <SmallButton
                title="Copiar"
                disabled={busy}
                onPress={async () => {
                  const src = await copyOf(r.id);
                  await act(
                    async () => void (await createRoutine(db, `Copia de ${r.name}`, sourceOfRoutine(src))),
                    `Creaste «Copia de ${r.name}».`,
                  );
                }}
              />
              {!r.active && !isPending ? (
                <SmallButton title="Borrar" onPress={() => setOpen({ id: r.id, kind: 'borrar' })} />
              ) : null}
            </View>
            {shown === 'usar' ? (
              <View style={{ gap: space.sm, marginTop: space.xs }}>
                <Txt style={{ fontWeight: '700' }}>¿Desde cuándo?</Txt>
                <Txt variant="small" muted>
                  Desde el próximo lunes, esta semana sigue con tu rutina de ahora. Desde hoy, los días de esta semana
                  que ya pasaron quedan como saltados.
                </Txt>
                {(['proximo_lunes', 'esta_semana'] as From[]).map((from) => (
                  <Button
                    key={from}
                    title={from === 'proximo_lunes' ? 'Desde el próximo lunes' : 'Desde hoy'}
                    kind={from === 'proximo_lunes' ? 'primary' : 'secondary'}
                    disabled={busy}
                    onPress={() =>
                      act(
                        () => switchRoutine(db, r.id, from, week),
                        from === 'proximo_lunes' ? `«${r.name}» empieza el próximo lunes.` : `Ahora usas «${r.name}».`,
                      )
                    }
                  />
                ))}
                <View style={{ flexDirection: 'row' }}>
                  <SmallButton title="Cancelar" onPress={() => setOpen(null)} />
                </View>
              </View>
            ) : null}
            {shown === 'borrar' ? (
              <View style={{ gap: space.sm, marginTop: space.xs }}>
                <Txt>¿Borrar «{r.name}»? Tu historial, récords y metas se conservan.</Txt>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <SmallButton
                    title="Sí, borrar"
                    accent
                    disabled={busy}
                    onPress={() => act(() => deleteRoutine(db, r.id), `Borraste «${r.name}».`)}
                  />
                  <SmallButton title="Cancelar" onPress={() => setOpen(null)} />
                </View>
              </View>
            ) : null}
          </Card>
        );
      })}

      {creating === null ? (
        <Button title="+ Nueva rutina" kind="secondary" onPress={() => setCreating('menu')} />
      ) : (
        <Card style={{ padding: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '700' }}>Nueva rutina</Txt>
          {creating === 'menu' ? (
            <>
              <Button title="Vacía" kind="secondary" disabled={busy} onPress={() => create('Rutina nueva', null)} />
              <Button title="Copia de una de mis rutinas" kind="secondary" onPress={() => setCreating('copia')} />
              <Button title="Copiar una rutina de ejemplo" kind="secondary" onPress={() => setCreating('ejemplo')} />
            </>
          ) : creating === 'copia' ? (
            list.map((r) => (
              <Button
                key={r.id}
                title={r.name}
                kind="secondary"
                disabled={busy}
                onPress={async () => create(`Copia de ${r.name}`, sourceOfRoutine(await copyOf(r.id)))}
              />
            ))
          ) : (
            EXAMPLES.map((e) => (
              <Button
                key={e.id}
                title={e.name}
                kind="secondary"
                disabled={busy}
                onPress={() => create(`Copia de ${e.name}`, sourceOfSeed(e))}
              />
            ))
          )}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title="Cancelar" onPress={() => setCreating(null)} />
          </View>
        </Card>
      )}
      <SavedDaysSection />
    </ScrollView>
  );
}
