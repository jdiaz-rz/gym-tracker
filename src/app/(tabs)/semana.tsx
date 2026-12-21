import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type Week, todayChanged } from '@/db/week';
import { type Routine, isSavedDay } from '@/domain/routine';
import { type DayStatus, type PlannedDay, statusOf, weekDates, weekdayOfDate } from '@/domain/week';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { daySummary } from '@/ui/day-plan';
import { AccentBar, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RotationStatus, useRotation } from '@/ui/rotation-status';
import { TopBar } from '@/ui/top-bar';
import { useWeek } from '@/ui/use-week';

// Pantalla "Semana": qué día de rutina cae en cada fecha de la semana en curso y cómo va cada uno.
export default function WeekScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { state, reload } = useWeek();
  const turn = useRotation();
  const t = useT();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          paddingTop: insets.top + space.lg,
          paddingHorizontal: space.lg,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <TopBar />
      <Txt variant="title" style={{ marginTop: space.xs }}>
        {t.week.screen.title}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>
      {state === undefined ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : state === null ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.noRoutine}
        </Txt>
      ) : (
        <>
          <WeekList routine={state.routine} week={state.week}>
            {turn.rotation ? (
              <View style={{ marginBottom: space.lg }}>
                <RotationStatus
                  rotation={turn.rotation}
                  names={turn.names}
                  today={state.week.today}
                  showNow={false}
                  onChanged={() => {
                    turn.reload();
                    reload();
                  }}
                />
              </View>
            ) : null}
          </WeekList>
        </>
      )}
    </ScrollView>
  );
}

function WeekList({ routine, week, children }: { routine: Routine; week: Week; children?: ReactNode }) {
  const c = useTheme();
  const t = useT();
  const s = t.week.screen;
  const undated = week.plan.filter((p) => p.date === null);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={s.openRoutines(routine.name)}
        onPress={() => router.push('/mis-rutinas')}
        style={({ pressed }) => ({
          marginTop: space.md,
          marginBottom: children ? space.xs : space.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Txt muted style={{ flexShrink: 1 }}>
          {routine.name}
        </Txt>
        <Txt variant="small" style={{ fontWeight: '700' }}>
          {s.myRoutines}
        </Txt>
        <Ionicons name="chevron-forward" size={16} color={c.textMuted} />
      </Pressable>
      {children}
      <Card>
        {weekDates(week.weekStart).map((date, i) => {
          const days = week.plan.filter((p) => p.date === date);
          const isToday = date === week.today;
          return (
            <View
              key={date}
              style={{
                flexDirection: 'row',
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
                borderLeftWidth: 3,
                borderLeftColor: isToday ? c.accent : 'transparent',
              }}>
              <View style={{ width: 92, paddingLeft: space.lg, paddingVertical: space.md }}>
                <Txt variant="small" style={{ fontWeight: '700', color: isToday ? c.text : c.textMuted }}>
                  {t.common.weekdays[weekdayOfDate(date)]}
                </Txt>
                {isToday ? (
                  <Txt variant="small" style={{ color: c.textFaint }}>
                    {s.today}
                  </Txt>
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                {days.length === 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={date < week.today}
                    onPress={() => router.push({ pathname: '/usar-dia-guardado', params: { fecha: date } })}
                    style={({ pressed }) => ({
                      minHeight: touch + 12,
                      justifyContent: 'center',
                      paddingRight: space.lg,
                      opacity: pressed ? 0.6 : 1,
                    })}>
                    <Txt style={{ fontWeight: '700', color: c.textFaint }}>{s.rest}</Txt>
                    {date >= week.today ? (
                      <Txt variant="small" style={{ color: c.textFaint }}>
                        {s.tapForSaved}
                      </Txt>
                    ) : null}
                  </Pressable>
                ) : (
                  days.map((p) => <DayRow key={p.dayId} p={p} routine={routine} week={week} />)
                )}
              </View>
            </View>
          );
        })}
      </Card>
      {undated.length ? (
        <Card style={{ marginTop: space.lg }}>
          {undated.map((p) => (
            <View key={p.dayId} style={{ flexDirection: 'row' }}>
              <View style={{ width: 92, paddingLeft: space.lg, paddingVertical: space.md }}>
                <Txt variant="small" style={{ fontWeight: '700', color: c.textMuted }}>
                  {s.didNotFit}
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <DayRow p={p} routine={routine} week={week} />
              </View>
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}

function DayRow({ p, routine, week }: { p: PlannedDay; routine: Routine; week: Week }) {
  const c = useTheme();
  const t = useT();
  const s = t.week.screen;
  const day = routine.days.find((d) => d.id === p.dayId);
  if (!day) return null;
  // El día de hoy se muestra con los cambios de hoy (series, repeticiones, ejercicios), no como la rutina.
  const isTodays = p.date === week.today && week.todayDay?.id === day.id;
  const shown = isTodays && week.todayDay ? week.todayDay : day;
  const changedToday = isTodays && todayChanged(week, day);
  const status = statusOf(p, week.done, week.today);
  // Si la fecha de esta semana no es la que le da la rutina, se avisa de dónde venía.
  const moved = p.date !== null && day.weekday !== null && weekdayOfDate(p.date) !== day.weekday;
  const faded = status === 'saltado' || status === 'en_parte';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/dia/[id]', params: { id: day.id } })}
      style={({ pressed }) => ({
        minHeight: touch + 12,
        paddingVertical: space.md,
        paddingRight: space.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt
          style={{
            fontWeight: '700',
            color: faded ? c.textFaint : c.text,
            textDecorationLine: status === 'saltado' ? 'line-through' : 'none',
          }}>
          {day.name}
        </Txt>
        <Txt variant="small" muted>
          {daySummary(shown, t)}
          {changedToday ? s.changedToday : ''}
          {moved && day.weekday ? s.movedFrom(t.common.weekdays[day.weekday]) : ''}
          {isSavedDay(day.id) ? s.savedOnly : ''}
        </Txt>
        {status === 'pendiente' ? null : <StatusTag status={status} />}
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
    </Pressable>
  );
}

function StatusTag({ status }: { status: DayStatus }) {
  const c = useTheme();
  const t = useT();
  const color = status === 'hecho' ? c.text : status === 'sin_hacer' ? c.warning : c.textFaint;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {status === 'hecho' ? <Ionicons name="checkmark-circle" size={14} color={c.text} /> : null}
      <Txt variant="small" style={{ color, fontWeight: '700' }}>
        {t.labels.dayStatus[status]}
      </Txt>
    </View>
  );
}
