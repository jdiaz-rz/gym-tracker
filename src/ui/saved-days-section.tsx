// Sección "Días guardados" de Mis rutinas: verlos, crearlos, editarlos y borrarlos.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getRoutine } from '@/db/routine';
import { type RoutineSummary, listRoutines } from '@/db/routines';
import { deleteSavedDay, listSavedDays, newSavedDay, saveAsDay } from '@/db/saved-days';
import type { Routine, RoutineDay } from '@/domain/routine';
import { space, useTheme } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { Confirm } from '@/ui/confirm';
import { daySummary } from '@/ui/day-plan';
import { FloatPanel, MenuRow } from '@/ui/pieces';
import { Button, Card, SectionLabel, Txt, SmallButton } from '@/ui/primitives';

export function SavedDaysSection() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.saved;
  const db = useSQLiteContext();
  const [days, setDays] = useState<RoutineDay[]>([]);
  const [version, setVersion] = useState(0);
  const [confirm, setConfirm] = useState<string | null>(null);
  // Crear: menú (vacío o copia), elegir rutina, o elegir uno de sus días.
  const [creating, setCreating] = useState<null | 'menu' | 'rutina' | Routine>(null);
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      // `version` cambia tras borrar y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      listSavedDays(db).then((d) => alive && setDays(d));
      return () => {
        alive = false;
      };
    }, [db, version]),
  );

  const muscleOf = useMuscleOf();
  const edit = (id: string) => router.push({ pathname: '/editar-dia/[id]', params: { id } });

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ marginBottom: 6 }}>
        <SectionLabel>{k.title}</SectionLabel>
        <Txt muted style={{ marginTop: -6 }}>
          {k.intro}
        </Txt>
      </View>
      {days.map((d) => (
        <Card key={d.id} style={{ padding: space.lg, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
                {d.name}
              </Txt>
              <Txt variant="small" style={{ color: d.exercises.length ? c.textMuted : c.warning }}>
                {d.exercises.length ? daySummary(d, t) : k.empty}
              </Txt>
            </View>
            {d.exercises.length ? <BodyPair lit={musclesOf(d, muscleOf)} /> : null}
          </View>
          {confirm === d.id ? (
            <Confirm
              text={k.confirmDelete(d.name)}
              loses={k.loses}
              keeps={k.keeps}
              yes={t.routines.list.yesDelete}
              onNo={() => setConfirm(null)}
              onYes={async () => {
                await deleteSavedDay(db, d.id);
                setConfirm(null);
                setVersion((v) => v + 1);
              }}
            />
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <SmallButton grow icon="edit" title={t.routines.list.edit} onPress={() => edit(d.id)} />
              <SmallButton grow icon="trash" title={t.routines.list.delete} onPress={() => setConfirm(d.id)} />
            </View>
          )}
        </Card>
      ))}
      {notice ? (
        <Txt variant="small" muted>
          {notice}
        </Txt>
      ) : null}
      {creating === null ? (
        <Button
          title={k.add}
          icon="savedDay"
          kind="secondary"
          onPress={() => {
            setNotice(null);
            setCreating('menu');
          }}
        />
      ) : (
        <FloatPanel
          title={creating === 'menu' ? k.newTitle : creating === 'rutina' ? k.whichRoutine : k.whichDay(creating.name)}
          onClose={() => setCreating(null)}
          closeLabel={t.common.cancel}
          style={{ paddingVertical: 6 }}>
          {creating === 'menu' ? (
            <>
              <MenuRow
                first
                icon="add"
                title={t.routines.edit.empty}
                onPress={async () => edit(await newSavedDay(db))}
              />
              <MenuRow
                icon="copy"
                title={k.copyFromRoutine}
                onPress={async () => {
                  setRoutines(await listRoutines(db));
                  setCreating('rutina');
                }}
              />
            </>
          ) : creating === 'rutina' ? (
            routines.map((r, i) => (
              <MenuRow
                key={r.id}
                first={i === 0}
                title={r.name}
                onPress={async () => {
                  const full = await getRoutine(db, r.id);
                  if (full) setCreating(full);
                }}
              />
            ))
          ) : (
            [...creating.days]
              .sort((x, y) => (x.weekday ?? 8) - (y.weekday ?? 8))
              .map((d, i) => (
                <MenuRow
                  key={d.id}
                  first={i === 0}
                  title={`${d.weekday ? `${t.common.weekdays[d.weekday]}: ` : ''}${d.name}`}
                  onPress={async () => {
                    await saveAsDay(db, d.id);
                    setCreating(null);
                    setNotice(k.copied(d.name));
                    setVersion((v) => v + 1);
                  }}
                />
              ))
          )}
        </FloatPanel>
      )}
    </View>
  );
}
