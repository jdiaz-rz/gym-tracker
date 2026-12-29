// Semana con una rutina en modo ciclo: lo entrenado esta semana con su fecha y lo que sigue, en orden y sin
// fecha (depende de cuándo se vaya).
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { useT } from '@/i18n';
import { type Week, dayAsPlanned } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { weekdayOfDate } from '@/domain/week';
import { space } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { DayLine, DayLines } from '@/ui/day-line';
import { daySummary } from '@/ui/day-plan';
import { SectionLabel, Txt } from '@/ui/primitives';

export function CycleWeek({ routine, week, children }: { routine: Routine; week: Week; children?: ReactNode }) {
  const t = useT();
  const y = t.routines.cycle;
  const muscleOf = useMuscleOf();
  const cycle = week.cycle;
  const steps = cycle?.steps ?? [];
  const dayOf = (id: string) => routine.days.find((d) => d.id === id);
  const open = (id: string) => router.push({ pathname: '/dia/[id]', params: { id } });
  return (
    <>
      <Txt muted style={{ marginTop: space.sm }}>
        {`${routine.name}, ${y.inOrder.toLowerCase()}`}
      </Txt>
      {children}

      <SectionLabel>{y.upcoming}</SectionLabel>
      <DayLines>
        {steps.map((step, i) => {
          const planned = step.kind === 'dia' ? dayOf(step.dayId) : undefined;
          const day = planned && dayAsPlanned(week, planned);
          return (
            <DayLine
              key={i}
              label={i === 0 ? y.today : undefined}
              name={planned?.name ?? y.rest}
              detail={day ? daySummary(day, t) : undefined}
              lit={day ? musclesOf(day, muscleOf) : undefined}
              rest={!planned}
              today={i === 0}
              line={i < steps.length - 1}
              onPress={planned ? () => open(planned.id) : undefined}
            />
          );
        })}
      </DayLines>

      <SectionLabel>{y.thisWeek}</SectionLabel>
      {cycle?.week.length ? (
        <DayLines>
          {cycle.week.map((w, i) => {
            const day = dayOf(w.dayId);
            if (!day) return null;
            return (
              <DayLine
                key={w.date}
                label={`${t.common.weekdays[weekdayOfDate(w.date)]} ${Number(w.date.slice(8))}`}
                name={day.name}
                status={week.partial.has(w.dayId) ? 'en_parte' : 'hecho'}
                lit={musclesOf(day, muscleOf)}
                line={i < cycle.week.length - 1}
                onPress={() => router.push({ pathname: '/historial/[fecha]', params: { fecha: w.date } })}
              />
            );
          })}
        </DayLines>
      ) : (
        <Txt muted>{y.nothingYet}</Txt>
      )}
    </>
  );
}
