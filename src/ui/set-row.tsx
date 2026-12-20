// Fila para anotar o corregir una serie: carga, repeticiones y (opcional) repeticiones en reserva.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { parseCount, parseLoad } from '@/domain/logging';
import { type WeightUnit, toKg } from '@/domain/units';
import { radius, space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export type SetValues = { weightKg: number; reps: number; rir: number | null };

export const COL = { number: 28, load: 84, reps: 60, rir: 60, action: 44 } as const;

export function SetRow({
  number,
  unit,
  dumbbellPair,
  showRir,
  initial,
  saved,
  repsHint,
  tag,
  onSave,
  onDelete,
}: {
  number: number;
  unit: WeightUnit;
  dumbbellPair: boolean;
  showRir: boolean;
  /** Textos iniciales de los campos (carga en la unidad de la variante). */
  initial: { load: string; reps: string; rir: string };
  saved: boolean;
  repsHint: string;
  /** Nota corta bajo la fila (p. ej. otra variante). */
  tag?: string;
  onSave: (v: SetValues) => void;
  onDelete?: () => void;
}) {
  const c = useTheme();
  const [load, setLoad] = useState(initial.load);
  const [reps, setReps] = useState(initial.reps);
  const [rir, setRir] = useState(initial.rir);

  const loadValue = parseLoad(load);
  const repsValue = parseCount(reps, 1);
  const rirValue = rir.trim() === '' ? null : parseCount(rir, 0);
  const valid = loadValue !== null && repsValue !== null && (rir.trim() === '' || rirValue !== null);
  const dirty = load !== initial.load || reps !== initial.reps || rir !== initial.rir;
  const canSave = valid && (!saved || dirty);

  const save = () => {
    if (!canSave || loadValue === null || repsValue === null) return;
    onSave({ weightKg: toKg(loadValue, unit), reps: repsValue, rir: rirValue });
  };

  const input = [styles.input, { color: c.text, backgroundColor: c.surfaceRaised, borderColor: c.border }];

  return (
    <View style={{ gap: 2 }}>
      <View style={styles.row}>
        <View
          style={[
            styles.badge,
            { borderColor: saved ? c.text : c.border, backgroundColor: saved && !dirty ? c.text : 'transparent' },
          ]}>
          <Txt variant="small" style={{ fontWeight: '700', color: saved && !dirty ? c.background : c.textMuted }}>
            {number}
          </Txt>
        </View>
        <TextInput
          value={load}
          onChangeText={setLoad}
          keyboardType="decimal-pad"
          placeholder={unit}
          placeholderTextColor={c.textFaint}
          accessibilityLabel={`Carga de la serie ${number} en ${unit}`}
          style={[input, { width: COL.load }]}
          selectTextOnFocus
        />
        <TextInput
          value={reps}
          onChangeText={setReps}
          keyboardType="number-pad"
          placeholder={repsHint}
          placeholderTextColor={c.textFaint}
          accessibilityLabel={`Repeticiones de la serie ${number}`}
          style={[input, { width: COL.reps }]}
          selectTextOnFocus
          onSubmitEditing={save}
        />
        {showRir ? (
          <TextInput
            value={rir}
            onChangeText={setRir}
            keyboardType="number-pad"
            placeholder="—"
            placeholderTextColor={c.textFaint}
            accessibilityLabel={`Repeticiones en reserva de la serie ${number}`}
            style={[input, { width: COL.rir }]}
            selectTextOnFocus
          />
        ) : null}
        {saved && !dirty ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Borrar la serie ${number}`}
            onPress={onDelete}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name="trash-outline" size={20} color={c.textFaint} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? `Guardar cambios de la serie ${number}` : `Guardar la serie ${number}`}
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
        <Txt variant="small" style={{ color: c.textFaint, marginLeft: COL.number + space.sm }}>
          {[
            dumbbellPair && loadValue
              ? `Total ${String(Math.round(loadValue * 2 * 10) / 10).replace('.', ',')} ${unit}`
              : null,
            tag,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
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
