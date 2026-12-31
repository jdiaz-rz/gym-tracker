// Los ejercicios estancados, recalculados al volver a la pantalla. `plateaus` es null mientras carga.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Body } from '@/db/discomfort';
import { type Plateaus, loadPlateaus } from '@/db/plateau';
import { localDate } from '@/domain/logging';
import type { WeekState } from '@/ui/use-week';
import { useFail } from '@/ui/use-fail';

/** `beforeToday`: sin contar lo de hoy, para la hoja donde se está anotando. */
export function usePlateaus(
  state: WeekState,
  body: Body | null,
  { today, beforeToday = false }: { today?: string; beforeToday?: boolean } = {},
): { plateaus: Plateaus | null; reload: () => void } {
  const db = useSQLiteContext();
  const [plateaus, setPlateaus] = useState<Plateaus | null>(null);
  const [version, setVersion] = useState(0);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      // `version` cambia con `reload` y fuerza esta recarga.
      if (!state || !body || version < 0) return;
      let alive = true;
      loadPlateaus(db, {
        routine: state.routine,
        deloading: state.week.deload != null,
        flags: body.flags,
        today: today ?? localDate(new Date()),
        beforeToday,
      })
        .then((p) => alive && setPlateaus(p))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, state, body, today, beforeToday, version, fail]),
  );
  return { plateaus, reload: () => setVersion((v) => v + 1) };
}
