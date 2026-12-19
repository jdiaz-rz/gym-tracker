import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { addExercise } from '@/db/catalog';
import { type Muscle, MUSCLES, ZONE_LABEL, ZONES, muscleLabel, zoneOf } from '@/domain/anatomy';
import { EQUIPMENT, type Equipment, type ExerciseKind } from '@/domain/catalog';
import type { WeightUnit } from '@/domain/units';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, Chip, Field, SectionLabel, Txt } from '@/ui/primitives';

export default function NewExerciseScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [kind, setKind] = useState<ExerciseKind>('aislamiento');
  const [equipment, setEquipment] = useState<Equipment>('maquina');
  const [variantName, setVariantName] = useState('');
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [saving, setSaving] = useState(false);

  const canSave = name.trim().length > 0 && muscle !== null && !saving;

  const save = async () => {
    if (!muscle) return;
    setSaving(true);
    const id = await addExercise(db, {
      name,
      primaryMuscle: muscle,
      kind,
      firstVariant: { name: variantName.trim() || EQUIPMENT[equipment], equipment, unit },
    });
    router.replace({ pathname: '/ejercicio/[id]', params: { id } });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <Field label="Nombre" placeholder="Ej. Remo Gironda" value={name} onChangeText={setName} />

      <SectionLabel>Músculo principal</SectionLabel>
      {ZONES.map((z) => (
        <View key={z} style={{ marginBottom: space.md }}>
          <Txt variant="small" muted style={{ marginBottom: space.xs }}>
            {ZONE_LABEL[z]}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {MUSCLES.filter((m) => zoneOf(m) === z).map((m) => (
              <Chip key={m} label={muscleLabel(m)} selected={muscle === m} onPress={() => setMuscle(m)} />
            ))}
          </View>
        </View>
      ))}

      <SectionLabel>Tipo</SectionLabel>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="Compuesto" selected={kind === 'compuesto'} onPress={() => setKind('compuesto')} />
        <Chip label="Aislamiento" selected={kind === 'aislamiento'} onPress={() => setKind('aislamiento')} />
      </View>
      <Txt variant="small" muted style={{ marginTop: space.xs }}>
        Compuesto: mueve varias articulaciones (press, remo). Aislamiento: una sola (curl, extensión).
      </Txt>

      <SectionLabel>Primera variante</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(EQUIPMENT) as Equipment[]).map((e) => (
          <Chip key={e} label={EQUIPMENT[e]} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
      <View style={{ marginTop: space.md }}>
        <Field
          label="Nombre de la variante (opcional)"
          placeholder={EQUIPMENT[equipment]}
          value={variantName}
          onChangeText={setVariantName}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, alignItems: 'center' }}>
        <Txt variant="small" muted>
          La máquina usa
        </Txt>
        <Chip label="kg" selected={unit === 'kg'} onPress={() => setUnit('kg')} />
        <Chip label="lb" selected={unit === 'lb'} onPress={() => setUnit('lb')} />
      </View>

      <View style={{ marginTop: space.xl }}>
        <Button title="Guardar ejercicio" disabled={!canSave} onPress={save} />
      </View>
    </ScrollView>
  );
}
