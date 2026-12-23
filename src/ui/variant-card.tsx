// La variante que se está viendo en la ficha de un ejercicio: su historial, su unidad, su aumento y su máquina.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { VariantHistory } from '@/db/session';
import { EQUIPMENT, type Variant, isAssisted } from '@/domain/catalog';
import { shortDate, summarizeSets } from '@/domain/logging';
import { type WeightUnit, otherUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { radius, space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { DeleteVariant } from '@/ui/delete-variant';
import { Icon } from '@/ui/icon';
import { MachineBlock } from '@/ui/machine-3d';
import { Card, IconButton, Segments, Txt, withTypeface } from '@/ui/primitives';

const UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
] as const;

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

      <View style={{ gap: 10 }}>
        <UnitRow label={k.machineUses} value={v.unit} onChange={onUnit} />
        <Row label={k.minStep}>
          <StepField value={v.increment} unit={v.unit} onChange={onIncrement} />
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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
      <Txt>{label}</Txt>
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
      <View style={{ width: 120 }}>
        <Segments options={UNITS} value={value} onChange={onChange} />
      </View>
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
  const [text, setText] = useState(shown(value));
  const commit = () => {
    const n = Number(text.replace(',', '.'));
    if (Number.isFinite(n) && n > 0) onChange(n);
    else setText(shown(value));
  };
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, backgroundColor: c.surfaceRaised }}>
      <IconButton
        icon="remove"
        size={20}
        label={k.lowerStep}
        disabled={value <= STEP}
        onPress={() => onChange(Math.max(STEP, value - STEP))}
      />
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
          { width: 46, minHeight: 52, padding: 0, textAlign: 'right', color: c.text },
        ]}
      />
      <Txt variant="subheading" style={{ paddingLeft: 5, paddingRight: 2 }}>
        {unit}
      </Txt>
      <IconButton icon="add" size={20} label={k.raiseStep} onPress={() => onChange(value + STEP)} />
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
    <View>
      {rows.map((r, i) => (
        <View
          key={r.label}
          style={{ paddingVertical: space.sm, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.border }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
            <Txt variant="small" muted>
              {r.label}
            </Txt>
            <Txt variant="small" muted>
              {shortDate(r.date, t)}
            </Txt>
          </View>
          <Txt variant="subheading">{summarizeSets(r.sets, unit, t)}</Txt>
          <Txt variant="small" muted>
            {summarizeSets(r.sets, other, t)}
          </Txt>
        </View>
      ))}
    </View>
  );
}
