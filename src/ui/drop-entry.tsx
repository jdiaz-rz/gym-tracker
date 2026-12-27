// Bajar el peso al terminar una serie y seguir sin descansar: la bajada en grande, y las que ya se hicieron.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Variant } from '@/domain/catalog';
import { type Drop, dropsText } from '@/domain/drops';
import { type LoggedSet, loadText, setText } from '@/domain/logging';
import type { RepRange } from '@/domain/routine';
import type { DraftText } from '@/domain/set-draft';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { SmallButton, Txt } from '@/ui/primitives';
import { SetEntry, type SetValues } from '@/ui/set-entry';

export function DropEntry({
  set,
  number,
  variant,
  drop,
  load,
  range,
  platesOf,
  onSave,
  onClose,
  onRemove,
}: {
  set: LoggedSet;
  /** Qué serie de hoy es, desde 1. */
  number: number;
  variant: Variant;
  /** La que se corrige; sin ella es una nueva. */
  drop?: Drop;
  /** Peso con que aparece, ya escrito. */
  load: string;
  range: RepRange;
  /** Qué discos poner para lo escrito. */
  platesOf: (load: string) => string | null;
  onSave: (v: SetValues) => void;
  onClose: () => void;
  onRemove?: () => void;
}) {
  const t = useT();
  const k = t.drops;
  const [typed, setTyped] = useState<DraftText | null>(null);
  const drops = set.drops ?? [];
  const position = drop ? drops.findIndex((d) => d.id === drop.id) + 1 : drops.length + 1;
  const repsHint = drop?.reps ?? drops.at(-1)?.reps ?? set.reps;
  const initial = { load, reps: String(repsHint), rir: '' };
  const plates = platesOf((typed ?? initial).load);
  return (
    <SetEntry
      item={{
        key: drop?.id ?? `baja:${set.id}`,
        warmup: false,
        number,
        saved: drop !== undefined,
        variant,
        initial,
        repsHint,
        typed,
      }}
      title={drop ? k.fix(position) : k.of(position, number)}
      saveTitle={drop ? undefined : k.save(position)}
      range={range}
      showRir={false}
      note={plates ? [{ icon: 'plates', text: plates }] : []}
      onType={setTyped}
      onSave={onSave}
      onClose={onClose}
      above={
        drop ? null : (
          <Txt variant="small" muted style={{ marginTop: -space.sm, marginBottom: space.md }}>
            {drops.length ? `${dropsText(drops, variant.unit, t)}. ` : ''}
            {k.noRest}
          </Txt>
        )
      }>
      {onRemove ? (
        <View style={{ marginTop: space.sm }}>
          <SmallButton icon="trash" title={k.remove} onPress={onRemove} />
        </View>
      ) : drops.length ? (
        <View style={{ marginTop: space.sm }}>
          <SmallButton title={k.finish} onPress={onClose} />
        </View>
      ) : null}
    </SetEntry>
  );
}

/** Las bajadas de una serie, debajo de ella; tocar una la abre para corregirla. */
export function DropLines({
  drops,
  variant,
  onPick,
}: {
  drops: Drop[];
  variant: Variant;
  onPick: (drop: Drop) => void;
}) {
  const c = useTheme();
  const t = useT();
  return drops.map((d, i) => {
    const text = setText(loadText(d.weightKg, variant.unit, t), variant.unit, String(d.reps), t);
    return (
      <Pressable
        key={d.id}
        accessibilityRole="button"
        accessibilityLabel={`${t.drops.name(i + 1)}. ${text}`}
        onPress={() => onPick(d)}
        style={({ pressed }) => ({
          minHeight: 44,
          paddingLeft: 36,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name="down" size={18} color={c.textMuted} mono />
        <Txt variant="small" muted style={{ flex: 1 }}>
          {t.drops.name(i + 1)}
        </Txt>
        <Txt variant="small">{text}</Txt>
      </Pressable>
    );
  });
}
