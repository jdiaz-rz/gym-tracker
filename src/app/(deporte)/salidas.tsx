// Pestaña "Historial" de un deporte: su propio calendario y las salidas del mes, o las de un día al tocarlo.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { listOutings } from '@/db/outings';
import { type CalendarMark, monthRange, readMonth, shiftMonth } from '@/domain/calendar';
import { longDate } from '@/domain/logging';
import type { Outing } from '@/domain/outings';
import { contentWidth, space, useTheme } from '@/theme';
import { MONTH_DOT, MonthGrid, MonthHeader, OutingLegend, SizeSegments } from '@/ui/calendar';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { useOutingSport } from '@/ui/current-sport';
import { OutingList, totalsText } from '@/ui/outing-list';
import { Card, SectionLabel, Txt, SmallButton, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { LinkRow } from '@/ui/rows';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

export default function HistoryScreen() {
  const sport = useOutingSport();
  // Al tocar un mes en la vista del año, el calendario abre ese mes (AAAA-MM).
  const { mes } = useLocalSearchParams<{ mes?: string }>();
  // Cada deporte empieza de cero: su mes, su día elegido y sus salidas.
  return <History key={`${sport.id} ${mes ?? ''}`} sport={sport} mes={mes} />;
}

function History({ sport, mes }: { sport: ReturnType<typeof useOutingSport>; mes?: string }) {
  const c = useTheme();
  const t = useT();
  const k = t.sports.history;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const prefs = useCalendarPrefs();
  const thisMonth = today.slice(0, 7);
  const [at, setAt] = useState(() => readMonth(mes) ?? readMonth(thisMonth)!);
  const [day, setDay] = useState<string | null>(null);
  const [outings, setOutings] = useState<Outing[] | null>(null);
  /** Cambia para volver a leer. */
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (version < 0) return;
      let alive = true;
      const { from, to } = monthRange(at.year, at.month);
      listOutings(db, sport.id, from, to).then((list) => alive && setOutings(list));
      return () => {
        alive = false;
      };
    }, [db, sport.id, at, version]),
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
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <ScreenTitle style={{ marginTop: space.lg }}>{t.sports.tabs.history}</ScreenTitle>

      <SectionLabel>{k.calendar}</SectionLabel>
      <Card style={{ paddingHorizontal: space.md, paddingTop: 14, paddingBottom: space.xs }}>
        <MonthHeader
          year={at.year}
          month={at.month}
          detail={outings ? totalsText(outings, sport, t) : ' '}
          last={`${at.year}-${String(at.month).padStart(2, '0')}` >= thisMonth}
          onMove={(delta) => {
            setAt(shiftMonth(at.year, at.month, delta));
            setDay(null);
            setOutings(null);
          }}
        />
        <View style={{ marginTop: 14, marginBottom: 18 }}>
          <MonthGrid
            year={at.year}
            month={at.month}
            marks={marks}
            today={today}
            size={prefs.dots ? MONTH_DOT : undefined}
            onDay={{ label: k.see, open: setDay }}
          />
        </View>
        <OutingLegend />
        <View style={{ marginTop: 18, marginBottom: space.sm }}>
          <SizeSegments dots={prefs.dots} onChange={prefs.chooseDots} />
        </View>
        <LinkRow
          strong
          title={t.progress.calendar.seeYear}
          onPress={() =>
            router.push({
              pathname: '/calendario-salidas/[anio]',
              params: { anio: String(at.year), deporte: sport.id },
            })
          }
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
      <View style={{ marginTop: space.sm }}>
        {outings === null ? (
          <Txt muted>{t.today.screen.loading}</Txt>
        ) : list.length === 0 ? (
          <Card style={{ padding: space.lg }}>
            <Txt muted>{k.noneMonth}</Txt>
          </Card>
        ) : (
          <OutingList outings={list} sport={sport} onChanged={() => setVersion((v) => v + 1)} />
        )}
      </View>
    </ScrollView>
  );
}
