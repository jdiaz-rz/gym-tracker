// Guardar una serie de la hoja y celebrar lo que se logró con ella: un récord o un rango nuevo.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Platform } from 'react-native';

import { withRankUp } from '@/db/ranks';
import { type SetPlace, addSet } from '@/db/session';
import { settleDraft } from '@/db/set-draft';
import type { Exercise, Variant } from '@/domain/catalog';
import type { LoggedSet } from '@/domain/logging';
import { type HistSet, bestSet, isNewRecord } from '@/domain/records';
import { useT } from '@/i18n';
import { RankUpCard, type RankUp, RecordCard, type RecordNote, parseRankUp, parseRecord } from '@/ui/record-card';
import { type Lift, recordNoteOf } from '@/ui/record-note';
import type { SetValues } from '@/ui/set-entry';
import { vibrate } from '@/ui/vibrate';

/** Lo que se está haciendo y con qué se compara. */
type Lifting = Omit<Parameters<typeof recordNoteOf>[2], 'variant'> & {
  exercise: Exercise;
  variant: Variant;
  today: LoggedSet[];
  /** Las de antes de hoy en esa variante. */
  earlier: HistSet[];
};
/** Lo logrado, para decirlo en el otro ejercicio de la biserie. */
export type Won = { logro?: string; subio?: string };

/** `arrived`: lo que se logró en el ejercicio de donde se viene. */
export function useWins(arrived: Won) {
  const db = useSQLiteContext();
  const t = useT();
  const [ranked, setRanked] = useState<RankUp | null>(null);
  // El récord de la última serie guardada y la mejor que tenía antes.
  const [record, setRecord] = useState<{ variantId: string; now: Lift; before: Lift } | null>(null);
  const noteOf = (now: Lift, before: Lift, on: Lifting): RecordNote => recordNoteOf(now, before, on, t);

  const save = async (v: SetValues, key: string, slotId: string, place: SetPlace, on: Lifting) => {
    const { exercise, variant, today, earlier, rule, date } = on;
    // Se compara con lo mejor de antes de hoy y con las series de hoy ya anotadas en esta variante.
    const before = [...earlier, ...today.filter((s) => s.variantId === variant.id)];
    const best = isNewRecord(v, before, earlier.length > 0, rule, date) ? bestSet(before, rule, date) : null;
    let setId = '';
    const rank = await withRankUp(db, variant.id, exercise.primaryMuscle, async () => {
      setId = await addSet(db, { ...place, exerciseId: exercise.id, variantId: variant.id, ...v });
    });
    setRanked(rank ? { muscle: exercise.primaryMuscle, rank } : null);
    await settleDraft(db, date, { key, slotId, exerciseId: exercise.id }, today.length);
    setRecord(best ? { variantId: variant.id, now: v, before: best } : null);
    if ((best || rank) && Platform.OS !== 'web') vibrate([0, 80, 60, 80]);
    const note = best ? noteOf(v, best, on) : null;
    const won: Won = {
      // Al pasar al otro de la biserie se dice de cuál fue.
      logro: note ? JSON.stringify({ ...note, what: `${exercise.name}, ${note.what.toLowerCase()}` }) : undefined,
      subio: rank ? `${exercise.primaryMuscle}.${rank}` : undefined,
    };
    return { setId, won };
  };

  const cards = (on: Lifting) => {
    const mine = record?.variantId === on.variant.id ? record : null;
    const note = mine ? noteOf(mine.now, mine.before, on) : record ? null : parseRecord(arrived.logro);
    const rankUp = ranked ?? parseRankUp(arrived.subio);
    return (
      <>
        {note ? <RecordCard note={note} /> : null}
        {rankUp ? <RankUpCard {...rankUp} /> : null}
      </>
    );
  };
  return { save, cards };
}
