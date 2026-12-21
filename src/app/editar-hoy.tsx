import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { isSavedDay, toBlocks } from '@/domain/routine';
import { addItem, differsFromRoutine, moveBlock, updateItem } from '@/domain/today';
import { contentWidth, space, useTheme } from '@/theme';
import { useDayProgress } from '@/ui/day-plan';
import { ExercisePicker } from '@/ui/exercise-picker';
import { Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { ExerciseEditor, IconButton, isOwn } from '@/ui/today-editor';
import { TodayNoticeBanner, dayIdsOf, useTodayNotice } from '@/ui/today-notice';
import { useWeek } from '@/ui/use-week';

type Picker = { mode: 'add' } | { mode: 'replace'; itemId: string; name: string };

// Cambios de hoy: orden, cambiar, agregar o quitar ejercicios y cambiar series o repeticiones.
// Valen solo hoy; cada cambio ofrece guardarlo también en la rutina (si así está en Ajustes).
export default function EditTodayScreen() {
  const c = useTheme();
  const { state, reload } = useWeek();
  const day = state?.week.todayDay ?? null;
  const progress = useDayProgress(day);
  const [picker, setPicker] = useState<Picker | null>(null);
  const { notice, setNotice, save: change, toRoutine } = useTodayNotice(state, reload);

  if (!state || !day) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{state === undefined ? 'Cargando…' : 'Hoy no hay día para editar.'}</Txt>
      </View>
    );
  }

  const { routine, week } = state;
  const items = week.todayItems;
  const list = day.exercises;
  const dayIds = dayIdsOf(routine, week);

  if (picker) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled">
        <ExercisePicker
          title={picker.mode === 'add' ? 'Agregar ejercicio' : `Cambiar ${picker.name} por…`}
          onCancel={() => setPicker(null)}
          onPick={async (e) => {
            setPicker(null);
            if (picker.mode === 'add') {
              const id = Crypto.randomUUID();
              await change(addItem(items, id, e.id, e.name), `${e.name} agregado hoy.`, { kind: 'item', itemId: id });
            } else {
              const it = items.find((x) => x.id === picker.itemId)!;
              await change(
                updateItem(items, it.id, { exerciseId: e.id, exerciseName: e.name }),
                `Hoy haces ${e.name} en lugar de ${picker.name}.`,
                isOwn(it, dayIds) ? { kind: 'item', itemId: it.id } : undefined,
              );
            }
          }}
        />
      </ScrollView>
    );
  }

  const blocks = toBlocks(list);
  const starts = blocks.map((_, i) => blocks.slice(0, i).reduce((n, b) => n + b.items.length, 0));

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={[
          contentWidth,
          {
            padding: space.lg,
            paddingTop: notice ? 96 : space.lg,
            gap: space.md,
            paddingBottom: space.xxl + REST_BAR_SPACE,
          },
        ]}>
        <Txt muted>
          Los cambios valen solo para hoy. Un ejercicio con series ya anotadas no se puede quitar ni cambiar.
        </Txt>
        {blocks.map((b, bi) => (
          <Card key={b.items[0].id} style={{ padding: space.md, gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Txt variant="label" muted style={{ flex: 1 }}>
                {b.kind === 'biserie' ? 'Biserie' : `Ejercicio ${starts[bi] + 1}`}
              </Txt>
              <IconButton
                icon="chevron-up"
                label="Subir"
                disabled={bi === 0}
                onPress={() => change(moveBlock(items, list, starts[bi], -1), 'Orden cambiado hoy.', { kind: 'order' })}
              />
              <IconButton
                icon="chevron-down"
                label="Bajar"
                disabled={bi === blocks.length - 1}
                onPress={() => change(moveBlock(items, list, starts[bi], 1), 'Orden cambiado hoy.', { kind: 'order' })}
              />
            </View>
            {b.items.map((ex, k) => (
              <ExerciseEditor
                key={ex.id}
                ex={ex}
                item={items[starts[bi] + k]}
                routine={routine}
                dayIds={dayIds}
                progress={progress}
                canRemove={list.length > 1}
                onChange={change}
                items={items}
                onReplace={(it, name) => setPicker({ mode: 'replace', itemId: it.id, name })}
              />
            ))}
          </Card>
        ))}
        <Button title="Agregar ejercicio" kind="secondary" onPress={() => setPicker({ mode: 'add' })} />
        {differsFromRoutine(items, dayIds) && !isSavedDay(day.id) ? (
          <Card style={{ padding: space.md, gap: space.sm }}>
            <Txt variant="small" muted>
              Hoy es distinto de tu rutina. Puedes dejar tu rutina igual a hoy (sin contar los ejercicios sumados de
              otros días).
            </Txt>
            <Button
              title="Guardar los cambios en mi rutina"
              kind="secondary"
              onPress={() => toRoutine({ kind: 'all' })}
            />
          </Card>
        ) : null}
      </ScrollView>

      <TodayNoticeBanner notice={notice} onRoutine={toRoutine} onClose={() => setNotice(null)} />
    </View>
  );
}
