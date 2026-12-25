// Los siete días de esta semana en columnas, cada uno con los músculos que trabaja; los que cambian de fecha van en rojo.
import { View } from 'react-native';

import type { Week } from '@/db/week';
import { capitalize } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import { type PlannedDay, addDays, dayOn, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

export function WeekStrip({
  routine,
  week,
  plan,
  moved,
}: {
  routine: Routine;
  week: Week;
  /** La semana que se muestra: la de ahora o como quedaría. */
  plan: PlannedDay[];
  /** Los días que cambian de fecha. */
  moved?: Set<string>;
}) {
  const c = useTheme();
  const t = useT();
  const muscleOf = useMuscleOf();
  return (
    <View style={{ flexDirection: 'row', gap: space.xs }}>
      {Array.from({ length: 7 }, (_, i) => addDays(week.weekStart, i)).map((date) => {
        const planned = dayOn(plan, date);
        const day = planned && routine.days.find((d) => d.id === planned.dayId);
        const red = !!planned && !!moved?.has(planned.dayId);
        const isToday = date === week.today;
        const strong = red ? c.onAccent : isToday ? c.tone('#FFFFFF') : c.textMuted;
        return (
          <View
            key={date}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: day ? 'transparent' : c.border,
              backgroundColor: red ? c.accent : day ? c.panel : 'transparent',
              alignItems: 'center',
              gap: space.sm,
            }}>
            <Txt style={{ fontSize: 13, lineHeight: 17, fontWeight: isToday ? '600' : '400', color: strong }}>
              {t.common.weekdaysShort[weekdayOfDate(date)]}
            </Txt>
            <View style={{ height: 128, justifyContent: 'center' }}>
              {day ? (
                <BodyPair stacked width={21} tone={red ? 'onRed' : 'normal'} lit={musclesOf(day, muscleOf)} />
              ) : null}
            </View>
            <View style={{ height: 18, justifyContent: 'center' }}>
              {isToday ? (
                <Txt style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: strong }}>
                  {capitalize(t.common.today)}
                </Txt>
              ) : planned && week.done.has(planned.dayId) ? (
                <Icon name="check" size={16} color={c.textMuted} mono />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
