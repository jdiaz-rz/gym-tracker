import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type Week, saveWeek } from '@/db/week';
import { type Mark, missedDays, relativeDay, setMark } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { DayPlan, daySummary, useDayProgress } from '@/ui/day-plan';
import { AccentBar, Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useWeek } from '@/ui/use-week';

// Pantalla "Hoy": el día que toca hoy en la semana en curso (con sus cambios), o el descanso y lo que sigue.
export default function TodayScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { state, reload } = useWeek();
  const dateLabel = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  const week = state?.week;
  const day = week?.todayDay ?? null;
  const progress = useDayProgress(day);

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
        {day ? day.name : 'Hoy'}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>

      {state === undefined ? (
        <Txt muted style={{ marginTop: space.xl }}>
          Cargando…
        </Txt>
      ) : state === null || !week ? (
        <Card style={{ marginTop: space.xl, padding: space.lg }}>
          <Txt muted>No hay una rutina activa.</Txt>
        </Card>
      ) : (
        <>
          {[latest]
            .flatMap((p) => (p ? [p] : []))
            .map((p) => (
              <Card key={p.dayId} style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
                <View style={{ gap: space.xs }}>
                  <Txt variant="label" style={{ color: c.warning }}>
                    Quedó sin hacer
                  </Txt>
                  <Txt style={{ fontWeight: '700' }}>
                    {capitalize(relativeDay(p.date!, week.today))}: {nameOf(p.dayId)}
                  </Txt>
                </View>
                <View style={{ gap: space.sm }}>
                  {week.hasSetsToday ? null : (
                    <Button title="Correr la semana" kind="secondary" onPress={() => changeDay('correr', p.dayId)} />
                  )}
                  {day ? (
                    <Button
                      title="Sumar ejercicios a hoy"
                      kind="secondary"
                      onPress={() => changeDay('sumar', p.dayId)}
                    />
                  ) : null}
                  <Button title="Saltarlo" kind="secondary" onPress={() => mark(p.dayId, 'saltado')} />
                </View>
                {older.length ? (
                  <View style={{ gap: space.sm, borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md }}>
                    <Txt variant="small" muted>
                      También quedaron sin hacer: {older.map((o) => relativeDay(o.date!, week.today)).join(', ')}.
                    </Txt>
                    <Button
                      title={older.length === 1 ? 'Saltar ese día' : `Saltar esos ${older.length} días`}
                      kind="secondary"
                      onPress={skipOlder}
                    />
                  </View>
                ) : null}
              </Card>
            ))}

          {day ? (
            <>
              <Txt muted style={{ marginTop: space.md, marginBottom: space.lg }}>
                {daySummary(day)}
                {week.extras.length ? ` · ${week.extras.length} sumados de otro día` : ''}
              </Txt>
              <DayPlan
                day={day}
                progress={progress}
                onOpen={(ex) => router.push({ pathname: '/sesion/[id]', params: { id: ex.id } })}
              />
              <View style={{ marginTop: space.lg, flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title="Editar hoy" kind="secondary" onPress={() => router.push('/editar-hoy')} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Cambiar día" kind="secondary" onPress={() => changeDay('menu')} />
                </View>
              </View>
            </>
          ) : week.skippedToday ? (
            <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
              <Txt variant="heading">Día saltado</Txt>
              <Txt muted>Saltaste {week.skippedToday.name} esta semana.</Txt>
              <Button title="Deshacer" kind="secondary" onPress={() => mark(week.skippedToday!.id, 'normal')} />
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
  const next = week.plan
    .filter((p) => p.mark === 'normal' && p.date !== null && p.date > week.today && !week.done.has(p.dayId))
    .sort((a, b) => (a.date! < b.date! ? -1 : 1))[0];
  return (
    <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
      <Txt variant="heading">Día de descanso</Txt>
      {next ? (
        <>
          <Txt muted>
            {capitalize(relativeDay(next.date!, week.today))}: {nameOf(next.dayId)}
          </Txt>
          <Button
            kind="secondary"
            title="Ver lo que sigue"
            onPress={() => router.push({ pathname: '/dia/[id]', params: { id: next.dayId } })}
          />
        </>
      ) : (
        <Txt muted>No quedan días de entrenamiento esta semana.</Txt>
      )}
      {week.hasSetsToday ? null : <Button kind="secondary" title="Entrenar hoy un día" onPress={onDoDay} />}
    </Card>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
