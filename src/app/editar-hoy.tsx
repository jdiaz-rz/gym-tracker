import * as Crypto from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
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
  placeBlock,
  unpairItems,
  swapPatch,
  updateItem,
} from '@/domain/today';
import { contentWidth, space, useTheme } from '@/theme';
import { useDayProgress } from '@/ui/day-plan';
import { DragList } from '@/ui/drag-list';
import { DragScroll } from '@/ui/drag-scroll';
import { ExercisePicker } from '@/ui/exercise-picker';
import { EditBlock } from '@/ui/edit-block';
import { usePictures } from '@/ui/exercise-picture';
import { useLeaveGuard } from '@/ui/leave-guard';
import { Wide } from '@/ui/pieces';
import { Button, Card, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { ExerciseEditor, isOwn, todayDetail } from '@/ui/today-editor';
import { NOTICE_SPACE, TodayNoticeBanner, dayIdsOf, useTodayNotice } from '@/ui/today-notice';
import { useWeek } from '@/ui/use-week';

type Picker =
  { mode: 'add' } | { mode: 'pair'; exId: string; name: string } | { mode: 'replace'; itemId: string; name: string };

// Cambios de hoy: orden, cambiar, agregar o quitar ejercicios y cambiar series o repeticiones.
// Valen solo hoy; cada cambio ofrece guardarlo también en la rutina (si así está en Ajustes).
export default function EditTodayScreen() {
  const pictures = usePictures();
  const c = useTheme();
  const t = useT();
  const k = t.today.edit;
  const { state, reload } = useWeek();
  const day = state?.week.todayDay ?? null;
  const progress = useDayProgress(day);
  const [picker, setPicker] = useState<Picker | null>(null);
  // Aquí todo se guarda al tocarlo: «atrás» solo cierra la lista.
  useLeaveGuard(false, picker ? () => setPicker(null) : null);
  // El ejercicio abierto; al llegar, el primero o el que se sostuvo en Hoy (si allá se movió, ninguno).
  const from = useLocalSearchParams<{ abierto?: string; movido?: string }>();
  const [open, setOpen] = useState<string | null | undefined>(from.movido ? null : from.abierto);
  /** El bloque que se lleva en el dedo: va cerrado. */
  const [dragging, setDragging] = useState<string | null>(null);
  const {
    notice,
    setNotice,
    save: change,
    toRoutine,
  } = useTodayNotice(state, reload, from.movido ? { text: k.reordered, what: { kind: 'order' } } : null);

  if (!state || !day) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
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
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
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
          onPick={async (e) => {
            setPicker(null);
            if (pairing) {
              const id = Crypto.randomUUID();
              await changePair(
                pairItems(addItem(items, id, e), pairing.item.id, id),
                [pairing.item.id, id],
                k.paired(pairing.name, e.name),
              );
            } else if (picker.mode === 'add') {
              const id = Crypto.randomUUID();
              await change(addItem(items, id, e), k.added(e.name), { kind: 'item', itemId: id });
            } else if (picker.mode === 'replace') {
              const it = items.find((x) => x.id === picker.itemId)!;
              await change(
                updateItem(items, it.id, swapPatch(e, list[items.indexOf(it)])),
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
  const opened = open === undefined ? list[0].id : open;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <DragScroll
        contentContainerStyle={[
          contentWidth,
          {
            padding: space.xl,
            paddingTop: space.xs,
            gap: space.md,
            paddingBottom: space.xxl + REST_BAR_SPACE + (notice?.what ? NOTICE_SPACE : 0),
          },
        ]}>
        <ScreenTitle>{t.titles.editToday}</ScreenTitle>
        <Txt muted>{k.intro}</Txt>
        <View style={{ marginTop: space.sm }}>
          <Txt variant="small" muted style={{ marginBottom: 14 }}>
            {k.hold}
          </Txt>
          <DragList
            items={blocks}
            keyOf={(b) => b.items[0].id}
            gap={space.sm}
            onLift={(b) => setDragging(b.items[0].id)}
            onDrop={(a, z) => {
              setDragging(null);
              if (a === z) return;
              change(placeBlock(items, list, a, z), k.reordered, { kind: 'order' });
            }}>
            {(b, bi) => (
              <EditBlock
                block={b}
                pictures={pictures}
                start={starts[bi]}
                first={bi === 0}
                last={bi === blocks.length - 1}
                open={dragging === b.items[0].id ? null : opened}
                onToggle={(id) => setOpen(opened === id ? null : id)}
                onMove={(d) => change(moveBlock(items, list, starts[bi], d), k.reordered, { kind: 'order' })}
                onUnpair={() => {
                  const ids = b.items.map((ex) => itemOf(items, ex.id)!.id);
                  changePair(unpairItems(items, ids, routine), ids, k.unpaired);
                }}
                detail={(ex) => todayDetail(ex, itemOf(items, ex.id), routine, dayIds, progress, t)}>
                {(ex, i) => (
                  <ExerciseEditor
                    ex={ex}
                    item={items[starts[bi] + i]}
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
                )}
              </EditBlock>
            )}
          </DragList>
        </View>
        <Wide>
          <Button title={k.add} icon="add" kind="secondary" onPress={() => setPicker({ mode: 'add' })} />
        </Wide>
        {differsFromRoutine(items, dayIds) && !isSavedDay(day.id) ? (
          <Card style={{ padding: space.lg, marginTop: space.sm }}>
            <Txt variant="subheading">{k.differsTitle}</Txt>
            <Txt variant="small" muted style={{ marginTop: space.xs, marginBottom: space.lg }}>
              {k.differs}
            </Txt>
            <Button title={k.saveToRoutine} onPress={() => toRoutine({ kind: 'all' })} />
          </Card>
        ) : null}
      </DragScroll>

      <TodayNoticeBanner notice={notice} onRoutine={toRoutine} onClose={() => setNotice(null)} />
    </View>
  );
}
