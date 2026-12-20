import * as Crypto from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getSetting } from '@/db/settings';
import { type CommitContext, type CommitWhat, commitToRoutine, saveItems } from '@/db/today';
import { toBlocks } from '@/domain/routine';
import { type TodayItem, addItem, differsFromRoutine, moveBlock, updateItem } from '@/domain/today';
import { contentWidth, space, useTheme } from '@/theme';
import { useDayProgress } from '@/ui/day-plan';
import { ExercisePicker } from '@/ui/exercise-picker';
import { Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { ExerciseEditor, IconButton, SmallButton, isOwn } from '@/ui/today-editor';
import { useWeek } from '@/ui/use-week';

type Picker = { mode: 'add' } | { mode: 'replace'; itemId: string; name: string };
type Notice = { text: string; what?: CommitWhat };

// Cambios de hoy: orden, cambiar, agregar o quitar ejercicios y cambiar series o repeticiones.
// Valen solo hoy; cada cambio ofrece guardarlo también en la rutina (si así está en Ajustes).
export default function EditTodayScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const { state, reload } = useWeek();
  const day = state?.week.todayDay ?? null;
  const progress = useDayProgress(day);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [ask, setAsk] = useState(true);
  const [notice, setNotice] = useState<Notice | null>(null);
  // El aviso se va solo a los pocos segundos (si no se toca, el cambio queda solo para hoy).
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.what ? 10_000 : 4_000);
    return () => clearTimeout(timer);
  }, [notice]);

  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'today_changes_ask').then((v) => setAsk(v !== '0'));
    }, [db]),
  );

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
  const dayIds = routine.days.find((d) => d.id === day.id)?.exercises.map((e) => e.id) ?? [];
  const ctx: CommitContext = {
    date: week.today,
    dayId: day.id,
    dayExerciseIds: dayIds,
    effective: (it) => {
      const ex = list[items.findIndex((x) => x.id === it.id)];
      return { sets: ex.sets, repsMin: ex.repsMin, repsMax: ex.repsMax };
    },
  };

  const change = async (next: TodayItem[], text: string, what?: CommitWhat) => {
    await saveItems(db, week.today, day.id, next);
    reload();
    setNotice(ask && what ? { text, what } : { text });
  };
  const toRoutine = async (what: CommitWhat) => {
    await commitToRoutine(db, ctx, items, what);
    reload();
    setNotice({ text: what.kind === 'all' ? 'Tu rutina quedó como hoy.' : 'Guardado también en tu rutina.' });
  };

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
        {differsFromRoutine(items, dayIds) ? (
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

      {notice ? (
        <View style={[contentWidth, { position: 'absolute', top: space.sm, left: space.md, right: space.md }]}>
          <Card
            style={{
              padding: space.md,
              gap: space.sm,
              backgroundColor: c.surfaceRaised,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <View style={{ flex: 1, gap: space.sm }}>
              <Txt variant="small" style={{ fontWeight: '700' }}>
                {notice.text}
              </Txt>
              {notice.what ? (
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <SmallButton title="También en mi rutina" onPress={() => toRoutine(notice.what!)} accent />
                  <SmallButton title="Solo hoy" onPress={() => setNotice(null)} />
                </View>
              ) : null}
            </View>
            {notice.what ? null : <IconButton icon="close" label="Cerrar aviso" onPress={() => setNotice(null)} />}
          </Card>
        </View>
      ) : null}
    </View>
  );
}
