import { Stack, router, useFocusEffect, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { getRoutine } from '@/db/routine';
import { type From, addDay, needsFrom, removeDay, renameRoutine } from '@/db/routines';
import { setRoutineMode } from '@/db/cycle';
import { listSavedDays, saveAsDay } from '@/db/saved-days';
import { WEEKDAYS, type Routine, type RoutineDay, type Weekday } from '@/domain/routine';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { daySummary } from '@/ui/day-plan';
import { Button, Card, Chip, Field, Txt, SmallButton, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { CycleEditor } from '@/ui/cycle-editor';
import { useWeek } from '@/ui/use-week';

/** Lo que está abierto bajo un día de la semana: duplicar, quitar o la pregunta de desde cuándo. */
type Action =
  | { kind: 'duplicar'; weekday: Weekday; day: RoutineDay }
  | { kind: 'quitar'; weekday: Weekday; day: RoutineDay }
  | { kind: 'desde'; weekday: Weekday; copyOf: string | null }
  | { kind: 'agregar'; weekday: Weekday };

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
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<RoutineDay[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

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
      })();
      return () => {
        alive = false;
      };
    }, [db, id, version]),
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
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{routine === null ? k.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const active = state?.routine.id === routine.id;
  const week = active && state ? { weekStart: state.week.weekStart, today: state.week.today } : null;
  const dayOn = (w: Weekday) => routine.days.find((d) => d.weekday === w);
  const free = WEEKDAYS.filter((w) => !dayOn(w));
  const openEditor = (dayId: string) => router.push({ pathname: '/editar-dia/[id]', params: { id: dayId } });

  const add = async (weekday: Weekday, copyOf: string | null, from: From | null) => {
    setBusy(true);
    try {
      const dayId = await addDay(db, routine.id, weekday, copyOf, { week, from });
      setAction(null);
      setVersion((v) => v + 1);
      if (!copyOf) openEditor(dayId);
    } finally {
      setBusy(false);
    }
  };
  const askOrAdd = (weekday: Weekday, copyOf: string | null) =>
    needsFrom(active, weekday, week) ? setAction({ kind: 'desde', weekday, copyOf }) : add(weekday, copyOf, null);

  const panel = (w: Weekday) => {
    if (!action) return null;
    if (action.kind === 'agregar' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small" muted>
            {k.startsHow(t.common.weekdays[w])}
          </Txt>
          <Button title={k.empty} kind="secondary" disabled={busy} onPress={() => askOrAdd(w, null)} />
          {saved.map((d) => (
            <Button
              key={d.id}
              title={k.copySaved(d.name)}
              kind="secondary"
              disabled={busy}
              onPress={() => askOrAdd(w, d.id)}
            />
          ))}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'duplicar' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small" muted>
            {free.length ? k.copyTo(action.day.name) : k.noFreeDays}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {free.map((f) => (
              <Chip key={f} label={t.common.weekdaysShort[f]} onPress={() => askOrAdd(f, action.day.id)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'quitar' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small">{k.confirmRemove(action.day.name)}</Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <SmallButton
              title={k.yesRemove}
              accent
              disabled={busy}
              onPress={async () => {
                await removeDay(db, action.day.id);
                setAction(null);
                setVersion((v) => v + 1);
              }}
            />
            <SmallButton title={t.common.cancel} onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'desde' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small" style={{ fontWeight: '600' }}>
            {k.whenGoes(t.common.weekdays[w])}
          </Txt>
          <Button
            title={t.routines.list.nextMonday}
            disabled={busy}
            onPress={() => add(w, action.copyOf, 'proximo_lunes')}
          />
          <Button
            title={t.week.editDay.thisWeek}
            kind="secondary"
            disabled={busy}
            onPress={() => add(w, action.copyOf, 'esta_semana')}
          />
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    return null;
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: routine.name }} />
      <ScreenTitle>{t.titles.editRoutine}</ScreenTitle>
      <Field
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
      <View style={{ gap: space.sm }}>
        <Txt variant="small" style={{ fontWeight: '600' }}>
          {t.routines.cycle.modeTitle}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(['semanal', 'ciclo'] as const).map((m) => (
            <Chip
              key={m}
              label={m === 'semanal' ? t.routines.cycle.weekly : t.routines.cycle.cycle}
              selected={routine.mode === m}
              onPress={async () => {
                if (routine.mode === m || busy) return;
                setBusy(true);
                try {
                  await setRoutineMode(db, routine.id, m);
                  setNotice(null);
                } catch (e) {
                  setNotice((e as Error).message);
                } finally {
                  setBusy(false);
                  setAction(null);
                  setVersion((v) => v + 1);
                }
              }}
            />
          ))}
        </View>
        <Txt variant="small" muted>
          {routine.mode === 'ciclo' ? t.routines.cycle.cycleNote : t.routines.cycle.weeklyNote}
        </Txt>
      </View>
      <Txt variant="small" muted>
        {active ? k.activeNote : routine.mode === 'ciclo' ? t.routines.cycle.tapNote : k.tapNote}
      </Txt>
      {notice ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {notice}
        </Txt>
      ) : null}

      {routine.mode === 'ciclo' ? (
        <CycleEditor routine={routine} saved={saved} onChanged={() => setVersion((v) => v + 1)} onNotice={setNotice} />
      ) : (
        <Card>
          {WEEKDAYS.map((w, i) => {
            const day = dayOn(w);
            return (
              <View
                key={w}
                style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.border, paddingHorizontal: space.lg }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch + 12, gap: space.md }}>
                  <Txt variant="small" style={{ width: 72, fontWeight: '600', color: c.textMuted }}>
                    {t.common.weekdays[w]}
                  </Txt>
                  {day ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openEditor(day.id)}
                      style={({ pressed }) => ({ flex: 1, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}>
                      <Txt style={{ fontWeight: '600' }}>{day.name}</Txt>
                      <Txt variant="small" style={{ color: day.exercises.length ? c.textMuted : c.warning }}>
                        {day.exercises.length ? daySummary(day, t) : k.emptyDay}
                      </Txt>
                    </Pressable>
                  ) : (
                    <Txt style={{ flex: 1, fontWeight: '600', color: c.textFaint }}>{t.week.screen.rest}</Txt>
                  )}
                  {day ? null : (
                    <SmallButton
                      title={k.addDay}
                      disabled={busy}
                      onPress={() => (saved.length ? setAction({ kind: 'agregar', weekday: w }) : askOrAdd(w, null))}
                    />
                  )}
                </View>
                {day ? (
                  <View
                    style={{ flexDirection: 'row', gap: space.sm, paddingBottom: space.md, marginLeft: 72 + space.md }}>
                    <SmallButton title={k.duplicate} onPress={() => setAction({ kind: 'duplicar', weekday: w, day })} />
                    <SmallButton title={k.remove} onPress={() => setAction({ kind: 'quitar', weekday: w, day })} />
                    <SmallButton
                      title={k.saveAsDay}
                      onPress={async () => {
                        await saveAsDay(db, day.id);
                        setNotice(k.savedAsDay(day.name));
                        setVersion((v) => v + 1);
                      }}
                    />
                  </View>
                ) : null}
                {panel(w)}
              </View>
            );
          })}
        </Card>
      )}
    </ScrollView>
  );
}
