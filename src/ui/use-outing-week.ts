// Lo que muestra Registrar de un deporte: las salidas de la semana, las últimas, la meta y el plan con sus cambios.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getAdviceState, getApart, getOutingPlan, getPlanChanges } from '@/db/outing-plan';
import { getWeekGoal, lastOutings, listOutings } from '@/db/outings';
import { LOOK_BACK, type PlanAdvice, planAdvice } from '@/domain/outing-advice';
import { type WeekOuting, looseOuting, weekOutings } from '@/domain/outing-plan';
import type { Outing } from '@/domain/outings';
import { type OutingSportId, outingSport } from '@/domain/sports';
import { addDays, weekStartOf } from '@/domain/week';

import { syncReminders } from './plan-reminders';

const LAST = 5;

export type OutingWeek = {
  sport: OutingSportId;
  outings: Outing[];
  last: Outing[];
  goal: number | null;
  /** Tiene plan, aunque esta semana ya no quede nada de él. */
  hasPlan: boolean;
  planned: WeekOuting[];
  /** Una salida en un día sin plan: falta decir cuál era. */
  loose: Outing | null;
  /** Subir, bajar o hacer suave el plan. */
  advice: PlanAdvice | null;
};

export function useOutingWeek(sport: OutingSportId, today: string) {
  const db = useSQLiteContext();
  const [data, setData] = useState<OutingWeek | null>(null);
  const read = useCallback(async (): Promise<OutingWeek> => {
    const monday = weekStartOf(today);
    const [recent, last, goal, plan, changes, before, state, apart] = await Promise.all([
      listOutings(db, sport, addDays(today, -LOOK_BACK), addDays(monday, 6)),
      lastOutings(db, sport, LAST),
      getWeekGoal(db, sport),
      getOutingPlan(db, sport),
      getPlanChanges(db, sport, today),
      getPlanChanges(db, sport, addDays(monday, -7)),
      getAdviceState(db, sport),
      getApart(db, sport, today),
    ]);
    const outings = recent.filter((o) => o.date >= monday);
    const planned = weekOutings(plan, changes, outings, today);
    const advice = planAdvice({
      plan,
      week: planned,
      // Vista desde el domingo.
      lastWeek: weekOutings(plan, before, recent, addDays(monday, -1)),
      outings: recent,
      lastDate: last[0]?.date ?? null,
      state,
      sport: outingSport(sport)!,
      today,
    });
    const loose = looseOuting(plan, planned, outings, apart);
    return { sport, outings, last, goal, hasPlan: plan.length > 0, planned, loose, advice };
  }, [db, sport, today]);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      read().then((next) => alive && setData(next));
      return () => {
        alive = false;
      };
    }, [read]),
  );
  // Al cambiar de deporte no se muestran ni un momento las salidas del otro.
  return {
    shown: data?.sport === sport ? data : null,
    reload: () => {
      syncReminders(db);
      return read().then(setData);
    },
  };
}
