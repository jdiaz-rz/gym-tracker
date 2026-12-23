// Pestaña "Historial" de un deporte: su propio calendario y las salidas del mes, o las de un día al tocarlo.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { listOutings } from '@/db/outings';
import { type CalendarMark, monthRange, shiftMonth } from '@/domain/calendar';
import { longDate } from '@/domain/logging';
import type { Outing } from '@/domain/outings';
import { contentWidth, space, useTheme } from '@/theme';
import { MONTH_DOT, MonthGrid, MonthHeader } from '@/ui/calendar';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { useOutingSport } from '@/ui/current-sport';
import { OutingList, totalsText } from '@/ui/outing-list';
import { AccentBar, Card, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { SmallButton } from '@/ui/today-editor';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

export default function HistoryScreen() {
  const sport = useOutingSport();
  // Cada deporte empieza de cero: su mes, su día elegido y sus salidas.
  return <History key={sport.id} sport={sport} />;
}

function History({ sport }: { sport: ReturnType<typeof useOutingSport> }) {
  const c = useTheme();
  const t = useT();
  const k = t.sports.history;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const prefs = useCalendarPrefs();
  const [at, setAt] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) }));
  const [day, setDay] = useState<string | null>(null);
  const [outings, setOutings] = useState<Outing[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const { from, to } = monthRange(at.year, at.month);
      listOutings(db, sport.id, from, to).then((list) => alive && setOutings(list));
      return () => {
        alive = false;
      };
    }, [db, sport.id, at]),
  );

  const marks: Record<string, CalendarMark> = {};
  for (const o of outings ?? []) marks[o.date] = 'completo';
  // Si se borró la última salida del día elegido, se vuelve al mes.
  const chosen = day !== null && marks[day] ? day : null;
  const list = (outings ?? []).filter((o) => chosen === null || o.date === chosen);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <Txt variant="title" style={{ marginTop: space.md }}>
        {t.sports.tabs.history}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>

      <SectionLabel>{k.calendar}</SectionLabel>
      <Card style={{ padding: space.md, gap: space.md }}>
        <MonthHeader
          year={at.year}
          month={at.month}
          detail={outings ? totalsText(outings, sport, t) : ' '}
          onMove={(delta) => {
            setAt(shiftMonth(at.year, at.month, delta));
            setDay(null);
            setOutings(null);
          }}
        />
        <MonthGrid
          year={at.year}
          month={at.month}
          marks={marks}
          today={today}
          size={prefs.dots ? MONTH_DOT : undefined}
          dots={prefs.dots}
          onDay={{ label: k.see, open: setDay }}
        />
      </Card>

      {chosen ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg }}>
          <Txt variant="label" muted style={{ flex: 1 }}>
            {longDate(chosen, t)}
          </Txt>
          <SmallButton title={k.wholeMonth} onPress={() => setDay(null)} />
        </View>
      ) : null}
      <View style={{ marginTop: chosen ? space.sm : space.lg }}>
        {outings === null ? (
          <Txt muted>{t.today.screen.loading}</Txt>
        ) : list.length === 0 ? (
          <Txt muted>{k.noneMonth}</Txt>
        ) : (
          <OutingList outings={list} sport={sport} />
        )}
      </View>
    </ScrollView>
  );
}
