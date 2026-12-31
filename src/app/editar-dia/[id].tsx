import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { answerPlateau } from '@/db/plateau';
import { getRoutine } from '@/db/routine';
import { type WeekdayFrom, routineOfDay, saveDay, siblingsOf } from '@/db/routine-edit';
import {
  type DayDraft,
  NEW_PREFIX,
  type Sibling,
  addDraftExercise,
  draftChanged,
  draftOf,
  draftProblem,
  moveDraftBlock,
  occupant,
  pairChoices,
  pairDraft,
  placeDraftBlock,
  removeDraftExercise,
  replaceDraftExercise,
  swapText,
  unpairDraft,
  updateDraftExercise,
} from '@/domain/day-draft';
import { localDate } from '@/domain/logging';
import { formatClock, restFor, restsAfter } from '@/domain/rest';
import {
  type RoutineDay,
  SAVED_ROUTINE_ID,
  effortLine,
  endsDropping,
  formatSetsReps,
  toBlocks,
} from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { DraftExerciseEditor, WeekdayPicker } from '@/ui/day-editor';
import { DragList } from '@/ui/drag-list';
import { DragScroll } from '@/ui/drag-scroll';
import { ExercisePicker } from '@/ui/exercise-picker';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { EditBlock } from '@/ui/edit-block';
import { usePictures } from '@/ui/exercise-picture';
import { Field } from '@/ui/fields';
import { FloatPanel, TextButton, Wide } from '@/ui/pieces';
import { Button, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';
import { nextMondayDay } from '@/ui/routine-when';
import { SaveBar } from '@/ui/save-bar';
import { useBusy } from '@/ui/use-busy';
import { useWeek } from '@/ui/use-week';
import { useFail } from '@/ui/use-fail';

type Loaded = { day: RoutineDay; siblings: Sibling[]; routineId: string; cycle: boolean };
/** Al venir de un ejercicio estancado: las repeticiones que se proponen, su variante y la última sesión. */
type FromPlateau = { min?: string; max?: string; estancado?: string; ultima?: string };
type Picker =
  { mode: 'add' } | { mode: 'pair'; exId: string; name: string } | { mode: 'replace'; exId: string; name: string };

// Editar un día de rutina para siempre: nombre, día de la semana y ejercicios. Nada se guarda hasta tocar Guardar.
export default function EditDayScreen() {
  const pictures = usePictures();
  const c = useTheme();
  const t = useT();
  const k = t.week.editDay;
  const db = useSQLiteContext();
  // Al sostener un ejercicio en el día: cuál se abre, o de qué puesto a cuál se llevó.
  const { id, abierto, de, a, min, max, estancado, ultima } = useLocalSearchParams<
    { id: string; abierto?: string; de?: string; a?: string } & FromPlateau
  >();
  const { state } = useWeek();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>(undefined);
  const [draft, setDraft] = useState<DayDraft | null>(null);
  const [picker, setPicker] = useState<Picker | null>(null);
  // El ejercicio abierto; al llegar, el primero.
  const [open, setOpen] = useState<string | null | undefined>(de ? null : abierto);
  /** El bloque que se lleva en el dedo: va cerrado. */
  const [dragging, setDragging] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useBusy();
  const rest = useRestTimer();
  const changed = loaded && draft ? draftChanged(loaded.day, draft) : false;
  const guard = useLeaveGuard(changed, picker ? () => setPicker(null) : null);

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    (async () => {
      const routineId = await routineOfDay(db, id);
      const routine = routineId ? await getRoutine(db, routineId) : null;
      const day = routine?.days.find((d) => d.id === id);
      if (!alive) return;
      if (!routineId || !day) return setLoaded(null);
      setLoaded({ day, siblings: await siblingsOf(db, routineId), routineId, cycle: routine?.mode === 'ciclo' });
      const draft = draftOf(day);
      const { exercises } = draft;
      if (de && a) setDraft({ ...draft, exercises: placeDraftBlock(exercises, +de, +a) });
      else if (abierto && min && max)
        setDraft({ ...draft, exercises: updateDraftExercise(exercises, abierto, { repsMin: +min, repsMax: +max }) });
      else setDraft(draft);
    })().catch(fail);
    return () => {
      alive = false;
    };
  }, [db, id, de, a, abierto, min, max, fail]);

  if (!loaded || !draft) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        <Txt muted>{loaded === null ? t.errors.dayMissing : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { day, siblings } = loaded;
  const list = draft.exercises;
  const nameOf = (ex: (typeof list)[number]) => ex.options.map((o) => o.exerciseName).join(k.or);
  const setList = (exercises: typeof list) => setDraft({ ...draft, exercises });
  const active = state?.routine.id === loaded.routineId;
  // Un día guardado no tiene día de la semana; si está puesto esta semana, la lista de hoy se ajusta igual.
  const savedDay = loaded.routineId === SAVED_ROUTINE_ID;
  const swapWith = draft.weekday !== day.weekday ? occupant(siblings, day.id, draft.weekday) : null;
  const problem = draftProblem(draft, t);

  const save = async (from: WeekdayFrom | null) => {
    setSaving(true);
    const week =
      (active || savedDay) && state
        ? { weekStart: state.week.weekStart, today: state.week.today, plan: state.week.plan }
        : null;
    await saveDay(db, day.id, draft, { week, from });
    // Quedó con otras repeticiones: es la respuesta al aviso de estancado.
    const [was, now] = [day.exercises, list].map((exs) => exs.find((e) => e.id === abierto));
    if (estancado && ultima && was && now && (was.repsMin !== now.repsMin || was.repsMax !== now.repsMax)) {
      await answerPlateau(db, estancado, { kind: 'reps', on: localDate(new Date()), after: ultima });
    }
    rest.refresh();
    guard.leave(() => router.back());
  };
  const onSave = () => (active && draft.weekday !== day.weekday ? setAsking(true) : save(null));

  if (picker) {
    const { mode } = picker;
    const exIds = mode === 'pair' ? list.find((e) => e.id === picker.exId)!.options.map((o) => o.exerciseId) : [];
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
          title={
            mode === 'add'
              ? t.today.edit.add
              : mode === 'pair'
                ? t.today.edit.pairWith(picker.name)
                : t.today.edit.replace(picker.name)
          }
          pair={
            mode === 'pair'
              ? {
                  choices: pairChoices(list, picker.exId),
                  self: exIds,
                  onPick: (p) => {
                    setPicker(null);
                    setList(pairDraft(list, picker.exId, p.id));
                  },
                }
              : undefined
          }
          onPick={(e) => {
            setPicker(null);
            if (mode === 'replace') return setList(replaceDraftExercise(list, picker.exId, e));
            const key = Crypto.randomUUID();
            setOpen(`${NEW_PREFIX}${key}`);
            const added = addDraftExercise(list, key, e, state?.routine.normalRestSec ?? rest.normal);
            setList(mode === 'pair' ? pairDraft(added, picker.exId, `${NEW_PREFIX}${key}`) : added);
          }}
        />
      </ScrollView>
    );
  }

  const stay = () => {
    setAsking(false);
    guard.stay();
  };
  const newDay = draft.weekday === null ? '' : t.common.weekdays[draft.weekday].toLowerCase();
  const swapNote = swapWith ? k.swapsWith(newDay, swapWith.name) : k.isFree(newDay);
  const whenCard = (
    <FloatPanel inset big title={k.when(newDay)}>
      <Txt style={{ marginTop: space.sm, marginBottom: 18, color: c.textSoft }}>{swapNote}</Txt>
      <View style={{ gap: space.sm }}>
        <Button
          title={state ? k.fromMonday(nextMondayDay(state.week.today)) : k.nextMonday}
          disabled={saving}
          onPress={() => save('proximo_lunes')}
        />
        <Txt variant="small" muted style={{ marginTop: -2, marginBottom: space.sm, textAlign: 'center' }}>
          {k.whenNote}
        </Txt>
        <Button title={k.thisWeek} kind="secondary" disabled={saving} onPress={() => save('esta_semana')} />
        <TextButton title={k.keepEditing} onPress={stay} />
      </View>
    </FloatPanel>
  );

  const blocks = toBlocks(list);
  const starts = blocks.map((_, i) => blocks.slice(0, i).reduce((n, b) => n + b.items.length, 0));
  const opened = open === undefined ? list[0]?.id : open;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <DragScroll
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          { padding: space.xl, paddingTop: space.xs, gap: space.md, paddingBottom: space.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <ScreenTitle>{t.titles.editDay}</ScreenTitle>
        <Txt muted>{savedDay ? k.savedNote : k.routineNote}</Txt>
        <Field strong label={k.name} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
        {savedDay || loaded.cycle ? null : (
          <View style={{ gap: space.xs }}>
            <Txt variant="small" muted>
              {k.weekday}
            </Txt>
            <WeekdayPicker value={draft.weekday} onChange={(weekday) => setDraft({ ...draft, weekday })} />
            {draft.weekday !== day.weekday && draft.weekday !== null ? (
              <Txt variant="small" muted style={{ marginTop: 6 }}>
                {swapNote} {swapWith ? swapText(swapWith, day.weekday, t) : ''}
              </Txt>
            ) : null}
          </View>
        )}

        <View style={{ marginTop: space.sm }}>
          <Txt variant="small" muted style={{ marginBottom: 14 }}>
            {t.today.edit.hold}
          </Txt>
          <DragList
            items={blocks}
            keyOf={(b) => b.items[0].id}
            gap={space.sm}
            onLift={(b) => setDragging(b.items[0].id)}
            onDrop={(a, z) => {
              setDragging(null);
              if (a === z) return;
              setList(placeDraftBlock(list, a, z));
            }}>
            {(b, bi) => (
              <EditBlock
                block={b}
                pictures={pictures}
                start={starts[bi]}
                first={bi === 0}
                last={bi === blocks.length - 1}
                open={dragging === b.items[0].id ? null : opened}
                onToggle={(exId) => setOpen(opened === exId ? null : exId)}
                onMove={(delta) => setList(moveDraftBlock(list, starts[bi], delta))}
                onUnpair={() => setList(unpairDraft(list, b.items[0].supersetGroup!))}
                detail={(ex) =>
                  [
                    formatSetsReps(ex),
                    effortLine(ex, t),
                    endsDropping(ex) && t.drops.line,
                    restsAfter(ex, list) ? formatClock(restFor(ex)) : null,
                  ]
                    .filter(Boolean)
                    .join(', ')
                }>
                {(ex, i) => (
                  <DraftExerciseEditor
                    ex={ex}
                    inPair={b.kind === 'simple' ? undefined : i === b.items.length - 1 ? 'segundo' : 'primero'}
                    onChange={(patch) => setList(updateDraftExercise(list, ex.id, patch))}
                    onReplace={() => setPicker({ mode: 'replace', exId: ex.id, name: nameOf(ex) })}
                    onPair={() => setPicker({ mode: 'pair', exId: ex.id, name: nameOf(ex) })}
                    onRemove={() => setList(removeDraftExercise(list, ex.id))}
                  />
                )}
              </EditBlock>
            )}
          </DragList>
        </View>
        <Wide>
          <Button title={t.today.edit.add} icon="add" kind="secondary" onPress={() => setPicker({ mode: 'add' })} />
        </Wide>

        <LeaveDialog
          visible={guard.asking || asking}
          problem={problem}
          busy={saving}
          onSave={onSave}
          onDiscard={() => guard.leave(() => router.back())}
          onStay={stay}>
          {asking ? whenCard : undefined}
        </LeaveDialog>
      </DragScroll>
      <SaveBar
        disabled={!changed || problem !== null || saving}
        onSave={onSave}
        note={problem && changed ? problem : changed ? k.notSaved : k.noChanges}
        warn={problem !== null && changed}
      />
    </View>
  );
}
