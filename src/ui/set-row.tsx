// Fila para anotar o corregir una serie (o un calentamiento): carga, repeticiones y (opcional) repeticiones en reserva.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { parseCount, parseLoad, stepText } from '@/domain/logging';
import { type DraftText, draftValues } from '@/domain/set-draft';
import type { WeightUnit } from '@/domain/units';
import { radius, space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Txt } from '@/ui/primitives';

export type SetValues = { weightKg: number; reps: number; rir: number | null };

/** Anchos de columna; carga y repeticiones incluyen sus flechas. */
export const COL = { number: 24, load: 102, reps: 84, rir: 52, action: 44 } as const;
export const GAP = 6;
export const ARROWS = 30;

export function SetRow({
  number,
  warmup = false,
  unit,
  increment,
  dumbbellPair,
  showRir,
  initial,
  typed,
  onType,
  saved,
  repsHint,
  tag,
  plates,
  onSave,
  onDelete,
  onSwap,
}: {
  number: number;
  /** Es de calentamiento: lleva una C en vez del número y no tiene repeticiones en reserva. */
  warmup?: boolean;
  unit: WeightUnit;
  /** Aumento mínimo de la variante, en su unidad: lo que suben o bajan las flechas de carga. */
  increment: number;
  dumbbellPair: boolean;
  showRir: boolean;
  /** Textos de los campos mientras no se escriba nada (carga en la unidad de la variante). */
  initial: DraftText;
  /** Lo que se escribió y no se ha guardado, o null. */
  typed: DraftText | null;
  /** Cambió lo escrito; null si quedó como al principio. */
  onType: (text: DraftText | null) => void;
  saved: boolean;
  repsHint: string;
  /** Nota corta bajo la fila (p. ej. otra variante). */
  tag?: string;
  /** Qué discos poner a cada lado de la barra. */
  plates?: string | null;
  onSave: (v: SetValues) => void;
  onDelete?: () => void;
  /** Tocar el número de una guardada: pasa de serie a calentamiento, o al revés. */
  onSwap?: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const { load, reps, rir } = typed ?? initial;
  const type = (change: Partial<DraftText>) => {
    const next = { load, reps, rir, ...change };
    const same = next.load === initial.load && next.reps === initial.reps && next.rir === initial.rir;
    onType(same ? null : next);
  };
  const setLoad = (text: string) => type({ load: text });
  const setReps = (text: string) => type({ reps: text });
  const setRir = (text: string) => type({ rir: text });

  const loadValue = parseLoad(load);
  const values = draftValues({ load, reps, rir, unit });
  const dirty = typed !== null;
  const canSave = values !== null && (!saved || dirty);

  const save = () => {
    if (canSave && values) onSave(values);
  };

  const r = warmup ? t.session.warmup.row : t.session.row;
  const input = [styles.input, { color: c.text, backgroundColor: c.surfaceRaised, borderColor: c.border }];
  const hintReps = parseCount(repsHint, 1);

  return (
    <View style={{ gap: 2 }}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? r.swap(number) : r.name(number)}
          disabled={!saved || dirty}
          onPress={onSwap}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 2 }}
          style={[
            styles.badge,
            { borderColor: saved ? c.text : c.border, backgroundColor: saved && !dirty ? c.text : 'transparent' },
          ]}>
          <Txt variant="small" style={{ fontWeight: '700', color: saved && !dirty ? c.background : c.textMuted }}>
            {warmup ? t.session.warmup.mark : number}
          </Txt>
        </Pressable>
        <View style={styles.withArrows}>
          <CenteredInput
            value={load}
            onChangeText={setLoad}
            keyboardType="decimal-pad"
            placeholder={unit}
            placeholderTextColor={c.textFaint}
            accessibilityLabel={r.load(number, unit)}
            style={[input, { width: COL.load - ARROWS - 2 }]}
            selectTextOnFocus
          />
          <Arrows
            what={r.loadWhat(number, `${String(increment).replace('.', t.common.decimal)} ${unit}`)}
            onUp={() => setLoad(stepText(load, null, increment, 0, t))}
            onDown={() => setLoad(stepText(load, null, -increment, 0, t))}
          />
        </View>
        <View style={styles.withArrows}>
          <CenteredInput
            value={reps}
            onChangeText={setReps}
            keyboardType="number-pad"
            placeholder={repsHint}
            placeholderTextColor={c.textFaint}
            accessibilityLabel={r.reps(number)}
            style={[input, { width: COL.reps - ARROWS - 2 }]}
            selectTextOnFocus
            onSubmitEditing={save}
          />
          <Arrows
            what={r.repsWhat(number)}
            onUp={() => setReps(stepText(reps, hintReps, 1, 1, t))}
            onDown={() => setReps(stepText(reps, hintReps, -1, 1, t))}
          />
        </View>
        {showRir && warmup ? <View style={{ width: COL.rir }} /> : null}
        {showRir && !warmup ? (
          <CenteredInput
            value={rir}
            onChangeText={setRir}
            keyboardType="number-pad"
            placeholder="—"
            placeholderTextColor={c.textFaint}
            accessibilityLabel={r.rir(number)}
            style={[input, { width: COL.rir }]}
            selectTextOnFocus
          />
        ) : null}
        {saved && !dirty ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={r.delete(number)}
            onPress={onDelete}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name="trash-outline" size={20} color={c.textFaint} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? r.saveChanges(number) : r.save(number)}
            disabled={!canSave}
            onPress={save}
            style={({ pressed }) => [
              styles.action,
              { backgroundColor: c.accent, opacity: !canSave ? 0.3 : pressed ? 0.75 : 1 },
            ]}>
            <Ionicons name="checkmark" size={22} color={c.onAccent} />
          </Pressable>
        )}
      </View>
      {(dumbbellPair && loadValue !== null && loadValue > 0) || tag ? (
        <Txt variant="small" style={{ color: c.textFaint, marginLeft: COL.number + GAP }}>
          {[
            dumbbellPair && loadValue
              ? r.total(`${String(Math.round(loadValue * 2 * 10) / 10).replace('.', t.common.decimal)} ${unit}`)
              : null,
            tag,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Txt>
      ) : null}
      {plates ? (
        <Txt variant="small" muted style={{ marginLeft: COL.number + GAP }}>
          {plates}
        </Txt>
      ) : null}
    </View>
  );
}

/** Par de flechas ▲▼ apiladas junto a un campo. */
function Arrows({ what, onUp, onDown }: { what: string; onUp: () => void; onDown: () => void }) {
  const c = useTheme();
  const t = useT();
  const arrow = (name: 'chevron-up' | 'chevron-down', label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{ left: 6, right: 8 }}
      style={({ pressed }) => [
        styles.arrow,
        { backgroundColor: pressed ? c.border : c.surfaceRaised, borderColor: c.border },
      ]}>
      <Ionicons name={name} size={16} color={c.text} />
    </Pressable>
  );
  return (
    <View style={{ gap: 2 }}>
      {arrow('chevron-up', t.session.row.up(what), onUp)}
      {arrow('chevron-down', t.session.row.down(what), onDown)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  withArrows: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  arrow: {
    width: ARROWS,
    height: (touch - 2) / 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: COL.number,
    height: COL.number,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: touch,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  action: {
    width: COL.action,
    height: COL.action,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
