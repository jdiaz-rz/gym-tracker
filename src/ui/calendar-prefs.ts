// Preferencias del calendario: colores simples (solo entrenado y descanso) y el mes en cuadritos.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { getSetting, setSetting } from '@/db/settings';

export function useCalendarPrefs() {
  const db = useSQLiteContext();
  const [simple, setSimple] = useState(false);
  const [dots, setDots] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getSetting(db, 'calendar_simple'), getSetting(db, 'calendar_dots')]).then(([s, d]) => {
        if (!alive) return;
        setSimple(s === '1');
        setDots(d === '1');
      });
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return {
    simple,
    dots,
    chooseSimple: (v: boolean) => {
      setSimple(v);
      setSetting(db, 'calendar_simple', v ? '1' : '0');
    },
    chooseDots: (v: boolean) => {
      setDots(v);
      setSetting(db, 'calendar_dots', v ? '1' : '0');
    },
  };
}
