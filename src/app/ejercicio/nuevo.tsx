import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { addExercise } from '@/db/catalog';
import { type Muscle, MUSCLES, ZONES, zoneOf } from '@/domain/anatomy';
import { EQUIPMENT, type Equipment, type ExerciseKind } from '@/domain/catalog';
import type { WeightUnit } from '@/domain/units';
import { contentWidth, space, useTheme } from '@/theme';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Button, Chip, Field, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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
  const [equipment, setEquipment] = useState<Equipment>('maquina');
  const [variantName, setVariantName] = useState('');
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [saving, setSaving] = useState(false);

  const changed =
    name.trim() !== (params.nombre ?? '').trim() ||
    muscle !== null ||
    variantName.trim() !== '' ||
    kind !== 'aislamiento' ||
    equipment !== 'maquina' ||
    unit !== 'kg';
  const guard = useLeaveGuard(changed);
  const canSave = name.trim().length > 0 && muscle !== null && !saving;

  const save = async () => {
    if (!muscle) return;
    setSaving(true);
    const id = await addExercise(db, {
      name,
      primaryMuscle: muscle,
      kind,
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
      keyboardShouldPersistTaps="handled">
      <ScreenTitle>{t.titles.newExercise}</ScreenTitle>
      <Field label={t.catalog.sheet.name} placeholder={k.example} value={name} onChangeText={setName} />

      <SectionLabel>{k.muscle}</SectionLabel>
      {ZONES.map((z) => (
        <View key={z} style={{ marginBottom: space.md }}>
          <Txt variant="small" muted style={{ marginBottom: space.xs }}>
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
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip
          label={cap(t.labels.kind.compuesto)}
          selected={kind === 'compuesto'}
          onPress={() => setKind('compuesto')}
        />
        <Chip
          label={cap(t.labels.kind.aislamiento)}
          selected={kind === 'aislamiento'}
          onPress={() => setKind('aislamiento')}
        />
      </View>
      <Txt variant="small" muted style={{ marginTop: space.xs }}>
        {k.kindNote}
      </Txt>

      <SectionLabel>{k.firstVariant}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(EQUIPMENT) as Equipment[]).map((e) => (
          <Chip key={e} label={t.labels.equipment[e]} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
      <View style={{ marginTop: space.md }}>
        <Field
          label={k.variantName}
          placeholder={t.labels.equipment[equipment]}
          value={variantName}
          onChangeText={setVariantName}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, alignItems: 'center' }}>
        <Txt variant="small" muted>
          {t.catalog.sheet.machineUses}
        </Txt>
        <Chip label="kg" selected={unit === 'kg'} onPress={() => setUnit('kg')} />
        <Chip label="lb" selected={unit === 'lb'} onPress={() => setUnit('lb')} />
      </View>

      <View style={{ marginTop: space.xl }}>
        <Button title={k.save} disabled={!canSave} onPress={save} />
      </View>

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
