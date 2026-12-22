// Tabla "Series de hoy" en la hoja de un ejercicio: las guardadas y las que faltan, con la carga propuesta.
import { useSQLiteContext } from 'expo-sqlite';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { deleteSet, updateSet } from '@/db/session';
import { deleteDraft, saveDraft } from '@/db/set-draft';
import type { Variant } from '@/domain/catalog';
import { FIRST_REPS_HINT, type LoggedSet, loadText, parseLoad, proposedLoadKg } from '@/domain/logging';
import { barOf, loadingText, platesFor } from '@/domain/plates';
import type { Suggestion } from '@/domain/progression';
import { type DraftText, type SetDraft, followLoad, inUnit, newKey } from '@/domain/set-draft';
import { space } from '@/theme';
import { BarLine, usePlates } from '@/ui/plates';
import { SectionLabel, Txt } from '@/ui/primitives';
import { ARROWS, COL, GAP, SetRow, type SetValues } from '@/ui/set-row';

export function SetsTable({
  variants,
  variant,
  today,
  previous,
  planned,
  showRir,
  suggested,
  capKg,
  action,
  date,
  slotId,
  drafts,
  onDrafts,
  onSave,
  onChanged,
}: {
  variants: Variant[];
  variant: Variant;
  today: LoggedSet[];
  previous: LoggedSet[];
  /** Series que tocan hoy. */
  planned: number;
  showRir: boolean;
  /** Sugerencia que se pone ya en las series, o null para proponer lo de la vez anterior. */
  suggested: Suggestion | null;
  /** Máximo que puso un profesional: nunca se propone más. */
  capKg: number | null;
  /** Botón a la derecha del título. */
  action: ReactNode;
  date: string;
  /** El ejercicio de la lista de hoy. */
  slotId: string;
  /** Lo escrito en este ejercicio sin guardar. */
  drafts: SetDraft[];
  onDrafts: (drafts: SetDraft[]) => void;
  /** `key`: la serie que se guarda (ver `SetDraft`). */
  onSave: (v: SetValues, key: string) => Promise<void>;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.session.sheet;
  const typedIn = (key: string, v: Variant) => {
    const draft = drafts.find((d) => d.key === key && d.variantId === v.id);
    return draft ? inUnit(draft, v.unit, t) : null;
  };
  /** Lo escrito se guarda aparte con cada tecla: si se sale sin tocar ✓, sigue ahí y Hoy avisa. */
  const type = async (key: string, v: Variant, text: DraftText | null) => {
    const place = { key, slotId, exerciseId: variant.exerciseId, variantId: v.id, unit: v.unit };
    const others = drafts.filter((d) => d.key !== key);
    onDrafts(text ? [...others, { ...place, ...text }] : others);
    await (text ? saveDraft(db, date, { ...place, ...text }) : deleteDraft(db, date, place));
  };
  const pending = Math.max(0, planned - today.length);
  const capped = (kg: number) => loadText(capKg !== null ? Math.min(kg, capKg) : kg, variant.unit, t);
  /** Carga con que aparece la serie n (desde 0) que falta. */
  const proposed = (n: number) => {
    const kg = suggested ? suggested.weightKg : proposedLoadKg(previous, today, n);
    return kg !== null ? capped(kg) : variant.equipment === 'peso_corporal' ? '0' : '';
  };
  const [setup, saveSetup] = usePlates();
  const loadIn = (n: number) => parseLoad(typedIn(newKey(n), variant)?.load ?? proposed(n));
  /** Los discos de la serie n, o null si no aplica o son los mismos de la que está justo arriba. */
  const platesIn = (n: number) => {
    const bar = setup ? barOf(setup, variant) : null;
    const load = loadIn(n);
    if (!setup || typeof bar !== 'number' || !load) return null;
    if (n > today.length && load === loadIn(n - 1)) return null;
    return loadingText(platesFor(load, bar, setup.plates[variant.unit]), bar, variant.unit, t);
  };
  const saveNew = async (v: SetValues, key: string) => {
    const saved = { key, variantId: variant.id, load: capped(v.weightKg) };
    for (const d of followLoad(drafts, saved, proposed)) await saveDraft(db, date, d);
    await onSave(v, key);
  };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm }}>
        <View style={{ flex: 1 }}>
          <SectionLabel>{k.todaySets}</SectionLabel>
        </View>
        {action}
      </View>
      <View style={{ flexDirection: 'row', gap: GAP, marginBottom: space.sm }}>
        <View style={{ width: COL.number }} />
        <Txt variant="small" muted style={{ width: COL.load, paddingRight: ARROWS, textAlign: 'center' }}>
          {k.load(variant.unit)}
        </Txt>
        <Txt variant="small" muted style={{ width: COL.reps, paddingRight: ARROWS, textAlign: 'center' }}>
          {k.reps}
        </Txt>
        {showRir ? (
          <Txt variant="small" muted style={{ width: COL.rir, textAlign: 'center' }}>
            {k.reserve}
          </Txt>
        ) : null}
      </View>

      <View style={{ gap: space.md }}>
        {today.map((s, i) => {
          const other = s.variantId !== variant.id ? variants.find((v) => v.id === s.variantId) : undefined;
          const own = other ?? variant;
          const unit = own.unit;
          return (
            <SetRow
              key={s.id}
              number={i + 1}
              unit={unit}
              increment={own.increment}
              dumbbellPair={own.dumbbellPair}
              showRir={showRir}
              initial={{
                load: loadText(s.weightKg, unit, t),
                reps: String(s.reps),
                rir: s.rir === null ? '' : String(s.rir),
              }}
              typed={typedIn(s.id, own)}
              onType={(text) => type(s.id, own, text)}
              saved
              repsHint=""
              tag={other ? other.name : undefined}
              onSave={async (v) => {
                await updateSet(db, s.id, v);
                await deleteDraft(db, date, { key: s.id, slotId, exerciseId: variant.exerciseId });
                onChanged();
              }}
              onDelete={async () => {
                await deleteSet(db, s.id);
                onChanged();
              }}
            />
          );
        })}
        {Array.from({ length: pending }, (_, i) => {
          const n = today.length + i;
          // Repeticiones de la vez anterior; si es la primera vez, las de la última serie de hoy o 10.
          // Si se sube de peso, las que estima la fuerza estimada.
          const hint =
            (suggested?.kind === 'subir' ? suggested.expectedReps : null) ??
            previous[n]?.reps ??
            previous.at(-1)?.reps ??
            today.at(-1)?.reps ??
            FIRST_REPS_HINT;
          return (
            <SetRow
              key={newKey(n)}
              number={n + 1}
              unit={variant.unit}
              increment={variant.increment}
              dumbbellPair={variant.dumbbellPair}
              showRir={showRir}
              initial={{ load: proposed(n), reps: '', rir: '' }}
              typed={typedIn(newKey(n), variant)}
              onType={(text) => type(newKey(n), variant, text)}
              saved={false}
              plates={platesIn(n)}
              repsHint={String(hint)}
              onSave={(v) => saveNew(v, newKey(n))}
            />
          );
        })}
      </View>
      {setup && pending > 0 ? <BarLine setup={setup} variant={variant} onChange={saveSetup} /> : null}
    </>
  );
}
