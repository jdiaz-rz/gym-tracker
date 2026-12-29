// Las ventanas de la racha: cuántos días por semana y qué semanas se pausan.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { type Streak, pauseWeek, saveStreakGoal } from '@/db/streak';
import { dayMonth } from '@/domain/logging';
import { addDays, weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { BottomSheet } from '@/ui/bottom-sheet';
import { Button, Card, Txt } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';

type Props = { streak: Streak; today: string; onChanged: () => void; onClose: () => void };

export function GoalSheet({ streak, today, onChanged, onClose }: Props) {
  const c = useTheme();
  const t = useT();
  const k = t.streak;
  const db = useSQLiteContext();
  const [days, setDays] = useState(streak.goal);
  return (
    <BottomSheet title={k.goalTitle} note={k.goalNote} onClose={onClose}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((n) => {
          const on = n === days;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={k.goalOf(n)}
              accessibilityState={{ selected: on }}
              onPress={() => setDays(n)}
              style={({ pressed }) => ({
                flex: 1,
                height: 60,
                borderRadius: radius.md,
                backgroundColor: on ? c.text : c.tone('#2A2A2A'),
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.75 : 1,
              })}>
              <Txt variant="number" style={{ fontSize: 22, lineHeight: 28, color: on ? c.background : c.text }}>
                {n}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Txt variant="small" muted style={{ marginVertical: 14 }}>
        {days === streak.suggested ? k.suggested : k.better(streak.suggested)}
      </Txt>
      <View style={{ gap: space.sm }}>
        <Button
          title={k.saveGoal}
          onPress={() =>
            saveStreakGoal(db, days, today).then(() => {
              onChanged();
              onClose();
            })
          }
        />
        <Button kind="secondary" title={t.common.cancel} onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

export function PauseSheet({ streak, today, onChanged, onClose }: Props) {
  const c = useTheme();
  const t = useT();
  const k = t.streak;
  const db = useSQLiteContext();
  const monday = weekStartOf(today);
  const [last, next] = [addDays(monday, -7), addDays(monday, 7)];
  // Las que se quedaron cortas, la pasada, esta y la que viene.
  const short = streak.weeks.filter((w) => w.monday < monday && (w.state === 'no' || w.state === 'pausa'));
  const before = short.slice(-3).map((w) => w.monday);
  const known = streak.weeks.some((w) => w.monday === last) && !before.includes(last);
  const list = [...before, ...(known ? [last] : []), monday, next];
  const which = { [last]: k.which.antes, [monday]: k.which.esta, [next]: k.which.luego };
  return (
    <BottomSheet title={k.pauseTitle} note={k.pauseNote} onClose={onClose}>
      <Card inset style={{ paddingHorizontal: 14, borderRadius: radius.md + 2, backgroundColor: c.tone('#262626') }}>
        <ZoneContext value="float">
          {list.map((m, i) => {
            const week = streak.weeks.find((w) => w.monday === m);
            const span = k.week(dayMonth(m, t), dayMonth(addDays(m, 6), t));
            const days = week ? k.daysOf(week.days, week.goal) : null;
            return (
              <View
                key={m}
                style={{
                  paddingVertical: space.sm + 2,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: c.tone('#3A3A3A'),
                }}>
                <SwitchRow
                  title={which[m] ?? span}
                  detail={[which[m] ? span : null, days].filter(Boolean).join(', ') || undefined}
                  value={streak.paused.has(m)}
                  onChange={(on) => pauseWeek(db, m, on).then(onChanged)}
                />
              </View>
            );
          })}
        </ZoneContext>
      </Card>
      <View style={{ marginTop: space.lg }}>
        <Button title={t.summary.ready} onPress={onClose} />
      </View>
    </BottomSheet>
  );
}
