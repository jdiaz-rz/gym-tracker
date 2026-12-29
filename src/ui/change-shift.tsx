// Correr la semana: cómo está y cómo quedaría, qué día pasa a cuál y si alguno ya no cabe.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { type Week, saveWeek } from '@/db/week';
import { capitalize, dayMonth } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import { addDays, moveTo, planChanges, relativeDay, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { ChangePage, finishChange, nameOfDay } from '@/ui/change-page';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { WeekStrip } from '@/ui/week-strip';

/** «Hoy», «Mañana» o «Viernes». */
function shortDay(date: string, today: string, t: Dict): string {
  const near = [addDays(today, -1), today, addDays(today, 1)].includes(date);
  const text = near ? relativeDay(date, today, t) : t.common.weekdays[weekdayOfDate(date)];
  return capitalize(text);
}

export function ShiftStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string | undefined }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.week.change;
  const [view, setView] = useState<'antes' | 'luego'>('luego');
  const from = week.plan.find((p) => p.dayId === dayId);
  if (!from || from.date === null) return <ChangePage title={k.titles.correr} text={k.cantShift} />;

  // El día de hoy pasa a mañana; uno que quedó sin hacer pasa a hoy.
  const isToday = from.date === week.today;
  const { plan, dropped } = moveTo(
    week.plan,
    from.dayId,
    isToday ? addDays(week.today, 1) : week.today,
    week.weekStart,
  );
  const changes = planChanges(week.plan, plan).filter((ch) => ch.dayId !== dropped);
  const lost = week.plan.find((p) => p.dayId === dropped);
  return (
    <ChangePage
      title={k.titles.correr}
      text={isToday ? k.shiftToday : k.shiftMissed(relativeDay(from.date, week.today, t))}>
      <Card style={{ marginTop: 10, padding: space.md, gap: space.md }}>
        <Segments
          options={[
            { value: 'antes', label: k.before },
            { value: 'luego', label: k.after },
          ]}
          value={view}
          onChange={(v) => setView(v as typeof view)}
        />
        <WeekStrip
          routine={routine}
          week={week}
          plan={view === 'luego' ? plan : week.plan}
          moved={view === 'luego' ? new Set(changes.map((ch) => ch.dayId)) : undefined}
        />
      </Card>
      <Card style={{ marginTop: -space.xs, paddingHorizontal: space.lg }}>
        {changes.map((ch, i) => (
          <View
            key={ch.dayId}
            style={{
              paddingVertical: 11,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: c.border,
            }}>
            <View style={{ flex: 1 }}>
              <Txt variant="subheading">{nameOfDay(routine, ch.dayId)}</Txt>
              <Txt variant="small" muted>
                {ch.from.date ? shortDay(ch.from.date, week.today, t) : k.noDate}
              </Txt>
            </View>
            <Svg width={22} height={12} viewBox="0 0 22 12">
              <Path d="M1 6h19M15 1.5 20 6l-5 4.5" fill="none" stroke={c.accentBright} strokeWidth={1.8} />
            </Svg>
            <View style={{ minWidth: 84, alignItems: 'flex-end' }}>
              <Txt variant="subheading">{shortDay(ch.to.date!, week.today, t)}</Txt>
              <Txt variant="small" muted>
                {dayMonth(ch.to.date!, t)}
              </Txt>
            </View>
          </View>
        ))}
      </Card>
      {lost ? (
        <Warning>
          {k.dropped(nameOfDay(routine, lost.dayId), lost.date ? t.common.weekdays[weekdayOfDate(lost.date)] : '')}
        </Warning>
      ) : null}
      <Wide style={{ marginTop: space.sm }}>
        <Button
          title={k.shift}
          onPress={async () => {
            await saveWeek(db, week.weekStart, plan);
            finishChange();
          }}
        />
      </Wide>
    </ChangePage>
  );
}
