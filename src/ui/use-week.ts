// Rutina activa + semana en curso, recargadas cada vez que la pantalla gana el foco.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { applyPendingRoutine } from '@/db/routines';
import { type Week, loadWeekState } from '@/db/week';
import { localDate } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import { useFail } from '@/ui/use-fail';

export type WeekState = { routine: Routine; week: Week } | null | undefined;

/**
 * `undefined` mientras carga, `null` si no hay rutina activa. `reload` vuelve a leer tras un cambio.
 * Con `today` (de `useToday`) también recarga al cambiar el día. La hoja de series no lo pasa: si se entrena pasada la
 * medianoche, el ejercicio abierto no debe desaparecer.
 */
export function useWeek(today?: string): { state: WeekState; reload: () => void } {
  const db = useSQLiteContext();
  const [state, setState] = useState<WeekState>(undefined);
  const [version, setVersion] = useState(0);

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      // `version` cambia con `reload` y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      (async () => {
        const date = today ?? localDate(new Date());
        // Un cambio de rutina programado para el lunes se aplica al llegar ese día.
        await applyPendingRoutine(db, date);
        const next = await loadWeekState(db, date);
        if (alive) setState(next);
      })().catch(fail);
      return () => {
        alive = false;
      };
    }, [db, version, today, fail]),
  );

  return { state, reload: () => setVersion((v) => v + 1) };
}
