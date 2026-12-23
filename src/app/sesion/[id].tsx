import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, Vibration, View } from 'react-native';

import { useT } from '@/i18n';
import { type DayProgress, type LogState, addSet, getDayProgress, loadLogState } from '@/db/session';
import { settleDraft } from '@/db/set-draft';
import { getSetting } from '@/db/settings';
import { withRankUp } from '@/db/ranks';
import { isAssisted } from '@/domain/catalog';
import { localDate, shortDate, summarizeSets } from '@/domain/logging';
import { deloadExercise, deloadSuggestion } from '@/domain/deload';
import { adjustSuggestion, adviceFor } from '@/domain/discomfort';
import { suggestLoad } from '@/domain/progression';
import { type HistSet, bestSet, bodyFor, isNewRecord, strengthOf } from '@/domain/records';
import { PAIR_REST_SEC, nextSet, pairTurn, restsAfter } from '@/domain/rest';
import { formatRest } from '@/domain/routine';
import { findScheduled } from '@/domain/today';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyTotal } from '@/ui/body-total';
import { DiscomfortCard } from '@/ui/discomfort-card';
import { MachineBlock } from '@/ui/machine-3d';
import { Button, Card, Chip, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { RankUpCard, type RankUp, RecordCard, parseRankUp } from '@/ui/record-card';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RestButton, RestControl } from '@/ui/rest-control';
import { useRestTimer } from '@/ui/rest-timer';
import { SuggestionCard } from '@/ui/suggestion-card';
import type { SetValues } from '@/ui/set-row';
import { SetsTable } from '@/ui/sets-table';
import { TodayNoticeBanner, useTodayNotice } from '@/ui/today-notice';
import { TodayPlanCard } from '@/ui/today-plan';
import { useBody } from '@/ui/use-body';
import { scopedText, useBodyScope } from '@/ui/use-body-scope';
import { useJumpScroll } from '@/ui/use-jump-scroll';
import { useWeek } from '@/ui/use-week';

// Hoja para anotar las series de un ejercicio programado de hoy. `id` es el del ejercicio programado. `desde` llega al
// pasar solo desde el otro de la biserie, con su récord o su rango nuevo («pecho.oro») si acaba de sacar uno.
type SheetParams = { id: string; desde?: string; logro?: string; subio?: string };

