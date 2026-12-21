// Semana con una rutina en modo ciclo: lo entrenado esta semana con su fecha y lo que sigue, en orden y sin
// fecha (depende de cuándo se vaya).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { Week } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { weekdayOfDate } from '@/domain/week';
import { space, touch, useTheme } from '@/theme';
import { daySummary } from '@/ui/day-plan';
import { Card, SectionLabel, Txt } from '@/ui/primitives';

const LABEL = 92;

export function CycleWeek({ routine, week, children }: { routine: Routine; week: Week; children?: ReactNode }) {
  const c = useTheme();
  const t = useT();
  const y = t.routines.cycle;
  const cycle = week.cycle;
  const dayOf = (id: string) => routine.days.find((d) => d.id === id);
  return (
    <>
      <Txt muted style={{ marginTop: space.md, marginBottom: children ? space.xs : 0 }}>
        {routine.name} · {y.inOrder}
      </Txt>
      {children}

      <SectionLabel>{y.thisWeek}</SectionLabel>
      {cycle?.week.length ? (
        <Card>
          {cycle.week.map((w, i) => {
            const day = dayOf(w.dayId);
            if (!day) return null;
            return (
              <Row
                key={w.date}
                first={i === 0}
                label={`${t.common.weekdaysShort[weekdayOfDate(w.date)]} ${Number(w.date.slice(8))}`}
                onPress={() => router.push({ pathname: '/dia/[id]', params: { id: day.id } })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name="checkmark-circle" size={14} color={c.text} />
                  <Txt style={{ fontWeight: '700' }}>{day.name}</Txt>
                </View>
              </Row>
            );
          })}
        </Card>
      ) : (
        <Txt muted>{y.nothingYet}</Txt>
      )}

      <SectionLabel>{y.upcoming}</SectionLabel>
      <Card>
        {(cycle?.steps ?? []).map((step, i) => {
          const day = step.kind === 'dia' ? dayOf(step.dayId) : undefined;
          return (
            <Row
              key={i}
              first={i === 0}
              label={i === 0 ? y.today : ''}
              onPress={day ? () => router.push({ pathname: '/dia/[id]', params: { id: day.id } }) : undefined}>
              {day ? (
                <>
                  <Txt style={{ fontWeight: '700' }}>{day.name}</Txt>
                  <Txt variant="small" muted>
                    {daySummary(i === 0 && week.todayDay?.id === day.id ? week.todayDay : day, t)}
                  </Txt>
                </>
              ) : (
                <Txt style={{ fontWeight: '700', color: c.textFaint }}>{y.rest}</Txt>
              )}
            </Row>
          );
        })}
      </Card>
    </>
  );
}

function Row({
  first,
  label,
  onPress,
  children,
}: {
  first: boolean;
  label: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: touch + 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ width: LABEL, paddingLeft: space.lg }}>
        <Txt variant="small" style={{ fontWeight: '700', color: c.textMuted }}>
          {label}
        </Txt>
      </View>
      <View style={{ flex: 1, paddingVertical: space.md, gap: 2 }}>{children}</View>
      {onPress ? (
        <View style={{ paddingRight: space.lg }}>
          <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
        </View>
      ) : null}
    </Pressable>
  );
}
