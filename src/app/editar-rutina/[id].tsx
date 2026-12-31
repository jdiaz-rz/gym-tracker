import { Stack, useFocusEffect, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getRoutine } from '@/db/routine';
import { renameRoutine } from '@/db/routines';
import { setRoutineMode } from '@/db/cycle';
import { listSavedDays } from '@/db/saved-days';
import type { Routine, RoutineDay } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { Field } from '@/ui/fields';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { DragScroll } from '@/ui/drag-scroll';
import { CycleEditor } from '@/ui/cycle-editor';
import { useBusy } from '@/ui/use-busy';
import { useWeek } from '@/ui/use-week';
import { WeekEditor } from '@/ui/week-editor';
import { useFail } from '@/ui/use-fail';

// Editar una rutina: su nombre y qué día va en cada día de la semana (agregar, duplicar, quitar).
// Cada día se edita en su propia pantalla.
export default function EditRoutineScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.edit;
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useWeek();
  const [routine, setRoutine] = useState<Routine | null | undefined>(undefined);
  // Lo que se está escribiendo; recargar la pantalla no lo pisa. null = el nombre guardado.
  const [typed, setTyped] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useBusy();
  const [saved, setSaved] = useState<RoutineDay[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      // `version` cambia tras cada acción y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      (async () => {
        const [r, s] = await Promise.all([getRoutine(db, id), listSavedDays(db)]);
        if (!alive) return;
        setRoutine(r);
        setSaved(s.filter((d) => d.exercises.length > 0));
      })().catch(fail);
      return () => {
        alive = false;
      };
    }, [db, id, version, fail]),
  );

  // El nombre se guarda solo: al cerrar el campo y también al salir con el campo abierto.
  const newName = routine && typed?.trim() && typed.trim() !== routine.name ? typed : null;
  const [leaving, setLeaving] = useState(false);
  usePreventRemove(newName !== null && !leaving, async ({ repeat }) => {
    if (newName) await renameRoutine(db, id, newName);
    setLeaving(true);
    repeat();
  });

  if (!routine) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        <Txt muted>{routine === null ? k.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const active = state?.routine.id === routine.id;
  const week = active && state ? { weekStart: state.week.weekStart, today: state.week.today } : null;
  return (
    <DragScroll
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, gap: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <Stack.Screen options={{ title: routine.name }} />
      <ScreenTitle>{t.titles.editRoutine}</ScreenTitle>
      <View style={{ gap: 10 }}>
        <Field
          strong
          label={k.name}
          value={typed ?? routine.name}
          onChangeText={setTyped}
          onBlur={async () => {
            if (newName) {
              await renameRoutine(db, routine.id, newName);
              setRoutine({ ...routine, name: newName.trim() });
            }
            setTyped(null);
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {active ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.accentBright }} /> : null}
          <Txt variant="small" muted style={{ flex: 1 }}>
            {active ? k.activeNote : routine.mode === 'ciclo' ? t.routines.cycle.tapNote : k.tapNote}
          </Txt>
        </View>
      </View>
      <View style={{ gap: 10, marginTop: space.md, marginBottom: space.xs }}>
        <Txt variant="subheading">{t.routines.cycle.modeTitle}</Txt>
        <Segments
          options={[
            { value: 'semanal', label: t.routines.cycle.weekly },
            { value: 'ciclo', label: t.routines.cycle.cycle },
          ]}
          value={routine.mode}
          onChange={async (mode) => {
            if (routine.mode === mode || busy) return;
            setBusy(true);
            try {
              await setRoutineMode(db, routine.id, mode);
              setNotice(null);
            } catch (e) {
              setNotice((e as Error).message);
            } finally {
              setBusy(false);
              setVersion((v) => v + 1);
            }
          }}
        />
        <Txt variant="small" muted>
          {routine.mode === 'ciclo' ? t.routines.cycle.cycleNote : t.routines.cycle.weeklyNote}
        </Txt>
      </View>
      {notice ? <Txt variant="small">{notice}</Txt> : null}

      {routine.mode === 'ciclo' ? (
        <CycleEditor routine={routine} saved={saved} onChanged={() => setVersion((v) => v + 1)} />
      ) : (
        <WeekEditor
          routine={routine}
          active={active}
          week={week}
          saved={saved}
          onChanged={() => setVersion((v) => v + 1)}
        />
      )}
    </DragScroll>
  );
}
