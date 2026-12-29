// «Datos de la máquina» en la ficha: su unidad, su aumento, hasta dónde llega, cuántas mancuernas y su marca. Se cambian pocas veces, así que
// el panel va cerrado con un resumen; solo se abre solo mientras no hay series, para cuadrarla antes de empezar.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type Variant, isMachine } from '@/domain/catalog';
import { parseLoad } from '@/domain/logging';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { DeleteVariant } from '@/ui/delete-variant';
import { ShortField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Card, IconButton, Txt, withTypeface } from '@/ui/primitives';
import { Segments, UnitSegments } from '@/ui/segments';

export type VariantEdits = {
  onUnit: (u: WeightUnit) => void;
  onIncrement: (n: number) => void;
  onMax: (max: number | null) => void;
  onPair: (pair: boolean) => void;
  onBrand: (brand: string) => void;
  /** Después de borrarla, o null si no se puede borrar. */
  onDeleted: (() => void) | null;
};

export function VariantData({
  variant: v,
  startOpen,
  onUnit,
  onIncrement,
  onMax,
  onPair,
  onBrand,
  onDeleted,
}: VariantEdits & { variant: Variant; startOpen: boolean }) {
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const [open, setOpen] = useState(startOpen);
  const machine = isMachine(v.equipment);
  const dumbbells = v.equipment === 'mancuernas';
  const step = String(v.increment).replace('.', t.common.decimal);
  const summary = [
    v.unit,
    k.steps(step),
    dumbbells ? (v.dumbbellPair ? k.twoDumbbells : k.oneDumbbell) : null,
    machine && v.maxLoad !== null ? k.maxShort(String(v.maxLoad).replace('.', t.common.decimal)) : null,
    machine ? v.brand?.trim() : null,
  ];
  return (
    <Card style={{ paddingHorizontal: space.lg, paddingVertical: space.xs }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 64,
          paddingVertical: 6,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          opacity: pressed ? 0.6 : 1,
        })}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '600' }}>{machine ? k.machineData : k.variantData}</Txt>
          {open ? null : (
            <Txt variant="small" muted>
              {summary.filter(Boolean).join(', ')}
            </Txt>
          )}
        </View>
        <Icon name={open ? 'up' : 'down'} size={20} color={c.tone('#8F8F8F')} />
      </Pressable>
      {open ? (
        <View style={{ paddingTop: space.xs, paddingBottom: space.lg, gap: 10 }}>
          <UnitRow label={machine ? k.machineUses : k.weightIn} value={v.unit} onChange={onUnit} />
          <Row oneLine label={k.minStep}>
            <StepField value={v.increment} unit={v.unit} onChange={onIncrement} />
          </Row>
          {dumbbells ? (
            <Row label={k.uses}>
              <Segments
                options={[
                  { value: 'dos', label: k.twoDumbbells },
                  { value: 'una', label: k.oneDumbbell },
                ]}
                value={v.dumbbellPair ? 'dos' : 'una'}
                onChange={(n) => onPair(n === 'dos')}
              />
            </Row>
          ) : null}
          {/* Al cambiar de unidad el máximo se convierte: el campo empieza de nuevo. */}
          {machine ? <MaxRow key={v.unit} value={v.maxLoad} unit={v.unit} onChange={onMax} /> : null}
          {machine ? <BrandRow value={v.brand ?? ''} onChange={onBrand} /> : null}
        </View>
      ) : null}
      {onDeleted ? <DeleteVariant id={v.id} name={v.name} onDeleted={onDeleted} /> : null}
    </Card>
  );
}

/** `oneLine`: si no cabe, se parte el nombre y no baja lo de la derecha. */
function Row({ label, oneLine, children }: { label: ReactNode; oneLine?: boolean; children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: oneLine ? 'nowrap' : 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
      }}>
      <Txt style={{ flexShrink: 1 }}>{label}</Txt>
      {children}
    </View>
  );
}

/** «La máquina usa kg | lb». */
export function UnitRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: WeightUnit;
  onChange: (unit: WeightUnit) => void;
}) {
  return (
    <Row label={label}>
      <UnitSegments value={value} onChange={onChange} />
    </Row>
  );
}

/** Hasta dónde llega la máquina. Vacío o en 0, no hay límite. */
function MaxRow({
  value,
  unit,
  onChange,
}: {
  value: number | null;
  unit: WeightUnit;
  onChange: (max: number | null) => void;
}) {
  const t = useT();
  const k = t.catalog.sheet;
  const [text, setText] = useState(value === null ? '' : String(value).replace('.', t.common.decimal));
  return (
    <Row
      oneLine
      label={
        <>
          {k.max}{' '}
          <Txt variant="small" muted>
            {t.ease.optional}
          </Txt>
        </>
      }>
      <ShortField
        value={text}
        onChangeText={(typed) => {
          setText(typed);
          onChange(parseLoad(typed.replace(/[.,]$/, '')) || null);
        }}
        placeholder={k.maxExample(unit)}
        keyboardType="decimal-pad"
        maxLength={6}
        accessibilityLabel={`${k.max}, ${unit}`}
        style={[withTypeface({ fontSize: 16 }), { width: 168, minHeight: 52, borderRadius: 16 }]}
      />
    </Row>
  );
}

/** Se guarda mientras se escribe, como la nota de la máquina. */
function BrandRow({ value, onChange }: { value: string; onChange: (brand: string) => void }) {
  const k = useT().ease;
  const [text, setText] = useState(value);
  return (
    <Row
      oneLine
      label={
        <>
          {k.brand}{' '}
          <Txt variant="small" muted>
            {k.optional}
          </Txt>
        </>
      }>
      <ShortField
        value={text}
        onChangeText={(b) => {
          setText(b);
          onChange(b);
        }}
        placeholder={k.brandExample}
        maxLength={30}
        accessibilityLabel={k.brand}
        style={[withTypeface({ fontSize: 16 }), { width: 168, minHeight: 52, borderRadius: 16 }]}
      />
    </Row>
  );
}

const STEP = 0.5;

/** De a cuánto sube el peso: con − y +, o escribiéndolo (hay placas de 1,25). */
function StepField({ value, unit, onChange }: { value: number; unit: WeightUnit; onChange: (n: number) => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const shown = (n: number) => String(n).replace('.', t.common.decimal);
  // Al tocarlo queda solo el número; el resto del tiempo se lee con su unidad.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const n = draft === null ? 0 : Number(draft.replace(',', '.'));
    if (Number.isFinite(n) && n > 0) onChange(n);
    setDraft(null);
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.md,
        backgroundColor: c.surfaceRaised,
      }}>
      <IconButton
        icon="remove"
        size={20}
        label={k.lowerStep}
        disabled={value <= STEP}
        onPress={() => onChange(Math.max(STEP, value - STEP))}
      />
      <CenteredInput
        value={draft ?? `${shown(value)} ${unit}`}
        onFocus={() => setDraft(shown(value))}
        onChangeText={setDraft}
        onEndEditing={commit}
        onBlur={commit}
        keyboardType="decimal-pad"
        selectTextOnFocus
        accessibilityLabel={k.minStepA11y}
        style={[
          withTypeface({ fontSize: 17 }, 600),
          { width: 76, minHeight: 52, padding: 0, textAlign: 'center', color: c.text },
        ]}
      />
      <IconButton icon="add" size={20} label={k.raiseStep} onPress={() => onChange(value + STEP)} />
    </View>
  );
}
