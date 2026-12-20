// Rutina activa + semana en curso, recargadas cada vez que la pantalla gana el foco.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getActiveRoutine } from '@/db/routine';
import { type Week, loadWeek } from '@/db/week';
import { localDate } from '@/domain/logging';
import type { Routine } from '@/domain/routine';

export type WeekState = { routine: Routine; week: Week } | null | undefined;

/** `undefined` mientras carga, `null` si no hay rutina activa. `reload` vuelve a leer tras un cambio. */
export function useWeek(): { state: WeekState; reload: () => void } {
  const db = useSQLiteContext();
  const [state, setState] = useState<WeekState>(undefined);
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      // `version` cambia con `reload` y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      (async () => {
        const routine = await getActiveRoutine(db);
        if (!routine) return alive && setState(null);
        const week = await loadWeek(db, routine, localDate(new Date()));
        if (alive) setState({ routine, week });
      })();
      return () => {
        alive = false;
      };
    }, [db, version]),
  );

  return { state, reload: () => setVersion((v) => v + 1) };
}
