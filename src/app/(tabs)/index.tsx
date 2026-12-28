import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type Week, dayAsPlanned, saveWeek } from '@/db/week';
import { capitalize, longDate } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import { type Mark, missedDays, relativeDay, setMark } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { CycleNotice, CycleRest } from '@/ui/cycle-today';
import { DeloadBanner } from '@/ui/deload-ui';
import { DiscomfortToday } from '@/ui/discomfort-today';
import { DayPlan, useDayProgress } from '@/ui/day-plan';
import { DragScroll } from '@/ui/drag-scroll';
import { editTodayFrom } from '@/ui/edit-from';
import { MissedDay } from '@/ui/missed-day';
import { NoticeStack } from '@/ui/notices';
import { MonthOffer } from '@/ui/month-parts';
import { PlateauMany } from '@/ui/plateau';
import { Button, Card, IconButton, SectionLabel, Txt } from '@/ui/primitives';
import { RestDay } from '@/ui/rest-day';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';
import { ShortDay } from '@/ui/short-day';
import { TodayHeader } from '@/ui/today-header';
import { DiscardedSets, UnsavedSets, useUnsavedSets } from '@/ui/unsaved-sets';
import { useBody } from '@/ui/use-body';
import { usePlateaus } from '@/ui/use-plateaus';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';

