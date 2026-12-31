// Lo que la hoja de un ejercicio lee de la base: sus series de hoy, la vez anterior y cómo va el día.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type DayProgress, type LogState, getDayProgress, loadLogState } from '@/db/session';
import { type SheetNotes, hideNote, loadSheetNotes, saveExerciseNote } from '@/db/notes';
import { getSetting } from '@/db/settings';
import type { RoutineDay } from '@/domain/routine';
import { findScheduled } from '@/domain/today';
import { useFail } from '@/ui/use-fail';

export function useSheetState(todayDay: RoutineDay | null, id: string, date: string) {
  const db = useSQLiteContext();
  const [pick, setPick] = useState<{ exerciseId?: string; variantId?: string }>({});
  const [state, setState] = useState<LogState | null>(null);
  const [progress, setProgress] = useState<DayProgress>({});
  const [notes, setNotes] = useState<SheetNotes>({ today: '', past: null });
  const [version, setVersion] = useState(0);
  // Ajuste: poner ya el peso sugerido (por defecto) o solo mostrarlo con un botón "Usar".
  const [prefill, setPrefill] = useState(true);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'suggest_prefill').then((v) => setPrefill(v !== '0'));
    }, [db]),
  );
  const fail = useFail();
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
      load().catch(fail);
      return () => {
        alive = false;
      };
    }, [db, todayDay, id, date, pick, version, fail]),
  );
  const variantId = state?.variant.id;
  const writeNote = (text: string) => {
    if (!variantId) return;
    setNotes((n) => ({ ...n, today: text }));
    saveExerciseNote(db, variantId, date, text);
  };
  const hide = async (hidden: boolean) => {
    const { past } = notes;
    if (!variantId || !past) return;
    setNotes((n) => ({ ...n, past: { ...past, hidden } }));
    await hideNote(db, variantId, past.date, hidden);
  };
  return {
    notes: { ...notes, write: writeNote, hide },
    state,
    setState,
    progress,
    setPick,
    version,
    reload: () => setVersion((v) => v + 1),
    prefill,
  };
}
