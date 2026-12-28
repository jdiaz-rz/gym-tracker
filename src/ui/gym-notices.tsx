// Los avisos que cambian el entreno de hoy: el día sin hacer, cómo sigue una molestia y la descarga. Salen en Hoy y
// también en la pantalla de avisos.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import type { ReactNode } from 'react';

import type { Body } from '@/db/discomfort';
import { dayAsPlanned, saveWeek } from '@/db/week';
import type { Week } from '@/db/week';
import { capitalize } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import { missedDays, relativeDay, setMark } from '@/domain/week';
import { useT } from '@/i18n';
import { CycleNotice } from '@/ui/cycle-today';
import { DeloadBanner } from '@/ui/deload-ui';
import { DiscomfortToday } from '@/ui/discomfort-today';
import { MissedDay } from '@/ui/missed-day';

export const changeDay = (paso: string, dia?: string) =>
  router.push({ pathname: '/cambiar-dia', params: dia ? { paso, dia } : { paso } });

export function GymNotices({
  routine,
  week,
  body,
  notes,
  onChanged,
  onBody,
  children,
}: {
  routine: Routine;
  week: Week;
  body: Body | null;
  /** Con las notas del profesional, que son para tener a la vista al entrenar. */
  notes?: boolean;
  onChanged: () => void;
  onBody: () => void;
  /** Lo que va después del día sin hacer. */
  children?: ReactNode;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const missed = missedDays(week.plan, week.done, week.today);
  // Se muestra completo solo el más reciente; los anteriores se pueden saltar juntos.
  const latest = missed.at(-1);
  const older = missed.slice(0, -1);
  const skip = async (days: typeof missed) => {
    await saveWeek(
      db,
      week.weekStart,
      days.reduce((plan, p) => setMark(plan, p.dayId, 'saltado'), week.plan),
    );
    onChanged();
  };
  const nameOf = (dayId: string) => {
    const day = routine.days.find((d) => d.id === dayId);
    return day ? dayAsPlanned(week, day).name : '';
  };
  return (
    <>
      {week.cycle ? <CycleNotice week={week} routine={routine} onChanged={onChanged} /> : null}
      {latest ? (
        <MissedDay
          title={`${capitalize(relativeDay(latest.date!, week.today, t))}: ${nameOf(latest.dayId)}`}
          onShift={week.hasSetsToday ? undefined : () => changeDay('correr', latest.dayId)}
          onAdd={week.todayDay ? () => changeDay('sumar', latest.dayId) : undefined}
          onSkip={() => skip([latest])}
          older={older.map((o) => relativeDay(o.date!, week.today, t))}
          onSkipOlder={() => skip(older)}
        />
      ) : null}
      {children}
      <DiscomfortToday body={body} notes={notes} onChanged={onBody} />
      <DeloadBanner week={week} onChanged={onChanged} />
    </>
  );
}