// Pantalla "Hoy": el día que toca hoy en la semana en curso (con sus cambios), o el descanso y lo que sigue.
export default function TodayScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const today = useToday();
  const { state, reload } = useWeek(today);
  const t = useT();
  const s = t.today.screen;
  const dateLabel = longDate(today, t);
  const week = state?.week;
  const day = week?.todayDay ?? null;
  const progress = useDayProgress(day);
  const drafts = useUnsavedSets(day, today);
  const openSheet = (id: string) => router.push({ pathname: '/sesion/[id]', params: { id } });
  const { body, reload: reloadBody } = useBody(today);
  const { plateaus, reload: reloadPlateaus } = usePlateaus(state, body, { today });
  const rest = useRestTimer();
  const cycle = week?.cycle ?? null;

  const changeDay = (paso: string, dia?: string) =>
    router.push({ pathname: '/cambiar-dia', params: dia ? { paso, dia } : { paso } });
  /** Se sostuvo un ejercicio: queda en su puesto nuevo y se pasa a Editar hoy. */
  const editFrom = (from: number, to: number) => week && editTodayFrom(db, week, from, to);
  const mark = async (dayId: string, m: Mark) => {
    if (!week) return;
    await saveWeek(db, week.weekStart, setMark(week.plan, dayId, m));
    reload();
  };
  const done = day && progress ? day.exercises.map((e) => (progress[e.id]?.done ?? 0) / e.sets) : [];
  const started = done.some((d) => d > 0);
  const finished = started && done.every((d) => d >= 1);
  const missed = week ? missedDays(week.plan, week.done, week.today) : [];
  // Se muestra completo solo el más reciente; los anteriores se pueden saltar juntos.
  const latest = missed.at(-1);
  const older = missed.slice(0, -1);
  const skipOlder = async () => {
    if (!week) return;
    await saveWeek(
      db,
      week.weekStart,
      older.reduce((plan, p) => setMark(plan, p.dayId, 'saltado'), week.plan),
    );
    reload();
  };
  const dayOf = (dayId: string) => {
    const day = state?.routine.days.find((d) => d.id === dayId);
    return state && day && dayAsPlanned(state.week, day);
  };
  const nameOf = (dayId: string) => dayOf(dayId)?.name ?? '';
  const restToday = cycle?.now.kind === 'descanso' ? cycle.now : null;
  const next = week ? nextOf(week) : undefined;
  // Lo que se dice arriba cuando no hay entrenamiento.
  const idle = !week || day ? null : restToday ? s.restDay : week.skippedToday ? s.skippedTitle : s.restDay;
  const idleText = restToday
    ? `${s.restText}\n${t.routines.cycle.restCount(restToday.n, restToday.of)}`
    : !restToday && week?.skippedToday
      ? s.skippedText(week.skippedToday.name)
      : s.restText;

  return (
    <DragScroll
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingBottom: space.xxl + REST_BAR_SPACE }}>
      <TodayHeader
        dateLabel={capitalize(dateLabel)}
        title={day?.name ?? idle ?? s.title}
        text={idle ? idleText : undefined}
        day={day}
        progress={progress}
        extras={week?.extras.length ?? 0}
        skipped={
          idle && week?.skippedToday && !restToday
            ? { day: week.skippedToday, onUndo: () => mark(week.skippedToday!.id, 'normal') }
            : undefined
        }
        onSummary={() => router.push('/resumen')}
        onOpen={openSheet}
      />
      <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
        <NoticeStack>
          {state && week ? (
            <>
              {cycle ? <CycleNotice week={week} routine={state.routine} onChanged={reload} /> : null}
              {latest ? (
                <MissedDay
                  title={`${capitalize(relativeDay(latest.date!, week.today, t))}: ${nameOf(latest.dayId)}`}
                  onShift={week.hasSetsToday ? undefined : () => changeDay('correr', latest.dayId)}
                  onAdd={day ? () => changeDay('sumar', latest.dayId) : undefined}
                  onSkip={() => mark(latest.dayId, 'saltado')}
                  older={older.map((o) => relativeDay(o.date!, week.today, t))}
                  onSkipOlder={skipOlder}
                />
              ) : null}
              <PlateauMany
                plateaus={plateaus}
                routine={state.routine}
                today={today}
                onChanged={() => {
                  reload();
                  reloadPlateaus();
                }}
              />
              <DiscomfortToday body={body} onChanged={reloadBody} />
              <DeloadBanner week={week} onChanged={reload} />
            </>
          ) : null}
          <BackupReminder />
          <MonthOffer today={today} />
        </NoticeStack>
        {state === undefined ? (
          <Txt muted style={{ marginTop: space.xl }}>
            {s.loading}
          </Txt>
        ) : state === null || !week ? (
          <Card style={{ marginTop: space.xl, padding: space.lg }}>
            <Txt muted>{s.noRoutine}</Txt>
          </Card>
        ) : (
          <>
            {day ? (
              <>
                <SectionLabel
                  actions={
                    <>
                      {cycle && week.hasSetsToday ? null : (
                        <IconButton
                          square
                          icon="changeDay"
                          label={s.changeDay}
                          onPress={() => changeDay(cycle ? 'ciclo' : 'menu')}
                        />
                      )}
                      <IconButton square icon="edit" label={s.editToday} onPress={() => router.push('/editar-hoy')} />
                    </>
                  }>
                  {s.list}
                </SectionLabel>
                {progress ? <ShortDay week={week} day={day} progress={progress} onChanged={reload} /> : null}
                <DayPlan
                  day={day}
                  source={week}
                  progress={progress}
                  flags={body?.flags}
                  before={week.deload ? setsBefore(state.routine) : undefined}
                  below={(ex) =>
                    drafts.unsaved[ex.id]?.length ? (
                      <UnsavedSets
                        state={drafts}
                        day={day}
                        slotId={ex.id}
                        today={today}
                        deload={week.deload !== null}
                        onOpen={() => openSheet(ex.id)}
                        onChanged={reload}
                      />
                    ) : null
                  }
                  after={(ex) => <DiscardedSets state={drafts} slotId={ex.id} />}
                  onOpen={(ex) => openSheet(ex.id)}
                  onDrag={editFrom}
                />
                {started && !finished ? (
                  <View style={{ marginTop: space.xl }}>
                    <Button
                      icon="finish"
                      title={s.finish}
                      kind="secondary"
                      onPress={() => {
                        rest.stop();
                        router.push('/resumen');
                      }}
                    />
                  </View>
                ) : null}
              </>
            ) : cycle?.now.kind === 'descanso' ? (
              <CycleRest week={week} routine={state.routine} onChanged={reload} />
            ) : (
              <RestDay
                when={next ? capitalize(relativeDay(next.date!, week.today, t)) : ''}
                next={(next && dayOf(next.dayId)) ?? null}
                train={
                  week.hasSetsToday || week.skippedToday
                    ? undefined
                    : { title: s.trainToday, onPress: () => changeDay('intercambiar') }
                }
              />
            )}
          </>
        )}
      </View>
    </DragScroll>
  );
}

/** Las series de cada ejercicio en la rutina, sin descarga. */
const setsBefore = (routine: Routine): Record<string, number> =>
  Object.fromEntries(routine.days.flatMap((d) => d.exercises.map((e) => [e.id, e.sets])));

/** El próximo día programado de esta semana (después de hoy) que falta por hacer. */
function nextOf(week: Week) {
  return week.plan
    .filter((p) => p.mark === 'normal' && p.date !== null && p.date > week.today && !week.done.has(p.dayId))
    .sort((a, b) => (a.date! < b.date! ? -1 : 1))[0];
}
