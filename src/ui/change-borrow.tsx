// Sumar a hoy ejercicios de un día que quedó sin hacer o que se saltó: marcarlos y ver en cuánto quedaría hoy.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { type Week, borrowExercises } from '@/db/week';
import { deloadDay } from '@/domain/deload';
import { capitalize } from '@/domain/logging';
import { type Routine, formatSetsReps } from '@/domain/routine';
import { relativeDay, statusOf } from '@/domain/week';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { ChangePage, finishChange } from '@/ui/change-page';
import { Button, Card, CheckMark, Txt } from '@/ui/primitives';

/** "Mañana, pendiente", "El martes, sin hacer", "Saltado". */
export function describeDay(p: Week['plan'][number], week: Week, t: Dict): string {
  const status = t.labels.dayStatus[statusOf(p, week.done, week.today)];
  if (!p.date) return status;
  return `${capitalize(relativeDay(p.date, week.today, t))}, ${status.toLowerCase()}`;
}

export function BorrowStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.week.change;
  const muscleOf = useMuscleOf();
  const [picked, setPicked] = useState<string[]>([]);
  const found = routine.days.find((d) => d.id === dayId);
  // Sumados a hoy también van con la descarga, si hay.
  const day = found && week.deload ? deloadDay(found) : found;
  if (!day) return <ChangePage title={k.titles.sumar} text={t.errors.dayMissing} />;
  if (!week.todayDay) return <ChangePage title={k.titles.sumar} text={k.nothingToAddTo} />;

  const already = new Set(week.extras.map((e) => e.id));
  const available = day.exercises.filter((e) => !already.has(e.id));
  // En el orden del día, no en el orden en que se marcaron.
  const chosen = available.filter((e) => picked.includes(e.id));
  const all = chosen.length === available.length;
  const total = [...week.todayDay.exercises, ...chosen];
  const planned = week.plan.find((p) => p.dayId === dayId);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <ChangePage
      title={k.titles.sumar}
      day={{
        name: day.name,
        detail: planned ? describeDay(planned, week, t) : '',
        warn: !!planned && statusOf(planned, week.done, week.today) === 'sin_hacer',
        lit: musclesOf(day, muscleOf),
      }}
      text={available.length ? k.markBorrow : k.allBorrowed}
      footer={
        available.length ? (
          <View style={{ gap: space.md }}>
            <View
              style={{ paddingHorizontal: space.md, flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Txt variant="small" muted>
                {k.todayWouldBe}
              </Txt>
              <Txt variant="small" style={{ flexShrink: 1, fontWeight: '600', textAlign: 'right' }}>
                {`${t.common.exercises(total.length)}, ${t.common.sets(total.reduce((n, e) => n + e.sets, 0))}`}
              </Txt>
            </View>
            <Button
              title={k.addN(chosen.length)}
              disabled={chosen.length === 0}
              onPress={async () => {
                await borrowExercises(
                  db,
                  week,
                  dayId,
                  chosen.map((e) => e.id),
                );
                finishChange();
              }}
            />
          </View>
        ) : undefined
      }>
      {available.length ? (
        <Card style={{ marginTop: space.xs, paddingHorizontal: space.lg }}>
          {available.map((e) => {
            const on = picked.includes(e.id);
            const name = e.options.map((o) => o.exerciseName).join(' / ');
            return (
              <Pressable
                key={e.id}
                accessibilityRole="checkbox"
                accessibilityLabel={`${name}, ${t.common.sets(e.sets)}`}
                accessibilityState={{ checked: on }}
                onPress={() => toggle(e.id)}
                style={({ pressed }) => ({
                  minHeight: 64,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  borderBottomWidth: 1,
                  borderBottomColor: c.border,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <CheckMark on={on} size={26} />
                <Txt variant="subheading" style={{ flex: 1 }}>
                  {name}
                </Txt>
                <Txt variant="subheading" style={{ fontWeight: '500', color: on ? c.text : c.textMuted }}>
                  {formatSetsReps(e)}
                </Txt>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicked(all ? [] : available.map((e) => e.id))}
            style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <Txt style={{ fontWeight: '600' }}>{all ? k.markNone : k.markAll}</Txt>
          </Pressable>
        </Card>
      ) : null}
    </ChangePage>
  );
}
