import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type Week, saveWeek } from '@/db/week';
import { longDate } from '@/domain/logging';
import { type Mark, missedDays, relativeDay, setMark } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { CycleChange, CycleNotice, CycleRest } from '@/ui/cycle-today';
import { DeloadBanner } from '@/ui/deload-ui';
import { DiscomfortToday } from '@/ui/discomfort-today';
import { DayPlan, daySummary, useDayProgress } from '@/ui/day-plan';
import { AccentBar, Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { UnsavedSets, useUnsavedSets } from '@/ui/unsaved-sets';
import { useBody } from '@/ui/use-body';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';

// Pantalla "Hoy": el día que toca hoy en la semana en curso (con sus cambios), o el descanso y lo que sigue.
export default function TodayScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { state, reload } = useWeek(today);
  const t = useT();
  const s = t.today.screen;
  const dateLabel = longDate(today, t);
  const week = state?.week;
  const day = week?.todayDay ?? null;
  const progress = useDayProgress(day);
  const unsaved = useUnsavedSets(day, today);
  const openSheet = (id: string) => router.push({ pathname: '/sesion/[id]', params: { id } });
  const { body, reload: reloadBody } = useBody(today);
  const [changing, setChanging] = useState(false);
  const cycle = week?.cycle ?? null;

  const changeDay = (paso: string, dia?: string) =>
    router.push({ pathname: '/cambiar-dia', params: dia ? { paso, dia } : { paso } });
  const mark = async (dayId: string, m: Mark) => {
    if (!week) return;
    await saveWeek(db, week.weekStart, setMark(week.plan, dayId, m));
    reload();
  };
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
  const nameOf = (dayId: string) => state?.routine.days.find((d) => d.id === dayId)?.name ?? '';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar label={dateLabel} />
      <Txt variant="title" style={{ marginTop: space.xs }}>
        {day ? day.name : s.title}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>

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
          <DeloadBanner week={week} onChanged={reload} />
          <DiscomfortToday body={body} onChanged={reloadBody} />
          {cycle ? <CycleNotice week={week} routine={state.routine} onChanged={reload} /> : null}
          {[latest]
            .flatMap((p) => (p ? [p] : []))
            .map((p) => (
              <Card key={p.dayId} style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
                <View style={{ gap: space.xs }}>
                  <Txt variant="label" style={{ color: c.warning }}>
                    {s.missed}
                  </Txt>
                  <Txt style={{ fontWeight: '700' }}>
                    {capitalize(relativeDay(p.date!, week.today, t))}: {nameOf(p.dayId)}
                  </Txt>
                </View>
                <View style={{ gap: space.sm }}>
                  {week.hasSetsToday ? null : (
                    <Button title={s.shiftWeek} kind="secondary" onPress={() => changeDay('correr', p.dayId)} />
                  )}
                  {day ? (
                    <Button title={s.addToToday} kind="secondary" onPress={() => changeDay('sumar', p.dayId)} />
                  ) : null}
                  <Button title={s.skipIt} kind="secondary" onPress={() => mark(p.dayId, 'saltado')} />
                </View>
                {older.length ? (
                  <View style={{ gap: space.sm, borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md }}>
                    <Txt variant="small" muted>
                      {s.alsoMissed(older.map((o) => relativeDay(o.date!, week.today, t)).join(', '))}
                    </Txt>
                    <Button title={s.skipThose(older.length)} kind="secondary" onPress={skipOlder} />
                  </View>
                ) : null}
              </Card>
            ))}

          {day ? (
            <>
              <Txt muted style={{ marginTop: space.md, marginBottom: space.lg }}>
                {daySummary(day, t)}
                {week.extras.length ? s.addedFromOther(week.extras.length) : ''}
              </Txt>
              <DayPlan
                day={day}
                progress={progress}
                flags={body?.flags}
                below={(ex) =>
                  unsaved[ex.id] ? (
                    <UnsavedSets
                      items={unsaved[ex.id]}
                      day={day}
                      slotId={ex.id}
                      today={today}
                      deload={week.deload !== null}
                      onOpen={() => openSheet(ex.id)}
                      onChanged={reload}
                    />
                  ) : null
                }
                onOpen={(ex) => openSheet(ex.id)}
              />
              <View style={{ marginTop: space.lg, flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title={s.editToday} kind="secondary" onPress={() => router.push('/editar-hoy')} />
                </View>
                {cycle && week.hasSetsToday ? null : (
                  <View style={{ flex: 1 }}>
                    <Button
                      title={s.changeDay}
                      kind="secondary"
                      onPress={() => (cycle ? setChanging((v) => !v) : changeDay('menu'))}
                    />
                  </View>
                )}
              </View>
              {cycle && changing ? (
                <CycleChange
                  week={week}
                  routine={state.routine}
                  onChanged={reload}
                  onClose={() => setChanging(false)}
                />
              ) : null}
            </>
          ) : cycle?.now.kind === 'descanso' ? (
            <CycleRest week={week} routine={state.routine} onChanged={reload} />
          ) : week.skippedToday ? (
            <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
              <Txt variant="heading">{s.skippedTitle}</Txt>
              <Txt muted>{s.skippedText(week.skippedToday.name)}</Txt>
              <Button title={s.undo} kind="secondary" onPress={() => mark(week.skippedToday!.id, 'normal')} />
            </Card>
          ) : (
            <RestDay week={week} nameOf={nameOf} onDoDay={() => changeDay('intercambiar')} />
          )}
        </>
      )}
      <BackupReminder />
    </ScrollView>
  );
}

function RestDay({ week, nameOf, onDoDay }: { week: Week; nameOf: (id: string) => string; onDoDay: () => void }) {
  // Próximo día programado de esta semana (después de hoy), si queda alguno.
  const t = useT();
  const s = t.today.screen;
  const next = week.plan
    .filter((p) => p.mark === 'normal' && p.date !== null && p.date > week.today && !week.done.has(p.dayId))
    .sort((a, b) => (a.date! < b.date! ? -1 : 1))[0];
  return (
    <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
      <Txt variant="heading">{s.restDay}</Txt>
      {next ? (
        <>
          <Txt muted>
            {capitalize(relativeDay(next.date!, week.today, t))}: {nameOf(next.dayId)}
          </Txt>
          <Button
            kind="secondary"
            title={s.seeNext}
            onPress={() => router.push({ pathname: '/dia/[id]', params: { id: next.dayId } })}
          />
        </>
      ) : (
        <Txt muted>{s.noMoreDays}</Txt>
      )}
      {week.hasSetsToday ? null : <Button kind="secondary" title={s.trainToday} onPress={onDoDay} />}
    </Card>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
