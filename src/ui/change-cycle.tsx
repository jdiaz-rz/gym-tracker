// En una rutina que va en orden: elegir qué día del ciclo se hace hoy, saltar el que toca o hacer uno guardado.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { chooseCycleDay, cycleDays, skipCycleDay } from '@/db/cycle';
import { type Week, dayAsPlanned } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { ChangePage, finishChange, nameOfDay } from '@/ui/change-page';
import { daySummary } from '@/ui/day-plan';
import { Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';

export function CycleStep({ routine, week }: { routine: Routine; week: Week }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const y = t.routines.cycle;
  const muscleOf = useMuscleOf();
  const days = cycleDays(routine);
  const current = week.todayDay?.id;
  const [picked, setPicked] = useState(current ?? days[0]?.id);
  const at = days.findIndex((d) => d.id === picked);
  const after = days[(at + 1) % days.length];
  const rest = days[at]?.restAfter ?? 0;
  const due = week.cycle?.now.kind === 'dia' && week.cycle.now.dayId === current ? current : undefined;
  const name = nameOfDay(routine, picked);
  return (
    <ChangePage title={y.changeTitle} text={y.changeNote}>
      <Card style={{ marginTop: space.xs, padding: 6 }}>
        {/* Con número: en un ciclo puede haber dos días con el mismo nombre. */}
        {days.map((d, i) => {
          const found = routine.days.find((x) => x.id === d.id)!;
          const day = dayAsPlanned(week, found);
          const on = d.id === picked;
          return (
            <Pressable
              key={d.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => setPicked(d.id)}
              style={({ pressed }) => ({
                minHeight: 72,
                paddingVertical: space.sm,
                paddingHorizontal: space.md,
                borderRadius: radius.md + 2,
                backgroundColor: on ? c.accent : 'transparent',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                opacity: pressed ? 0.7 : 1,
              })}>
              <Txt variant="subheading" style={{ width: 20, fontWeight: '400', color: on ? c.onAccent : c.textFaint }}>
                {i + 1}
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24, color: on ? c.onAccent : c.text }}>
                  {day.name}
                </Txt>
                <Txt variant="small" style={{ color: on ? c.onAccentMuted : c.textMuted }}>
                  {d.id === due ? y.isDue : daySummary(day, t)}
                </Txt>
              </View>
              <BodyPair width={22} gap={space.xs} tone={on ? 'onRed' : 'normal'} lit={musclesOf(day, muscleOf)} />
            </Pressable>
          );
        })}
      </Card>
      {after ? (
        <Txt muted>
          {y.nextIs(rest)}{' '}
          <Txt style={{ fontWeight: '600' }}>
            {y.nextDay(nameOfDay(routine, after.id), ((at + 1) % days.length) + 1)}
          </Txt>
        </Txt>
      ) : null}
      <Wide style={{ gap: space.sm }}>
        <Button
          title={picked === current ? y.keepGoing(name) : y.doToday(name)}
          onPress={async () => {
            if (picked !== current) await chooseCycleDay(db, week.today, picked);
            finishChange();
          }}
        />
        <Button
          kind="secondary"
          icon="savedDay"
          title={t.week.change.saved}
          onPress={() => router.replace({ pathname: '/usar-dia-guardado', params: { fecha: week.today } })}
        />
        {due ? (
          <Button
            kind="secondary"
            icon="skip"
            title={y.skipDay(nameOfDay(routine, due))}
            onPress={async () => {
              await skipCycleDay(db, week.today, due);
              finishChange();
            }}
          />
        ) : null}
      </Wide>
    </ChangePage>
  );
}
