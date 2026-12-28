import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentRef, useCallback, useRef, useState } from 'react';
import { Platform, ScrollView, Vibration, View } from 'react-native';

import { useT } from '@/i18n';
import { type DayProgress, type LogState, addSet, getDayProgress, loadLogState } from '@/db/session';
import { plateauFor } from '@/db/plateau';
import { settleDraft } from '@/db/set-draft';
import { getSetting } from '@/db/settings';
import { withRankUp } from '@/db/ranks';
import { isAssisted, isMachine } from '@/domain/catalog';
import { adviseLoad } from '@/domain/advice';
import { loadText, localDate, proposedLoadKg, summarizeSets } from '@/domain/logging';
import { drawingOf } from '@/domain/machine-3d';
import { laterFor } from '@/domain/later';
import { deloadExercise } from '@/domain/deload';
import type { Suggestion } from '@/domain/progression';
import { type HistSet, bestSet, bodyFor, isNewRecord, strengthOf } from '@/domain/records';
import { type NextSet, PAIR_REST_SEC, nameToday, nextExercise, nextSet, nextSetOf, pairTurn } from '@/domain/rest';
import { withPlan } from '@/domain/rest-notice';
import { endsDropping, formatReps, formatRest, isTimed, rangeToday } from '@/domain/routine';
import { type Picked, findScheduled, swapPatch } from '@/domain/today';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyTotal } from '@/ui/body-total';
import { BusyButton, PickInstead } from '@/ui/busy';
import { DiscomfortCard } from '@/ui/discomfort-card';
import { MachineBlock } from '@/ui/machine-3d';
import { useLeaveGuard } from '@/ui/leave-guard';
import { EaseHint } from '@/ui/machine-ease';
import { PlateauActions } from '@/ui/plateau';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { LinkRow } from '@/ui/rows';
import { RankUpCard, type RankUp, RecordCard, parseRankUp, type RecordNote, parseRecord } from '@/ui/record-card';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RestControl } from '@/ui/rest-control';
import { RestRunning } from '@/ui/rest-running';
import { useRestTimer } from '@/ui/rest-timer';
import type { SetValues } from '@/ui/set-entry';
import { SetsPanel } from '@/ui/sets-panel';
import { Choices, Finished, PairSwitch, PreviousTime, useRestInView } from '@/ui/sheet-parts';
import { SuggestionSection, adviceText } from '@/ui/suggestion-card';
import { NOTICE_SPACE, TodayNoticeBanner, useTodayNotice } from '@/ui/today-notice';
import { TodayPlanLine } from '@/ui/today-plan';
import { useBody } from '@/ui/use-body';
import { scopedText, useBodyScope } from '@/ui/use-body-scope';
import { usePlateaus } from '@/ui/use-plateaus';
import { useWeek } from '@/ui/use-week';

// Hoja para anotar las series de un ejercicio programado de hoy. `id` es el del ejercicio programado. Lo demás llega al
// pasar solo desde el otro de la biserie, con su récord o su rango nuevo («pecho.oro») si acaba de sacar uno.
type SheetParams = {
  id: string;
  logro?: string;
  subio?: string;
  /** El que se acaba de dejar para después. */
  luego?: string;
  /** Los que se han dejado uno tras otro, separados por comas: también están ocupados. */
  ocupados?: string;
};

/** Un ejercicio distinto empieza de cero, también si llega a la misma pantalla (al tocar el aviso del celular). */
export default function LogScreen() {
  const params = useLocalSearchParams<SheetParams>();
  return <LogSheet key={params.id} {...params} />;
}

