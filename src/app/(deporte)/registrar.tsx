// Pestaña "Registrar" de un deporte: anotar una salida, cómo va la semana y las últimas salidas.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { saveWeekGoal } from '@/db/outings';
import { isOpen, planGoal, whatText } from '@/domain/outing-plan';
import { totalsOf } from '@/domain/outings';
import { useRecording } from '@/gps/recorder';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { useOutingSport } from '@/ui/current-sport';
import { GpsCard } from '@/ui/gps-card';
import { OutingList, WeekTotals } from '@/ui/outing-list';
import { Wide } from '@/ui/pieces';
import { AdviceCard } from '@/ui/plan-advice';
import { LooseOuting, PlanToday, PlanWeek } from '@/ui/plan-week';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useOutingWeek } from '@/ui/use-outing-week';
import { useToday } from '@/ui/use-today';
import { PlanGoalBar, WeekGoal } from '@/ui/week-goal';

export default function LogScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.sports.log;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const sport = useOutingSport();
  const recording = useRecording();
  const { shown, reload } = useOutingWeek(sport.id, today);
  const goal = shown && planGoal(shown.planned, shown.outings);
  const due = new Map(shown?.planned.filter(isOpen).map((w) => [w.date, whatText(w.values, t)]));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <ScreenTitle style={{ marginTop: space.lg, marginBottom: space.xl }}>{t.sports.tabs.log}</ScreenTitle>
      {shown?.hasPlan ? (
        <View style={{ marginBottom: space.sm, gap: space.sm }}>
          <PlanToday planned={shown.planned} today={today} />
          <AdviceCard key={shown.advice?.kind} week={shown} today={today} onChanged={reload} />
          <LooseOuting week={shown} today={today} onChanged={reload} />
        </View>
      ) : null}
      <Wide style={{ gap: space.sm }}>
        {recording || sport.gps ? (
          <GpsCard
            recording={recording ?? null}
            onPress={() =>
              recording ? router.push('/grabar') : router.push({ pathname: '/grabar', params: { deporte: sport.id } })
            }
          />
        ) : null}
        <Button
          title={k.byHand}
          icon="add"
          kind={sport.gps ? 'secondary' : 'primary'}
          onPress={() => router.push({ pathname: '/salida', params: { deporte: sport.id } })}
        />
      </Wide>
      <BackupReminder />
      {!shown ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <>
          <SectionLabel>{k.week}</SectionLabel>
          <WeekTotals outings={shown.outings} sport={sport} today={today} planned={due}>
            {shown.hasPlan ? (
              goal && <PlanGoalBar {...goal} />
            ) : sport.distance ? (
              <WeekGoal
                doneM={totalsOf(shown.outings).distanceM}
                goalM={shown.goal}
                onSave={(meters) => saveWeekGoal(db, sport.id, meters).then(reload)}
              />
            ) : null}
          </WeekTotals>
          <View style={{ marginTop: space.sm }}>
            {shown.hasPlan ? (
              <PlanWeek week={shown} sport={sport} today={today} onChanged={reload} />
            ) : (
              <Wide>
                <Button
                  kind="secondary"
                  title={t.plan.make}
                  icon="week"
                  onPress={() => router.push({ pathname: '/plan', params: { deporte: sport.id } })}
                />
              </Wide>
            )}
          </View>
          <SectionLabel>{k.last}</SectionLabel>
          {shown.last.length ? <OutingList outings={shown.last} sport={sport} /> : <Txt muted>{k.none}</Txt>}
        </>
      )}
    </ScrollView>
  );
}
