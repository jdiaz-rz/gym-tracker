import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import {
  addVariant,
  getExercise,
  setDefaultVariant,
  setVariantDumbbellPair,
  setVariantIncrement,
  setVariantMax,
  setVariantUnit,
} from '@/db/catalog';
import { originalExerciseName, originalVariantName } from '@/db/factory-names';
import { loadPastDays, loadWorks } from '@/db/exercise-order';
import { setVariantBrand } from '@/db/machine-ease';
import { plateauFor } from '@/db/plateau';
import { listBodyWeights } from '@/db/profile';
import { type GoalView, deloadDates, getVariantSets, listGoals } from '@/db/progress';
import { renameExercise, renameVariant } from '@/db/rename';
import { variantWarmups } from '@/db/warmup';
import { adviseLoad } from '@/domain/advice';
import { zoneOf } from '@/domain/anatomy';
import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { type PastDay, comparableDays, tiredBefore } from '@/domain/exercise-order';
import { localDate } from '@/domain/logging';
import type { BodyWeight } from '@/domain/profile';
import { type HistSet, bodyFor, ruleFor, sessionsOf } from '@/domain/records';
import { type ScheduledExercise, proposedOption } from '@/domain/routine';
import type { Work } from '@/domain/short-day';
import type { WarmupSet } from '@/domain/warmup';
import { addDays } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { BodyOfExercise } from '@/ui/body-mini';
import { CustomExerciseButtons } from '@/ui/delete-exercise';
import { ExerciseProgress } from '@/ui/exercise-progress';
import { Icon } from '@/ui/icon';
import { NewVariantForm } from '@/ui/new-variant';
import { PageTabs } from '@/ui/page-tabs';
import { Pages } from '@/ui/pages';
import { Wide } from '@/ui/pieces';
import { Button, ScreenTitle, Txt } from '@/ui/primitives';
import { Chip, Segments } from '@/ui/segments';
import { RenameDialog } from '@/ui/rename-dialog';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useBody } from '@/ui/use-body';
import { usePlateaus } from '@/ui/use-plateaus';
import { useWeek } from '@/ui/use-week';
import { VariantCard } from '@/ui/variant-card';
import { useFail } from '@/ui/use-fail';

type Page = 'ficha' | 'progreso';

type Data = {
  exercise: Exercise;
  /** Borrado, pero con series: solo se ve su progreso. */
  archived: boolean;
  /** Con las borradas que tienen series: su historial se sigue viendo. */
  variants: Variant[];
  sets: Record<string, HistSet[]>;
  warmups: Record<string, WarmupSet[]>;
  goals: GoalView[];
  weights: BodyWeight[];
  deloads: Set<string>;
  works: Map<string, Work>;
  /** Por variante: en qué momento del entreno se hizo cada día. */
  past: Record<string, PastDay[]>;
};

