// Lo que la hoja de un ejercicio lee de la base: sus series de hoy, la vez anterior y cómo va el día.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type DayProgress, type LogState, getDayProgress, loadLogState } from '@/db/session';
import { getSetting } from '@/db/settings';
import type { RoutineDay } from '@/domain/routine';
import { findScheduled } from '@/domain/today';

export function useSheetState(todayDay: RoutineDay | null, id: string, date: string) {
  const db = useSQLiteContext();
  const [pick, setPick] = useState<{ exerciseId?: string; variantId?: string }>({});
  const [state, setState] = useState<LogState | null>(null);
  const [progress, setProgress] = useState<DayProgress>({});
  const [version, setVersion] = useState(0);
  // Ajuste: poner ya el peso sugerido (por defecto) o solo mostrarlo con un botón "Usar".
  const [prefill, setPrefill] = useState(true);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'suggest_prefill').then((v) => setPrefill(v !== '0'));
    }, [db]),
  );
  useFocusEffect(
    useCallback(() => {
      const scheduled = findScheduled(todayDay, id)?.ex;
      // `version` cambia al guardar o borrar una serie y fuerza esta recarga.
      if (!todayDay || !scheduled || version < 0) return;
      let alive = true;
      Promise.all([loadLogState(db, scheduled, date, pick), getDayProgress(db, todayDay, date)]).then(([s, p]) => {
        if (!alive) return;
        setState(s);
        setProgress(p);
      });
      return () => {
        alive = false;
      };
    }, [db, todayDay, id, date, pick, version]),
  );
  return { state, setState, progress, setPick, version, reload: () => setVersion((v) => v + 1), prefill };
}
