// El plan de salidas en Registrar: la semana con lo que va hecho, sus días y los botones para cambiarla.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { changeThisWeek, skipThisWeek } from '@/db/outing-plan';
import { longDate } from '@/domain/logging';
import { distanceText, durationText, totalsOf } from '@/domain/outings';
import {
  type PlanDay,
  type WeekOuting,
  isOpen,
  partText,
  planDays,
  planGoal,
  shortAmount,
  whatText,
} from '@/domain/outing-plan';
import type { OutingSport, OutingSportId } from '@/domain/sports';
import { weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { BigAmount, openOuting } from '@/ui/outing-list';
import { Wide } from '@/ui/pieces';
import { KIND_ICON } from '@/ui/plan-kind';
import { PlanOptions } from '@/ui/plan-options';
import { Button, Card, Txt } from '@/ui/primitives';
import type { OutingWeek } from '@/ui/use-outing-week';
import { Bar } from '@/ui/week-goal';

type Sport = OutingSport & { id: OutingSportId };

export function PlanWeek({
  week,
  sport,
  today,
  onChanged,
}: {
  week: OutingWeek;
  sport: Sport;
  today: string;
  onChanged: () => void;
}) {
  const t = useT();
  const k = t.plan;
  const db = useSQLiteContext();
  const [open, setOpen] = useState<WeekOuting | null>(null);
  const [skipping, setSkipping] = useState(false);
  const left = week.planned.filter(isOpen).map((w) => w.weekday);

  const press = (w: WeekOuting) => {
    const made = week.outings.find((o) => o.date === w.date);
    if (w.done > 0 && made) openOuting(made);
    else setOpen(w);
  };
  return (
    <View style={{ gap: space.sm }}>
      <Card style={{ paddingTop: space.lg, paddingHorizontal: space.lg, paddingBottom: space.xs }}>
        <WeekTotal week={week} sport={sport} />
        <View style={{ marginTop: space.lg, marginBottom: 14, flexDirection: 'row', gap: 6 }}>
          {planDays(week.planned, week.outings, today).map((d) => (
            <DayBox key={d.date} day={d} today={d.date === today} />
          ))}
        </View>
        {week.planned.map((w) => (
          <DayRow key={w.weekday} planned={w} today={today} onPress={() => press(w)} />
        ))}
      </Card>
      <Wide style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              tight
              kind="secondary"
              title={k.edit}
              icon="edit"
              onPress={() => router.push({ pathname: '/plan', params: { deporte: sport.id } })}
            />
          </View>
          {left.length > 1 ? (
            <View style={{ flex: 1 }}>
              <Button tight kind="secondary" title={k.skipWeek} onPress={() => setSkipping(true)} />
            </View>
          ) : null}
        </View>
        {skipping ? (
          <Confirm
            loose
            text={k.skipWeekAsk}
            note={k.skipWeekNote}
            yes={k.skipWeekYes}
            onYes={() => {
              setSkipping(false);
              skipThisWeek(db, sport.id, left, today, true).then(onChanged);
            }}
            onNo={() => setSkipping(false)}
          />
        ) : null}
      </Wide>
      {open ? (
        <PlanOptions
          planned={open}
          week={week}
          sport={sport}
          today={today}
          onClose={() => setOpen(null)}
          onChange={(change) => {
            setOpen(null);
            changeThisWeek(db, sport.id, open.weekday, today, change).then(onChanged);
          }}
        />
      ) : null}
    </View>
  );
}

/** Lo que va de la semana, lo que pide el plan y cuánto falta. */
function WeekTotal({ week, sport }: { week: OutingWeek; sport: Sport }) {
  const t = useT();
  const k = t.plan.goal;
  const total = totalsOf(week.outings);
  const goal = planGoal(week.planned, week.outings);
  const amount = (n: number) => (goal?.by === 'salidas' ? t.plan.count(n) : distanceText(n, t));
  const more = week.planned.some((w) => w.status === 'pendiente');
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md }}>
        <View style={{ flexShrink: 1 }}>
          <BigAmount text={sport.distance ? distanceText(total.distanceM, t) : durationText(total.durationSec)} />
          <Txt muted>
            {!goal
              ? t.sports.outings(total.count)
              : goal.by === 'salidas'
                ? k.ofCount(goal.done, goal.goal)
                : k.of(amount(goal.goal))}
          </Txt>
        </View>
        {goal ? (
          <Txt variant="small" style={{ fontWeight: '600', textAlign: 'right' }}>
            {goal.done >= goal.goal ? k.done : (more ? k.left : k.missed)(amount(goal.goal - goal.done))}
          </Txt>
        ) : null}
      </View>
      {goal ? <Bar part={goal.done / goal.goal} /> : null}
    </View>
  );
}