// Un ejercicio en dos páginas: la ficha (su máquina y sus ajustes) y el progreso de la variante elegida. Desde la
// pestaña Progreso y el historial se abre en la segunda (`pagina`).
export default function ExerciseScreen() {
  const params = useLocalSearchParams<{ id: string; variante?: string; pagina?: Page }>();
  const { id } = params;
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const { state: weekState } = useWeek();
  const { body } = useBody();
  const { plateaus, reload: reloadPlateaus } = usePlateaus(weekState, body);
  const [data, setData] = useState<Data | null>(null);
  /** Se borró, o el enlace es viejo. */
  const [missing, setMissing] = useState(false);
  const [page, setPage] = useState<Page>(params.pagina === 'progreso' ? 'progreso' : 'ficha');
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<'exercise' | 'variant' | null>(null);
  // Variante que se está viendo; sin elegir, la por defecto.
  const [chosen, setChosen] = useState<string | null>(params.variante ?? null);

  const fail = useFail();
  const load = useCallback(() => {
    (async () => {
      const found = await getExercise(db, id, true);
      if (!found) return setMissing(true);
      const byVariant = async <T,>(read: (variantId: string) => Promise<T>) =>
        Object.fromEntries(await Promise.all(found.variants.map(async (v) => [v.id, await read(v.id)] as const)));
      const goals = await listGoals(db);
      const works = await loadWorks(db);
      const before = addDays(localDate(new Date()), 1);
      setData({
        ...found,
        sets: await byVariant((v) => getVariantSets(db, v)),
        warmups: await byVariant((v) => variantWarmups(db, v)),
        goals: goals.filter((g) => g.exercise.id === id),
        weights: await listBodyWeights(db),
        deloads: await deloadDates(db),
        works,
        past: Object.fromEntries(
          await Promise.all(
            found.variants.map(async (v) => {
              const what = { variantId: v.id, exerciseId: id, before, assisted: isAssisted(v) };
              return [v.id, await loadPastDays(db, what, works)] as const;
            }),
          ),
        ),
      });
      setVersion((n) => n + 1);
    })().catch(fail);
  }, [db, id, fail]);

  // Al volver de anotar series, la última vez y la gráfica se actualizan.
  useFocusEffect(load);

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        <Txt muted>{missing ? k.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { exercise, archived } = data;
  const inProgress = archived || page === 'progreso';
  const current = data.variants.filter((v) => !v.archived);
  const variants = inProgress ? data.variants.filter((v) => !v.archived || data.sets[v.id].length > 0) : current;
  const shown = variants.find((v) => v.id === chosen) ?? variants.find((v) => v.isDefault) ?? variants[0];
  const closeRename = () => {
    setRenaming(null);
    load();
  };

  // Lo que toca la próxima vez, con las repeticiones y series de la rutina. Las descargas no cuentan.
  const hasThis = (e: ScheduledExercise) => e.options.some((o) => o.exerciseId === id);
  const homeDay = weekState?.routine.days.find((d) => d.exercises.some(hasThis));
  const scheduled = homeDay?.exercises.find(hasThis);
  const adviceOf = (v: Variant) => {
    if (!scheduled || !body || archived || v.archived) return null;
    const sessions = sessionsOf(data.sets[v.id]).filter((s) => !data.deloads.has(s.date));
    // Se compara con un día en que se hizo donde lo tiene la rutina: de primero no rinde igual que después de otros.
    const planned = homeDay!.exercises.slice(0, homeDay!.exercises.indexOf(scheduled));
    const tired = tiredBefore([...planned.map((e) => proposedOption(e).exerciseId), id], id, data.works);
    const { days, order } = comparableDays(data.past[v.id], tired, localDate(new Date()), isAssisted(v));
    const on = (day?: PastDay) => sessions.find((s) => s.date === day?.date)?.sets;
    const advised = adviseLoad({
      variant: v,
      scheduled,
      previous: on(days[0]) ?? sessions.at(-1)?.sets ?? [],
      beforeLast: on(days[1]) ?? [],
      order,
      bodyKg: bodyFor(ruleFor(v, id, data.weights), localDate(new Date())),
      deload: weekState?.week.deload ?? null,
      flag: body.flags[id],
      plateau: plateauFor(plateaus, v.id),
    });
    return advised && !advised.avoid ? advised.advice : null;
  };

  // Las dos páginas quedan armadas, y en la ficha no van las variantes borradas.
  const shownCard = current.find((v) => v.id === shown?.id) ?? current.find((v) => v.isDefault) ?? current[0];
  const sheet = (
    <>
      {shownCard ? (
        <VariantCard
          key={shownCard.id}
          variant={shownCard}
          sets={data.sets[shownCard.id]}
          onProgress={() => setPage('progreso')}
          onRename={() => setRenaming('variant')}
          onDeleted={shownCard.isCustom && current.length > 1 ? load : null}
          onMakeDefault={async () => {
            await setDefaultVariant(db, exercise.id, shownCard.id);
            load();
          }}
          onUnit={async (unit) => {
            await setVariantUnit(db, shownCard, unit);
            load();
          }}
          onIncrement={async (inc) => {
            await setVariantIncrement(db, shownCard.id, inc);
            load();
          }}
          onMax={(maxLoad) => {
            // Como la marca: con cada tecla, sin volver a leer todo.
            setData({ ...data, variants: data.variants.map((v) => (v.id === shownCard.id ? { ...v, maxLoad } : v)) });
            setVariantMax(db, shownCard.id, maxLoad);
          }}
          onPair={async (pair) => {
            await setVariantDumbbellPair(db, shownCard.id, pair);
            load();
          }}
          onBrand={(brand) => {
            // Sin volver a leer todo: se guarda con cada letra.
            setData({ ...data, variants: data.variants.map((v) => (v.id === shownCard.id ? { ...v, brand } : v)) });
            setVariantBrand(db, shownCard.id, brand);
          }}
          version={version}
        />
      ) : null}
      <View style={{ marginTop: space.sm }}>
        {adding ? (
          <NewVariantForm
            variants={current}
            current={shownCard}
            onCancel={() => setAdding(false)}
            onSave={async (input) => {
              setChosen(await addVariant(db, exercise.id, input));
              setAdding(false);
              load();
            }}
          />
        ) : (
          <Wide>
            <Button kind="secondary" icon="add" title={k.addVariant} onPress={() => setAdding(true)} />
          </Wide>
        )}
      </View>
      {exercise.isCustom ? (
        <CustomExerciseButtons id={exercise.id} name={exercise.name} onRename={() => setRenaming('exercise')} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.catalog.rename.exerciseA11y}
          onPress={() => setRenaming('exercise')}
          style={({ pressed }) => ({
            minHeight: touch,
            marginTop: space.sm,
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            opacity: pressed ? 0.6 : 1,
          })}>
          <Icon name="edit" size={22} />
          <Txt style={{ fontWeight: '600' }}>{t.catalog.rename.change}</Txt>
        </Pressable>
      )}
    </>
  );
  const progress = shown ? (
    <ExerciseProgress
      exercise={exercise}
      variant={shown}
      sets={data.sets[shown.id]}
      warmups={data.warmups[shown.id]}
      goal={data.goals.find((g) => g.variant.id === shown.id)}
      weights={data.weights}
      deloads={data.deloads}
      advice={adviceOf(shown)}
      slot={homeDay && scheduled ? { dayId: homeDay.id, exId: scheduled.id } : null}
      onPlateau={reloadPlateaus}
    />
  ) : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <Stack.Screen options={{ title: exercise.name }} />

      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <View style={{ flex: 1 }}>
          <Txt muted>
            {t.labels.zones[zoneOf(exercise.primaryMuscle)]}, {t.labels.kind[exercise.kind].toLowerCase()}
          </Txt>
          <ScreenTitle room={204} style={{ marginTop: space.xs, marginBottom: space.md }}>
            {exercise.name}
          </ScreenTitle>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {k.main(t.labels.muscles[exercise.primaryMuscle])}
          </Txt>
          {exercise.secondaryMuscles.length > 0 ? (
            <Txt variant="small" style={{ color: c.textSoft }}>
              {k.also(exercise.secondaryMuscles.map((m) => t.labels.muscles[m]).join(', '))}
            </Txt>
          ) : null}
          {exercise.isCustom ? (
            <Txt variant="small" style={{ color: c.textSoft }}>
              {k.yours}
            </Txt>
          ) : null}
        </View>
        <BodyOfExercise small main={exercise.primaryMuscle} others={exercise.secondaryMuscles} />
      </View>

      {archived ? null : (
        <PageTabs
          options={(['ficha', 'progreso'] as const).map((p) => ({ value: p, label: t.progress.exercise.pages[p] }))}
          value={page}
          onChange={setPage}
        />
      )}

      <View
        style={{
          marginTop: 18,
          marginBottom: variants.length > 1 || inProgress ? space.sm : 0,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: space.sm,
        }}>
        {variants.length === 2 ? (
          <Wide style={{ flex: 1 }}>
            <Segments
              options={variants.map((v) => ({ value: v.id, label: v.name }))}
              value={shown?.id ?? ''}
              onChange={setChosen}
            />
          </Wide>
        ) : variants.length > 2 ? (
          variants.map((v) => (
            <Chip key={v.id} label={v.name} selected={v.id === shown?.id} onPress={() => setChosen(v.id)} />
          ))
        ) : inProgress ? (
          <Txt muted>{shown?.name}</Txt>
        ) : null}
      </View>

      <Pages<Page>
        value={inProgress ? 'progreso' : 'ficha'}
        pages={[
          ...(archived ? [] : [{ value: 'ficha' as const, content: sheet }]),
          { value: 'progreso', early: true, content: progress },
        ]}
      />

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
