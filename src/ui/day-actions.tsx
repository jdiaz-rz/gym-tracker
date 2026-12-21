// Botones al final del detalle de un día: editarlo, guardarlo como día guardado o cambiarlo esta semana.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { removeSavedFromWeek, saveAsDay } from '@/db/saved-days';
import type { Week } from '@/db/week';
import { type RoutineDay, isSavedDay } from '@/domain/routine';
import { relativeDay } from '@/domain/week';
import { space, useTheme } from '@/theme';
import { Button, Txt } from '@/ui/primitives';

export function DayActions({ day, week }: { day: RoutineDay; week: Week }) {
  const c = useTheme();
  const db = useSQLiteContext();
  const [notice, setNotice] = useState<string | null>(null);
  const saved = isSavedDay(day.id);
  const planned = week.plan.find((p) => p.dayId === day.id);
  const done = week.done.has(day.id);
  const date = planned?.date ?? null;
  // Se puede hacer un día guardado en su lugar si aún no pasó, no está hecho y hoy no tiene series.
  const canReplace =
    !saved &&
    date !== null &&
    planned?.mark === 'normal' &&
    date >= week.today &&
    !done &&
    !(date === week.today && week.hasSetsToday);

  return (
    <View style={{ gap: space.sm, marginTop: space.lg }}>
      {saved && date ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          Día guardado: lo haces {relativeDay(date, week.today)}, solo esta semana.
        </Txt>
      ) : null}
      <Button
        title={saved ? 'Editar este día guardado' : 'Editar este día'}
        kind="secondary"
        onPress={() => router.push({ pathname: '/editar-dia/[id]', params: { id: day.id } })}
      />
      {canReplace ? (
        <Button
          title="Hacer un día guardado en su lugar"
          kind="secondary"
          onPress={() => router.push({ pathname: '/usar-dia-guardado', params: { fecha: date } })}
        />
      ) : null}
      {saved && planned && !done ? (
        <Button
          title="Quitar de esta semana"
          kind="secondary"
          onPress={async () => {
            await removeSavedFromWeek(db, week, day.id);
            router.back();
          }}
        />
      ) : null}
      {!saved ? (
        <Button
          title="Guardar como día guardado"
          kind="secondary"
          onPress={async () => {
            await saveAsDay(db, day.id);
            setNotice(`Guardaste «${day.name}» en tus días guardados (en Mis rutinas).`);
          }}
        />
      ) : null}
      {notice ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {notice}
        </Txt>
      ) : null}
    </View>
  );
}
