import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { addExercise } from '@/db/catalog';
import { type Muscle, MUSCLES, ZONES, zoneOf } from '@/domain/anatomy';
import { EQUIPMENT, type Equipment, type ExerciseKind, isMachine } from '@/domain/catalog';
import { capitalize } from '@/domain/logging';
import type { WeightUnit } from '@/domain/units';
import { contentWidth, space, useTheme } from '@/theme';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { BodyPanel } from '@/ui/body-panel';
import { Field } from '@/ui/fields';
import { Wide } from '@/ui/pieces';
import { Button, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { Chip, Segments } from '@/ui/segments';
import { useBodyUnit } from '@/ui/use-body-unit';
import { useBusy } from '@/ui/use-busy';
import { UnitRow } from '@/ui/variant-data';

export default function NewExerciseScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.catalog.new;
  // Desde "Crear con una IA": llega con el nombre puesto y al guardar vuelve a la revisión.
  const params = useLocalSearchParams<{ nombre?: string; volver?: string }>();
  const [name, setName] = useState(params.nombre ?? '');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [kind, setKind] = useState<ExerciseKind>('aislamiento');
  const [measure, setMeasure] = useState<'reps' | 'tiempo'>('reps');
  const [equipment, setEquipment] = useState<Equipment>('maquina');
  const [variantName, setVariantName] = useState('');
  const usual = useBodyUnit();
  const [chosen, setUnit] = useState<WeightUnit | null>(null);
  const unit = chosen ?? usual;
  const [saving, setSaving] = useBusy();

  const changed =
    name.trim() !== (params.nombre ?? '').trim() ||
    muscle !== null ||
    variantName.trim() !== '' ||
    kind !== 'aislamiento' ||
    measure !== 'reps' ||
    equipment !== 'maquina' ||
    unit !== usual;
  const guard = useLeaveGuard(changed);
  const canSave = name.trim().length > 0 && muscle !== null && !saving;

  const save = async () => {
    if (!muscle) return;
    setSaving(true);
    const id = await addExercise(db, {
      name,
      primaryMuscle: muscle,
      kind,
      timed: measure === 'tiempo',
      firstVariant: { name: variantName.trim() || t.labels.equipment[equipment], equipment, unit },
    });
    guard.leave(() =>
      params.volver ? router.back() : router.replace({ pathname: '/ejercicio/[id]', params: { id } }),
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ScreenTitle style={{ marginBottom: space.lg }}>{t.titles.newExercise}</ScreenTitle>
      <Field wide label={t.catalog.sheet.name} placeholder={k.example} value={name} onChangeText={setName} />

      <SectionLabel>{k.muscle}</SectionLabel>
      <View style={{ marginBottom: space.lg }}>
        <BodyPanel
          muscle={muscle}
          text={muscle ? t.labels.muscles[muscle] : k.pickMuscle}
          onTouch={(_, m) => m && setMuscle(m)}
        />
      </View>
      {ZONES.map((z) => (
        <View key={z} style={{ marginBottom: 14 }}>
          <Txt variant="small" muted style={{ marginBottom: space.sm }}>
            {t.labels.zones[z]}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {MUSCLES.filter((m) => zoneOf(m) === z).map((m) => (
              <Chip key={m} label={t.labels.muscles[m]} selected={muscle === m} onPress={() => setMuscle(m)} />
            ))}
          </View>
        </View>
      ))}

      <SectionLabel>{k.kind}</SectionLabel>
      <Wide>
        <Segments
          options={(['compuesto', 'aislamiento'] as const).map((x) => ({
            value: x,
            label: capitalize(t.labels.kind[x]),
          }))}
          value={kind}
          onChange={setKind}
        />
      </Wide>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.kindNote}
      </Txt>

      <SectionLabel>{k.measure}</SectionLabel>
      <Wide>
        <Segments
          options={[
            { value: 'reps', label: k.byReps },
            { value: 'tiempo', label: k.byTime },
          ]}
          value={measure}
          onChange={setMeasure}
        />
      </Wide>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.measureNote}
      </Txt>

      <SectionLabel>{k.firstVariant}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(EQUIPMENT) as Equipment[]).map((e) => (
          <Chip key={e} label={t.labels.equipment[e]} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
      <View style={{ marginTop: 18 }}>
        <Field
          wide
          label={k.variantName}
          placeholder={t.labels.equipment[equipment]}
          value={variantName}
          onChangeText={setVariantName}
        />
      </View>
      <View style={{ marginTop: 14, marginRight: -space.md }}>
        <UnitRow
          label={isMachine(equipment) ? t.catalog.sheet.machineUses : t.catalog.sheet.weightIn}
          value={unit}
          onChange={setUnit}
        />
      </View>

      <Wide style={{ marginTop: 26 }}>
        <Button title={k.save} disabled={!canSave} onPress={save} />
      </Wide>

      <LeaveDialog
        visible={guard.asking}
        problem={name.trim() && muscle ? null : t.common.leave.incomplete}
        busy={saving}
        onSave={save}
        onDiscard={() => guard.leave(() => router.back())}
        onStay={guard.stay}
      />
    </ScrollView>
  );
}
