// Pestaña "Registrar" de un deporte: anotar una salida, cómo va la semana y las últimas salidas.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { lastOutings, listOutings } from '@/db/outings';
import type { Outing } from '@/domain/outings';
import { addDays, weekStartOf } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { useOutingSport } from '@/ui/current-sport';
import { OutingList, totalsText } from '@/ui/outing-list';
import { AccentBar, Button, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

const LAST = 5;

export default function LogScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.sports.log;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const sport = useOutingSport();
  const [data, setData] = useState<{ sport: string; week: Outing[]; last: Outing[] } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const monday = weekStartOf(today);
      Promise.all([listOutings(db, sport.id, monday, addDays(monday, 6)), lastOutings(db, sport.id, LAST)]).then(
        ([week, last]) => alive && setData({ sport: sport.id, week, last }),
      );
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
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <Txt variant="title" style={{ marginTop: space.md }}>
        {t.sports.tabs.log}
      </Txt>
      <View style={{ marginTop: space.sm, marginBottom: space.xl }}>
        <AccentBar />
      </View>
      <Button title={k.byHand} onPress={() => router.push({ pathname: '/salida', params: { deporte: sport.id } })} />
      <BackupReminder />
      {!shown ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : shown.last.length === 0 ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {k.none}
        </Txt>
      ) : (
        <>
          <SectionLabel>{k.week}</SectionLabel>
          <Txt style={{ fontWeight: '700' }}>{totalsText(shown.week, sport, t)}</Txt>
          <SectionLabel>{k.last}</SectionLabel>
          <OutingList outings={shown.last} sport={sport} />
        </>
      )}
    </ScrollView>
  );
}
