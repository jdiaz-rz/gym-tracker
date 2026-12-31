// Agregar una variante a un ejercicio: desde cero o copiando otra. Avisa si se sale con algo escrito.
import { useState } from 'react';
import { View } from 'react-native';

import type { NewVariant } from '@/db/catalog';
import { EQUIPMENT, type Equipment, type Variant, copyName, isMachine } from '@/domain/catalog';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Field } from '@/ui/fields';
import { FloatPanel } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { Chip } from '@/ui/segments';
import { useBodyUnit } from '@/ui/use-body-unit';
import { useBusy } from '@/ui/use-busy';
import { UnitRow } from '@/ui/variant-data';

export function NewVariantForm({
  variants,
  current,
  onSave,
  onCancel,
}: {
  /** Las que se pueden copiar. */
  variants: Variant[];
  /** La que se está viendo: si es una máquina, se empieza copiándola. */
  current: Variant | undefined;
  onSave: (v: NewVariant) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useT();
  const k = t.catalog.sheet;
  const first = current && isMachine(current.equipment) ? current : null;
  const nameLike = (v: Variant | null) =>
    v
      ? copyName(
          v.name,
          variants.map((x) => x.name),
        )
      : '';
  const [copied, setCopied] = useState<Variant | null>(first);
  const [name, setName] = useState(nameLike(first));
  const [brand, setBrand] = useState('');
  const [equipment, setEquipment] = useState<Equipment>(first?.equipment ?? 'maquina');
  const usual = useBodyUnit();
  const [chosen, setUnit] = useState<WeightUnit | null>(first?.unit ?? null);
  const unit = chosen ?? usual;
  const [busy, setBusy] = useBusy();
  const guard = useLeaveGuard((name.trim() !== '' && name !== nameLike(copied)) || brand.trim() !== '');
  const copy = (v: Variant | null) => {
    // Un nombre que ya se escribió no se pisa.
    if (name.trim() === '' || name === nameLike(copied)) setName(nameLike(v));
    setCopied(v);
    if (!v) return;
    setEquipment(v.equipment);
    setUnit(v.unit);
  };
  const save = async () => {
    setBusy(true);
    await onSave({ name, equipment, unit, brand: isMachine(equipment) ? brand : '', copyOf: copied?.id });
    if (guard.asking) guard.leave(() => {});
  };

  return (
    <FloatPanel title={k.addVariant}>
      <Txt variant="label" muted style={{ marginTop: 14, marginBottom: space.sm }}>
        {t.ease.copyFrom}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {variants.map((v) => (
          <Chip key={v.id} label={v.name} selected={copied?.id === v.id} onPress={() => copy(v)} />
        ))}
        <Chip label={t.ease.copyNone} selected={copied === null} onPress={() => copy(null)} />
      </View>
      {copied ? (
        <Txt variant="small" muted style={{ marginTop: space.sm }}>
          {t.ease.copyNote}
        </Txt>
      ) : null}
      <View style={{ height: space.lg }} />
      <Field dark label={k.name} placeholder={k.variantExample} value={name} onChangeText={setName} />
      <Txt variant="label" muted style={{ marginTop: space.lg, marginBottom: space.sm }}>
        {k.equipment}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(EQUIPMENT) as Equipment[]).map((e) => (
          <Chip key={e} label={t.labels.equipment[e]} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
      {isMachine(equipment) ? (
        <View style={{ marginTop: space.lg }}>
          <Field
            dark
            label={t.ease.brandOptional}
            placeholder={t.ease.brandExample}
            value={brand}
            onChangeText={setBrand}
            maxLength={30}
          />
        </View>
      ) : null}
      <View style={{ marginVertical: space.lg }}>
        <UnitRow label={isMachine(equipment) ? k.machineUses : k.weightIn} value={unit} onChange={setUnit} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button kind="secondary" title={t.common.cancel} onPress={onCancel} />
        </View>
        <View style={{ flex: 1.4 }}>
          <Button title={t.common.save} disabled={busy || name.trim().length === 0} onPress={save} />
        </View>
      </View>

      <LeaveDialog
        visible={guard.asking}
        busy={busy}
        onSave={save}
        onDiscard={() => guard.leave(() => {})}
        onStay={guard.stay}
      />
    </FloatPanel>
  );
}
