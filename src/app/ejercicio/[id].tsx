import { Icon } from '@/ui/icon';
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
import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { BodyOfExercise } from '@/ui/body-mini';
import { DeleteExercise } from '@/ui/delete-exercise';
import { NewVariantForm } from '@/ui/new-variant';
import { Button, Chip, ScreenTitle, Segments, Txt } from '@/ui/primitives';
import { RenameDialog } from '@/ui/rename-dialog';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { VariantCard } from '@/ui/variant-card';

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
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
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
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: exercise.name }} />

      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <View style={{ flex: 1 }}>
          <Txt muted>
            {t.labels.zones[zoneOf(exercise.primaryMuscle)]}, {t.labels.kind[exercise.kind].toLowerCase()}
          </Txt>
          <ScreenTitle room={184} style={{ marginTop: space.xs, marginBottom: space.md }}>
            {exercise.name}
          </ScreenTitle>
          <Txt style={{ color: c.textSoft }}>{k.main(t.labels.muscles[exercise.primaryMuscle])}</Txt>
          {exercise.secondaryMuscles.length > 0 ? (
            <Txt style={{ color: c.textSoft }}>
              {k.also(exercise.secondaryMuscles.map((m) => t.labels.muscles[m]).join(', '))}
            </Txt>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.catalog.rename.exerciseA11y}
            onPress={() => setRenaming('exercise')}
            style={({ pressed }) => ({
              minHeight: touch,
              marginTop: space.sm,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              opacity: pressed ? 0.6 : 1,
            })}>
            <Icon name="edit" size={22} />
            <Txt style={{ fontWeight: '600' }}>{t.catalog.rename.change}</Txt>
          </Pressable>
        </View>
        <BodyOfExercise main={exercise.primaryMuscle} others={exercise.secondaryMuscles} />
      </View>

      <Txt accessibilityRole="header" variant="heading" style={{ marginTop: space.lg, marginBottom: space.md }}>
        {k.variant}
      </Txt>
      {variants.length > 1 ? (
        <View style={{ marginBottom: space.md, marginHorizontal: -space.md }}>
          <VariantPicker variants={variants} shown={shown?.id} onPick={setChosen} />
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
          <Button kind="secondary" icon="add" title={k.addVariant} onPress={() => setAdding(true)} />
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

/** Dos o tres con nombres cortos caben en una barra; si no, van en varias filas. */
function VariantPicker({
  variants,
  shown,
  onPick,
}: {
  variants: Variant[];
  shown?: string;
  onPick: (id: string) => void;
}) {
  if (variants.length <= 3 && variants.reduce((n, v) => n + v.name.length, 0) <= 30) {
    return (
      <Segments
        options={variants.map((v) => ({ value: v.id, label: v.name }))}
        value={shown ?? null}
        onChange={onPick}
      />
    );
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.md }}>
      {variants.map((v) => (
        <Chip key={v.id} label={v.name} selected={v.id === shown} onPress={() => onPick(v.id)} />
      ))}
    </View>
  );
}
