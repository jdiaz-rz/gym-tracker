import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type Week, borrowExercises, saveWeek } from '@/db/week';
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
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { Button, Card, Txt, ScreenTitle } from '@/ui/primitives';
import { useWeek } from '@/ui/use-week';
import { Icon } from '@/ui/icon';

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
      <Option
        title={k.swap}
        text={k.swapText}
        disabled={locked || !canSwap}
        note={!locked && !canSwap ? k.noDaysLeft : undefined}
        onPress={() => go('intercambiar')}
      />
      <Option title={k.shift} text={k.shiftText} disabled={locked} onPress={() => go('correr', week.todayDay?.id)} />
      <Option title={k.skip} text={k.skipText} disabled={locked} onPress={() => go('saltar')} />
      <Option
        title={k.saved}
        text={k.savedText}
        disabled={locked}
        onPress={() => router.replace({ pathname: '/usar-dia-guardado', params: { fecha: week.today } })}
      />
      <Option
        title={k.borrow}
        text={k.borrowText}
        disabled={!canBorrow}
        note={!canBorrow ? k.noBorrow : undefined}
        onPress={() => go('sumar')}
      />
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
      {candidates.map((p) => (
        <Option
          key={p.dayId}
          title={nameOf(routine, p.dayId)}
          text={describe(p, week, t)}
          onPress={async () => {
            await saveWeek(db, week.weekStart, swapIntoToday(week.plan, p.dayId, week.today));
            finish();
          }}
        />
      ))}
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
              padding: space.md,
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
      {candidates.map((p) => (
        <Option
          key={p.dayId}
          title={nameOf(routine, p.dayId)}
          text={describe(p, week, t)}
          onPress={() => onPick(p.dayId)}
        />
      ))}
    </>
  );
}

function BorrowStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const day = routine.days.find((d) => d.id === dayId);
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
                minHeight: touch + 8,
                paddingHorizontal: space.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
                opacity: pressed ? 0.6 : 1,
              })}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: radius.sm,
                  borderWidth: 2,
                  borderColor: on ? c.accent : c.textFaint,
                  backgroundColor: on ? c.accent : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {on ? <Icon name="check" size={16} color={c.onAccent} /> : null}
              </View>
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

function Option({
  title,
  text,
  note,
  disabled,
  onPress,
}: {
  title: string;
  text: string;
  note?: string;
  disabled?: boolean;
  onPress: () => void;
}): ReactNode {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: disabled ? 0.45 : pressed ? 0.7 : 1 })}>
      <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt style={{ fontWeight: '600' }}>{title}</Txt>
          <Txt variant="small" muted>
            {text}
          </Txt>
          {note ? (
            <Txt variant="small" style={{ color: c.textFaint }}>
              {note}
            </Txt>
          ) : null}
        </View>
        {disabled ? null : <Icon name="forward" size={18} color={c.textFaint} />}
      </Card>
    </Pressable>
  );
}

function nameOf(routine: Routine, dayId: string): string {
  return routine.days.find((d) => d.id === dayId)?.name ?? '';
}

/** "Mañana · Pendiente", "El martes · Sin hacer", "Saltado". */
function describe(p: Week['plan'][number], week: Week, t: Dict): string {
  const status = t.labels.dayStatus[statusOf(p, week.done, week.today)];
  if (!p.date) return status;
  const when = relativeDay(p.date, week.today, t);
  return `${capitalize(when)} · ${status}`;
}

/** Vuelve a Hoy tras aplicar un cambio (aunque la pantalla se haya abierto directo, sin historial). */
function finish() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
