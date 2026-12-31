// Lo que muestra Registrar de un deporte, recargado al volver a la pantalla.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type OutingWeek, loadOutingWeek } from '@/db/outing-week';
import type { OutingSportId } from '@/domain/sports';

import { syncReminders } from './plan-reminders';
import { useFail } from '@/ui/use-fail';

export type { OutingWeek } from '@/db/outing-week';

export function useOutingWeek(sport: OutingSportId, today: string) {
  const db = useSQLiteContext();
  const [data, setData] = useState<OutingWeek | null>(null);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadOutingWeek(db, sport, today)
        .then((next) => alive && setData(next))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, sport, today, fail]),
  );
  // Al cambiar de deporte no se muestran ni un momento las salidas del otro.
  return {
    shown: data?.sport === sport ? data : null,
    reload: () => {
      syncReminders(db);
      return loadOutingWeek(db, sport, today).then(setData);
    },
  };
}
