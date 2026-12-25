// La variante que se está viendo en la ficha de un ejercicio: su historial, su unidad, su aumento y su máquina.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { EQUIPMENT, type Variant, isAssisted, isMachine } from '@/domain/catalog';
import { shortDate, summarizeSets } from '@/domain/logging';
import { drawingOf } from '@/domain/machine-3d';
import { type HistSet, ruleFor, sessionsOf } from '@/domain/records';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { radius, space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { DeleteVariant } from '@/ui/delete-variant';
import { DrawingChoice } from '@/ui/drawing-choice';
import { ShortField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { MachineBlock } from '@/ui/machine-3d';
import { EaseSection } from '@/ui/machine-ease';
import { TrendLine } from '@/ui/trend-line';
import { Card, IconButton, Segments, Txt, UnitSegments, withTypeface } from '@/ui/primitives';

export function VariantCard({
  variant: v,
  sets,
  onProgress,
  onRename,
  onDeleted,
  onMakeDefault,
  onUnit,
  onIncrement,
  onPair,
  onBrand,
  version,
}: {
  variant: Variant;
  sets: HistSet[];
  /** Abre la página de Progreso. */
  onProgress: () => void;
  onRename: () => void;
  /** Después de borrarla, o null si no se puede borrar. */
  onDeleted: (() => void) | null;
  onMakeDefault: () => void;
  onUnit: (u: WeightUnit) => void;
  onIncrement: (n: number) => void;
  onPair: (pair: boolean) => void;
  onBrand: (brand: string) => void;
  /** Cambia cada vez que se vuelve a leer el ejercicio. */
  version: number;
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

      <LastTime variant={v} sets={sets} onPress={onProgress} />

      <View style={{ gap: 10 }}>
        <UnitRow label={isMachine(v.equipment) ? k.machineUses : k.weightIn} value={v.unit} onChange={onUnit} />
        <Row oneLine label={k.minStep}>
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
        {isMachine(v.equipment) ? <BrandRow value={v.brand ?? ''} onChange={onBrand} /> : null}
      </View>

      {isMachine(v.equipment) && !isAssisted(v) ? <EaseSection variantId={v.id} version={version} /> : null}

      <MachineBlock variantId={v.id} like={drawingOf(v)} isMachine={isMachine(v.equipment)} />
      {isMachine(v.equipment) || v.isCustom ? <DrawingChoice variant={v} /> : null}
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

/** Se guarda mientras se escribe, como la nota de la máquina. */
function BrandRow({ value, onChange }: { value: string; onChange: (brand: string) => void }) {
  const k = useT().ease;
  const [text, setText] = useState(value);
  return (
    <Row oneLine label={k.brand}>
      <ShortField
        value={text}
        onChangeText={(b) => {
          setText(b);
          onChange(b);
        }}
        placeholder={k.brandExample}
        maxLength={30}
        accessibilityLabel={k.brand}
        style={{ width: 176 }}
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

/** La última vez y cómo va subiendo; al tocarla se abre Progreso. */
function LastTime({ variant, sets, onPress }: { variant: Variant; sets: HistSet[]; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  const sessions = sessionsOf(sets, ruleFor(variant, variant.exerciseId, []));
  const last = sessions.at(-1);
  if (!last) {
    return (
      <Txt variant="small" muted>
        {t.catalog.sheet.noSets}
      </Txt>
    );
  }
  // Sin carga en ninguna serie, lo que mejora son las repeticiones.
  const loaded = isAssisted(variant) || sets.some((s) => s.weightKg > 0);
  const line = sessions.map((s) => (loaded ? s.workingKg : Math.max(...s.sets.map((x) => x.reps))));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t.progress.exercise.openProgress}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: space.md,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: c.surfaceRaised,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt variant="small" muted>
          {t.catalog.sheet.last}, {shortDate(last.date, t)}
        </Txt>
        <Txt variant="subheading">{summarizeSets(last.sets, variant.unit, t)}</Txt>
      </View>
      {line.length > 1 ? <TrendLine values={line} /> : null}
      <Icon name="forward" size={20} color={c.textMuted} />
    </Pressable>
  );
}
