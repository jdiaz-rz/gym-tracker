// Filas de calentamiento (C) encima de las series de hoy: las guardadas y las que se proponen. No cuentan para nada.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type SetPlace, toWorkingSet } from '@/db/session';
import { deleteDraft, settleDraft } from '@/db/set-draft';
import { addWarmup, deleteWarmup, updateWarmup } from '@/db/warmup';
import type { Variant } from '@/domain/catalog';
import { FIRST_REPS_HINT, loadText } from '@/domain/logging';
import { type DraftText, type SetDraft, freeKey, newKey, placeOf, warmKey } from '@/domain/set-draft';
import type { WarmupSet } from '@/domain/warmup';
import { space } from '@/theme';
import { SetRow } from '@/ui/set-row';
import { SmallButton } from '@/ui/today-editor';

export function WarmupRows({
  variants,
  variant,
  warmups,
  last,
  sets,
  showRir,
  place,
  slotId,
  drafts,
  typedIn,
  onType,
  proposed,
  platesText,
  onChanged,
}: {
  variants: Variant[];
  variant: Variant;
  /** Las de hoy. */
  warmups: WarmupSet[];
  /** Las de la última vez: hoy se proponen otras tantas. */
  last: WarmupSet[];
  /** Series de hoy ya guardadas que sí cuentan. */
  sets: number;
  /** Las series tienen la columna de reserva: aquí queda vacía. */
  showRir: boolean;
  place: SetPlace;
  slotId: string;
  drafts: SetDraft[];
  typedIn: (key: string, v: Variant) => DraftText | null;
  onType: (key: string, v: Variant, text: DraftText | null) => void;
  /** Carga con que aparece la fila n (desde 0). */
  proposed: (n: number) => string;
  platesText: (load: string) => string | null;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.session.warmup;
  const { date } = place;
  const exerciseId = variant.exerciseId;
  // Filas pedidas con los botones; mientras no se toquen, las de la última vez.
  const [asked, setAsked] = useState<number | null>(null);
  const typed = drafts.flatMap((d) => {
    const p = placeOf(d.key);
    return p && warmKey(p.position) === d.key && d.variantId === variant.id ? [p.position + 1] : [];
  });
  const shown = Math.max(warmups.length, asked ?? last.length, ...typed);
  const pending = shown - warmups.length;
  const removeLast = () => {
    onType(warmKey(shown - 1), variant, null);
    setAsked(shown - 1);
  };
  return (
    <>
      {Array.from({ length: shown }, (_, n) => {
        const w = warmups[n];
        const own = (w && variants.find((v) => v.id === w.variantId)) ?? variant;
        const key = w?.id ?? warmKey(n);
        const load = w ? loadText(w.weightKg, own.unit, t) : proposed(n);
        const text = typedIn(key, own);
        return (
          <SetRow
            key={key}
            warmup
            number={n + 1}
            unit={own.unit}
            increment={own.increment}
            dumbbellPair={own.dumbbellPair}
            showRir={showRir}
            initial={{ load, reps: w ? String(w.reps) : '', rir: '' }}
            typed={text}
            onType={(change) => onType(key, own, change)}
            saved={w !== undefined}
            repsHint={w ? '' : String(last[n]?.reps ?? FIRST_REPS_HINT)}
            tag={own.id !== variant.id ? own.name : undefined}
            plates={w ? null : platesText(text?.load ?? load)}
            onSave={async (v) => {
              if (w) {
                await updateWarmup(db, w.id, v);
                await deleteDraft(db, date, { key, slotId, exerciseId });
              } else {
                await addWarmup(db, { date, exerciseId, variantId: variant.id, ...v });
                await settleDraft(db, date, { key, slotId, exerciseId }, warmups.length);
              }
              onChanged();
            }}
            onDelete={async () => {
              await deleteWarmup(db, w.id);
              setAsked(shown - 1);
              onChanged();
            }}
            onSwap={async () => {
              await toWorkingSet(db, w, place);
              await settleDraft(db, date, { key: freeKey(drafts, sets, newKey), slotId, exerciseId }, sets);
              setAsked(shown - 1);
              onChanged();
            }}
          />
        );
      })}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton title={k.add} onPress={() => setAsked(shown + 1)} />
        {pending > 0 ? <SmallButton title={k.remove} label={k.removeLabel} onPress={removeLast} /> : null}
      </View>
    </>
  );
}