export default function LogScreen() {
  const { id, desde, logro, subio } = useLocalSearchParams<SheetParams>();
  const arrived = parseRankUp(subio);
  const { scrollRef, onTouchStart, onSetsLayout } = useJumpScroll(desde !== undefined);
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
  const { body, reload: reloadBody } = useBody();
  const [scope] = useBodyScope();
  const date = localDate(new Date());

  const found = findScheduled(todayDay, id);

  const [pick, setPick] = useState<{ exerciseId?: string; variantId?: string }>({});
  const [state, setState] = useState<LogState | null>(null);
  const [progress, setProgress] = useState<DayProgress>({});
  const [repeats, setRepeats] = useState(false);
  const [version, setVersion] = useState(0);
  // Ajuste: poner ya el peso sugerido (por defecto) o solo mostrarlo con un botón "Usar".
  const [prefill, setPrefill] = useState(true);
  const [acceptedFor, setAcceptedFor] = useState<string | null>(null);
  // Nuevo récord de la última serie guardada y la mejor serie que tenía antes, para el aviso.
  type Lift = Pick<HistSet, 'weightKg' | 'reps'>;
  const [ranked, setRanked] = useState<RankUp | null>(null);
  const [record, setRecord] = useState<{ variantId: string; now: Lift; before: Lift } | null>(null);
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
      if (!todayDay || !scheduled || version < 0) return;
      let alive = true;
      Promise.all([loadLogState(db, scheduled, date, pick), getDayProgress(db, todayDay, date)]).then(([s, p]) => {
        if (!alive) return;
        setState(s);
        setProgress(p);
      });
      return () => {
        alive = false;
      };
    }, [db, todayDay, id, date, pick, version]),
  );

  if (!found || !state || !body) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{weekState === null || (weekState && !found) ? k.notToday : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { ex, day, partner } = found;
  const { exercise, variants, variant, today, previous, beforeLast, earlier, rule } = state;
  const deload = weekState?.week.deload ?? null;
  const place = {
    date,
    routineDayId: day.id,
    scheduledExerciseId: ex.adhoc ? null : ex.id,
    deload: deload !== null,
  };
  const flag = body.flags[exercise.id];
  // En una máquina asistida más peso es más ayuda: progresar es bajarlo.
  const assisted = isAssisted(variant);
  // En dominadas y fondos se cuenta el cuerpo si se sabe cuánto pesa.
  const bodyKg = bodyFor(rule, date);
  const bodyweight = variant.equipment === 'peso_corporal' ? { kg: bodyKg } : undefined;
  const normal = deload
    ? deloadSuggestion(previous, deload.mode, variant.increment, variant.unit, assisted)
    : suggestLoad({
        last: previous,
        beforeLast,
        repsMin: ex.repsMin,
        repsMax: ex.repsMax,
        plannedSets: ex.sets,
        increment: variant.increment,
        unit: variant.unit,
        assisted,
        bodyweight,
      });
  const suggestion = adjustSuggestion(normal, {
    previous,
    level: flag?.level ?? null,
    capKg: flag?.cap?.maxKg ?? null,
    increment: variant.increment,
    unit: variant.unit,
    assisted,
  });
  // Si lo mejor es no hacerlo hoy, no se sugiere un peso.
  const avoid = flag?.stop != null || (flag?.level != null && adviceFor(flag.level) === 'evitar');
  // El peso sugerido se pone en las series de hoy mientras no haya ninguna anotada.
  const useSuggested = suggestion !== null && today.length === 0 && (prefill || acceptedFor === variant.id);
  const inRoutine = weekState?.routine.days.flatMap((d) => d.exercises).find((e) => e.id === ex.id);
  // En descarga se compara con la rutina ya reducida: la descarga no es un cambio de hoy.
  const routineEx = inRoutine && deload ? deloadExercise(inRoutine) : inRoutine;
  const changeToday = (patch: Parameters<typeof edits.changeExercise>[1], text: string) =>
    edits.changeExercise(ex.id, patch, text);
  const loadHint = assisted
    ? t.assisted.loadHint
    : variant.equipment === 'peso_corporal'
      ? k.loadBodyweight
      : variant.dumbbellPair
        ? k.loadDumbbell
        : variant.equipment === 'barra' || variant.equipment === 'barra_ez'
          ? k.loadBarbell
          : null;

  const recordText = (now: Lift, before: Lift) => {
    const [a, b] = [now, before].map((s) => strengthOf(s, rule, date));
    if (a !== null && b !== null) {
      const text = (kg: number) => scopedText(kg, bodyKg, scope, variant.unit, t);
      return k.recordDetail(text(a), text(b));
    }
    const sets = (s: Lift) => summarizeSets([s], variant.unit, t);
    return (assisted ? t.assisted : t.added).record(sets(now), sets(before));
  };

  // En biserie el descanso es del último de los dos; entre uno y otro, el botón da solo una pausa corta.
  const pair = pairTurn(day.exercises, progress, ex.id);
  const brief = !!pair?.between && !repeats;
  /** Descansa y deja dicho qué serie sigue: otra de este ejercicio, la de su pareja o la del siguiente. */
  const beginRest = (done: DayProgress, short: boolean) =>
    rest.start(pair?.last ?? ex, nextSet(day.exercises, done, ex.id), short ? PAIR_REST_SEC : undefined);
  const goTo = (to: string, params: Omit<SheetParams, 'id'> = {}) =>
    router.replace({ pathname: '/sesion/[id]', params: { id: to, ...params } });

  const save = async (v: SetValues, key: string) => {
    // Se compara con lo mejor de antes de hoy y con las series de hoy ya anotadas en esta variante.
    const before = [...earlier, ...today.filter((s) => s.variantId === variant.id)];
    const best = isNewRecord(v, before, earlier.length > 0, rule, date) ? bestSet(before, rule, date) : null;
    const rank = await withRankUp(db, variant.id, exercise.primaryMuscle, () =>
      addSet(db, { ...place, exerciseId: exercise.id, variantId: variant.id, ...v }),
    );
    setRanked(rank ? { muscle: exercise.primaryMuscle, rank } : null);
    await settleDraft(db, date, { key, slotId: ex.id, exerciseId: exercise.id }, today.length);
    setRecord(best ? { variantId: variant.id, now: v, before: best } : null);
    if ((best || rank) && Platform.OS !== 'web') Vibration.vibrate([0, 80, 60, 80]);
    const done = await getDayProgress(db, day, date);
    const now = pairTurn(day.exercises, done, ex.id);
    // Si al otro ya le llevaba series de ventaja, le vuelve a tocar a este: ahí sí va el descanso completo.
    const again = now?.turn === ex.id;
    setRepeats(again);
    if (rest.autostart && (!now?.between || again)) beginRest(done, false);
    // En biserie se pasa solo al que le toca; al terminarla, se queda aquí.
    if (!now?.turn || again) return reload();
    goTo(now.turn, {
      desde: ex.id,
      logro: best ? `${exercise.name}: ${recordText(v, best)}` : undefined,
      subio: rank ? `${exercise.primaryMuscle}.${rank}` : undefined,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        ref={scrollRef}
        onTouchStart={onTouchStart}
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          { padding: space.xl, paddingTop: edits.notice ? 96 : space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}
        keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: exercise.name }} />

        <ScreenTitle>{exercise.name}</ScreenTitle>
        <TodayPlanCard ex={ex} name={exercise.name} routineEx={routineEx} done={today.length} onChange={changeToday} />
        {ex.note ? (
          <Txt variant="small" style={{ color: c.textFaint, marginTop: space.xs }}>
            {ex.note}
          </Txt>
        ) : null}

        <DiscomfortCard
          key={exercise.id}
          exercise={exercise}
          body={body}
          assisted={assisted}
          onSwap={
            today.length
              ? undefined
              : async (e) => {
                  setPick({});
                  await changeToday(
                    { exerciseId: e.id, exerciseName: e.name },
                    t.today.edit.replaced(e.name, exercise.name),
                  );
                }
          }
          onSkip={
            today.length || day.exercises.length === 1
              ? undefined
              : async () => {
                  await edits.removeExercise(ex.id, t.discomfort.sheet.skipped(exercise.name));
                  if (router.canGoBack()) router.back();
                  else router.replace('/');
                }
          }
          onChanged={reloadBody}
        />

        {restsAfter(ex, day.exercises) ? (
          <RestControl
            ex={ex}
            routineEx={inRoutine}
            onChanged={(sec) => edits.offer(ex.id, k.restToday(exercise.name, formatRest(sec, t)))}
          />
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
          <MachineBlock key={variant.id} variantId={variant.id} inSheet />
        </View>

        <Card style={{ marginTop: space.md, padding: space.lg, gap: space.xs }}>
          <Txt variant="label" muted>
            {k.previous}
            {previous.length > 0 ? ` · ${shortDate(previous[0].date, t)}` : ''}
          </Txt>
          <Txt style={{ fontWeight: '600' }}>
            {previous.length > 0 ? summarizeSets(previous, variant.unit, t) : k.firstTime}
          </Txt>
          {previous.length === 0 ? (
            <Txt variant="small" muted>
              {k.firstTimeHint}
            </Txt>
          ) : null}
        </Card>

        {suggestion && !avoid ? (
          <SuggestionCard
            suggestion={suggestion}
            previous={previous}
            unit={variant.unit}
            repsMin={ex.repsMin}
            repsMax={ex.repsMax}
            plannedSets={ex.sets}
            perDumbbell={variant.dumbbellPair}
            assisted={assisted}
            bodyweight={bodyweight}
            scope={scope}
            applied={useSuggested || today.length > 0}
            onUse={() => setAcceptedFor(variant.id)}
          />
        ) : null}

        {record && record.variantId === variant.id ? (
          <RecordCard detail={recordText(record.now, record.before)} />
        ) : null}
        {ranked ? <RankUpCard {...ranked} /> : null}

        <View onLayout={onSetsLayout}>
          {logro && !record ? <RecordCard detail={logro} /> : null}
          {arrived && !ranked ? <RankUpCard {...arrived} /> : null}
          {partner && pair?.turn ? (
            <Txt variant="small" style={{ color: c.textFaint, marginTop: space.md }}>
              {k.inPair(partner.options[0].exerciseName)}
            </Txt>
          ) : null}
          <SetsTable
            variants={variants}
            variant={variant}
            today={today}
            previous={previous}
            warmups={state.warmups}
            lastWarmups={state.lastWarmups}
            planned={ex.sets}
            showRir={ex.effort.kind === 'reserva'}
            suggested={useSuggested ? suggestion : null}
            capKg={assisted ? null : (flag?.cap?.maxKg ?? null)}
            action={
              <RestButton
                sec={brief ? PAIR_REST_SEC : rest.restOf(pair?.last ?? ex)}
                onStart={() => beginRest(progress, brief)}
              />
            }
            place={place}
            slotId={ex.id}
            drafts={state.drafts}
            onDrafts={(drafts) => setState((s) => s && { ...s, drafts })}
            onSave={save}
            onChanged={reload}
          />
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
              onPress={() => goTo(partner.id)}
            />
          ) : null}
          <Button
            kind="secondary"
            title={t.discomfort.sheet.hurts}
            onPress={() => router.push({ pathname: '/molestia', params: { ejercicio: exercise.id } })}
          />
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
