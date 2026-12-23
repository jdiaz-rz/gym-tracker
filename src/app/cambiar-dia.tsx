import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type Week, borrowExercises, saveWeek } from '@/db/week';
import { deloadDay } from '@/domain/deload';
import type { Routine } from '@/domain/routine';
import type { Dict } from '@/i18n/es';
import {
  addDays,
  borrowCandidates,
  moveTo,
  planChanges,
  relativeDay,
  setMark,
  statusOf,
  swapCandidates,
  swapIntoToday,
} from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, Card, CheckMark, Txt, ScreenTitle } from '@/ui/primitives';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { DayPick, OptionRow } from '@/ui/pieces';
import { RowsCard } from '@/ui/setting-rows';
import { useWeek } from '@/ui/use-week';

type Step = 'menu' | 'intercambiar' | 'correr' | 'saltar' | 'sumar';

// Cambios de la semana en curso: intercambiar, correr, saltar o sumar ejercicios de otro día.
export default function ChangeDayScreen() {
  const params = useLocalSearchParams<{ paso?: Step; dia?: string }>();
  const c = useTheme();
  const { state } = useWeek();
  const t = useT();
  const [step, setStep] = useState<Step>(params.paso ?? 'menu');
  const [dayId, setDayId] = useState<string | undefined>(params.dia);

  const go = (s: Step, d?: string) => {
    setStep(s);
    setDayId(d);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl, gap: space.md },
      ]}>
      <Stack.Screen options={{ title: t.week.change.titles[step] }} />
      <ScreenTitle>{t.week.change.titles[step]}</ScreenTitle>
      {!state ? (
        <Txt muted>{state === null ? t.today.screen.noRoutine : t.today.screen.loading}</Txt>
      ) : step === 'menu' ? (
        <Menu week={state.week} go={go} />
      ) : step === 'intercambiar' ? (
        <SwapStep {...state} />
      ) : step === 'correr' ? (
        <ShiftStep {...state} dayId={dayId ?? state.week.todayDay?.id} />
      ) : step === 'saltar' ? (
        <SkipStep {...state} />
      ) : dayId ? (
        <BorrowStep {...state} dayId={dayId} />
      ) : (
        <PickBorrowDay {...state} onPick={(d) => setDayId(d)} />
      )}
    </ScrollView>
  );
}

function Menu({ week, go }: { week: Week; go: (s: Step, d?: string) => void }) {
  const k = useT().week.change;
  const locked = week.hasSetsToday;
  const canSwap = swapCandidates(week.plan, week.done, week.today).length > 0;
  const canBorrow = borrowCandidates(week.plan, week.done, week.today).length > 0;
  return (
    <>
      {locked ? <Txt muted>{k.locked}</Txt> : null}
      <RowsCard style={{ marginTop: 10 }}>
        <OptionRow
          icon="swapDay"
          title={k.swap}
          text={k.swapText}
          disabled={locked || !canSwap}
          note={!locked && !canSwap ? k.noDaysLeft : undefined}
          onPress={() => go('intercambiar')}
        />
        <OptionRow
          icon="shiftWeek"
          title={k.shift}
          text={k.shiftText}
          disabled={locked}
          onPress={() => go('correr', week.todayDay?.id)}
        />
        <OptionRow icon="skip" title={k.skip} text={k.skipText} disabled={locked} onPress={() => go('saltar')} />
        <OptionRow
          icon="savedDay"
          title={k.saved}
          text={k.savedText}
          disabled={locked}
          onPress={() => router.replace({ pathname: '/usar-dia-guardado', params: { fecha: week.today } })}
        />
        <OptionRow
          icon="addToToday"
          title={k.borrow}
          text={k.borrowText}
          disabled={!canBorrow}
          note={!canBorrow ? k.noBorrow : undefined}
          onPress={() => go('sumar')}
        />
      </RowsCard>
    </>
  );
}

function SwapStep({ routine, week }: { routine: Routine; week: Week }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.week.change;
  const candidates = swapCandidates(week.plan, week.done, week.today);
  const current = week.todayDay;
  return (
    <>
      <Txt muted>{current ? k.pickSwapMoves(current.name) : k.pickSwap}</Txt>
      {candidates.length ? (
        <DaysCard
          routine={routine}
          week={week}
          days={candidates}
          onPick={async (id) => {
            await saveWeek(db, week.weekStart, swapIntoToday(week.plan, id, week.today));
            finish();
          }}
        />
      ) : null}
      {candidates.length === 0 ? <Txt muted>{k.noDaysLeft}</Txt> : null}
    </>
  );
}

function ShiftStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string | undefined }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.week.change;
  const from = week.plan.find((p) => p.dayId === dayId);
  if (!from || from.date === null) return <Txt muted>{k.cantShift}</Txt>;
  // El día de hoy pasa a mañana; uno que quedó sin hacer pasa a hoy.
  const target = from.date === week.today ? addDays(week.today, 1) : week.today;
  const { plan, dropped } = moveTo(week.plan, from.dayId, target, week.weekStart);
  const changes = planChanges(week.plan, plan).filter((ch) => ch.dayId !== dropped);
  return (
    <>
      <Txt muted>{k.result}</Txt>
      <Card>
        {changes.map((ch, i) => (
          <View
            key={ch.dayId}
            style={{
              marginHorizontal: space.lg,
              paddingVertical: space.md,
              gap: 2,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: c.border,
            }}>
            <Txt style={{ fontWeight: '600' }}>{nameOf(routine, ch.dayId)}</Txt>
            <Txt variant="small" muted>
              {ch.from.date ? capitalize(relativeDay(ch.from.date, week.today, t)) : k.noDate} →{' '}
              {relativeDay(ch.to.date!, week.today, t)}
            </Txt>
          </View>
        ))}
      </Card>
      {dropped ? <Txt style={{ color: c.warning }}>{k.dropped(nameOf(routine, dropped))}</Txt> : null}
      <Button
        title={k.shift}
        onPress={async () => {
          await saveWeek(db, week.weekStart, plan);
          finish();
        }}
      />
    </>
  );
}

function SkipStep({ week }: { week: Week }) {
  const db = useSQLiteContext();
  const k = useT().week.change;
  const day = week.todayDay;
  if (!day) return <Txt muted>{k.nothingToSkip}</Txt>;
  return (
    <>
      <Txt muted>{k.skipWill(day.name)}</Txt>
      <Button
        title={k.skip}
        onPress={async () => {
          await saveWeek(db, week.weekStart, setMark(week.plan, day.id, 'saltado'));
          finish();
        }}
      />
    </>
  );
}

function PickBorrowDay({ routine, week, onPick }: { routine: Routine; week: Week; onPick: (dayId: string) => void }) {
  const t = useT();
  const candidates = borrowCandidates(week.plan, week.done, week.today);
  return (
    <>
      <Txt muted>{t.week.change.borrowFrom}</Txt>
      <DaysCard routine={routine} week={week} days={candidates} onPick={onPick} />
    </>
  );
}

function BorrowStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const found = routine.days.find((d) => d.id === dayId);
  // Sumados a hoy también van con la descarga, si hay.
  const day = found && week.deload ? deloadDay(found) : found;
  const already = new Set(week.extras.map((e) => e.id));
  const available = day?.exercises.filter((e) => !already.has(e.id)) ?? [];
  const [picked, setPicked] = useState<string[]>([]);
  const t = useT();
  const k = t.week.change;
  if (!day) return <Txt muted>{t.errors.dayMissing}</Txt>;
  if (!week.todayDay) return <Txt muted>{k.nothingToAddTo}</Txt>;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <>
      <Txt muted>{k.markBorrow(day.name)}</Txt>
      <Card>
        {available.map((e, i) => {
          const on = picked.includes(e.id);
          return (
            <Pressable
              key={e.id}
              accessibilityRole="checkbox"
              accessibilityLabel={e.options.map((o) => o.exerciseName).join(' / ')}
              accessibilityState={{ checked: on }}
              onPress={() => toggle(e.id)}
              style={({ pressed }) => ({
                minHeight: 62,
                paddingHorizontal: space.lg,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
                opacity: pressed ? 0.6 : 1,
              })}>
              <CheckMark on={on} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '600' }}>{e.options.map((o) => o.exerciseName).join(' / ')}</Txt>
                <Txt variant="small" muted>
                  {t.common.sets(e.sets)}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </Card>
      {available.length === 0 ? <Txt muted>{k.allBorrowed}</Txt> : null}
      <Button
        title={k.addN(picked.length)}
        disabled={picked.length === 0}
        onPress={async () => {
          // En el orden del día, no en el orden en que se marcaron.
          const ordered = available.filter((e) => picked.includes(e.id)).map((e) => e.id);
          await borrowExercises(db, week, dayId, ordered);
          finish();
        }}
      />
    </>
  );
}

/** Los días que se pueden elegir, con su fecha y su estado. */
function DaysCard({
  routine,
  week,
  days,
  onPick,
}: {
  routine: Routine;
  week: Week;
  days: Week['plan'];
  onPick: (dayId: string) => void;
}) {
  const t = useT();
  const muscleOf = useMuscleOf();
  return (
    <RowsCard style={{ marginTop: 10 }}>
      {days.map((p) => {
        const day = routine.days.find((d) => d.id === p.dayId);
        return (
          <DayPick
            key={p.dayId}
            name={day?.name ?? ''}
            detail={describe(p, week, t)}
            lit={day ? musclesOf(day, muscleOf) : new Set()}
            onPress={() => onPick(p.dayId)}
          />
        );
      })}
    </RowsCard>
  );
}

function nameOf(routine: Routine, dayId: string): string {
  return routine.days.find((d) => d.id === dayId)?.name ?? '';
}

/** "Mañana, pendiente", "El martes, sin hacer", "Saltado". */
function describe(p: Week['plan'][number], week: Week, t: Dict): string {
  const status = t.labels.dayStatus[statusOf(p, week.done, week.today)];
  if (!p.date) return status;
  const when = relativeDay(p.date, week.today, t);
  return `${capitalize(when)}, ${status.toLowerCase()}`;
}

/** Vuelve a Hoy tras aplicar un cambio (aunque la pantalla se haya abierto directo, sin historial). */
function finish() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
