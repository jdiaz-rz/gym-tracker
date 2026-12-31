import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getExercise, getVariant } from '@/db/catalog';
import { deleteGoal, getGoal, getVariantSets, heaviest, saveGoal } from '@/db/progress';
import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { loadText, localDate, parseLoad, stepText } from '@/domain/logging';
import { type HistSet, addMonths, helpTargets } from '@/domain/records';
import { formatClock } from '@/domain/rest';
import { fromKg, toKg } from '@/domain/units';
import { texts, useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ExercisePicker } from '@/ui/exercise-picker';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { BigStepField } from '@/ui/fields';
import { GoalTime, readTimeGoal } from '@/ui/goal-time';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, IconButton, ScreenTitle, SmallButton, Txt } from '@/ui/primitives';
import { Chip, Segments } from '@/ui/segments';
import { Confirm } from '@/ui/confirm';
import { useFail } from '@/ui/use-fail';

const QUICK = [
  { key: 'months3', months: 3 },
  { key: 'months6', months: 6 },
  { key: 'year1', months: 12 },
] as const;

/** Vuelve atrás; si se abrió la pantalla directamente (sin pantalla anterior), va a Progreso. */
const finish = () => (router.canGoBack() ? router.back() : router.replace('/progreso?pagina=avance'));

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
  // Lo más pesado que ha levantado (o la menor ayuda); null si no hay series.
  const [maxKg, setMaxKg] = useState<number | null>(null);
  const [sets, setSets] = useState<HistSet[]>([]);
  const [target, setTarget] = useState('');
  // En un ejercicio por tiempo la meta puede ser de tiempo; `target` es entonces con cuánto peso.
  const [time, setTime] = useState('');
  const [byTime, setByTime] = useState(true);
  // null = sin fecha límite.
  const [deadline, setDeadline] = useState<string | null>(addMonths(today, 12));
  const [picking, setPicking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loaded, setLoaded] = useState(!id && !variante);
  // Como estaba al abrir, para saber si hay cambios sin guardar. Al crear, la variante no cuenta.
  const [before, setBefore] = useState({
    target: '',
    time: '',
    byTime: true,
    deadline,
    variantId: null as string | null,
  });
  const changed =
    target.trim() !== before.target ||
    time.trim() !== before.time ||
    (before.variantId !== null && byTime !== before.byTime) ||
    deadline !== before.deadline ||
    (before.variantId !== null && variant?.id !== before.variantId);
  const guard = useLeaveGuard(changed, picking && exercise ? () => setPicking(false) : null);

  // Al abrir: la meta a editar, o la variante que viene de la ficha.
  const fail = useFail();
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
        const text = goal.time && !goal.targetKg ? '' : loadText(goal.targetKg, v.unit, texts());
        const clock = goal.time ? formatClock(goal.time.target) : '';
        setTarget(text);
        setTime(clock);
        setByTime(!!goal.time);
        setDeadline(goal.deadline);
        setBefore({ target: text, time: clock, byTime: !!goal.time, deadline: goal.deadline, variantId: v.id });
      }
      setLoaded(true);
    })().catch(fail);
    return () => {
      alive = false;
    };
  }, [db, id, variante, fail]);

  useEffect(() => {
    if (!variant) return;
    let alive = true;
    Promise.all([heaviest(db, variant.id), getVariantSets(db, variant.id)])
      .then(([h, all]) => {
        if (!alive) return;
        setMaxKg(h.kg);
        setSets(all);
      })
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, variant, fail]);

  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        <Txt muted>{t.today.screen.loading}</Txt>
      </View>
    );
  }

  if (picking || !exercise) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <ExercisePicker
          title={k.which}
          onPick={async (e) => {
            const found = await getExercise(db, e.id);
            if (!found) return;
            // Un peso no sirve como meta de una plancha, ni al revés.
            if (!!found.exercise.timed !== !!exercise?.exercise.timed) {
              setTarget('');
              setTime('');
            }
            setExercise(found);
            setVariant(found.variants.find((v) => v.isDefault) ?? found.variants[0] ?? null);
            setPicking(false);
          }}
        />
      </ScrollView>
    );
  }

  const unit = variant?.unit ?? 'kg';
  const value = parseLoad(target);
  const targetKg = value === null ? null : toKg(value, unit);
  const assisted = variant !== null && isAssisted(variant);
  const a = t.assisted.goal;
  const best = maxKg !== null && (assisted || maxKg > 0) ? maxKg : null;
  // Una meta de ayuda puede ser 0 (sin ayuda), pero hay que saber desde cuánta empieza.
  const validTarget = targetKg !== null && (assisted ? best !== null : targetKg > 0);
  const reached = targetKg !== null && best !== null && (assisted ? targetKg >= best : targetKg <= best);
  // Cuánto mejora lo que ya hizo.
  const beats = targetKg !== null && best !== null && !reached ? Math.abs(targetKg - best) : null;
  const increment = variant?.increment ?? 2.5;
  const step = `${String(increment).replace('.', t.common.decimal)} ${unit}`;
  // Sin lastre, una plancha solo puede ser de tiempo; con peso se escoge.
  const timed = !!variant?.timed && !assisted;
  const withLoad = timed && (variant?.equipment !== 'peso_corporal' || best !== null || !!before.target);
  const ofTime = timed && (byTime || !withLoad);
  const held = ofTime ? readTimeGoal(time, target, unit) : null;
  const valid = variant !== null && (ofTime ? held !== null : validTarget) && (deadline === null || deadline > today);
  // Qué falta para poder guardarla. Lo de no tener todavía una serie de ayuda ya se avisa arriba.
  const missing =
    valid || (assisted && best === null)
      ? null
      : (ofTime ? held === null : !validTarget)
        ? ofTime
          ? k.missingTime
          : (assisted ? a : k).missing
        : k.missingDate;
  // Con − y + se parte de dentro de un año si estaba sin fecha.
  const base = deadline ?? addMonths(today, 12);

  const save = async () => {
    if (!valid || !variant) return;
    const goal = held ? { targetKg: held.kg, targetSec: held.sec } : { targetKg: targetKg ?? 0 };
    await saveGoal(db, { id, variantId: variant.id, ...goal, deadline }, today);
    guard.leave(finish);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ScreenTitle>{t.titles.goal}</ScreenTitle>
      <View style={{ marginTop: space.xl, gap: space.sm }}>
        <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Txt variant="heading" style={{ flex: 1 }}>
              {exercise.exercise.name}
            </Txt>
            <SmallButton title={k.change} onPress={() => setPicking(true)} />
          </View>
          {exercise.variants.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {exercise.variants.map((v) => (
                <Chip key={v.id} label={v.name} selected={v.id === variant?.id} onPress={() => setVariant(v)} />
              ))}
            </View>
          ) : null}
        </Card>

        <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, gap: space.md }}>
          {withLoad ? (
            <Segments
              options={[
                { value: 'tiempo', label: k.byTime },
                { value: 'peso', label: k.byWeight },
              ]}
              value={byTime ? 'tiempo' : 'peso'}
              onChange={(v) => setByTime(v === 'tiempo')}
            />
          ) : null}
          {ofTime && variant ? (
            <GoalTime
              variant={variant}
              sets={sets}
              time={time}
              load={target}
              withLoad={withLoad}
              onTime={setTime}
              onLoad={setTarget}
            />
          ) : (
            <>
              <Txt variant="subheading">{(assisted ? a : k).target(unit)}</Txt>
              <BigStepField
                value={target}
                onChangeText={setTarget}
                less={k.less(step)}
                more={k.more(step)}
                onStep={(sign) =>
                  setTarget(stepText(target, best === null ? null : fromKg(best, unit), sign * increment, 0, t))
                }
                keyboardType="decimal-pad"
                placeholder={assisted ? '–' : '0'}
                accessibilityLabel={assisted ? a.target(unit) : k.targetIn(unit)}
              />
              {assisted && best !== null && best > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {helpTargets(fromKg(best, unit), increment).map((n) => (
                    <Chip
                      key={n}
                      label={n === 0 ? t.assisted.none : `${loadText(toKg(n, unit), unit, t)} ${unit}`}
                      selected={value === n}
                      onPress={() => setTarget(loadText(toKg(n, unit), unit, t))}
                    />
                  ))}
                </View>
              ) : null}
              {beats !== null ? (
                <Txt style={{ fontWeight: '600' }}>
                  {assisted && targetKg === 0
                    ? a.without(exercise.exercise.name)
                    : (assisted ? a : k).beats(`${loadText(beats, unit, t)} ${unit}`)}
                </Txt>
              ) : null}
              <Txt variant="small" muted>
                {assisted ? a.howReached : variant?.timed ? k.howReachedTime : k.howReached}
                {best === null ? '' : (assisted ? a.least : k.heaviest)(`${loadText(best, unit, t)} ${unit}`)}
                {variant?.dumbbellPair ? k.perDumbbell : ''}
                {variant?.equipment === 'peso_corporal' ? t.added.goal : ''}
              </Txt>
              {assisted && best === null ? <Warning>{a.needsSet}</Warning> : null}
              {reached ? <Warning>{(assisted ? a : k).alreadyDone}</Warning> : null}
            </>
          )}
        </Card>

        <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, gap: space.md }}>
          <Txt variant="subheading">{k.deadline}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <IconButton
              filled
              icon="previous"
              label={k.monthBefore}
              disabled={deadline !== null && addMonths(deadline, -1) <= today}
              onPress={() => setDeadline(deadline === null ? base : addMonths(deadline, -1))}
            />
            <Txt variant="subheading" style={{ flex: 1, textAlign: 'center' }}>
              {deadline === null ? k.noDeadline : longDate(deadline, t.common.locale)}
            </Txt>
            <IconButton
              filled
              icon="forward"
              label={k.monthAfter}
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
      </View>

      <Wide style={{ marginTop: space.lg, gap: space.sm }}>
        <Button icon={id ? 'check' : 'goal'} title={id ? k.saveChanges : k.create} disabled={!valid} onPress={save} />
        {missing ? (
          <Txt variant="small" muted style={{ textAlign: 'center' }}>
            {missing}
          </Txt>
        ) : null}
        {id ? (
          confirmDelete ? (
            <Confirm
              text={k.confirmDelete}
              keeps={k.keeps}
              yes={k.yesDelete}
              onYes={async () => {
                await deleteGoal(db, id);
                guard.leave(finish);
              }}
              onNo={() => setConfirmDelete(false)}
            />
          ) : (
            <Button kind="secondary" icon="trash" title={k.delete} onPress={() => setConfirmDelete(true)} />
          )
        ) : null}
      </Wide>

      <LeaveDialog
        visible={guard.asking}
        problem={valid ? null : t.common.leave.incomplete}
        onSave={save}
        onDiscard={() => guard.leave(finish)}
        onStay={guard.stay}
      />
    </ScrollView>
  );
}
