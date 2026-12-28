// Lo que la hoja de un ejercicio lee de la base: sus series de hoy, la vez anterior y cómo va el día.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type DayProgress, type LogState, getDayProgress, loadLogState } from '@/db/session';
import { type SheetNotes, keepNote, loadSheetNotes, saveExerciseNote } from '@/db/notes';
import { getSetting } from '@/db/settings';
import type { RoutineDay } from '@/domain/routine';
import { findScheduled } from '@/domain/today';

export function useSheetState(todayDay: RoutineDay | null, id: string, date: string) {
  const db = useSQLiteContext();
  const [pick, setPick] = useState<{ exerciseId?: string; variantId?: string }>({});
  const [state, setState] = useState<LogState | null>(null);
  const [progress, setProgress] = useState<DayProgress>({});
  const [notes, setNotes] = useState<SheetNotes>({ today: '', past: [] });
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
      const load = async () => {
        const [s, p] = await Promise.all([loadLogState(db, scheduled, date, pick), getDayProgress(db, todayDay, date)]);
        const n = s && (await loadSheetNotes(db, s.variant.id, date));
        if (!alive) return;
        setState(s);
        setProgress(p);
        if (n) setNotes(n);
      };
      load();
      return () => {
        alive = false;
      };
    }, [db, todayDay, id, date, pick, version]),
  );
  const variantId = state?.variant.id;
  const writeNote = (text: string) => {
    if (!variantId) return;
    setNotes((n) => ({ ...n, today: text }));
    saveExerciseNote(db, variantId, date, text);
  };
  const keep = async (of: string, on: boolean) => {
    if (!variantId) return;
    setNotes((n) => ({ ...n, past: n.past.map((x) => (x.date === of ? { ...x, kept: on } : x)) }));
    await keepNote(db, variantId, of, date, on);
  };
  return {
    notes: { ...notes, write: writeNote, keep },
    state,
    setState,
    progress,
    setPick,
    version,
    reload: () => setVersion((v) => v + 1),
    prefill,
  };
}
