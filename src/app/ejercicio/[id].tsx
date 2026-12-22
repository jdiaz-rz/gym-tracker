import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import {
  addVariant,
  getExercise,
  setDefaultVariant,
  setVariantDumbbellPair,
  setVariantIncrement,
  setVariantUnit,
} from '@/db/catalog';
import { originalExerciseName, originalVariantName } from '@/db/factory-names';
import { renameExercise, renameVariant } from '@/db/rename';
import { type VariantHistory, getVariantHistory } from '@/db/session';
import { zoneOf } from '@/domain/anatomy';
import { EQUIPMENT, type Equipment, type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { shortDate, summarizeSets } from '@/domain/logging';
import { type WeightUnit, otherUnit } from '@/domain/units';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { DeleteExercise } from '@/ui/delete-exercise';
import { DeleteVariant } from '@/ui/delete-variant';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { MachineBlock } from '@/ui/machine-3d';
import { Button, Card, Chip, Field, SectionLabel, Txt } from '@/ui/primitives';
import { RenameDialog } from '@/ui/rename-dialog';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { IconButton } from '@/ui/today-editor';

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const [data, setData] = useState<{
    exercise: Exercise;
    variants: Variant[];
    history: Record<string, VariantHistory>;
  } | null>(null);
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<'exercise' | 'variant' | null>(null);
  // Variante que se está viendo; sin elegir, la por defecto.
  const [chosen, setChosen] = useState<string | null>(null);

  const load = useCallback(() => {
    (async () => {
      const found = await getExercise(db, id);
      if (!found) return;
      const entries = await Promise.all(
        found.variants.map(async (v) => [v.id, await getVariantHistory(db, v.id)] as const),
      );
      setData({ ...found, history: Object.fromEntries(entries) });
    })();
  }, [db, id]);

  // Al volver de anotar series, el máximo y la última vez se actualizan.
  useFocusEffect(load);

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { exercise, variants, history } = data;
  const closeRename = () => {
    setRenaming(null);
    load();
  };
  const shown = variants.find((v) => v.id === chosen) ?? variants.find((v) => v.isDefault) ?? variants[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: exercise.name }} />

      <Txt variant="label" muted>
        {t.labels.zones[zoneOf(exercise.primaryMuscle)]} · {t.labels.kind[exercise.kind]}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs }}>
        <Txt variant="title" style={{ flex: 1 }}>
          {exercise.name}
        </Txt>
        <IconButton icon="pencil" label={t.catalog.rename.exerciseA11y} onPress={() => setRenaming('exercise')} />
      </View>
      <Txt muted style={{ marginTop: space.sm }}>
        {k.main(t.labels.muscles[exercise.primaryMuscle])}
        {exercise.secondaryMuscles.length > 0
          ? k.also(exercise.secondaryMuscles.map((m) => t.labels.muscles[m]).join(', '))
          : ''}
      </Txt>

      <SectionLabel>{k.variant}</SectionLabel>
      {variants.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.md }}>
          {variants.map((v) => (
            <Chip key={v.id} label={v.name} selected={v.id === shown?.id} onPress={() => setChosen(v.id)} />
          ))}
        </View>
      ) : null}
      <View style={{ gap: space.md }}>
        {(shown ? [shown] : []).map((v) => (
          <VariantCard
            key={`${v.id}:${v.increment}`}
            variant={v}
            history={history[v.id]}
            onRename={() => setRenaming('variant')}
            onDeleted={v.isCustom && variants.length > 1 ? load : null}
            onMakeDefault={async () => {
              await setDefaultVariant(db, exercise.id, v.id);
              load();
            }}
            onUnit={async (unit) => {
              await setVariantUnit(db, v, unit);
              load();
            }}
            onIncrement={async (inc) => {
              await setVariantIncrement(db, v.id, inc);
              load();
            }}
            onPair={async (pair) => {
              await setVariantDumbbellPair(db, v.id, pair);
              load();
            }}
          />
        ))}
      </View>

      <View style={{ marginTop: space.lg }}>
        {adding ? (
          <NewVariantForm
            onCancel={() => setAdding(false)}
            onSave={async (input) => {
              setChosen(await addVariant(db, exercise.id, input));
              setAdding(false);
              load();
            }}
          />
        ) : (
          <Button kind="secondary" title={k.addVariant} onPress={() => setAdding(true)} />
        )}
      </View>
      {exercise.isCustom ? <DeleteExercise id={exercise.id} name={exercise.name} /> : null}

      {renaming === 'exercise' ? (
        <RenameDialog
          title={t.catalog.rename.exercise}
          current={exercise.name}
          original={originalExerciseName(exercise.id)}
          onSave={(name) => renameExercise(db, exercise.id, name)}
          onClose={closeRename}
        />
      ) : null}
      {renaming === 'variant' && shown ? (
        <RenameDialog
          title={t.catalog.rename.variant}
          current={shown.name}
          original={originalVariantName(shown.id)}
          warning={(name) => {
            const helps = isAssisted({ id: shown.id, name });
            if (helps === isAssisted(shown)) return null;
            return helps ? t.catalog.rename.nowHelps : t.catalog.rename.noLongerHelps;
          }}
          onSave={(name) => renameVariant(db, shown.id, name)}
          onClose={closeRename}
        />
      ) : null}
    </ScrollView>
  );
}

