// La variante que se está viendo en la ficha de un ejercicio: su historial, su unidad, su aumento y su máquina.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { VariantHistory } from '@/db/session';
import { EQUIPMENT, type Variant, isAssisted } from '@/domain/catalog';
import { shortDate, summarizeSets } from '@/domain/logging';
import { type WeightUnit, otherUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { DeleteVariant } from '@/ui/delete-variant';
import { Icon } from '@/ui/icon';
import { MachineBlock } from '@/ui/machine-3d';
import { Card, IconButton, Segments, Txt, UnitSegments, withTypeface } from '@/ui/primitives';

export function VariantCard({
  variant: v,
  history,
  onRename,
  onDeleted,
  onMakeDefault,
  onUnit,
  onIncrement,
  onPair,
}: {
  variant: Variant;
  history?: VariantHistory;
  onRename: () => void;
  /** Después de borrarla, o null si no se puede borrar. */
  onDeleted: (() => void) | null;
  onMakeDefault: () => void;
  onUnit: (u: WeightUnit) => void;
  onIncrement: (n: number) => void;
  onPair: (pair: boolean) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const equipment = t.labels.equipment[v.equipment];
  const known = v.name === EQUIPMENT[v.equipment] || v.name === equipment;
  return (
    <Card style={{ padding: space.lg, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 19, lineHeight: 24, fontWeight: '600' }}>{v.name}</Txt>
          <Txt variant="small" muted>
            {[v.isDefault ? k.isDefault : k.other, known ? null : equipment.toLowerCase()].filter(Boolean).join(', ')}
          </Txt>
        </View>
        <IconButton icon="edit" label={t.catalog.rename.variantA11y} onPress={onRename} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={v.isDefault ? k.defaultVariant : k.makeDefault}
          onPress={onMakeDefault}
          disabled={v.isDefault}
          style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="star" mono={!v.isDefault} color={v.isDefault ? c.text : c.textFaint} />
        </Pressable>
      </View>

      <HistoryLines history={history} unit={v.unit} assisted={isAssisted(v)} />

      <View style={{ gap: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border }}>
        <UnitRow label={k.machineUses} value={v.unit} onChange={onUnit} />
        <Row oneLine label={`${k.minStep} (${v.unit})`}>
          <StepField value={v.increment} onChange={onIncrement} />
        </Row>
        {v.equipment === 'mancuernas' ? (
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
      </View>

      <MachineBlock variantId={v.id} />
      {onDeleted ? <DeleteVariant id={v.id} name={v.name} onDeleted={onDeleted} /> : null}
    </Card>
  );
}

/** `oneLine`: si no cabe, se parte el nombre y no baja lo de la derecha. */
function Row({ label, oneLine, children }: { label: string; oneLine?: boolean; children: ReactNode }) {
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

const STEP = 0.5;

/** De a cuánto sube el peso: con − y +, o escribiéndolo (hay placas de 1,25). */
function StepField({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const shown = (n: number) => String(n).replace('.', t.common.decimal);
  const [text, setText] = useState(shown(value));
  const commit = () => {
    const n = Number(text.replace(',', '.'));
    if (Number.isFinite(n) && n > 0) onChange(n);
    else setText(shown(value));
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
      <CenteredInput
        value={text}
        onChangeText={setText}
        onEndEditing={commit}
        onBlur={commit}
        keyboardType="decimal-pad"
        selectTextOnFocus
        accessibilityLabel={k.minStepA11y}
        style={[
          withTypeface({ fontSize: 17 }, 600),
          { width: 60, minHeight: 48, padding: 0, paddingRight: space.sm, textAlign: 'right', color: c.text },
        ]}
      />
      <IconButton
        filled
        icon="remove"
        size={20}
        label={k.lowerStep}
        disabled={value <= STEP}
        onPress={() => onChange(Math.max(STEP, value - STEP))}
      />
      <IconButton filled icon="add" size={20} label={k.raiseStep} onPress={() => onChange(value + STEP)} />
    </View>
  );
}

/** Máximo y última vez de una variante, en su unidad y convertidos a la otra. */
function HistoryLines({ history, unit, assisted }: { history?: VariantHistory; unit: WeightUnit; assisted: boolean }) {
  const c = useTheme();
  const t = useT();
  if (!history) return null;
  const { heaviest, last } = history;
  if (!heaviest || last.length === 0) {
    return (
      <Txt variant="small" muted>
        {t.catalog.sheet.noSets}
      </Txt>
    );
  }
  const other = otherUnit(unit);
  const rows = [
    { label: assisted ? t.assisted.least : t.catalog.sheet.max, sets: [heaviest], date: heaviest.date },
    { label: t.catalog.sheet.last, sets: last, date: last[0].date },
  ];
  return (
    <View style={{ marginBottom: -14 }}>
      {rows.map((r) => (
        <View key={r.label} style={{ paddingVertical: space.md, borderTopWidth: 1, borderTopColor: c.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
            <Txt variant="small" muted>
              {r.label}
            </Txt>
            <Txt variant="small" muted>
              {shortDate(r.date, t)}
            </Txt>
          </View>
          <View
            style={{
              marginTop: 2,
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              columnGap: space.md,
            }}>
            <Txt variant="subheading">{summarizeSets(r.sets, unit, t)}</Txt>
            <Txt variant="small" muted>
              {summarizeSets(r.sets, other, t)}
            </Txt>
          </View>
        </View>
      ))}
    </View>
  );
}
