// Pestaña "Registrar" de un deporte: anotar una salida, cómo va la semana y las últimas salidas.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { getWeekGoal, lastOutings, listOutings, saveWeekGoal } from '@/db/outings';
import { type Outing, distanceText, totalsOf } from '@/domain/outings';
import { addDays, weekStartOf } from '@/domain/week';
import { useRecording } from '@/gps/recorder';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { useOutingSport } from '@/ui/current-sport';
import { OutingList, WeekTotals } from '@/ui/outing-list';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { WeekGoal } from '@/ui/week-goal';

const LAST = 5;

export default function LogScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.sports.log;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const sport = useOutingSport();
  const [data, setData] = useState<{ sport: string; week: Outing[]; last: Outing[]; goal: number | null } | null>(null);
  const recording = useRecording();

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const monday = weekStartOf(today);
      Promise.all([
        listOutings(db, sport.id, monday, addDays(monday, 6)),
        lastOutings(db, sport.id, LAST),
        getWeekGoal(db, sport.id),
      ]).then(([week, last, goal]) => alive && setData({ sport: sport.id, week, last, goal }));
      return () => {
        alive = false;
      };
    }, [db, sport.id, today]),
  );
  // Al cambiar de deporte no se muestran ni un momento las salidas del otro.
  const shown = data?.sport === sport.id ? data : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <ScreenTitle style={{ marginTop: space.lg, marginBottom: space.xl }}>{t.sports.tabs.log}</ScreenTitle>
      <Wide style={{ gap: space.sm }}>
        {recording ? (
          <Button
            title={t.record.back}
            subtitle={`${t.sports.names[recording.rec.sport]}, ${distanceText(recording.live.meters, t)}`}
            icon="route"
            onPress={() => router.push('/grabar')}
          />
        ) : sport.gps ? (
          <Button
            title={t.record.start}
            icon="route"
            onPress={() => router.push({ pathname: '/grabar', params: { deporte: sport.id } })}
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
          <WeekTotals outings={shown.week} sport={sport} today={today}>
            {sport.distance ? (
              <WeekGoal
                doneM={totalsOf(shown.week).distanceM}
                goalM={shown.goal}
                onSave={(goal) => {
                  setData({ ...shown, goal });
                  saveWeekGoal(db, sport.id, goal);
                }}
              />
            ) : null}
          </WeekTotals>
          <SectionLabel>{k.last}</SectionLabel>
          {shown.last.length ? <OutingList outings={shown.last} sport={sport} /> : <Txt muted>{k.none}</Txt>}
        </>
      )}
    </ScrollView>
  );
}
