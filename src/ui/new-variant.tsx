// Agregar una variante a un ejercicio: nombre, equipo y unidad. Avisa si se sale con algo escrito.
import { useState } from 'react';
import { View } from 'react-native';

import { EQUIPMENT, type Equipment, isMachine } from '@/domain/catalog';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Field } from '@/ui/fields';
import { FloatPanel } from '@/ui/pieces';
import { Button, Chip, Txt } from '@/ui/primitives';
import { useBodyUnit } from '@/ui/use-body-unit';
import { UnitRow } from '@/ui/variant-card';

export function NewVariantForm({
  onSave,
  onCancel,
}: {
  onSave: (v: { name: string; equipment: Equipment; unit: WeightUnit }) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useT();
  const k = t.catalog.sheet;
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState<Equipment>('maquina');
  const usual = useBodyUnit();
  const [chosen, setUnit] = useState<WeightUnit | null>(null);
  const unit = chosen ?? usual;
  const [busy, setBusy] = useState(false);
  const guard = useLeaveGuard(name.trim() !== '');
  const save = async () => {
    setBusy(true);
    await onSave({ name, equipment, unit });
    if (guard.asking) guard.leave(() => {});
  };

  return (
    <FloatPanel title={k.addVariantTitle}>
      <View style={{ height: 14 }} />
      <Field dark label={k.name} placeholder={k.variantExample} value={name} onChangeText={setName} autoFocus />
      <Txt variant="label" muted style={{ marginTop: space.lg, marginBottom: space.sm }}>
        {k.equipment}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(EQUIPMENT) as Equipment[]).map((e) => (
          <Chip key={e} label={t.labels.equipment[e]} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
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
