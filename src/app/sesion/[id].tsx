import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, ScrollView, Vibration, View } from 'react-native';

import { useT } from '@/i18n';
import { type LogState, addSet, deleteSet, loadLogState, updateSet } from '@/db/session';
import { getSetting } from '@/db/settings';
import { FIRST_REPS_HINT, loadText, localDate, proposedLoadKg, shortDate, summarizeSets } from '@/domain/logging';
import { deloadExercise, deloadSuggestion } from '@/domain/deload';
import { epley, suggestLoad } from '@/domain/progression';
import { bestOf, isNewRecord } from '@/domain/records';
import { restsAfter } from '@/domain/rest';
import { type RoutineDay, formatRest } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyTotal } from '@/ui/body-total';
import { MachineCard } from '@/ui/machine-card';
import { Button, Card, Chip, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RestControl } from '@/ui/rest-control';
import { useRestTimer } from '@/ui/rest-timer';
import { SuggestionCard } from '@/ui/suggestion-card';
import { ARROWS, COL, GAP, SetRow, type SetValues } from '@/ui/set-row';
import { TodayNoticeBanner, useTodayNotice } from '@/ui/today-notice';
import { TodayPlanCard } from '@/ui/today-plan';
import { useWeek } from '@/ui/use-week';

// Hoja para anotar las series de un ejercicio programado de hoy. `id` es el del ejercicio programado.
export default function LogScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const rest = useRestTimer();
  const t = useT();
  const k = t.session.sheet;
  // El ejercicio se busca en la lista de hoy, con sus cambios (series, reemplazos, sumados, agregados).
  const { state: weekState, reload: reloadWeek } = useWeek();
  // Cambios solo de hoy desde esta hoja (series, repeticiones, esfuerzo, descanso), con la opción de la rutina.
  const edits = useTodayNotice(weekState, reloadWeek);
  const todayDay = weekState?.week.todayDay ?? null;
  const date = localDate(new Date());

  const found = findScheduled(todayDay, id);

  const [pick, setPick] = useState<{ exerciseId?: string; variantId?: string }>({});
  const [state, setState] = useState<LogState | null>(null);
  const [version, setVersion] = useState(0);
  // Ajuste: poner ya el peso sugerido (por defecto) o solo mostrarlo con un botón "Usar".
  const [prefill, setPrefill] = useState(true);
  const [acceptedFor, setAcceptedFor] = useState<string | null>(null);
  // Nuevo récord de la última serie guardada (fuerza estimada en kg), para el aviso.
  const [record, setRecord] = useState<{ variantId: string; kg: number; beforeKg: number } | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'suggest_prefill').then((v) => setPrefill(v !== '0'));
    }, [db]),
  );
  const reload = () => setVersion((v) => v + 1);

  useFocusEffect(
    useCallback(() => {
      const scheduled = findScheduled(todayDay, id)?.ex;
      // `version` cambia al guardar o borrar una serie y fuerza esta recarga.
      if (!scheduled || version < 0) return;
      let alive = true;
      loadLogState(db, scheduled, date, pick).then((s) => alive && setState(s));
      return () => {
        alive = false;
      };
    }, [db, todayDay, id, date, pick, version]),
  );

  if (!found || !state) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{weekState === null || (weekState && !found) ? k.notToday : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { ex, day, partner } = found;
  const { exercise, variants, variant, today, previous, beforeLast, earlierBestKg } = state;
  const deload = weekState?.week.deload ?? null;
  const suggestion = deload
    ? deloadSuggestion(previous, deload.mode, variant.increment, variant.unit)
    : suggestLoad({
        last: previous,
        beforeLast,
        repsMin: ex.repsMin,
        repsMax: ex.repsMax,
        plannedSets: ex.sets,
        increment: variant.increment,
        unit: variant.unit,
      });
  // El peso sugerido se pone en las series de hoy mientras no haya ninguna anotada.
  const useSuggested = suggestion !== null && today.length === 0 && (prefill || acceptedFor === variant.id);
  const unitOf = (variantId: string) => variants.find((v) => v.id === variantId)?.unit ?? variant.unit;
  const pending = Math.max(0, ex.sets - today.length);
  const inRoutine = weekState?.routine.days.flatMap((d) => d.exercises).find((e) => e.id === ex.id);
  // En descarga se compara con la rutina ya reducida: la descarga no es un cambio de hoy.
  const routineEx = inRoutine && deload ? deloadExercise(inRoutine) : inRoutine;
  const changeToday = (patch: Parameters<typeof edits.changeExercise>[1], text: string) =>
    edits.changeExercise(ex.id, patch, text);
  const showRir = ex.effort.kind === 'reserva';
  const loadHint =
    variant.equipment === 'peso_corporal'
      ? k.loadBodyweight
      : variant.dumbbellPair
        ? k.loadDumbbell
        : variant.equipment === 'barra' || variant.equipment === 'barra_ez'
          ? k.loadBarbell
          : null;

  const save = async (v: SetValues) => {
    // Se compara con lo mejor de antes de hoy y con las series de hoy ya anotadas en esta variante.
    const before = [
      ...today.filter((s) => s.variantId === variant.id),
      ...(earlierBestKg === null ? [] : [{ weightKg: earlierBestKg, reps: 1 }]),
    ];
    const beat = isNewRecord(v, before, earlierBestKg !== null);
    await addSet(db, {
      date,
      routineDayId: day.id,
      scheduledExerciseId: ex.adhoc ? null : ex.id,
      exerciseId: exercise.id,
      variantId: variant.id,
      ...v,
      deload: deload !== null,
    });
    setRecord(beat ? { variantId: variant.id, kg: epley(v.weightKg, v.reps), beforeKg: bestOf(before) ?? 0 } : null);
    if (beat && Platform.OS !== 'web') Vibration.vibrate([0, 80, 60, 80]);
    reload();
    if (rest.autostart && restsAfter(ex, day.exercises)) rest.start(ex, exercise.name);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          { padding: space.lg, paddingTop: edits.notice ? 96 : space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}
        keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: exercise.name }} />

        <Txt variant="title">{exercise.name}</Txt>
        <TodayPlanCard ex={ex} name={exercise.name} routineEx={routineEx} done={today.length} onChange={changeToday} />
        {ex.note ? (
          <Txt variant="small" style={{ color: c.textFaint, marginTop: space.xs }}>
            {ex.note}
          </Txt>
        ) : null}

        {restsAfter(ex, day.exercises) ? (
          <RestControl
            ex={ex}
            exerciseName={exercise.name}
            onChanged={(sec) => edits.offer(ex.id, k.restToday(exercise.name, formatRest(sec, sec, t)))}
          />
        ) : partner ? (
          <Txt variant="small" style={{ color: c.textFaint, marginTop: space.sm }}>
            {k.biserieNoRest(partner.options[0].exerciseName)}
          </Txt>
        ) : null}

        {ex.options.length > 1 ? (
          <>
            <SectionLabel>{ex.optionMode === 'alternar' ? k.alternate : k.pickOne}</SectionLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {ex.options.map((o) => (
                <Chip
                  key={o.exerciseId}
                  label={o.exerciseName}
                  selected={o.exerciseId === exercise.id}
                  onPress={() => setPick({ exerciseId: o.exerciseId })}
                />
              ))}
            </View>
          </>
        ) : null}

        {variants.length > 1 ? (
          <>
            <SectionLabel>{k.variant}</SectionLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {variants.map((v) => (
                <Chip
                  key={v.id}
                  label={v.name}
                  selected={v.id === variant.id}
                  onPress={() => setPick({ exerciseId: exercise.id, variantId: v.id })}
                />
              ))}
            </View>
          </>
        ) : null}

        <View style={{ marginTop: space.md }}>
          <MachineCard key={variant.id} variantId={variant.id} />
        </View>

        <Card style={{ marginTop: space.md, padding: space.lg, gap: space.xs }}>
          <Txt variant="label" muted>
            {k.previous}
            {previous.length > 0 ? ` · ${shortDate(previous[0].date, t)}` : ''}
          </Txt>
          <Txt style={{ fontWeight: '700' }}>
            {previous.length > 0 ? summarizeSets(previous, variant.unit, t) : k.firstTime}
          </Txt>
          {previous.length === 0 ? (
            <Txt variant="small" muted>
              {k.firstTimeHint}
            </Txt>
          ) : null}
        </Card>

        {suggestion ? (
          <SuggestionCard
            suggestion={suggestion}
            previous={previous}
            unit={variant.unit}
            repsMin={ex.repsMin}
            repsMax={ex.repsMax}
            plannedSets={ex.sets}
            perDumbbell={variant.dumbbellPair}
            applied={useSuggested || today.length > 0}
            onUse={() => setAcceptedFor(variant.id)}
          />
        ) : null}

        {record && record.variantId === variant.id ? (
          <Card
            accessibilityLiveRegion="polite"
            style={{
              marginTop: space.lg,
              padding: space.lg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderColor: c.accent,
            }}>
            <Ionicons name="trophy" size={28} color={c.warning} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '800' }}>{k.newRecord}</Txt>
              <Txt variant="small" muted>
                {k.recordDetail(
                  `${loadText(record.kg, variant.unit, t)} ${variant.unit}`,
                  `${loadText(record.beforeKg, variant.unit, t)} ${variant.unit}`,
                )}
              </Txt>
            </View>
          </Card>
        ) : null}

        <SectionLabel>{k.todaySets}</SectionLabel>
        <View style={{ flexDirection: 'row', gap: GAP, marginBottom: space.sm }}>
          <View style={{ width: COL.number }} />
          <Txt variant="small" muted style={{ width: COL.load, paddingRight: ARROWS, textAlign: 'center' }}>
            {k.load(variant.unit)}
          </Txt>
          <Txt variant="small" muted style={{ width: COL.reps, paddingRight: ARROWS, textAlign: 'center' }}>
            {k.reps}
          </Txt>
          {showRir ? (
            <Txt variant="small" muted style={{ width: COL.rir, textAlign: 'center' }}>
              {k.reserve}
            </Txt>
          ) : null}
        </View>

        <View style={{ gap: space.md }}>
          {today.map((s, i) => {
            const unit = unitOf(s.variantId);
            const other = s.variantId !== variant.id ? variants.find((v) => v.id === s.variantId) : undefined;
            return (
              <SetRow
                key={`${s.id}:${s.weightKg}:${s.reps}:${s.rir}`}
                number={i + 1}
                unit={unit}
                increment={(other ?? variant).increment}
                dumbbellPair={(other ?? variant).dumbbellPair}
                showRir={showRir}
                initial={{
                  load: loadText(s.weightKg, unit, t),
                  reps: String(s.reps),
                  rir: s.rir === null ? '' : String(s.rir),
                }}
                saved
                repsHint=""
                tag={other ? other.name : undefined}
                onSave={async (v) => {
                  await updateSet(db, s.id, v);
                  reload();
                }}
                onDelete={async () => {
                  await deleteSet(db, s.id);
                  reload();
                }}
              />
            );
          })}
          {Array.from({ length: pending }, (_, k) => {
            const n = today.length + k;
            const kg = useSuggested ? suggestion.weightKg : proposedLoadKg(previous, today, n);
            const load = kg !== null ? loadText(kg, variant.unit, t) : variant.equipment === 'peso_corporal' ? '0' : '';
            // Repeticiones de la vez anterior; si es la primera vez, las de la última serie de hoy o 10.
            // Si se sube de peso, las que estima la fuerza estimada.
            const hint =
              (useSuggested && suggestion.kind === 'subir' ? suggestion.expectedReps : null) ??
              previous[n]?.reps ??
              previous.at(-1)?.reps ??
              today.at(-1)?.reps ??
              FIRST_REPS_HINT;
            return (
              <SetRow
                key={`nueva:${variant.id}:${n}:${load}`}
                number={n + 1}
                unit={variant.unit}
                increment={variant.increment}
                dumbbellPair={variant.dumbbellPair}
                showRir={showRir}
                initial={{ load, reps: '', rir: '' }}
                saved={false}
                repsHint={String(hint)}
                onSave={save}
              />
            );
          })}
        </View>

        {loadHint ? (
          <Txt variant="small" style={{ color: c.textFaint, marginTop: space.md }}>
            {loadHint}
          </Txt>
        ) : null}
        <BodyTotal exerciseId={exercise.id} variant={variant} today={today} />

        <View style={{ marginTop: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Button
                kind="secondary"
                title={k.removeSet}
                disabled={ex.sets <= Math.max(1, today.length)}
                onPress={() => changeToday({ sets: ex.sets - 1 }, t.today.change.setsToday(exercise.name, ex.sets - 1))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                kind="secondary"
                title={k.addSet}
                onPress={() => {
                  const sets = Math.max(ex.sets, today.length) + 1;
                  changeToday({ sets }, t.today.change.setsToday(exercise.name, sets));
                }}
              />
            </View>
          </View>
          {partner ? (
            <Button
              kind="secondary"
              title={k.goToPartner(partner.options[0].exerciseName)}
              onPress={() => router.replace({ pathname: '/sesion/[id]', params: { id: partner.id } })}
            />
          ) : null}
          <Button
            kind="secondary"
            title={k.sheetOf(exercise.name, t.labels.equipment[variant.equipment])}
            onPress={() => router.push({ pathname: '/ejercicio/[id]', params: { id: exercise.id } })}
          />
        </View>
      </ScrollView>
      <TodayNoticeBanner notice={edits.notice} onRoutine={edits.toRoutine} onClose={() => edits.setNotice(null)} />
    </View>
  );
}

/** Busca el ejercicio en la lista de hoy y, si va en biserie, su pareja. */
function findScheduled(day: RoutineDay | null, id: string) {
  const ex = day?.exercises.find((e) => e.id === id);
  if (!day || !ex) return null;
  const partner =
    ex.supersetGroup === null
      ? undefined
      : day.exercises.find((o) => o.id !== ex.id && o.supersetGroup === ex.supersetGroup);
  return { day, ex, partner };
}
