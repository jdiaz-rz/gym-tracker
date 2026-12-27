// Lo de las series descendentes en la hoja: la bajada abierta, el botón para empezar y las ya hechas.
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { addDrop, deleteDrop, updateDrop } from '@/db/drops';
import { type Variant, isAssisted } from '@/domain/catalog';
import { type Drop, MAX_DROPS, dropLoad } from '@/domain/drops';
import { type LoggedSet, loadText, parseLoad } from '@/domain/logging';
import type { RepRange } from '@/domain/routine';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { DropEntry, DropLines } from '@/ui/drop-entry';
import { SmallButton } from '@/ui/primitives';
import type { SetValues } from '@/ui/set-entry';

type Lift = Pick<LoggedSet, 'variantId' | 'weightKg' | 'drops'>;

export function useDrops({
  today,
  variant,
  variantOf,
  barWeight,
  range,
  platesText,
  onOpen,
  onStart,
  onEnd,
  onChanged,
}: {
  today: LoggedSet[];
  variant: Variant;
  variantOf: (id: string) => Variant;
  barWeight: number | null;
  range: RepRange;
  platesText: (load: number | null) => string | null;
  /** Se abrió una bajada, nueva o para corregir. */
  onOpen: () => void;
  /** Empezó a bajar el peso, y terminó de hacerlo. */
  onStart: () => void;
  onEnd: () => void;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  /** La serie a la que se le baja el peso, y la bajada si es para corregirla. */
  const [dropping, setDropping] = useState<{ setId: string; drop?: Drop } | null>(null);

  /** Con cuánto seguiría esa serie; null si no se le puede bajar más. */
  const next = (s: Lift | undefined): number | null => {
    if (!s || variant.timed || isAssisted(variant) || s.variantId !== variant.id) return null;
    const { drops = [] } = s;
    const load = parseLoad(loadText(drops.at(-1)?.weightKg ?? s.weightKg, variant.unit, t));
    return load === null || drops.length >= MAX_DROPS ? null : dropLoad(load, variant.increment, barWeight);
  };
  const start = (setId: string) => {
    setDropping({ setId });
    onOpen();
    onStart();
  };
  const stop = () => {
    setDropping(null);
    if (!dropping?.drop) onEnd();
  };
  const save = async (set: LoggedSet, v: SetValues) => {
    if (dropping?.drop) {
      await updateDrop(db, dropping.drop.id, v);
      setDropping(null);
      return onChanged();
    }
    await addDrop(db, set.id, v);
    // Queda lista la siguiente bajada; si ya no se puede bajar más, terminó.
    const after = { ...set, drops: [...(set.drops ?? []), { id: '', weightKg: v.weightKg, reps: v.reps }] };
    if (next(after) === null) stop();
    else onChanged();
  };
  const remove = async (id: string) => {
    await deleteDrop(db, id);
    setDropping(null);
    onChanged();
  };

  const set = dropping ? today.find((s) => s.id === dropping.setId) : undefined;
  const last = today.at(-1);
  const drop = dropping?.drop;
  const entry: ReactNode = set ? (
    <DropEntry
      key={`${set.id}:${drop?.id ?? set.drops?.length ?? 0}`}
      set={set}
      number={today.indexOf(set) + 1}
      variant={variantOf(set.variantId)}
      drop={drop}
      load={
        drop
          ? loadText(drop.weightKg, variantOf(set.variantId).unit, t)
          : String(next(set) ?? '').replace('.', t.common.decimal)
      }
      range={range}
      platesOf={(load) => platesText(parseLoad(load))}
      after={(load) => dropLoad(load, variant.increment, barWeight)}
      onSave={(v) => save(set, v)}
      onClose={stop}
      onRemove={drop && (() => remove(drop.id))}
    />
  ) : null;

  return {
    /** La bajada abierta, o null. */
    entry,
    next,
    start,
    /** Abre la bajada de la serie que se acaba de guardar. */
    follow: (setId: string) => setDropping({ setId }),
    close: () => setDropping(null),
    /** Para bajarle el peso a la última serie hecha; null si no se puede. */
    button:
      last && next(last) !== null ? (
        <View style={{ marginTop: space.sm }}>
          <SmallButton icon="down" title={t.drops.start(today.length)} onPress={() => start(last.id)} />
        </View>
      ) : null,
    linesOf: (s: LoggedSet | undefined) =>
      s?.drops ? (
        <DropLines
          drops={s.drops}
          variant={variantOf(s.variantId)}
          onPick={(picked) => {
            setDropping({ setId: s.id, drop: picked });
            onOpen();
          }}
        />
      ) : null,
  };
}
