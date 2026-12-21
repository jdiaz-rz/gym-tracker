// Sección "Días guardados" de Mis rutinas: verlos, crearlos, editarlos y borrarlos.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getRoutine } from '@/db/routine';
import { type RoutineSummary, listRoutines } from '@/db/routines';
import { deleteSavedDay, listSavedDays, newSavedDay, saveAsDay } from '@/db/saved-days';
import { type Routine, type RoutineDay, WEEKDAY_LABEL } from '@/domain/routine';
import { space, useTheme } from '@/theme';
import { daySummary } from '@/ui/day-plan';
import { Button, Card, SectionLabel, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

export function SavedDaysSection() {
  const c = useTheme();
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
    <View style={{ gap: space.md, marginTop: space.md }}>
      <SectionLabel>Días guardados</SectionLabel>
      <Txt variant="small" muted>
        Días sueltos que puedes hacer una semana en lugar del que toca (desde Hoy o Semana) o copiar a una rutina al
        agregarle un día.
      </Txt>
      {days.map((d) => (
        <Card key={d.id} style={{ padding: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '700' }}>{d.name}</Txt>
          <Txt variant="small" style={{ color: d.exercises.length ? c.textMuted : c.warning }}>
            {d.exercises.length ? daySummary(d) : 'Vacío: agrégale ejercicios'}
          </Txt>
          {confirm === d.id ? (
            <View style={{ gap: space.sm }}>
              <Txt variant="small">¿Borrar «{d.name}»? Tu historial se conserva.</Txt>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <SmallButton
                  title="Sí, borrar"
                  accent
                  onPress={async () => {
                    await deleteSavedDay(db, d.id);
                    setConfirm(null);
                    setVersion((v) => v + 1);
                  }}
                />
                <SmallButton title="Cancelar" onPress={() => setConfirm(null)} />
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <SmallButton title="Editar" onPress={() => edit(d.id)} />
              <SmallButton title="Borrar" onPress={() => setConfirm(d.id)} />
            </View>
          )}
        </Card>
      ))}
      {notice ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {notice}
        </Txt>
      ) : null}
      {creating === null ? (
        <Button
          title="+ Nuevo día guardado"
          kind="secondary"
          onPress={() => {
            setNotice(null);
            setCreating('menu');
          }}
        />
      ) : (
        <Card style={{ padding: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '700' }}>
            {creating === 'menu'
              ? 'Nuevo día guardado'
              : creating === 'rutina'
                ? '¿De qué rutina?'
                : `¿Qué día de «${creating.name}»?`}
          </Txt>
          {creating === 'menu' ? (
            <>
              <Button title="Vacío" kind="secondary" onPress={async () => edit(await newSavedDay(db))} />
              <Button
                title="Copiar un día de una rutina"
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
                  title={`${d.weekday ? `${WEEKDAY_LABEL[d.weekday]}: ` : ''}${d.name}`}
                  kind="secondary"
                  onPress={async () => {
                    await saveAsDay(db, d.id);
                    setCreating(null);
                    setNotice(`Copiaste «${d.name}» a tus días guardados.`);
                    setVersion((v) => v + 1);
                  }}
                />
              ))
          )}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title="Cancelar" onPress={() => setCreating(null)} />
          </View>
        </Card>
      )}
    </View>
  );
}
