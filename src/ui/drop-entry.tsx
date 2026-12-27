// Bajar el peso al terminar una serie y seguir sin descansar: la bajada en grande, y las que ya se hicieron.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Variant } from '@/domain/catalog';
import type { Drop } from '@/domain/drops';
import { type LoggedSet, loadText, parseLoad, setText } from '@/domain/logging';
import type { RepRange } from '@/domain/routine';
import type { DraftText } from '@/domain/set-draft';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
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
  after,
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
  /** Con cuánto seguiría después de ese peso. */
  after: (load: number) => number | null;
  onSave: (v: SetValues) => void;
  onClose: () => void;
  onRemove?: () => void;
}) {
  const t = useT();
  const c = useTheme();
  const k = t.drops;
  const [typed, setTyped] = useState<DraftText | null>(null);
  const drops = set.drops ?? [];
  const position = drop ? drops.findIndex((d) => d.id === drop.id) + 1 : drops.length + 1;
  const repsHint = drop?.reps ?? drops.at(-1)?.reps ?? set.reps;
  const initial = { load, reps: String(repsHint), rir: '' };
  const plates = platesOf((typed ?? initial).load);
  const loadIn = (kg: number) => parseLoad(loadText(kg, variant.unit, t)) ?? 0;
  const now = { load: parseLoad((typed ?? initial).load), reps: (typed ?? initial).reps };
  const next = now.load && drops.length < SHOWN - 2 ? after(now.load) : null;
  const steps: Step[] = [
    { name: k.set, load: loadIn(set.weightKg), reps: String(set.reps), state: 'hecha' },
    ...drops.map((d, i) => ({
      name: k.name(i + 1),
      load: loadIn(d.weightKg),
      reps: String(d.reps),
      state: 'hecha' as const,
    })),
    { name: k.name(position), load: now.load ?? 0, reps: now.reps, state: 'ahora' },
    ...(next === null ? [] : [{ name: k.name(position + 1), load: next, reps: '', state: 'sigue' as const }]),
  ];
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
          <View style={{ marginBottom: 18, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <Txt variant="small" muted style={{ marginTop: -space.sm, marginBottom: space.md }}>
              {k.noRest}
            </Txt>
            <DropSteps steps={steps} unit={variant.unit} />
          </View>
        )
      }>
      {onRemove ? (
        <View style={{ marginTop: space.sm }}>
          <SmallButton icon="trash" title={k.remove} onPress={onRemove} />
        </View>
      ) : !drop ? (
        <View style={{ marginTop: space.sm }}>
          <SmallButton title={k.finish} onPress={onClose} />
        </View>
      ) : null}
    </SetEntry>
  );
}

type Step = { name: string; load: number; reps: string; state: 'hecha' | 'ahora' | 'sigue' };
/** Cuántos bloques se ven de entrada: la serie y dos bajadas. */
const SHOWN = 3;
const TALL = 124;

/** La serie y sus bajadas como bloques: el alto es el peso, y lo de adentro las repeticiones. */
function DropSteps({ steps, unit }: { steps: Step[]; unit: string }) {
  const c = useTheme();
  const t = useT();
  const top = Math.max(1, ...steps.map((s) => s.load));
  return (
    <View aria-hidden style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
      {steps.map((s) => {
        const done = s.state === 'hecha';
        const now = s.state === 'ahora';
        return (
          <View key={s.name} style={{ flex: 1, alignItems: 'center' }}>
            <Txt numberOfLines={1} style={{ marginBottom: 6, fontWeight: '600' }}>
              {`${String(s.load).replace('.', t.common.decimal)} ${unit}`}
            </Txt>
            <View
              style={{
                width: '100%',
                height: Math.max(34, Math.round((s.load / top) * TALL)),
                borderRadius: 12,
                borderWidth: 2,
                borderColor: done ? c.accent : now ? c.text : c.tone('#3A3A3A'),
                backgroundColor: done ? c.accent : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Txt variant="heading" numberOfLines={1} style={{ color: done ? c.onAccent : c.text }}>
                {done && steps.length < 4 ? t.common.reps(s.reps) : s.reps}
              </Txt>
            </View>
            <Txt variant="small" style={{ marginTop: space.sm, fontWeight: '600', color: now ? c.text : c.textMuted }}>
              {s.name}
            </Txt>
          </View>
        );
      })}
    </View>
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
          marginLeft: 11,
          paddingLeft: 23,
          borderLeftWidth: 2,
          borderLeftColor: c.accent,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Txt variant="small" muted style={{ flex: 1 }}>
          {t.drops.to}
        </Txt>
        <Txt style={{ fontWeight: '600' }}>{text}</Txt>
      </Pressable>
    );
  });
}
