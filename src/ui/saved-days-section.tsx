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
import { daySummary } from '@/ui/day-plan';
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

  const edit = (id: string) => router.push({ pathname: '/editar-dia/[id]', params: { id } });

  return (
    <View style={{ gap: space.md }}>
      <View>
        <SectionLabel>{k.title}</SectionLabel>
        <Txt muted>{k.intro}</Txt>
      </View>
      {days.map((d) => (
        <Card key={d.id} style={{ padding: space.lg, gap: space.xs }}>
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {d.name}
          </Txt>
          <Txt variant="small" style={{ color: d.exercises.length ? c.textMuted : c.warning }}>
            {d.exercises.length ? daySummary(d, t) : k.empty}
          </Txt>
          {confirm === d.id ? (
            <View style={{ gap: space.md, marginTop: space.sm }}>
              <Txt variant="small">{k.confirmDelete(d.name)}</Txt>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <SmallButton
                  title={t.routines.list.yesDelete}
                  accent
                  onPress={async () => {
                    await deleteSavedDay(db, d.id);
                    setConfirm(null);
                    setVersion((v) => v + 1);
                  }}
                />
                <SmallButton title={t.common.cancel} onPress={() => setConfirm(null)} />
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
              <SmallButton icon="edit" title={t.routines.list.edit} onPress={() => edit(d.id)} />
              <SmallButton icon="trash" title={t.routines.list.delete} onPress={() => setConfirm(d.id)} />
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
        <Card style={{ padding: space.lg, gap: space.sm }}>
          <Txt variant="subheading" style={{ marginBottom: space.xs }}>
            {creating === 'menu' ? k.newTitle : creating === 'rutina' ? k.whichRoutine : k.whichDay(creating.name)}
          </Txt>
          {creating === 'menu' ? (
            <>
              <Button
                title={t.routines.edit.empty}
                kind="secondary"
                onPress={async () => edit(await newSavedDay(db))}
              />
              <Button
                title={k.copyFromRoutine}
                kind="secondary"
                onPress={async () => {
                  setRoutines(await listRoutines(db));
                  setCreating('rutina');
                }}
              />
            </>
          ) : creating === 'rutina' ? (
            routines.map((r) => (
              <Button
                key={r.id}
                title={r.name}
                kind="secondary"
                onPress={async () => {
                  const full = await getRoutine(db, r.id);
                  if (full) setCreating(full);
                }}
              />
            ))
          ) : (
            [...creating.days]
              .sort((a, b) => (a.weekday ?? 8) - (b.weekday ?? 8))
              .map((d) => (
                <Button
                  key={d.id}
                  title={`${d.weekday ? `${t.common.weekdays[d.weekday]}: ` : ''}${d.name}`}
                  kind="secondary"
                  onPress={async () => {
                    await saveAsDay(db, d.id);
                    setCreating(null);
                    setNotice(k.copied(d.name));
                    setVersion((v) => v + 1);
                  }}
                />
              ))
          )}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setCreating(null)} />
          </View>
        </Card>
      )}
    </View>
  );
}
