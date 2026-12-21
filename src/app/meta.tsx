import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getExercise, getVariant } from '@/db/catalog';
import { deleteGoal, getGoal, heaviest, saveGoal } from '@/db/progress';
import type { Exercise, Variant } from '@/domain/catalog';
import { loadText, localDate, parseLoad } from '@/domain/logging';
import { addMonths } from '@/domain/records';
import { toKg } from '@/domain/units';
import { texts, useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ExercisePicker } from '@/ui/exercise-picker';
import { Button, Card, Chip, Field, SectionLabel, Txt } from '@/ui/primitives';

const QUICK = [
  { key: 'months3', months: 3 },
  { key: 'months6', months: 6 },
  { key: 'year1', months: 12 },
] as const;

/** Vuelve atrás; si se abrió la pantalla directamente (sin pantalla anterior), va a Progreso. */
const finish = () => (router.canGoBack() ? router.back() : router.replace('/progreso'));

function longDate(date: string, locale: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

// Crear o editar una meta: ejercicio y variante, carga a levantar y fecha límite.
export default function GoalScreen() {
  const { id, variante } = useLocalSearchParams<{ id?: string; variante?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.progress.goal;
  const today = localDate(new Date());

  const [exercise, setExercise] = useState<{ exercise: Exercise; variants: Variant[] } | null>(null);
  const [variant, setVariant] = useState<Variant | null>(null);
  const [maxKg, setMaxKg] = useState(0);
  const [target, setTarget] = useState('');
  // null = sin fecha límite.
  const [deadline, setDeadline] = useState<string | null>(addMonths(today, 12));
  const [picking, setPicking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loaded, setLoaded] = useState(!id && !variante);

  // Al abrir: la meta a editar, o la variante que viene de la ficha.
  useEffect(() => {
    let alive = true;
    (async () => {
      const goal = id ? await getGoal(db, id) : null;
      const v = await getVariant(db, goal?.variantId ?? variante ?? '');
      if (!alive) return;
      if (v) {
        setExercise(await getExercise(db, v.exerciseId));
        setVariant(v);
      }
      if (goal && v) {
        setTarget(loadText(goal.targetKg, v.unit, texts()));
        setDeadline(goal.deadline);
      }
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, [db, id, variante]);

  useEffect(() => {
    if (!variant) return;
    let alive = true;
    heaviest(db, variant.id).then((h) => alive && setMaxKg(h.kg));
    return () => {
      alive = false;
    };
  }, [db, variant]);

  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{t.today.screen.loading}</Txt>
      </View>
    );
  }

  if (picking || !exercise) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.lg }]}
        keyboardShouldPersistTaps="handled">
        <ExercisePicker
          title={k.which}
          onPick={async (e) => {
            const found = await getExercise(db, e.id);
            if (!found) return;
            setExercise(found);
            setVariant(found.variants.find((v) => v.isDefault) ?? found.variants[0] ?? null);
            setPicking(false);
          }}
          onCancel={() => (exercise ? setPicking(false) : finish())}
        />
      </ScrollView>
    );
  }

  const unit = variant?.unit ?? 'kg';
  const value = parseLoad(target);
  const targetKg = value === null ? null : toKg(value, unit);
  const valid = variant !== null && targetKg !== null && targetKg > 0 && (deadline === null || deadline > today);
  // Con − y + se parte de dentro de un año si estaba sin fecha.
  const base = deadline ?? addMonths(today, 12);

  const save = async () => {
    if (!valid || !variant || targetKg === null) return;
    await saveGoal(db, { id, variantId: variant.id, targetKg, deadline }, today);
    finish();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <SectionLabel>{k.exercise}</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '700' }}>{exercise.exercise.name}</Txt>
        {exercise.variants.length > 1 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {exercise.variants.map((v) => (
              <Chip key={v.id} label={v.name} selected={v.id === variant?.id} onPress={() => setVariant(v)} />
            ))}
          </View>
        ) : null}
        <Button kind="secondary" title={k.change} onPress={() => setPicking(true)} />
      </Card>

      <SectionLabel>{k.target(unit)}</SectionLabel>
      <Field
        value={target}
        onChangeText={setTarget}
        keyboardType="decimal-pad"
        placeholder={maxKg > 0 ? k.moreThan(loadText(maxKg, unit, t)) : k.example}
        accessibilityLabel={k.targetIn(unit)}
      />
      <Txt variant="small" muted style={{ marginTop: space.sm }}>
        {k.howReached}
        {maxKg > 0 ? k.heaviest(`${loadText(maxKg, unit, t)} ${unit}`) : ''}
        {variant?.dumbbellPair ? k.perDumbbell : ''}
      </Txt>
      {targetKg !== null && maxKg > 0 && targetKg <= maxKg ? (
        <Txt variant="small" style={{ color: c.warning, marginTop: space.xs }}>
          {k.alreadyDone}
        </Txt>
      ) : null}

      <SectionLabel>{k.deadline}</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Button
            kind="secondary"
            title="−"
            accessibilityLabel={k.monthBefore}
            disabled={deadline !== null && addMonths(deadline, -1) <= today}
            onPress={() => setDeadline(deadline === null ? base : addMonths(deadline, -1))}
          />
          <Txt style={{ flex: 1, textAlign: 'center', fontWeight: '700' }}>
            {deadline === null ? k.noDeadline : longDate(deadline, t.common.locale)}
          </Txt>
          <Button
            kind="secondary"
            title="+"
            accessibilityLabel={k.monthAfter}
            onPress={() => setDeadline(deadline === null ? base : addMonths(deadline, 1))}
          />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {QUICK.map((q) => (
            <Chip
              key={q.months}
              label={k[q.key]}
              selected={deadline === addMonths(today, q.months)}
              onPress={() => setDeadline(addMonths(today, q.months))}
            />
          ))}
          <Chip label={k.noDate} selected={deadline === null} onPress={() => setDeadline(null)} />
        </View>
        {deadline === null ? (
          <Txt variant="small" muted>
            {k.noPace}
          </Txt>
        ) : null}
      </Card>

      <View style={{ marginTop: space.xl, gap: space.md }}>
        <Button title={id ? k.saveChanges : k.create} disabled={!valid} onPress={save} />
        {id ? (
          <Button
            kind="secondary"
            title={confirmDelete ? k.confirmDelete : k.delete}
            onPress={async () => {
              if (!confirmDelete) return setConfirmDelete(true);
              await deleteGoal(db, id);
              finish();
            }}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
