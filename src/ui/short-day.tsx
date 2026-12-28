// «Tengo menos»: en Hoy, cuánto dura lo que falta y la ventana que lo acorta para que quepa en un tiempo.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { DayProgress } from '@/db/session';
import { type ShortDayInfo, loadShortDay, restoreDay, shortenDay } from '@/db/short-day';
import type { Week } from '@/db/week';
import { nameToday } from '@/domain/rest';
import type { RoutineDay } from '@/domain/routine';
import { type ShortExercise, fitDay, minutesLeft, timeRange, toShort } from '@/domain/short-day';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Txt } from '@/ui/primitives';
import { Stepper } from '@/ui/stepper';
import { Window } from '@/ui/window';

type Props = { week: Week; day: RoutineDay; progress: DayProgress; onChanged: () => void };

export function ShortDay({ week, day, progress, onChanged }: Props) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.short;
  const [info, setInfo] = useState<ShortDayInfo | null>(null);
  const [open, setOpen] = useState(false);
  // Va el día entero y no su id: es otro al acortarlo o devolverlo, y así se vuelve a leer.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadShortDay(db, day, week.today).then((i) => alive && setInfo(i));
      return () => {
        alive = false;
      };
    }, [db, day, week.today]),
  );
  if (!info) return <View style={{ minHeight: 48 }} />;

  const list = toShort(day.exercises, progress, info.works);
  const left = minutesLeft(list, info.pace);
  const started = list.some((e) => e.done > 0);
  const range = info.trims ? null : timeRange(left);
  if (!left && !info.trims) return null;
  return (
    <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Icon name="history" size={24} />
      <Txt style={{ flex: 1 }}>{left ? (started ? k.left : k.about)(Math.max(1, Math.round(left))) : k.shortened}</Txt>
      {info.trims ? (
        <Action
          title={k.full}
          onPress={async () => {
            await restoreDay(db, week.today, day.id, week.todayItems);
            onChanged();
          }}
        />
      ) : range ? (
        <Action title={k.open} onPress={() => setOpen(true)} />
      ) : null}
      {open && range ? (
        <ShortWindow
          day={day}
          progress={progress}
          list={list}
          pace={info.pace}
          range={range}
          onClose={() => setOpen(false)}
          onApply={async (fitted) => {
            await shortenDay(db, { date: week.today, day, items: week.todayItems, fitted });
            setOpen(false);
            onChanged();
          }}
        />
      ) : null}
    </View>
  );
}

function Action({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingLeft: space.md,
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt style={{ fontWeight: '600', textDecorationLine: 'underline' }}>{title}</Txt>
    </Pressable>
  );
}

function ShortWindow({
  day,
  progress,
  list,
  pace,
  range,
  onClose,
  onApply,
}: {
  day: RoutineDay;
  progress: DayProgress;
  list: ShortExercise[];
  pace: number;
  range: { min: number; max: number; start: number };
  onClose: () => void;
  onApply: (fitted: ShortExercise[]) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.short;
  const [minutes, setMinutes] = useState(range.start);
  const [fixed, setFixed] = useState<string[]>([]);
  const fitted = fitDay(list, minutes, { pace, fixed });
  const takes = minutesLeft(fitted, pace);
  const step = (by: number) => setMinutes((m) => Math.min(range.max, Math.max(range.min, m + by)));
  const sets = t.common.sets(fitted.reduce((n, e) => n + Math.max(0, e.sets - e.done), 0));
  return (
    <Window title={k.title} note={k.note} onClose={onClose}>
      <View style={{ marginTop: space.lg, gap: space.lg }}>
        <Stepper
          layout="big"
          label={k.time}
          value={k.minutes(minutes)}
          onMinus={() => step(-5)}
          onPlus={() => step(5)}
        />
        <View accessibilityLiveRegion="polite" style={{ gap: 2 }}>
          <Txt>{(takes > minutes ? k.tooShort : k.result)(Math.max(1, Math.round(takes)), sets)}</Txt>
          <Txt variant="small" muted>
            {k.fix}
          </Txt>
        </View>
        <View>
          {day.exercises.map((ex, i) => {
            const was = list[i];
            if (was.done >= was.sets) return null;
            const now = fitted.find((f) => f.id === ex.id)?.sets ?? 0;
            const held = fixed.includes(ex.id);
            return (
              <Pressable
                key={ex.id}
                accessibilityRole="switch"
                accessibilityState={{ checked: held }}
                accessibilityHint={k.fixed}
                onPress={() => setFixed((f) => (held ? f.filter((id) => id !== ex.id) : [...f, ex.id]))}
                style={({ pressed }) => ({
                  minHeight: 48,
                  paddingVertical: space.xs,
                  borderTopWidth: 1,
                  borderTopColor: c.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Txt
                  style={{
                    flex: 1,
                    color: now ? c.text : c.textMuted,
                    textDecorationLine: now ? 'none' : 'line-through',
                  }}>
                  {nameToday(ex, progress)}
                </Txt>
                {held ? (
                  <Txt variant="small" muted>
                    {k.fixed}
                  </Txt>
                ) : null}
                <Txt style={{ fontWeight: '600', color: now ? c.text : c.textMuted }}>
                  {!now ? k.out : now === ex.sets ? ex.sets : `${ex.sets} → ${now}`}
                </Txt>
              </Pressable>
            );
          })}
        </View>
        <View style={{ gap: space.sm }}>
          <Button title={k.apply} onPress={() => onApply(fitted)} />
          <Button title={t.common.cancel} kind="secondary" onPress={onClose} />
        </View>
      </View>
    </Window>
  );
}
