import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { isSavedDay, toBlocks } from '@/domain/routine';
import { pairChoices } from '@/domain/day-draft';
import {
  type TodayItem,
  addItem,
  differsFromRoutine,
  itemOf,
  moveBlock,
  pairItems,
  unpairItems,
  updateItem,
} from '@/domain/today';
import { contentWidth, space, useTheme } from '@/theme';
import { useDayProgress } from '@/ui/day-plan';
import { ExercisePicker } from '@/ui/exercise-picker';
import { Button, Card, Txt, IconButton, SmallButton, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { ExerciseEditor, isOwn } from '@/ui/today-editor';
import { TodayNoticeBanner, dayIdsOf, useTodayNotice } from '@/ui/today-notice';
import { useWeek } from '@/ui/use-week';

type Picker =
  { mode: 'add' } | { mode: 'pair'; exId: string; name: string } | { mode: 'replace'; itemId: string; name: string };

// Cambios de hoy: orden, cambiar, agregar o quitar ejercicios y cambiar series o repeticiones.
// Valen solo hoy; cada cambio ofrece guardarlo también en la rutina (si así está en Ajustes).
export default function EditTodayScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.today.edit;
  const { state, reload } = useWeek();
  const day = state?.week.todayDay ?? null;
  const progress = useDayProgress(day);
  const [picker, setPicker] = useState<Picker | null>(null);
  const { notice, setNotice, save: change, toRoutine } = useTodayNotice(state, reload);

  if (!state || !day) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{state === undefined ? t.today.screen.loading : k.none}</Txt>
      </View>
    );
  }

  const { routine, week } = state;
  const items = week.todayItems;
  const list = day.exercises;
  const dayIds = dayIdsOf(routine, week);

  /** Une o separa una biserie hoy. Solo se ofrece para la rutina si los dos son del día. */
  const changePair = (next: TodayItem[], itemIds: string[], text: string) => {
    const own = next.filter((it) => itemIds.includes(it.id)).every((it) => isOwn(it, dayIds));
    return change(next, text, own ? { kind: 'pair', itemIds } : undefined);
  };

  if (picker) {
    const pairing = picker.mode === 'pair' ? { ...picker, item: itemOf(items, picker.exId)! } : null;
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[
          contentWidth,
          { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}
        keyboardShouldPersistTaps="handled">
        <ExercisePicker
          title={picker.mode === 'add' ? k.add : pairing ? k.pairWith(pairing.name) : k.replace(picker.name)}
          pair={
            pairing
              ? {
                  choices: pairChoices(
                    list.filter((e) => (progress?.[e.id]?.done ?? 0) < e.sets),
                    pairing.exId,
                  ),
                  self: list.find((e) => e.id === pairing.exId)!.options.map((o) => o.exerciseId),
                  onPick: async (p) => {
                    setPicker(null);
                    const other = itemOf(items, p.id)!.id;
                    await changePair(
                      pairItems(items, pairing.item.id, other),
                      [pairing.item.id, other],
                      k.paired(pairing.name, p.name),
                    );
                  },
                }
              : undefined
          }
          onCancel={() => setPicker(null)}
          onPick={async (e) => {
            setPicker(null);
            if (pairing) {
              const id = Crypto.randomUUID();
              await changePair(
                pairItems(addItem(items, id, e.id, e.name), pairing.item.id, id),
                [pairing.item.id, id],
                k.paired(pairing.name, e.name),
              );
            } else if (picker.mode === 'add') {
              const id = Crypto.randomUUID();
              await change(addItem(items, id, e.id, e.name), k.added(e.name), { kind: 'item', itemId: id });
            } else if (picker.mode === 'replace') {
              const it = items.find((x) => x.id === picker.itemId)!;
              await change(
                updateItem(items, it.id, { exerciseId: e.id, exerciseName: e.name }),
                k.replaced(e.name, picker.name),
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
            padding: space.xl,
            paddingTop: notice ? 96 : space.xs,
            gap: space.md,
            paddingBottom: space.xxl + REST_BAR_SPACE,
          },
        ]}>
        <ScreenTitle>{t.titles.editToday}</ScreenTitle>
        <Txt muted>{k.intro}</Txt>
        {blocks.map((b, bi) => (
          <Card key={b.items[0].id} style={{ padding: space.md, gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Txt variant="label" muted style={{ flex: 1 }}>
                {b.kind === 'biserie' ? k.biserie : k.exercise(starts[bi] + 1)}
              </Txt>
              <IconButton
                icon="up"
                label={k.up}
                disabled={bi === 0}
                onPress={() => change(moveBlock(items, list, starts[bi], -1), k.reordered, { kind: 'order' })}
              />
              <IconButton
                icon="down"
                label={k.down}
                disabled={bi === blocks.length - 1}
                onPress={() => change(moveBlock(items, list, starts[bi], 1), k.reordered, { kind: 'order' })}
              />
            </View>
            {b.items.map((ex, i) => (
              <ExerciseEditor
                key={ex.id}
                ex={ex}
                item={items[starts[bi] + i]}
                routine={routine}
                dayIds={dayIds}
                progress={progress}
                canRemove={list.length > 1}
                onChange={change}
                items={items}
                onReplace={(it, name) => setPicker({ mode: 'replace', itemId: it.id, name })}
                onPair={
                  b.kind === 'biserie'
                    ? undefined
                    : () =>
                        setPicker({
                          mode: 'pair',
                          exId: ex.id,
                          name: ex.options.map((o) => o.exerciseName).join(' / '),
                        })
                }
              />
            ))}
            {b.kind === 'biserie' ? (
              <View style={{ flexDirection: 'row' }}>
                <SmallButton
                  title={k.unpair}
                  onPress={() => {
                    const ids = b.items.map((ex) => itemOf(items, ex.id)!.id);
                    changePair(unpairItems(items, ids, routine), ids, k.unpaired);
                  }}
                />
              </View>
            ) : null}
          </Card>
        ))}
        <Button title={k.add} kind="secondary" onPress={() => setPicker({ mode: 'add' })} />
        {differsFromRoutine(items, dayIds) && !isSavedDay(day.id) ? (
          <Card style={{ padding: space.md, gap: space.sm }}>
            <Txt variant="small" muted>
              {k.differs}
            </Txt>
            <Button title={k.saveToRoutine} kind="secondary" onPress={() => toRoutine({ kind: 'all' })} />
          </Card>
        ) : null}
      </ScrollView>

      <TodayNoticeBanner notice={notice} onRoutine={toRoutine} onClose={() => setNotice(null)} />
    </View>
  );
}
