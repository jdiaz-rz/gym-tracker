// Editor de una rutina con días fijos: qué día va en cada día de la semana (agregar, duplicar, quitar o guardar aparte).
// Cada día se edita en su propia pantalla.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { type From, addDay, needsFrom, removeDay } from '@/db/routines';
import { saveAsDay } from '@/db/saved-days';
import { type Routine, type RoutineDay, WEEKDAYS, type Weekday } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { EditDayRow } from '@/ui/edit-day-row';
import { Button, Card, Chip, SmallButton, Txt } from '@/ui/primitives';
import { Tile } from '@/ui/rows';

/** Lo que está abierto bajo un día de la semana: sus opciones, duplicar, quitar o la pregunta de desde cuándo. */
type Action =
  | { kind: 'opciones'; weekday: Weekday }
  | { kind: 'duplicar'; weekday: Weekday; day: RoutineDay }
  | { kind: 'quitar'; weekday: Weekday; day: RoutineDay }
  | { kind: 'desde'; weekday: Weekday; copyOf: string | null }
  | { kind: 'agregar'; weekday: Weekday };

export function WeekEditor({
  routine,
  active,
  week,
  saved,
  onChanged,
  onNotice,
}: {
  routine: Routine;
  active: boolean;
  /** La semana en curso, si es la rutina activa. */
  week: { weekStart: string; today: string } | null;
  saved: RoutineDay[];
  onChanged: () => void;
  onNotice: (text: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.edit;
  const db = useSQLiteContext();
  const muscleOf = useMuscleOf();
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const dayOn = (w: Weekday) => routine.days.find((d) => d.weekday === w);
  const free = WEEKDAYS.filter((w) => !dayOn(w));
  const openEditor = (dayId: string) => router.push({ pathname: '/editar-dia/[id]', params: { id: dayId } });

  const add = async (weekday: Weekday, copyOf: string | null, from: From | null) => {
    setBusy(true);
    try {
      const dayId = await addDay(db, routine.id, weekday, copyOf, { week, from });
      setAction(null);
      onChanged();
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
        <View style={{ gap: space.sm }}>
          <Txt muted>{k.startsHow(t.common.weekdays[w])}</Txt>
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
        <View style={{ gap: space.sm }}>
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
        <View style={{ gap: space.sm }}>
          <Txt variant="small">{k.confirmRemove(action.day.name)}</Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <SmallButton
              title={k.yesRemove}
              accent
              disabled={busy}
              onPress={async () => {
                await removeDay(db, action.day.id);
                setAction(null);
                onChanged();
              }}
            />
            <SmallButton title={t.common.cancel} onPress={() => setAction(null)} />
          </View>
        </View>
      );
    }
    if (action.kind === 'desde' && action.weekday === w) {
      return (
        <View style={{ gap: space.sm }}>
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
    <Card style={{ paddingVertical: space.xs }}>
      {WEEKDAYS.map((w, i) => {
        const day = dayOn(w);
        if (day) {
          const open = action?.weekday === w;
          return (
            <View key={w}>
              <EditDayRow
                label={t.common.weekdays[w]}
                day={day}
                lit={musclesOf(day, muscleOf)}
                first={i === 0}
                open={open}
                onEdit={() => openEditor(day.id)}
                onToggle={() => setAction(open ? null : { kind: 'opciones', weekday: w })}>
                {action?.kind === 'opciones' ? (
                  <View style={{ flexDirection: 'row', gap: space.sm }}>
                    <Tile
                      compact
                      icon="copy"
                      title={k.duplicate}
                      onPress={() => setAction({ kind: 'duplicar', weekday: w, day })}
                    />
                    <Tile
                      compact
                      icon="savedDay"
                      title={k.saveAsDay}
                      onPress={async () => {
                        await saveAsDay(db, day.id);
                        onNotice(k.savedAsDay(day.name));
                        setAction(null);
                        onChanged();
                      }}
                    />
                    <Tile
                      compact
                      icon="trash"
                      title={k.remove}
                      onPress={() => setAction({ kind: 'quitar', weekday: w, day })}
                    />
                  </View>
                ) : (
                  panel(w)
                )}
              </EditDayRow>
            </View>
          );
        }
        return (
          <View key={w} style={{ marginLeft: space.lg, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.border }}>
            <View
              style={{
                minHeight: 80,
                paddingRight: space.lg,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space.md,
              }}>
              <View style={{ gap: 1 }}>
                <Txt variant="small" muted>
                  {t.common.weekdays[w]}
                </Txt>
                <Txt variant="heading" muted style={{ fontSize: 19, lineHeight: 24 }}>
                  {t.week.screen.rest}
                </Txt>
              </View>
              <SmallButton
                title={k.addDay}
                icon="add"
                disabled={busy}
                onPress={() => (saved.length ? setAction({ kind: 'agregar', weekday: w }) : askOrAdd(w, null))}
              />
            </View>
            {action?.weekday === w ? (
              <View style={{ paddingRight: space.lg, paddingBottom: space.lg }}>{panel(w)}</View>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}