function VariantCard({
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
  const [inc, setInc] = useState(String(v.increment));

  const commitIncrement = () => {
    const n = Number(inc.replace(',', '.'));
    if (Number.isFinite(n) && n > 0) onIncrement(n);
    else setInc(String(v.increment));
  };

  return (
    <Card style={{ padding: space.lg, gap: space.md, borderColor: v.isDefault ? c.accent : c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '700' }}>{v.name}</Txt>
          <Txt variant="small" muted>
            {[
              v.name !== EQUIPMENT[v.equipment] && v.name !== t.labels.equipment[v.equipment]
                ? t.labels.equipment[v.equipment]
                : null,
              v.isDefault ? k.isDefault : null,
            ]
              .filter(Boolean)
              .join(' · ') || ' '}
          </Txt>
        </View>
        <IconButton icon="pencil" label={t.catalog.rename.variantA11y} onPress={onRename} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={v.isDefault ? k.defaultVariant : k.makeDefault}
          onPress={onMakeDefault}
          disabled={v.isDefault}
          style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons
            name={v.isDefault ? 'star' : 'star-outline'}
            size={22}
            color={v.isDefault ? c.accent : c.textFaint}
          />
        </Pressable>
      </View>

      <HistoryLines history={history} unit={v.unit} assisted={isAssisted(v)} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Txt variant="small" muted style={{ width: 92 }}>
          {k.machineUses}
        </Txt>
        <Chip label="kg" selected={v.unit === 'kg'} onPress={() => onUnit('kg')} />
        <Chip label="lb" selected={v.unit === 'lb'} onPress={() => onUnit('lb')} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Txt variant="small" muted style={{ width: 92 }}>
          {k.minStep}
        </Txt>
        <View style={{ width: 90 }}>
          <Field
            value={inc}
            onChangeText={setInc}
            onEndEditing={commitIncrement}
            onBlur={commitIncrement}
            keyboardType="decimal-pad"
            accessibilityLabel={k.minStepA11y}
          />
        </View>
        <Txt muted>{v.unit}</Txt>
      </View>

      {v.equipment === 'mancuernas' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Txt variant="small" muted style={{ width: 92 }}>
            {k.uses}
          </Txt>
          <Chip label={k.twoDumbbells} selected={v.dumbbellPair} onPress={() => onPair(true)} />
          <Chip label={k.oneDumbbell} selected={!v.dumbbellPair} onPress={() => onPair(false)} />
        </View>
      ) : null}

      <MachineBlock variantId={v.id} />
      {onDeleted ? <DeleteVariant id={v.id} name={v.name} onDeleted={onDeleted} /> : null}
    </Card>
  );
}

function NewVariantForm({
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
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [busy, setBusy] = useState(false);
  const guard = useLeaveGuard(name.trim() !== '');
  const save = async () => {
    setBusy(true);
    await onSave({ name, equipment, unit });
    if (guard.asking) guard.leave(() => {});
  };

  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Field label={k.name} placeholder={k.variantExample} value={name} onChangeText={setName} autoFocus />
      <Txt variant="label" muted>
        {k.equipment}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(EQUIPMENT) as Equipment[]).map((e) => (
          <Chip key={e} label={t.labels.equipment[e]} selected={equipment === e} onPress={() => setEquipment(e)} />
        ))}
      </View>
      <Txt variant="label" muted>
        {k.unit}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip label="kg" selected={unit === 'kg'} onPress={() => setUnit('kg')} />
        <Chip label="lb" selected={unit === 'lb'} onPress={() => setUnit('lb')} />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button kind="secondary" title={t.common.cancel} onPress={onCancel} />
        </View>
        <View style={{ flex: 1 }}>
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
    </Card>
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
      <Txt variant="small" style={{ color: c.textFaint }}>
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
    <View style={{ gap: space.sm }}>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', gap: space.sm }}>
          <Txt variant="small" muted style={{ width: 92, paddingTop: 2 }}>
            {r.label}
          </Txt>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: '700' }}>{summarizeSets(r.sets, unit, t)}</Txt>
            <Txt variant="small" muted>
              {summarizeSets(r.sets, other, t)} · {shortDate(r.date, t)}
            </Txt>
          </View>
        </View>
      ))}
    </View>
  );
}
