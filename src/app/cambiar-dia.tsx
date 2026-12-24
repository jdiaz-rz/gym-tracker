import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { useT } from '@/i18n';
import { type Week, saveWeek } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { borrowCandidates, statusOf, swapCandidates, swapIntoToday } from '@/domain/week';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { BorrowStep, describeDay } from '@/ui/change-borrow';
import { CycleStep } from '@/ui/change-cycle';
import { ChangePage, finishChange } from '@/ui/change-page';
import { ShiftStep } from '@/ui/change-shift';
import { SkipStep } from '@/ui/change-skip';
import { daySummary } from '@/ui/day-plan';
import { DayPick, OptionRow } from '@/ui/pieces';
import { RowsCard } from '@/ui/setting-rows';
import { useWeek } from '@/ui/use-week';

type Step = 'menu' | 'ciclo' | 'intercambiar' | 'correr' | 'saltar' | 'sumar';

// Cambios de la semana en curso: intercambiar, correr, saltar o sumar ejercicios de otro día.
export default function ChangeDayScreen() {
  const params = useLocalSearchParams<{ paso?: Step; dia?: string }>();
  const { state } = useWeek();
  const t = useT();
  const [step, setStep] = useState<Step>(params.paso ?? 'menu');
  const [dayId, setDayId] = useState<string | undefined>(params.dia);

  const go = (s: Step, d?: string) => {
    setStep(s);
    setDayId(d);
  };

  const title = step === 'ciclo' ? t.routines.cycle.changeTitle : t.week.change.titles[step];
  return (
    <>
      <Stack.Screen options={{ title }} />
      {!state ? (
        <ChangePage title={title} text={state === null ? t.today.screen.noRoutine : t.today.screen.loading} />
      ) : step === 'menu' ? (
        <Menu week={state.week} go={go} />
      ) : step === 'ciclo' ? (
        <CycleStep {...state} />
      ) : step === 'intercambiar' ? (
        <SwapStep {...state} />
      ) : step === 'correr' ? (
        <ShiftStep {...state} dayId={dayId ?? state.week.todayDay?.id} />
      ) : step === 'saltar' ? (
        <SkipStep {...state} onShift={() => go('correr', state.week.todayDay?.id)} onSwap={() => go('intercambiar')} />
      ) : dayId ? (
        <BorrowStep {...state} dayId={dayId} />
      ) : (
        <PickBorrowDay {...state} onPick={(d) => setDayId(d)} />
      )}
    </>
  );
}

function Menu({ week, go }: { week: Week; go: (s: Step, d?: string) => void }) {
  const k = useT().week.change;
  const locked = week.hasSetsToday;
  const canSwap = swapCandidates(week.plan, week.done, week.today).length > 0;
  const canBorrow = borrowCandidates(week.plan, week.done, week.today).length > 0;
  return (
    <ChangePage title={k.titles.menu} text={locked ? k.locked : undefined}>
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
    </ChangePage>
  );
}

function SwapStep({ routine, week }: { routine: Routine; week: Week }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.week.change;
  const candidates = swapCandidates(week.plan, week.done, week.today);
  const current = week.todayDay;
  return (
    <ChangePage
      title={k.titles.intercambiar}
      text={candidates.length ? (current ? k.pickSwapMoves(current.name) : k.pickSwap) : k.noDaysLeft}>
      {candidates.length ? (
        <DaysCard
          routine={routine}
          week={week}
          days={candidates}
          onPick={async (id) => {
            await saveWeek(db, week.weekStart, swapIntoToday(week.plan, id, week.today));
            finishChange();
          }}
        />
      ) : null}
    </ChangePage>
  );
}

function PickBorrowDay({ routine, week, onPick }: { routine: Routine; week: Week; onPick: (dayId: string) => void }) {
  const t = useT();
  const candidates = borrowCandidates(week.plan, week.done, week.today);
  return (
    <ChangePage title={t.week.change.titles.sumar} text={t.week.change.borrowFrom}>
      <DaysCard summary routine={routine} week={week} days={candidates} onPick={onPick} />
    </ChangePage>
  );
}

/** Los días que se pueden elegir, con su fecha y su estado. */
function DaysCard({
  routine,
  week,
  days,
  summary,
  onPick,
}: {
  routine: Routine;
  week: Week;
  days: Week['plan'];
  /** Decir también cuántos ejercicios y series tiene. */
  summary?: boolean;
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
            detail={describeDay(p, week, t)}
            warn={summary && statusOf(p, week.done, week.today) === 'sin_hacer'}
            more={summary && day ? daySummary(day, t) : undefined}
            lit={day ? musclesOf(day, muscleOf) : new Set()}
            onPress={() => onPick(p.dayId)}
          />
        );
      })}
    </RowsCard>
  );
}
