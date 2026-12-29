// En Hoy, cuánto dura lo que falta y el botón para acortarlo o volver al día completo.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { DayProgress } from '@/db/session';
import { type ShortDayInfo, loadShortDay, restoreDay } from '@/db/short-day';
import type { Week } from '@/db/week';
import type { RoutineDay } from '@/domain/routine';
import { minutesLeft, timeRange, toShort } from '@/domain/short-day';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';

/** Lo que hace falta para acortar el día; null mientras se lee. */
export function useShortDay(day: RoutineDay | null, today: string | undefined): ShortDayInfo | null {
  const db = useSQLiteContext();
  const [info, setInfo] = useState<ShortDayInfo | null>(null);
  // Va el día entero y no su id: es otro al acortarlo o devolverlo, y así se vuelve a leer.
  useFocusEffect(
    useCallback(() => {
      if (!day || !today) return;
      let alive = true;
      loadShortDay(db, day, today).then((i) => alive && setInfo(i));
      return () => {
        alive = false;
      };
    }, [db, day, today]),
  );
  return info;
}

const HEIGHT = 60;

export function ShortDay({
  week,
  day,
  progress,
  onChanged,
}: {
  week: Week;
  day: RoutineDay;
  progress: DayProgress;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.short;
  const info = useShortDay(day, week.today);
  if (!info) return <View style={{ minHeight: HEIGHT }} />;

  const list = toShort(day.exercises, progress, info.works);
  const left = minutesLeft(list, info.pace);
  const started = list.some((e) => e.done > 0);
  if (!left && !info.trims) return null;
  const time = left ? (started ? k.left : k.about)(Math.max(1, Math.round(left))) : null;
  return (
    <Card
      style={{
        minHeight: HEIGHT,
        marginBottom: space.sm,
        paddingVertical: space.sm,
        paddingLeft: space.lg,
        paddingRight: space.sm,
        borderRadius: radius.md + 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      }}>
      <Icon name="rest" size={24} />
      <View style={{ flex: 1 }}>
        {info.trims ? <Txt style={{ fontWeight: '600' }}>{k.shortened}</Txt> : null}
        {time ? <Txt {...(info.trims ? { variant: 'small', muted: true } : null)}>{time}</Txt> : null}
      </View>
      {info.trims ? (
        <Action
          title={k.full}
          onPress={async () => {
            await restoreDay(db, week.today, day.id, week.todayItems);
            onChanged();
          }}
        />
      ) : timeRange(left) ? (
        <Action title={k.open} onPress={() => router.push('/menos')} />
      ) : null}
    </Card>
  );
}

function Action({ title, onPress }: { title: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 14,
        borderRadius: radius.sm + 2,
        backgroundColor: c.control,
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt style={{ fontWeight: '600' }}>{title}</Txt>
    </Pressable>
  );
}
