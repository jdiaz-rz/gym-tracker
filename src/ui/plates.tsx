// Discos por lado: lo guardado (barras y discos), la línea de la barra en la hoja, su ventana y el apartado de Ajustes.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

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
import { radius, space, touch, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { ShortField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { Button, Card, Txt, withTypeface } from '@/ui/primitives';
import { UnitSegments } from '@/ui/segments';
import { Window } from '@/ui/window';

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
          {known ? `${k.bar(`${plateText(bar, t)} ${variant.unit}`)}, ` : bar === 'oculto' ? k.show : k.ask}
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
  const c = useTheme();
  const t = useT();
  const k = t.plates;
  const [text, setText] = useState(bar === null ? '' : plateText(bar, t));
  const value = parseLoad(text);
  const done = (fn: () => void) => () => {
    fn();
    onClose();
  };
  return (
    <Window title={k.title} onClose={onClose}>
      <Svg width="100%" height={44} viewBox="0 0 326 44" style={{ marginTop: 14, marginBottom: 6 }}>
        <Rect x={4} y={16} width={70} height={12} rx={4} fill={c.textMuted} />
        <Rect x={252} y={16} width={70} height={12} rx={4} fill={c.textMuted} />
        <Rect x={74} y={9} width={8} height={26} rx={2} fill={c.accentBright} />
        <Rect x={244} y={9} width={8} height={26} rx={2} fill={c.accentBright} />
        <Rect x={82} y={19} width={162} height={6} fill={c.tone('#6B6B6B')} />
      </Svg>
      <Txt variant="small" muted style={{ marginBottom: 6 }}>
        {k.weight(variant.unit)}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Input
          accessibilityLabel={k.weight(variant.unit)}
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          autoFocus
          style={[
            withTypeface({ fontSize: 28, letterSpacing: -0.5 }, 600, 118),
            {
              flex: 1,
              minWidth: 0,
              height: 60,
              paddingHorizontal: space.lg,
              borderRadius: radius.md,
              backgroundColor: c.tone('#0F0F0F'),
              color: c.text,
            },
          ]}
        />
        {([-1, 1] as const).map((d) => (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityLabel={(d < 0 ? k.less : k.more)(`1 ${variant.unit}`)}
            onPress={() => setText(plateText(Math.max(0, (value ?? 0) + d), t))}
            style={({ pressed }) => ({
              width: 60,
              height: 60,
              borderRadius: radius.md,
              backgroundColor: c.tone('#2A2A2A'),
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}>
            <Icon name={d < 0 ? 'remove' : 'add'} size={22} />
          </Pressable>
        ))}
      </View>
      <Txt variant="small" muted style={{ marginTop: space.md, marginBottom: space.lg }}>
        {k.hint}
      </Txt>
      <View style={{ gap: space.sm }}>
        <Button
          title={k.saveKind(t.labels.equipment[variant.equipment])}
          disabled={value === null}
          onPress={done(() => onKind(value!))}
        />
        <Button kind="secondary" title={k.saveOne} disabled={value === null} onPress={done(() => onOwn(value!))} />
        {canHide ? <Button kind="secondary" title={k.hide} onPress={done(() => onOwn('oculto'))} /> : null}
        <TextButton title={t.common.cancel} onPress={onClose} />
      </View>
    </Window>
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
    <View style={{ gap: space.sm }}>
      <Card style={{ padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
          <Txt variant="subheading" style={{ flexShrink: 1 }}>
            {k.bars}
          </Txt>
          <UnitSegments value={unit} onChange={setUnit} />
        </View>
        <View>
          {BAR_KINDS.map((kind) => (
            <BarField
              key={`${unit}:${kind}`}
              label={t.labels.equipment[kind]}
              unit={unit}
              bar={setup.bars[unit][kind]}
              onChange={(bar) => setBar(kind, bar)}
            />
          ))}
        </View>
        <Txt variant="small" muted style={{ marginTop: space.xs }}>
          {k.barsHint}
        </Txt>
      </Card>
      <Card style={{ padding: space.lg, gap: 18 }}>
        <Txt variant="subheading">{k.plates}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {PLATES[unit].map((p) => (
            <PlateButton
              key={p}
              label={plateText(p, t)}
              name={k.plate(`${plateText(p, t)} ${unit}`)}
              share={p / PLATES[unit][0]}
              on={has.includes(p)}
              onPress={() => toggle(p)}
            />
          ))}
        </View>
        <Txt variant="small" muted>
          {k.platesHint}
        </Txt>
      </Card>
    </View>
  );
}

/** Un disco visto de frente, más grande cuanto más pesa; punteado si no lo hay. */
function PlateButton({
  label,
  name,
  share,
  on,
  onPress,
}: {
  label: string;
  name: string;
  share: number;
  on: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const size = Math.round(44 + 34 * share ** 0.75);
  const ring = Math.round(size * 0.09);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      hitSlop={2}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderStyle: on ? 'solid' : 'dashed',
        borderColor: on ? '#8F2222' : c.tone('#5A5A5A'),
        backgroundColor: on ? c.accent : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
      })}>
      {on ? (
        <View
          style={{
            position: 'absolute',
            top: ring,
            left: ring,
            right: ring,
            bottom: ring,
            borderRadius: size / 2,
            borderWidth: 1.5,
            borderColor: '#A33A3A',
          }}
        />
      ) : null}
      <Txt
        style={{
          fontSize: size > 58 ? 19 : size > 50 ? 16 : 13,
          lineHeight: 24,
          fontWeight: '600',
          color: on ? c.onAccent : c.textMuted,
        }}>
        {label}
      </Txt>
    </Pressable>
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
  const c = useTheme();
  const t = useT();
  const saved = bar === null ? '' : plateText(bar, t);
  const [text, setText] = useState(saved);
  return (
    <View
      style={{
        minHeight: 68,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}>
      <Txt variant="subheading" style={{ flex: 1 }}>
        {label}
      </Txt>
      <View style={{ width: 96 }}>
        <ShortField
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
      <Txt muted style={{ minWidth: 20 }}>
        {unit}
      </Txt>
    </View>
  );
}
