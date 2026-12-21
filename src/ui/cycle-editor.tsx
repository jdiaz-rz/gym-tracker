// Editor de una rutina en modo ciclo: los días en orden, con sus descansos después, para subir, bajar,
// duplicar, quitar o agregar. Cada día se edita en su propia pantalla.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { addCycleDay, moveCycleDay, setRestAfter } from '@/db/cycle';
import { removeDay } from '@/db/routines';
import { saveAsDay } from '@/db/saved-days';
import { MAX_REST } from '@/domain/cycle';
import type { Routine, RoutineDay } from '@/domain/routine';
import { space, touch, useTheme } from '@/theme';
import { daySummary } from '@/ui/day-plan';
import { Button, Card, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

type Open = { kind: 'quitar'; day: RoutineDay } | { kind: 'agregar' } | null;

export function CycleEditor({
  routine,
  saved,
  onChanged,
  onNotice,
}: {
  routine: Routine;
  saved: RoutineDay[];
  onChanged: () => void;
  onNotice: (text: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.edit;
  const y = t.routines.cycle;
  const db = useSQLiteContext();
  const [open, setOpen] = useState<Open>(null);
  const [busy, setBusy] = useState(false);
  const openEditor = (dayId: string) => router.push({ pathname: '/editar-dia/[id]', params: { id: dayId } });

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setOpen(null);
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  const add = (copyOf: string | null) =>
    run(async () => {
      const id = await addCycleDay(db, routine.id, copyOf);
      if (!copyOf) openEditor(id);
    });

  return (
    <>
      <Card>
        {routine.days.map((day, i) => {
          const rest = day.restAfter ?? 0;
          return (
            <View
              key={day.id}
              style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.border, paddingHorizontal: space.lg }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch + 12, gap: space.md }}>
                <Txt variant="small" style={{ width: 24, fontWeight: '700', color: c.textMuted }}>
                  {i + 1}
                </Txt>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openEditor(day.id)}
                  style={({ pressed }) => ({ flex: 1, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}>
                  <Txt style={{ fontWeight: '700' }}>{day.name}</Txt>
                  <Txt variant="small" style={{ color: day.exercises.length ? c.textMuted : c.warning }}>
                    {day.exercises.length ? daySummary(day, t) : k.emptyDay}
                  </Txt>
                </Pressable>
                <Arrow
                  icon="chevron-up"
                  label={y.up}
                  disabled={busy || i === 0}
                  onPress={() => run(() => moveCycleDay(db, routine.id, day.id, -1))}
                />
                <Arrow
                  icon="chevron-down"
                  label={y.down}
                  disabled={busy || i === routine.days.length - 1}
                  onPress={() => run(() => moveCycleDay(db, routine.id, day.id, 1))}
                />
              </View>
              <View style={{ gap: space.sm, paddingBottom: space.md, marginLeft: 24 + space.md }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  <SmallButton
                    title={k.duplicate}
                    disabled={busy}
                    onPress={() => run(() => addCycleDay(db, routine.id, day.id, day.id))}
                  />
                  <SmallButton title={k.remove} onPress={() => setOpen({ kind: 'quitar', day })} />
                  <SmallButton
                    title={k.saveAsDay}
                    onPress={async () => {
                      await saveAsDay(db, day.id);
                      onNotice(k.savedAsDay(day.name));
                      onChanged();
                    }}
                  />
                </View>
                {open?.kind === 'quitar' && open.day.id === day.id ? (
                  <View style={{ gap: space.sm }}>
                    <Txt variant="small">{k.confirmRemove(day.name)}</Txt>
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <SmallButton
                        title={k.yesRemove}
                        accent
                        disabled={busy}
                        onPress={() => run(() => removeDay(db, day.id))}
                      />
                      <SmallButton title={t.common.cancel} onPress={() => setOpen(null)} />
                    </View>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Arrow
                    icon="remove"
                    label={y.lessRest}
                    disabled={busy || rest === 0}
                    onPress={() => run(() => setRestAfter(db, day.id, rest - 1))}
                  />
                  <Txt variant="small" style={{ color: rest ? c.text : c.textFaint, fontWeight: '700' }}>
                    {y.restAfter(rest)}
                  </Txt>
                  <Arrow
                    icon="add"
                    label={y.moreRest}
                    disabled={busy || rest >= MAX_REST}
                    onPress={() => run(() => setRestAfter(db, day.id, rest + 1))}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </Card>
      {open?.kind === 'agregar' ? (
        <View style={{ gap: space.sm }}>
          <Button title={k.empty} kind="secondary" disabled={busy} onPress={() => add(null)} />
          {saved.map((d) => (
            <Button key={d.id} title={k.copySaved(d.name)} kind="secondary" disabled={busy} onPress={() => add(d.id)} />
          ))}
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setOpen(null)} />
          </View>
        </View>
      ) : (
        <Button
          title={y.addDay}
          kind="secondary"
          disabled={busy}
          onPress={() => (saved.length ? setOpen({ kind: 'agregar' }) : add(null))}
        />
      )}
    </>
  );
}

function Arrow({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'chevron-up' | 'chevron-down' | 'add' | 'remove';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
      })}>
      <Ionicons name={icon} size={18} color={c.text} />
    </Pressable>
  );
}
