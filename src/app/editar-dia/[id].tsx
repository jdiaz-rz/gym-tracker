import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { getRoutine } from '@/db/routine';
import { type WeekdayFrom, routineOfDay, saveDay, siblingsOf } from '@/db/routine-edit';
import {
  type DayDraft,
  type Sibling,
  addDraftExercise,
  draftChanged,
  draftOf,
  draftProblem,
  moveDraftBlock,
  occupant,
  removeDraftExercise,
  replaceDraftExercise,
  swapText,
  updateDraftExercise,
} from '@/domain/day-draft';
import { type RoutineDay, SAVED_ROUTINE_ID, toBlocks } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { DraftExerciseEditor, WeekdayPicker } from '@/ui/day-editor';
import { ExercisePicker } from '@/ui/exercise-picker';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Button, Card, Field, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';
import { IconButton } from '@/ui/today-editor';
import { useWeek } from '@/ui/use-week';

type Loaded = { day: RoutineDay; siblings: Sibling[]; routineId: string; cycle: boolean };
type Picker = { mode: 'add' } | { mode: 'replace'; exId: string; name: string };

// Editar un día de rutina para siempre: nombre, día de la semana y ejercicios. Nada se guarda hasta tocar Guardar.
export default function EditDayScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.week.editDay;
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useWeek();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>(undefined);
  const [draft, setDraft] = useState<DayDraft | null>(null);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const rest = useRestTimer();
  const changed = loaded && draft ? draftChanged(loaded.day, draft) : false;
  const guard = useLeaveGuard(changed, picker ? () => setPicker(null) : null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const routineId = await routineOfDay(db, id);
      const routine = routineId ? await getRoutine(db, routineId) : null;
      const day = routine?.days.find((d) => d.id === id);
      if (!alive) return;
      if (!routineId || !day) return setLoaded(null);
      setLoaded({ day, siblings: await siblingsOf(db, routineId), routineId, cycle: routine?.mode === 'ciclo' });
      setDraft(draftOf(day));
    })();
    return () => {
      alive = false;
    };
  }, [db, id]);

  if (!loaded || !draft) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{loaded === null ? t.errors.dayMissing : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { day, siblings } = loaded;
  const list = draft.exercises;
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
    rest.refresh();
    guard.leave(() => router.back());
  };
  const onSave = () => (active && draft.weekday !== day.weekday ? setAsking(true) : save(null));

  if (picker) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled">
        <ExercisePicker
          title={picker.mode === 'add' ? t.today.edit.add : t.today.edit.replace(picker.name)}
          onCancel={() => setPicker(null)}
          onPick={(e) => {
            setPicker(null);
            setList(
              picker.mode === 'add'
                ? addDraftExercise(list, Crypto.randomUUID(), e.id, e.name, state?.routine.normalRestSec ?? rest.normal)
                : replaceDraftExercise(list, picker.exId, e.id, e.name),
            );
          }}
        />
      </ScrollView>
    );
  }

  const whenCard = (
    <Card style={{ padding: space.md, gap: space.sm }}>
      <Txt style={{ fontWeight: '700' }}>{k.when}</Txt>
      <Txt variant="small" muted>
        {k.whenNote}
      </Txt>
      <Button title={k.nextMonday} disabled={saving} onPress={() => save('proximo_lunes')} />
      <Button title={k.thisWeek} kind="secondary" disabled={saving} onPress={() => save('esta_semana')} />
      <Button
        title={k.keepEditing}
        kind="secondary"
        disabled={saving}
        onPress={() => {
          setAsking(false);
          guard.stay();
        }}
      />
    </Card>
  );

  const blocks = toBlocks(list);
  const starts = blocks.map((_, i) => blocks.slice(0, i).reduce((n, b) => n + b.items.length, 0));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.lg, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled">
      <Txt muted>{savedDay ? k.savedNote : k.routineNote}</Txt>
      <Field label={k.name} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
      {savedDay || loaded.cycle ? null : (
        <View style={{ gap: space.xs }}>
          <Txt variant="label" muted>
            {k.weekday}
          </Txt>
          <WeekdayPicker value={draft.weekday} onChange={(weekday) => setDraft({ ...draft, weekday })} />
          {swapWith ? (
            <Txt variant="small" style={{ color: c.textFaint }}>
              {k.swapsWith(swapWith.name)} {swapText(swapWith, day.weekday, t)}
            </Txt>
          ) : null}
        </View>
      )}

      {blocks.map((b, bi) => (
        <Card key={b.items[0].id} style={{ padding: space.md, gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Txt variant="label" muted style={{ flex: 1 }}>
              {b.kind === 'biserie' ? t.today.edit.biserie : t.today.edit.exercise(starts[bi] + 1)}
            </Txt>
            <IconButton
              icon="chevron-up"
              label={t.today.edit.up}
              disabled={bi === 0}
              onPress={() => setList(moveDraftBlock(list, starts[bi], -1))}
            />
            <IconButton
              icon="chevron-down"
              label={t.today.edit.down}
              disabled={bi === blocks.length - 1}
              onPress={() => setList(moveDraftBlock(list, starts[bi], 1))}
            />
          </View>
          {b.items.map((ex) => (
            <DraftExerciseEditor
              key={ex.id}
              ex={ex}
              onChange={(patch) => setList(updateDraftExercise(list, ex.id, patch))}
              onReplace={() =>
                setPicker({ mode: 'replace', exId: ex.id, name: ex.options.map((o) => o.exerciseName).join(k.or) })
              }
              onRemove={() => setList(removeDraftExercise(list, ex.id))}
            />
          ))}
        </Card>
      ))}
      <Button title={t.today.edit.add} kind="secondary" onPress={() => setPicker({ mode: 'add' })} />

      <LeaveDialog
        visible={guard.asking}
        problem={problem}
        busy={saving}
        onSave={onSave}
        onDiscard={() => guard.leave(() => router.back())}
        onStay={() => {
          setAsking(false);
          guard.stay();
        }}>
        {asking ? whenCard : undefined}
      </LeaveDialog>

      {asking && !guard.asking ? (
        whenCard
      ) : (
        <View style={{ gap: space.xs }}>
          <Button title={t.common.save} disabled={!changed || problem !== null || saving} onPress={onSave} />
          <Txt variant="small" style={{ color: problem && changed ? c.warning : c.textFaint, textAlign: 'center' }}>
            {problem && changed ? problem : changed ? k.notSaved : k.noChanges}
          </Txt>
        </View>
      )}
    </ScrollView>
  );
}