function LogSheet({ id, logro, subio, luego, ocupados }: SheetParams) {
  const arrived = parseRankUp(subio);
  const inView = useRestInView();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const panelTop = useRef(0);
  const db = useSQLiteContext();
  const c = useTheme();
  const rest = useRestTimer();
  const t = useT();
  const k = t.session.sheet;
  // El ejercicio se busca en la lista de hoy, con sus cambios (series, reemplazos, sumados, agregados).
  const { state: weekState, reload: reloadWeek } = useWeek();
  // Cambios solo de hoy desde esta hoja (series, repeticiones, esfuerzo, descanso), con la opción de la rutina.
  const edits = useTodayNotice(weekState, reloadWeek, luego ? { text: t.busy.moved(luego) } : null);
  const todayDay = weekState?.week.todayDay ?? null;
  const { body, reload: reloadBody } = useBody();
  const { plateaus, reload: reloadPlateaus } = usePlateaus(weekState, body, { beforeToday: true });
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
  // «Está ocupada»: el peso calculado del reemplazo que se escogió, y buscar otro en la lista completa.
  const [start, setStart] = useState<{ variantId: string; kg: number } | null>(null);
  const [searching, setSearching] = useState(false);
  useLeaveGuard(false, searching ? () => setSearching(false) : null);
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

  if (!found || !state || !body || !plateaus) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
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
  const assisted = isAssisted(variant);
  // En dominadas y fondos se cuenta el cuerpo si se sabe cuánto pesa.
  const bodyKg = bodyFor(rule, date);
  const plateau = plateauFor(plateaus, variant.id);
  const advised = adviseLoad({ variant, scheduled: ex, previous, beforeLast, bodyKg, deload, flag, plateau });
  const fresh: Suggestion | null =
    start?.variantId === variant.id && previous.length === 0
      ? { kind: 'mantener', weightKg: start.kg, why: 'en_rango' }
      : null;
  const suggestion = advised?.advice.suggestion ?? fresh;
  // El peso sugerido se pone en las series de hoy mientras no haya ninguna anotada.
  const useSuggested = suggestion !== null && today.length === 0 && (prefill || !!fresh || acceptedFor === variant.id);
  const allInRoutine = weekState?.routine.days.flatMap((d) => d.exercises);
  const inRoutine = allInRoutine?.find((e) => e.id === ex.id);
  const homeDay = weekState?.routine.days.find((d) => d.exercises.some((e) => e.id === ex.id));
  // En descarga se compara con la rutina ya reducida: la descarga no es un cambio de hoy.
  const routineEx = inRoutine && deload ? deloadExercise(inRoutine) : inRoutine;
  /** Hoy va en lugar del que dice la rutina. */
  const instead = !!inRoutine && !inRoutine.options.some((o) => o.exerciseId === exercise.id);
  const changeToday = (patch: Parameters<typeof edits.changeExercise>[1], text: string) =>
    edits.changeExercise(ex.id, patch, text);
  // En biserie el descanso es del último de los dos; entre uno y otro, el botón da solo una pausa corta.
  const pair = pairTurn(day.exercises, progress, ex.id);
  const brief = !!pair?.between && !repeats;
  const restEx = pair?.last ?? ex;
  // Si lo mejor es no hacerlo hoy, no se sugiere un peso.
  const advice = advised && !advised.avoid ? advised.advice : null;
  const loadHint = assisted
    ? t.assisted.loadHint
    : variant.equipment === 'peso_corporal'
      ? k.loadBodyweight
      : variant.dumbbellPair
        ? k.loadDumbbell
        : variant.equipment === 'barra' || variant.equipment === 'barra_ez'
          ? k.loadBarbell
          : null;

  const twoSided = exercise.id === 'plancha-lateral';

  const recordNote = (now: Lift, before: Lift): RecordNote => {
    const [a, b] = [now, before].map((s) => strengthOf(s, rule, date));
    if (a !== null && b !== null) {
      const text = (kg: number) => scopedText(kg, bodyKg, scope, variant.unit, t);
      return { what: k.recordStrength, now: text(a), before: text(b) };
    }
    const sets = (s: Lift) => summarizeSets([s], variant.unit, t, variant.timed);
    return { what: (assisted ? t.assisted : t.added).record, now: sets(now), before: sets(before) };
  };

  // Al pasar al otro de la biserie se dice de cuál fue.
  const ofExercise = (n: RecordNote) => ({ ...n, what: `${exercise.name}, ${n.what.toLowerCase()}` });
  const achieved = parseRecord(logro);

  /** Lleva a lo de arriba: el descanso que corre y la serie que toca. */
  const toPanel = () => scroller.current?.scrollTo({ y: Math.max(0, panelTop.current - space.lg), animated: true });
  /** Descansa y deja dicho qué serie sigue: otra de este ejercicio, la de su pareja o la del siguiente. */
  const beginRest = (next: NextSet | null, short: boolean, savedKg?: number) => {
    if (!next) return;
    const load = next.id === ex.id ? withUnit(savedKg ?? nextKg) : null;
    rest.start(restEx, ex.id, withPlan(next, day.exercises, load, t), short ? PAIR_REST_SEC : undefined);
    toPanel();
  };
  const goTo = (to: string, params: Omit<SheetParams, 'id'> = {}) =>
    router.replace({ pathname: '/sesion/[id]', params: { id: to, ...params } });

  /** Terminó la serie: descansa si es automático y, en biserie, pasa al que le toca. */
  const afterSet = async (params: Omit<SheetParams, 'id'> = {}, savedKg?: number) => {
    const done = await getDayProgress(db, day, date);
    const now = pairTurn(day.exercises, done, ex.id);
    // Si al otro ya le llevaba series de ventaja, le vuelve a tocar a este: ahí sí va el descanso completo.
    const again = now?.turn === ex.id;
    setRepeats(again);
    // Después de la última del día no hay descanso; y uno que ya terminó sobra al guardar la siguiente.
    const next = nextSet(day.exercises, done, ex.id);
    if (next && rest.autostart && (!now?.between || again)) beginRest(next, false, savedKg);
    else if (!next || rest.remaining === 0) rest.stop();
    // En biserie se pasa solo al que le toca; al terminarla, se queda aquí.
    if (!now?.turn || again) return reload();
    goTo(now.turn, params);
  };

  const save = async (v: SetValues, key: string, more: boolean) => {
    // Se compara con lo mejor de antes de hoy y con las series de hoy ya anotadas en esta variante.
    const before = [...earlier, ...today.filter((s) => s.variantId === variant.id)];
    const best = isNewRecord(v, before, earlier.length > 0, rule, date) ? bestSet(before, rule, date) : null;
    let setId = '';
    const rank = await withRankUp(db, variant.id, exercise.primaryMuscle, async () => {
      setId = await addSet(db, { ...place, exerciseId: exercise.id, variantId: variant.id, ...v });
    });
    setRanked(rank ? { muscle: exercise.primaryMuscle, rank } : null);
    await settleDraft(db, date, { key, slotId: ex.id, exerciseId: exercise.id }, today.length);
    setRecord(best ? { variantId: variant.id, now: v, before: best } : null);
    if ((best || rank) && Platform.OS !== 'web') Vibration.vibrate([0, 80, 60, 80]);
    if (more) reload();
    else
      await afterSet(
        {
          logro: best ? JSON.stringify(ofExercise(recordNote(v, best))) : undefined,
          subio: rank ? `${exercise.primaryMuscle}.${rank}` : undefined,
        },
        v.weightKg,
      );
    return setId;
  };

  const resting = rest.timer !== null && rest.remaining > 0;
  const nextKg =
    suggestion && today.length === 0 ? suggestion.weightKg : proposedLoadKg(previous, today, today.length, variant.id);
  const withUnit = (kg: number | null) => (kg ? `${loadText(kg, variant.unit, t)} ${variant.unit}` : null);
  const nextLoad = withUnit(nextKg);
  const following = nextExercise(day.exercises, progress, ex.id);
  const setToday = (sets: number) => changeToday({ sets }, t.today.change.setsToday(exercise.name, sets));

  // Con una serie hecha aquí ya pasó un rato: los de antes pueden estar libres.
  const busy = today.length || !ocupados ? [] : ocupados.split(',');
  const later = laterFor(day.exercises, progress, ex.id, busy);
  const putOff = async () => {
    if (!later) return;
    await edits.putOff(later, progress);
    // Si está descansando, después ya no toca este.
    const next = nextSetOf(later.next, progress);
    if (resting) rest.redirect(withPlan(next, day.exercises, null, t));
    else rest.stop();
    goTo(next.id, { luego: exercise.name, ocupados: [...busy, ex.id].join() });
  };

  const swapFor = (e: Picked, variantId?: string) => {
    setPick({ variantId });
    // El aviso del descanso dice lo que se va a hacer.
    const next = rest.timer?.next;
    if (resting && next?.id === ex.id) rest.redirect({ ...next, exerciseName: e.name, load: null });
    return changeToday(swapPatch(e, ex), t.today.edit.replaced(e.name, exercise.name));
  };

  if (searching) {
    return (
      <PickInstead
        name={exercise.name}
        onPick={(e) => {
          setSearching(false);
          swapFor(e);
        }}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        ref={scroller}
        {...inView.scroll}
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          {
            padding: space.xl,
            paddingTop: space.xs,
            paddingBottom: space.xxl + REST_BAR_SPACE + (edits.notice?.what ? NOTICE_SPACE : 0),
          },
        ]}
        keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: exercise.name }} />

        <ScreenTitle>{exercise.name}</ScreenTitle>
        <TodayPlanLine ex={ex} name={exercise.name} routineEx={routineEx} done={today.length} onChange={changeToday} />
        {ex.note ? <Txt muted>{ex.note}</Txt> : null}
        {today.length && !later ? null : (
          <BusyButton
            key={`ocupada-${variant.id}`}
            variantId={variant.id}
            ex={ex}
            others={[...day.exercises, ...(instead ? [inRoutine] : [])]}
            body={body}
            weights={!deload}
            started={today.length > 0}
            next={later && nameToday(later.next, progress)}
            onLater={putOff}
            onPick={(r) => {
              setStart(!deload && r.load?.kind === 'aprox' ? { variantId: r.id, kg: r.load.kg } : null);
              if (ex.options.some((o) => o.exerciseId === r.exerciseId))
                setPick({ exerciseId: r.exerciseId, variantId: r.id });
              else swapFor({ id: r.exerciseId, name: r.exerciseName, timed: r.timed }, r.id);
            }}
            onSearch={() => setSearching(true)}
          />
        )}

        <DiscomfortCard
          key={exercise.id}
          exercise={exercise}
          body={body}
          assisted={assisted}
          onSwap={today.length ? undefined : (e) => swapFor(e)}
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

        {partner ? (
          <PairSwitch
            name={nameToday(partner, progress)}
            done={progress[partner.id]?.done ?? 0}
            of={partner.sets}
            onPress={() => goTo(partner.id)}
          />
        ) : null}
        <Choices
          title={ex.optionMode === 'alternar' ? k.alternate : k.pickOne}
          options={ex.options.map((o) => ({ value: o.exerciseId, label: o.exerciseName }))}
          value={exercise.id}
          onChange={(exerciseId) => setPick({ exerciseId })}
        />
        <Choices
          options={variants.map((v) => ({ value: v.id, label: v.name }))}
          value={variant.id}
          onChange={(variantId) => setPick({ exerciseId: exercise.id, variantId })}
        />
        {flag || deload ? null : (
          <EaseHint
            variantId={variant.id}
            version={version}
            instead={instead ? { min: ex.repsMin, max: ex.repsMax } : null}
          />
        )}

        {record && record.variantId === variant.id ? (
          <RecordCard note={recordNote(record.now, record.before)} />
        ) : achieved && !record ? (
          <RecordCard note={achieved} />
        ) : null}
        {ranked ? <RankUpCard {...ranked} /> : arrived ? <RankUpCard {...arrived} /> : null}

        <View onLayout={(e) => (panelTop.current = e.nativeEvent.layout.y)} />
        {resting ? inView.panel(<RestRunning here={ex.id} load={nextLoad} />, [90, 180]) : null}
        <SetsPanel
          key={`series-${exercise.id}`}
          exercise={exercise.name}
          variants={variants}
          variant={variant}
          today={today}
          previous={previous}
          warmups={state.warmups}
          lastWarmups={state.lastWarmups}
          planned={ex.sets}
          plan={
            isTimed(ex)
              ? formatReps(ex.repsMin, ex.repsMax, true)
              : t.session.entry.repsRange(formatReps(ex.repsMin, ex.repsMax))
          }
          range={ex}
          showRir={ex.effort.kind === 'reserva' && !isTimed(ex)}
          suggested={useSuggested ? suggestion : null}
          suggestedText={advice ? adviceText(advice, t).title : null}
          capKg={assisted ? null : (flag?.cap?.maxKg ?? null)}
          place={place}
          slotId={ex.id}
          drafts={state.drafts}
          onDrafts={(drafts) => setState((s) => s && { ...s, drafts })}
          dropsLast={endsDropping(ex)}
          onSave={save}
          onDropping={rest.stop}
          onDropped={afterSet}
          onChanged={reload}
          onPlanned={setToday}
          onPick={toPanel}
          finished={
            <Finished
              pair={pair !== null && pair.turn === null}
              sets={today.length}
              next={following && nameToday(following, progress)}
              onNext={() => following && goTo(following.id)}
            />
          }
        />
        {following &&
          !resting &&
          inView.panel(
            <RestControl
              ex={restEx}
              routineEx={allInRoutine?.find((e) => e.id === restEx.id)}
              pair={pair !== null}
              briefSec={brief ? PAIR_REST_SEC : null}
              onStart={() => beginRest(nextSet(day.exercises, progress, ex.id), brief)}
              onChanged={(sec) => edits.offer(restEx.id, k.restToday(nameToday(restEx, progress), formatRest(sec, t)))}
            />,
          )}

        {loadHint || twoSided ? (
          <Txt variant="small" muted style={{ marginTop: space.lg }}>
            {[twoSided ? t.session.hold.perSide : null, loadHint].filter(Boolean).join(' ')}
          </Txt>
        ) : null}
        <BodyTotal exerciseId={exercise.id} variant={variant} today={today} />

        <PreviousTime sets={previous} unit={variant.unit} timed={variant.timed} />
        {advice ? (
          <SuggestionSection
            advice={advice}
            previous={previous}
            scope={scope}
            applied={useSuggested || today.length > 0}
            onUse={() => setAcceptedFor(variant.id)}
            onLonger={(range) => changeToday(range, rangeToday(exercise.name, range, true, t))}>
            {today.length ? null : (
              <PlateauActions
                key={variant.id}
                advice={advice}
                variantId={variant.id}
                maxLoad={variant.maxLoad}
                slot={homeDay ? { dayId: homeDay.id, exId: ex.id } : null}
                onChanged={(what) => {
                  if (what === 'bajar') setAcceptedFor(variant.id);
                  reloadPlateaus();
                }}
              />
            )}
          </SuggestionSection>
        ) : null}

        <View style={{ marginTop: 30 }}>
          <MachineBlock
            key={variant.id}
            variantId={variant.id}
            like={drawingOf(variant)}
            isMachine={isMachine(variant.equipment)}
          />
          <LinkRow
            wide
            icon="discomfort"
            title={t.discomfort.sheet.hurts}
            onPress={() => router.push({ pathname: '/molestia', params: { ejercicio: exercise.id } })}
          />
          <LinkRow
            wide
            icon="card"
            title={k.sheetOf(exercise.name, t.labels.equipment[variant.equipment])}
            onPress={() =>
              router.push({ pathname: '/ejercicio/[id]', params: { id: exercise.id, variante: variant.id } })
            }
          />
        </View>
      </ScrollView>
      <TodayNoticeBanner notice={edits.notice} onRoutine={edits.toRoutine} onClose={() => edits.setNotice(null)} />
    </View>
  );
}
