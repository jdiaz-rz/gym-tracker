// Tabla "Series de hoy" en la hoja de un ejercicio: las guardadas y las que faltan, con la carga propuesta.
import { useSQLiteContext } from 'expo-sqlite';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { deleteSet, updateSet } from '@/db/session';
import type { Variant } from '@/domain/catalog';
import { FIRST_REPS_HINT, type LoggedSet, loadText, proposedLoadKg } from '@/domain/logging';
import type { Suggestion } from '@/domain/progression';
import { space } from '@/theme';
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
  onSave: (v: SetValues) => Promise<void>;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.session.sheet;
  const unitOf = (variantId: string) => variants.find((v) => v.id === variantId)?.unit ?? variant.unit;
  const pending = Math.max(0, planned - today.length);
  return (
    <>
      <SectionLabel>{k.todaySets}</SectionLabel>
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
          const unit = unitOf(s.variantId);
          const other = s.variantId !== variant.id ? variants.find((v) => v.id === s.variantId) : undefined;
          return (
            <SetRow
              key={`${s.id}:${s.weightKg}:${s.reps}:${s.rir}`}
              number={i + 1}
              unit={unit}
              increment={(other ?? variant).increment}
              dumbbellPair={(other ?? variant).dumbbellPair}
              showRir={showRir}
              initial={{
                load: loadText(s.weightKg, unit, t),
                reps: String(s.reps),
                rir: s.rir === null ? '' : String(s.rir),
              }}
              saved
              repsHint=""
              tag={other ? other.name : undefined}
              onSave={async (v) => {
                await updateSet(db, s.id, v);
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
          const base = suggested ? suggested.weightKg : proposedLoadKg(previous, today, n);
          const kg = base !== null && capKg !== null ? Math.min(base, capKg) : base;
          const load = kg !== null ? loadText(kg, variant.unit, t) : variant.equipment === 'peso_corporal' ? '0' : '';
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
              key={`nueva:${variant.id}:${n}:${load}`}
              number={n + 1}
              unit={variant.unit}
              increment={variant.increment}
              dumbbellPair={variant.dumbbellPair}
              showRir={showRir}
              initial={{ load, reps: '', rir: '' }}
              saved={false}
              repsHint={String(hint)}
              onSave={onSave}
            />
          );
        })}
      </View>
    </>
  );
}
