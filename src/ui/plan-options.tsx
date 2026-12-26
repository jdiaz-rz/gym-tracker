// Qué hacer con una salida del plan solo esta semana: otro día, otra cantidad o saltarla.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  type PlanChange,
  type PlanDay,
  type WeekOuting,
  amountText,
  freeDates,
  planDays,
  shortAmount,
  whatText,
} from '@/domain/outing-plan';
import type { OutingSport } from '@/domain/sports';
import { addDays, weekStartOf, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { MenuRow, TextButton } from '@/ui/pieces';
import { KIND_ICON } from '@/ui/plan-kind';
import { PlanWindow } from '@/ui/plan-window';
import { Txt } from '@/ui/primitives';
import type { OutingWeek } from '@/ui/use-outing-week';
import { Window } from '@/ui/window';

export function PlanOptions({
  planned,
  week,
  sport,
  today,
  onChange,
  onClose,
}: {
  planned: WeekOuting;
  week: OutingWeek;
  sport: OutingSport;
  today: string;
  onChange: (change: Partial<Omit<PlanChange, 'weekday'>>) => void;
  onClose: () => void;
}) {
  const t = useT();
  const k = t.plan.change;
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <PlanWindow
        sport={sport}
        title={t.common.weekdays[weekdayOfDate(planned.date)]}
        note={k.note}
        value={planned.values}
        remove={planned.edited ? { title: k.original, onPress: () => onChange({ values: null }) } : undefined}
        onSave={(values) => onChange({ values })}
        onClose={onClose}
      />
    );
  }
  const base = addDays(weekStartOf(today), planned.weekday - 1);
  const free = freeDates(week.planned, week.outings, today);
  // Volver a su día cuando ese día ya pasó; si todavía viene, está entre los libres. Solo si nadie más lo ocupó.
  const canGoBack = planned.moved && base < today && !week.planned.some((w) => w.date === base);
  const name = planned.date === today ? t.plan.today : t.common.weekdays[weekdayOfDate(planned.date)];
  return (
    <Window
      icon={KIND_ICON[planned.values.kind]}
      title={whatText(planned.values, t)}
      note={`${name}. ${k.note}`}
      onClose={onClose}>
      <View style={{ marginTop: 20, marginBottom: 18, gap: 10 }}>
        <Txt style={{ fontWeight: '600' }}>{k.move}</Txt>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {planDays(week.planned, week.outings, today).map((d) => (
            <DayCell
              key={d.date}
              day={d}
              state={d.date === planned.date ? 'aqui' : free.includes(d.date) ? 'libre' : 'no'}
              today={today}
              onPress={() => onChange({ date: d.date === base ? null : d.date, skipped: false })}
            />
          ))}
        </View>
        {free.length ? null : (
          <Txt variant="small" muted>
            {k.noDays}
          </Txt>
        )}
      </View>
      {canGoBack ? (
        <MenuRow
          icon="swapDay"
          title={k.back(t.common.weekdays[planned.weekday])}
          onPress={() => onChange({ date: null })}
        />
      ) : null}
      <MenuRow icon="edit" title={k.amount} onPress={() => setEditing(true)} />
      <MenuRow
        icon="skip"
        title={planned.status === 'saltada' ? k.unskip : k.skip}
        onPress={() => onChange({ skipped: planned.status !== 'saltada' })}
      />
      <TextButton title={t.common.cancel} onPress={onClose} />
    </Window>
  );
}

/** Un día de la semana: dónde está, los libres para pasarla y los que ya tienen algo. */
function DayCell({
  day,
  state,
  today,
  onPress,
}: {
  day: PlanDay;
  state: 'aqui' | 'libre' | 'no';
  today: string;
  onPress: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.plan.change;
  const here = state === 'aqui';
  const free = state === 'libre';
  const done = day.status === 'hecha' || day.status === 'corta';
  const amount = day.amount && (done ? shortAmount(day.amount, t) : amountText(day.amount, t));
  const text = here && day.date === today ? t.plan.today : free ? k.freeDay : (amount ?? '—');
  const ink = here ? c.text : free ? c.text : c.tone('#7D7D7D');
  const weekday = weekdayOfDate(day.date);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={k.other(t.common.weekdays[weekday], text)}
      accessibilityState={{ disabled: !free, selected: here }}
      disabled={!free}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 62,
        borderRadius: 12,
        borderWidth: here ? 2 : 0,
        borderColor: c.text,
        backgroundColor: here ? 'transparent' : free ? c.tone('#2A2A2A') : c.tone('#171717'),
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt style={{ fontWeight: '600', color: ink }}>{t.common.weekdaysShort[weekday][0]}</Txt>
      <Txt numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: free ? c.textMuted : ink }}>
        {text}
      </Txt>
    </Pressable>
  );
}
