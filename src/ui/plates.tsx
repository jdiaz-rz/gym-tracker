// Discos por lado: lo guardado (barras y discos), la línea de la barra en la hoja, su ventana y el apartado de Ajustes.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { getSetting, setSetting } from '@/db/settings';
import type { Variant } from '@/domain/catalog';
import { parseLoad } from '@/domain/logging';
import {
  BAR_KINDS,
  type BarKind,
  PLATES,
  type PlateSetup,
  barOf,
  parseSetup,
  plateText,
  setKindBar,
  setOwnBar,
} from '@/domain/plates';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { Button, Card, Chip, Field, Txt } from '@/ui/primitives';

export const PLATES_KEY = 'plates';

/** null mientras carga. */
export function usePlates(): [PlateSetup | null, (next: PlateSetup) => void] {
  const db = useSQLiteContext();
  const [setup, setSetup] = useState<PlateSetup | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, PLATES_KEY).then((v) => setSetup(parseSetup(v)));
    }, [db]),
  );
  const save = (next: PlateSetup) => {
    setSetup(next);
    setSetting(db, PLATES_KEY, JSON.stringify(next));
  };
  return [setup, save];
}

/** Bajo la tabla de series: qué barra se está contando, y tocarla la cambia. */
export function BarLine({
  setup,
  variant,
  onChange,
}: {
  setup: PlateSetup;
  variant: Variant;
  onChange: (next: PlateSetup) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.plates;
  const [open, setOpen] = useState(false);
  const bar = barOf(setup, variant);
  if (bar === null) return null;
  const known = typeof bar === 'number';
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({ minHeight: touch, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Txt variant="small" style={{ color: bar === 'oculto' ? c.textFaint : c.textMuted }}>
          {known ? `${k.bar(`${plateText(bar, t)} ${variant.unit}`)} · ` : bar === 'oculto' ? k.show : k.ask}
          {known ? (
            <Txt variant="small" style={{ textDecorationLine: 'underline' }}>
              {k.change}
            </Txt>
          ) : null}
        </Txt>
      </Pressable>
      {open ? (
        <BarDialog
          variant={variant}
          bar={known ? bar : null}
          canHide={bar !== 'oculto'}
          onKind={(n) => onChange(setKindBar(setup, variant, n))}
          onOwn={(n) => onChange(setOwnBar(setup, variant, n))}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function BarDialog({
  variant,
  bar,
  canHide,
  onKind,
  onOwn,
  onClose,
}: {
  variant: Variant;
  bar: number | null;
  canHide: boolean;
  onKind: (bar: number) => void;
  onOwn: (bar: number | 'oculto') => void;
  onClose: () => void;
}) {
  const t = useT();
  const k = t.plates;
  const [text, setText] = useState(bar === null ? '' : plateText(bar, t));
  const value = parseLoad(text);
  const done = (fn: () => void) => () => {
    fn();
    onClose();
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <ScrollView
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }}
        // Arriba, para que el teclado no la tape.
        contentContainerStyle={{ padding: space.lg, paddingTop: space.xxl * 2 }}
        keyboardShouldPersistTaps="handled">
        <View style={contentWidth} accessibilityViewIsModal>
          <Card style={{ padding: space.lg, gap: space.md }}>
            <Txt variant="heading">{k.title}</Txt>
            <Field
              label={k.weight(variant.unit)}
              accessibilityLabel={k.weight(variant.unit)}
              value={text}
              onChangeText={setText}
              keyboardType="decimal-pad"
              autoFocus
            />
            <Txt variant="small" muted>
              {k.hint}
            </Txt>
            <Button
              title={k.saveKind(t.labels.equipment[variant.equipment])}
              disabled={value === null}
              onPress={done(() => onKind(value!))}
            />
            <Button kind="secondary" title={k.saveOne} disabled={value === null} onPress={done(() => onOwn(value!))} />
            {canHide ? <Button kind="secondary" title={k.hide} onPress={done(() => onOwn('oculto'))} /> : null}
            <Button kind="secondary" title={t.common.cancel} onPress={onClose} />
          </Card>
        </View>
      </ScrollView>
    </Modal>
  );
}

export function PlateSettings() {
  const [setup, save] = usePlates();
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const t = useT();
  const k = t.plates.settings;
  if (!setup) return null;
  const setBar = (kind: BarKind, bar: number | null) =>
    save({ ...setup, bars: { ...setup.bars, [unit]: { ...setup.bars[unit], [kind]: bar } } });
  const has = setup.plates[unit];
  const toggle = (p: number) =>
    save({
      ...setup,
      plates: { ...setup.plates, [unit]: PLATES[unit].filter((x) => (x === p ? !has.includes(p) : has.includes(x))) },
    });
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="kg" selected={unit === 'kg'} onPress={() => setUnit('kg')} />
        <Chip label="lb" selected={unit === 'lb'} onPress={() => setUnit('lb')} />
      </View>
      <Txt style={{ fontWeight: '600' }}>{k.bars}</Txt>
      {BAR_KINDS.map((kind) => (
        <BarField
          key={`${unit}:${kind}`}
          label={t.labels.equipment[kind]}
          unit={unit}
          bar={setup.bars[unit][kind]}
          onChange={(bar) => setBar(kind, bar)}
        />
      ))}
      <Txt variant="small" muted>
        {k.barsHint}
      </Txt>
      <Txt style={{ fontWeight: '600', marginTop: space.sm }}>{k.plates}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {PLATES[unit].map((p) => (
          <Chip key={p} label={plateText(p, t)} selected={has.includes(p)} onPress={() => toggle(p)} />
        ))}
      </View>
      <Txt variant="small" muted>
        {k.platesHint}
      </Txt>
    </Card>
  );
}

/** Se guarda mientras se escribe; si no se entiende, al salir del campo vuelve a lo guardado. */
function BarField({
  label,
  unit,
  bar,
  onChange,
}: {
  label: string;
  unit: WeightUnit;
  bar: number | null;
  onChange: (bar: number | null) => void;
}) {
  const t = useT();
  const saved = bar === null ? '' : plateText(bar, t);
  const [text, setText] = useState(saved);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <View style={{ width: 100 }}>
        <Field
          value={text}
          onChangeText={(v) => {
            setText(v);
            const n = parseLoad(v);
            if (n !== null || v.trim() === '') onChange(n);
          }}
          onBlur={() => setText(saved)}
          placeholder={t.plates.settings.unknown}
          keyboardType="decimal-pad"
          accessibilityLabel={`${label}, ${unit}`}
        />
      </View>
      <Txt muted>{unit}</Txt>
    </View>
  );
}
