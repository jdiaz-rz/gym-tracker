import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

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
import { Button, Card, Field, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { IconButton } from '@/ui/today-editor';
import { useWeek } from '@/ui/use-week';

type Loaded = { day: RoutineDay; siblings: Sibling[]; routineId: string };
type Picker = { mode: 'add' } | { mode: 'replace'; exId: string; name: string };

// Editar un día de rutina para siempre: nombre, día de la semana y ejercicios. Nada se guarda hasta tocar Guardar.
export default function EditDayScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useWeek();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>(undefined);
  const [draft, setDraft] = useState<DayDraft | null>(null);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const routineId = await routineOfDay(db, id);
      const routine = routineId ? await getRoutine(db, routineId) : null;
      const day = routine?.days.find((d) => d.id === id);
      if (!alive) return;
      if (!routineId || !day) return setLoaded(null);
      setLoaded({ day, siblings: await siblingsOf(db, routineId), routineId });
      setDraft(draftOf(day));
    })();
    return () => {
      alive = false;
    };
  }, [db, id]);

  if (!loaded || !draft) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{loaded === null ? 'Este día no existe.' : 'Cargando…'}</Txt>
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
  const problem = draftProblem(draft);
  const changed = draftChanged(day, draft);

  const save = async (from: WeekdayFrom | null) => {
    setSaving(true);
    const week =
      (active || savedDay) && state
        ? { weekStart: state.week.weekStart, today: state.week.today, plan: state.week.plan }
        : null;
    await saveDay(db, day.id, draft, { week, from });
    router.back();
  };
  const onSave = () => (active && draft.weekday !== day.weekday ? setAsking(true) : save(null));

  if (picker) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled">
        <ExercisePicker
          title={picker.mode === 'add' ? 'Agregar ejercicio' : `Cambiar ${picker.name} por…`}
          onCancel={() => setPicker(null)}
          onPick={(e) => {
            setPicker(null);
            setList(
              picker.mode === 'add'
                ? addDraftExercise(list, Crypto.randomUUID(), e.id, e.name)
                : replaceDraftExercise(list, picker.exId, e.id, e.name),
            );
          }}
        />
      </ScrollView>
    );
  }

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
      <Txt muted>
        {savedDay
          ? 'Día guardado: no cambia ninguna rutina. Tu historial y tus récords no se tocan.'
          : 'Los cambios quedan para todas las semanas. Tu historial y tus récords no se tocan.'}
      </Txt>
      <Field label="Nombre" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
      {savedDay ? null : (
        <View style={{ gap: space.xs }}>
          <Txt variant="label" muted>
            Día de la semana
          </Txt>
          <WeekdayPicker value={draft.weekday} onChange={(weekday) => setDraft({ ...draft, weekday })} />
          {swapWith ? (
            <Txt variant="small" style={{ color: c.textFaint }}>
              Ese día lo tenía {swapWith.name}: se intercambian. {swapText(swapWith, day.weekday)}
            </Txt>
          ) : null}
        </View>
      )}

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
              onPress={() => setList(moveDraftBlock(list, starts[bi], -1))}
            />
            <IconButton
              icon="chevron-down"
              label="Bajar"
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
                setPicker({ mode: 'replace', exId: ex.id, name: ex.options.map((o) => o.exerciseName).join(' o ') })
              }
              onRemove={() => setList(removeDraftExercise(list, ex.id))}
            />
          ))}
        </Card>
      ))}
      <Button title="Agregar ejercicio" kind="secondary" onPress={() => setPicker({ mode: 'add' })} />

      {asking ? (
        <Card style={{ padding: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '700' }}>¿Desde cuándo cambia el día de la semana?</Txt>
          <Txt variant="small" muted>
            Desde el próximo lunes, esta semana sigue como la tenías.
          </Txt>
          <Button title="Desde el próximo lunes" disabled={saving} onPress={() => save('proximo_lunes')} />
          <Button title="Desde esta semana" kind="secondary" disabled={saving} onPress={() => save('esta_semana')} />
          <Button title="Volver a editar" kind="secondary" disabled={saving} onPress={() => setAsking(false)} />
        </Card>
      ) : (
        <View style={{ gap: space.xs }}>
          <Button title="Guardar" disabled={!changed || problem !== null || saving} onPress={onSave} />
          <Txt variant="small" style={{ color: problem && changed ? c.warning : c.textFaint, textAlign: 'center' }}>
            {problem && changed ? problem : changed ? 'Nada se guarda hasta que toques Guardar.' : 'Sin cambios.'}
          </Txt>
        </View>
      )}
    </ScrollView>
  );
}
