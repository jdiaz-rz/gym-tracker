// Sección "Días guardados" de Mis rutinas: verlos, crearlos, editarlos y borrarlos.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { deleteSavedDay, listSavedDays, newSavedDay } from '@/db/saved-days';
import type { RoutineDay } from '@/domain/routine';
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
      <Button title="+ Nuevo día guardado" kind="secondary" onPress={async () => edit(await newSavedDay(db))} />
    </View>
  );
}
