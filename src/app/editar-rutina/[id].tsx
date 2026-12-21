import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getRoutine } from '@/db/routine';
import { type From, addDay, needsFrom, removeDay, renameRoutine } from '@/db/routines';
import { listSavedDays, saveAsDay } from '@/db/saved-days';
import { WEEKDAYS, WEEKDAY_LABEL, type Routine, type RoutineDay, type Weekday } from '@/domain/routine';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { SHORT_WEEKDAY } from '@/ui/day-editor';
import { daySummary } from '@/ui/day-plan';
import { Button, Card, Chip, Field, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { SmallButton } from '@/ui/today-editor';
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
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useWeek();
  const [routine, setRoutine] = useState<Routine | null | undefined>(undefined);
  const [name, setName] = useState('');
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
        if (r) setName(r.name);
      })();
      return () => {
        alive = false;
      };
    }, [db, id, version]),
  );

  if (!routine) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{routine === null ? 'Esta rutina no existe.' : 'Cargando…'}</Txt>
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
            ¿Cómo empieza el {WEEKDAY_LABEL[w].toLowerCase()}?
          </Txt>
          <Button title="Vacío" kind="secondary" disabled={busy} onPress={() => askOrAdd(w, null)} />
          {saved.map((d) => (
            <Button
              key={d.id}
              title={`Copia de ${d.name} (día guardado)`}
              kind="secondary"
              disabled={busy}
              onPress={() => askOrAdd(w, d.id)}
            />
          ))}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title="Cancelar" onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'duplicar' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small" muted>
            {free.length ? `¿A qué día copias ${action.day.name}?` : 'No quedan días libres en la semana.'}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {free.map((f) => (
              <Chip key={f} label={SHORT_WEEKDAY[f]} onPress={() => askOrAdd(f, action.day.id)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title="Cancelar" onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'quitar' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small">
            ¿Quitar {action.day.name} de la rutina? Se quita desde ya; tu historial se conserva.
          </Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <SmallButton
              title="Sí, quitar"
              accent
              disabled={busy}
              onPress={async () => {
                await removeDay(db, action.day.id);
                setAction(null);
                setVersion((v) => v + 1);
              }}
            />
            <SmallButton title="Cancelar" onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'desde' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm, paddingBottom: space.md }}>
          <Txt variant="small" style={{ fontWeight: '700' }}>
            ¿Desde cuándo va el {WEEKDAY_LABEL[w].toLowerCase()}?
          </Txt>
          <Button
            title="Desde el próximo lunes"
            disabled={busy}
            onPress={() => add(w, action.copyOf, 'proximo_lunes')}
          />
          <Button
            title="Desde esta semana"
            kind="secondary"
            disabled={busy}
            onPress={() => add(w, action.copyOf, 'esta_semana')}
          />
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title="Cancelar" onPress={() => setAction(null)} />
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
        { padding: space.lg, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: routine.name }} />
      <Field
        label="Nombre de la rutina"
        value={name}
        onChangeText={setName}
        onBlur={async () => {
          if (name.trim() && name.trim() !== routine.name) {
            await renameRoutine(db, routine.id, name);
            setVersion((v) => v + 1);
          }
        }}
      />
      <Txt variant="small" muted>
        {active
          ? 'Es tu rutina activa: los cambios se ven en Semana y en Hoy.'
          : 'Toca un día para editar sus ejercicios. Los días sin nada son de descanso.'}
      </Txt>
      {notice ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {notice}
        </Txt>
      ) : null}

      <Card>
        {WEEKDAYS.map((w, i) => {
          const day = dayOn(w);
          return (
            <View
              key={w}
              style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.border, paddingHorizontal: space.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch + 12, gap: space.md }}>
                <Txt variant="small" style={{ width: 72, fontWeight: '700', color: c.textMuted }}>
                  {WEEKDAY_LABEL[w]}
                </Txt>
                {day ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openEditor(day.id)}
                    style={({ pressed }) => ({ flex: 1, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}>
                    <Txt style={{ fontWeight: '700' }}>{day.name}</Txt>
                    <Txt variant="small" style={{ color: day.exercises.length ? c.textMuted : c.warning }}>
                      {day.exercises.length ? daySummary(day) : 'Vacío: toca para agregar ejercicios'}
                    </Txt>
                  </Pressable>
                ) : (
                  <Txt style={{ flex: 1, fontWeight: '700', color: c.textFaint }}>Descanso</Txt>
                )}
                {day ? null : (
                  <SmallButton
                    title="+ Agregar día"
                    disabled={busy}
                    onPress={() => (saved.length ? setAction({ kind: 'agregar', weekday: w }) : askOrAdd(w, null))}
                  />
                )}
              </View>
              {day ? (
                <View
                  style={{ flexDirection: 'row', gap: space.sm, paddingBottom: space.md, marginLeft: 72 + space.md }}>
                  <SmallButton title="Duplicar" onPress={() => setAction({ kind: 'duplicar', weekday: w, day })} />
                  <SmallButton title="Quitar" onPress={() => setAction({ kind: 'quitar', weekday: w, day })} />
                  <SmallButton
                    title="Guardar como día"
                    onPress={async () => {
                      await saveAsDay(db, day.id);
                      setNotice(`Guardaste «${day.name}» en tus días guardados.`);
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
    </ScrollView>
  );
}
