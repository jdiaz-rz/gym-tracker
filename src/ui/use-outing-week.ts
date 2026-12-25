// Lo que muestra Registrar de un deporte: las salidas de la semana, las últimas, la meta y el plan con sus cambios.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getApart, getOutingPlan, getPlanChanges } from '@/db/outing-plan';
import { getWeekGoal, lastOutings, listOutings } from '@/db/outings';
import { type WeekOuting, looseOuting, weekOutings } from '@/domain/outing-plan';
import type { Outing } from '@/domain/outings';
import type { OutingSportId } from '@/domain/sports';
import { addDays, weekStartOf } from '@/domain/week';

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
};

export function useOutingWeek(sport: OutingSportId, today: string) {
  const db = useSQLiteContext();
  const [data, setData] = useState<OutingWeek | null>(null);
  const read = useCallback(async (): Promise<OutingWeek> => {
    const monday = weekStartOf(today);
    const [outings, last, goal, plan, changes, apart] = await Promise.all([
      listOutings(db, sport, monday, addDays(monday, 6)),
      lastOutings(db, sport, LAST),
      getWeekGoal(db, sport),
      getOutingPlan(db, sport),
      getPlanChanges(db, sport, today),
      getApart(db, sport, today),
    ]);
    const planned = weekOutings(plan, changes, outings, today);
    return {
      sport,
      outings,
      last,
      goal,
      hasPlan: plan.length > 0,
      planned,
      loose: looseOuting(plan, planned, outings, apart),
    };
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
  return { shown: data?.sport === sport ? data : null, reload: () => read().then(setData) };
}
