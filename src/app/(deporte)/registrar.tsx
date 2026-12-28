// Pestaña "Registrar" de un deporte: anotar una salida, cómo va la semana y las últimas salidas.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { saveWeekGoal } from '@/db/outings';
import { totalsOf } from '@/domain/outings';
import { useRecording } from '@/gps/recorder';
import { contentWidth, space, useTheme } from '@/theme';
import { NoticeStack } from '@/ui/notices';
import { BackupReminder } from '@/ui/backup-reminder';
import { useOutingSport } from '@/ui/current-sport';
import { GpsCard } from '@/ui/gps-card';
import { OutingList, WeekTotals } from '@/ui/outing-list';
import { Wide } from '@/ui/pieces';
import { AdviceCard, LooseOuting } from '@/ui/plan-advice';
import { PlanToday } from '@/ui/plan-today';
import { PlanWeek } from '@/ui/plan-week';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useOutingWeek } from '@/ui/use-outing-week';
import { useToday } from '@/ui/use-today';
import { WatchOffer } from '@/ui/watch-outing';
import { WeekGoal } from '@/ui/week-goal';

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
  const record = () => router.push({ pathname: '/grabar', params: { deporte: sport.id } });
  const byHand = () => router.push({ pathname: '/salida', params: { deporte: sport.id } });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <ScreenTitle style={{ marginTop: space.lg, marginBottom: space.xl }}>{t.sports.tabs.log}</ScreenTitle>
      {recording ? (
        <Wide>
          <GpsCard recording={recording} onPress={() => router.push('/grabar')} />
        </Wide>
      ) : null}
      {shown ? <WatchOffer sport={sport.id} today={today} onChanged={reload} /> : null}
      {shown?.hasPlan ? (
        <View style={{ marginTop: recording ? space.sm : 0, gap: space.sm }}>
          {recording ? null : (
            <PlanToday week={shown} gps={sport.gps} today={today} onRecord={record} onByHand={byHand} />
          )}
          <AdviceCard key={shown.advice?.kind} week={shown} today={today} onChanged={reload} />
          <LooseOuting week={shown} today={today} onChanged={reload} />
        </View>
      ) : null}
      {/* Mientras no se sabe si hay plan no se muestra ninguno de los dos: si no, uno salta al otro. */}
      {shown && (recording || !shown.hasPlan) ? (
        <Wide style={{ marginTop: recording ? space.sm : 0, gap: space.sm }}>
          {!recording && sport.gps ? <GpsCard recording={null} onPress={record} /> : null}
          <Button title={k.byHand} icon="add" kind={sport.gps ? 'secondary' : 'primary'} onPress={byHand} />
        </Wide>
      ) : null}
      <NoticeStack>
        <BackupReminder />
      </NoticeStack>
      {!shown ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <>
          <SectionLabel>{k.week}</SectionLabel>
          {shown.hasPlan ? (
            <PlanWeek week={shown} sport={sport} today={today} onChanged={reload} />
          ) : (
            <View style={{ gap: space.sm }}>
              <WeekTotals outings={shown.outings} sport={sport} today={today}>
                {sport.distance ? (
                  <WeekGoal
                    doneM={totalsOf(shown.outings).distanceM}
                    goalM={shown.goal}
                    onSave={(meters) => saveWeekGoal(db, sport.id, meters).then(reload)}
                  />
                ) : null}
              </WeekTotals>
              <Wide>
                <Button
                  kind="secondary"
                  title={t.plan.make}
                  icon="week"
                  onPress={() => router.push({ pathname: '/plan', params: { deporte: sport.id } })}
                />
              </Wide>
            </View>
          )}
          <SectionLabel>{k.last}</SectionLabel>
          {shown.last.length ? (
            <OutingList outings={shown.last} sport={sport} onChanged={reload} />
          ) : (
            <Txt muted>{k.none}</Txt>
          )}
        </>
      )}
    </ScrollView>
  );
}
