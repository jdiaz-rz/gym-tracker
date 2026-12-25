// Qué hacer con una salida del plan solo esta semana: otro día, otra cantidad o saltarla.
import { useState } from 'react';
import { View } from 'react-native';

import { type PlanChange, type WeekOuting, freeDates, whatText } from '@/domain/outing-plan';
import type { OutingSport } from '@/domain/sports';
import { addDays, relativeDay, weekStartOf, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { MenuRow, TextButton } from '@/ui/pieces';
import { PlanWindow } from '@/ui/plan-window';
import { Chip, Txt } from '@/ui/primitives';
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
  const title = `${t.common.weekdays[weekdayOfDate(planned.date)]}: ${whatText(planned.values, t)}`;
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
  const free = freeDates(week.planned, week.outings, today).filter((d) => d !== base);
  // Volver a su día solo si nadie más lo ocupó.
  const canGoBack = planned.moved && !week.planned.some((w) => w.date === base);
  const dayName = (date: string) => {
    const name = relativeDay(date, today, t);
    return name[0].toUpperCase() + name.slice(1);
  };
  return (
    <Window title={title} onClose={onClose}>
      <Txt variant="small" muted style={{ marginTop: space.xs }}>
        {k.note}
      </Txt>
      <View style={{ marginVertical: space.lg, gap: space.md }}>
        <Txt variant="subheading">{k.move}</Txt>
        {free.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {free.map((d) => (
              <Chip key={d} label={dayName(d)} onPress={() => onChange({ date: d, skipped: false })} />
            ))}
          </View>
        ) : (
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
