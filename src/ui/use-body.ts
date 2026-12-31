// Molestias e indicaciones activas hoy, recargadas al volver a la pantalla. `null` mientras carga.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type Body, loadBody } from '@/db/discomfort';
import { localDate } from '@/domain/logging';
import { useFail } from '@/ui/use-fail';

/** Con `today` (de `useToday`) también recarga al cambiar el día. */
export function useBody(today?: string): { body: Body | null; reload: () => void } {
  const db = useSQLiteContext();
  const [body, setBody] = useState<Body | null>(null);
  const [version, setVersion] = useState(0);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      // `version` cambia al pedir una recarga y vuelve a correr este efecto.
      if (version < 0) return;
      let alive = true;
      loadBody(db, today ?? localDate(new Date()))
        .then((b) => alive && setBody(b))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, version, today, fail]),
  );
  return { body, reload: () => setVersion((v) => v + 1) };
}