/** Un día de la semana: los kilómetros dentro, y en el color cómo va. */
function DayBox({ day, today }: { day: PlanDay; today: boolean }) {
  const c = useTheme();
  const t = useT();
  const { status, amount } = day;
  const done = status === 'hecha';
  const due = status === 'pendiente' || status === 'sin_hacer';
  const edge = today ? c.text : status === 'sin_hacer' ? c.warning : due ? c.tone('#5A5A5A') : null;
  const ink = done ? c.onAccent : status === 'sin_hacer' ? c.warning : status === 'saltada' ? c.textMuted : c.text;
  const said = amount ? `${shortAmount(amount, t)}, ${t.plan.status[status as 'hecha']}` : t.sports.outings(0);
  return (
    <View
      accessible
      accessibilityLabel={`${longDate(day.date, t)}: ${said}`}
      style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <View
        style={{
          alignSelf: 'stretch',
          height: 54,
          borderRadius: 12,
          borderWidth: today ? 2 : due ? 1.5 : 0,
          borderColor: edge ?? 'transparent',
          overflow: 'hidden',
          backgroundColor: done
            ? c.accent
            : status === 'libre'
              ? c.tone('#1A1A1A')
              : status === 'corta'
                ? c.tone('#262626')
                : c.panel,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {status === 'corta' ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 15, backgroundColor: c.accent }} />
        ) : null}
        {status === 'saltada' ? (
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 38 54"
            preserveAspectRatio="none"
            style={{ position: 'absolute' }}>
            <Path d="M2 2L36 52" stroke={c.tone('#6B6B6B')} strokeWidth={1.5} />
          </Svg>
        ) : null}
        {done ? <Icon name="check" size={14} color={c.onAccent} mono /> : null}
        {amount ? (
          <Txt
            numberOfLines={1}
            style={{
              marginBottom: status === 'corta' ? 12 : 0,
              fontSize: 16,
              lineHeight: 19,
              fontWeight: '600',
              color: ink,
            }}>
            {shortAmount(amount, t)}
          </Txt>
        ) : null}
      </View>
      <Txt
        variant="small"
        style={{ fontSize: 13, fontWeight: today ? '600' : '400', color: today ? c.text : c.textMuted }}>
        {t.common.weekdaysShort[weekdayOfDate(day.date)][0]}
      </Txt>
    </View>
  );
}

/** Una salida del plan esta semana. Hecha, abre lo que se hizo; si no, qué hacer con ella. */
function DayRow({ planned: w, today, onPress }: { planned: WeekOuting; today: string; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.plan;
  const off = w.status === 'saltada';
  const note = [w.moved ? k.moved(t.common.weekdays[w.weekday]) : null, w.edited ? k.edited : null]
    .filter(Boolean)
    .join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 68,
        paddingVertical: 11,
        borderTopWidth: 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ opacity: off ? 0.5 : 1 }}>
        <Icon name={KIND_ICON[w.values.kind]} size={26} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="small" muted>
          {w.date === today ? k.today : t.common.weekdays[weekdayOfDate(w.date)]}
        </Txt>
        <Txt variant="subheading" style={off ? { color: c.textMuted, textDecorationLine: 'line-through' } : null}>
          {whatText(w.values, t)}
        </Txt>
        {note ? (
          <Txt variant="small" muted>
            {note}
          </Txt>
        ) : null}
      </View>
      <Txt
        variant="small"
        style={{
          fontWeight: '500',
          color: w.status === 'sin_hacer' ? c.warning : off ? c.textMuted : w.status === 'hecha' ? c.text : c.textSoft,
        }}>
        {w.status === 'corta' ? partText(w.done, w.values, t) : k.status[w.status]}
      </Txt>
      <Icon name={w.done > 0 ? 'forward' : 'more'} size={20} color={c.tone('#8F8F8F')} />
    </Pressable>
  );
}
