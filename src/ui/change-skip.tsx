// Saltar hoy: qué se salta, cuándo vuelve a tocar y qué hacer si no se quiere perder.
import { useSQLiteContext } from 'expo-sqlite';
import { View } from 'react-native';

import { type Week, saveWeek } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { relativeDay, setMark, swapCandidates } from '@/domain/week';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { ChangePage, finishChange } from '@/ui/change-page';
import { daySummary } from '@/ui/day-plan';
import { Icon } from '@/ui/icon';
import { OptionRow, Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { RowsCard } from '@/ui/setting-rows';

export function SkipStep({
  routine,
  week,
  onShift,
  onSwap,
}: {
  routine: Routine;
  week: Week;
  onShift: () => void;
  onSwap: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.week.change;
  const muscleOf = useMuscleOf();
  const day = week.todayDay;
  if (!day) return <ChangePage title={k.titles.saltar} text={k.nothingToSkip} />;
  // Un día con el mismo nombre más adelante en la semana («Pierna» dos veces): saltarlo pesa menos.
  const again = swapCandidates(week.plan, week.done, week.today)
    .filter((p) => p.date !== null && p.date > week.today)
    .flatMap((p) =>
      routine.days.filter((d) => d.id === p.dayId && d.name === day.name).map((d) => ({ d, on: p.date! })),
    )
    .sort((a, b) => (a.on < b.on ? -1 : 1))[0];
  return (
    <ChangePage
      title={k.titles.saltar}
      day={{ name: day.name, detail: daySummary(day, t), lit: musclesOf(day, muscleOf) }}
      text={k.skipWill(day.name)}>
      {again ? (
        <Card style={{ marginTop: space.xs, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Icon name="week" size={26} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="subheading">{k.again(day.name, relativeDay(again.on, week.today, t))}</Txt>
            <Txt variant="small" muted>
              {daySummary(again.d, t)}
            </Txt>
          </View>
        </Card>
      ) : null}
      <Wide style={{ marginTop: again ? -space.xs : space.xs }}>
        <Button
          title={k.skip}
          onPress={async () => {
            await saveWeek(db, week.weekStart, setMark(week.plan, day.id, 'saltado'));
            finishChange();
          }}
        />
      </Wide>
      <Txt accessibilityRole="header" variant="heading" style={{ marginTop: space.lg }}>
        {k.dontLose}
      </Txt>
      <RowsCard>
        <OptionRow plain icon="shiftWeek" title={k.shift} text={k.shiftInstead} onPress={onShift} />
        {swapCandidates(week.plan, week.done, week.today).length ? (
          <OptionRow plain icon="swapDay" title={k.swap} text={k.swapInstead} onPress={onSwap} />
        ) : null}
      </RowsCard>
    </ChangePage>
  );
}
