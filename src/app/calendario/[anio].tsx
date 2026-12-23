// Calendario completo: un año por meses, o todos los años en tiras de cuadritos.
// Tocar un mes lo abre en Progreso; tocar un año lo muestra por meses.
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type CalendarData, firstTrainingDate, loadCalendar } from '@/db/calendar';
import { shownMarks } from '@/domain/calendar';
import { contentWidth, space, useTheme } from '@/theme';
import { Legend, MiniMonth, PeriodHeader } from '@/ui/calendar';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { ScreenTitle, Segments, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { SwitchRow } from '@/ui/rows';
import { useToday } from '@/ui/use-today';
import { YearStrip } from '@/ui/year-strip';

type Mode = 'meses' | 'anios';

export default function YearScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.progress.calendar;
  const db = useSQLiteContext();
  const today = useToday();
  const thisYear = Number(today.slice(0, 4));
  const { anio } = useLocalSearchParams<{ anio: string }>();
  const [year, setYear] = useState(() => Number(anio) || thisYear);
  const [view, setView] = useState<Mode>('meses');
  const [data, setData] = useState<(CalendarData & { years: number[] }) | null>(null);
  const prefs = useCalendarPrefs();
  const marks = shownMarks(data?.marks ?? {}, prefs.simple);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (view === 'meses') {
          const d = await loadCalendar(db, `${year}-01-01`, `${year}-12-31`, today);
          if (alive) setData({ ...d, years: [year] });
          return;
        }
        // Todos los años: desde el del primer entrenamiento hasta este, el más nuevo arriba.
        const first = await firstTrainingDate(db);
        const from = Math.min(first ? Number(first.slice(0, 4)) : thisYear, thisYear);
        const d = await loadCalendar(db, `${from}-01-01`, `${thisYear}-12-31`, today);
        const years = Array.from({ length: thisYear - from + 1 }, (_, i) => thisYear - i);
        if (alive) setData({ ...d, years });
      })();
      return () => {
        alive = false;
      };
    }, [db, year, today, view, thisYear]),
  );

  const switchTo = (v: Mode) => {
    if (v === view) return;
    setData(null);
    setView(v);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: t.progress.screen.calendar }} />
      <ScreenTitle style={{ marginBottom: 18 }}>{t.progress.screen.calendar}</ScreenTitle>
      <Segments
        options={[
          { value: 'meses', label: k.months },
          { value: 'anios', label: k.years },
        ]}
        value={view}
        onChange={switchTo}
      />
      <View style={{ marginTop: space.sm, marginBottom: space.md }}>
        <SwitchRow title={k.simple} value={prefs.simple} onChange={prefs.chooseSimple} />
      </View>

      {view === 'meses' ? (
        <>
          <View style={{ marginHorizontal: -10, marginBottom: space.lg }}>
            <PeriodHeader
              big
              title={String(year)}
              detail={data ? k.trained(data.trained) : t.today.screen.loading}
              labels={[k.prevYear, k.nextYear]}
              onMove={(delta) => {
                setData(null);
                setYear(year + delta);
              }}
            />
          </View>
          <Legend simple={prefs.simple} />
          <View style={{ marginTop: space.xl, gap: 26 }}>
            {[0, 3, 6, 9].map((first) => (
              <View key={first} style={{ flexDirection: 'row', gap: 18 }}>
                {[first + 1, first + 2, first + 3].map((month) => {
                  const name = t.common.months[month - 1];
                  const at = `${year}-${String(month).padStart(2, '0')}`;
                  return (
                    <Pressable
                      key={month}
                      accessibilityRole="button"
                      accessibilityLabel={k.seeMonth(name)}
                      onPress={() => router.navigate({ pathname: '/progreso', params: { mes: at } })}
                      style={({ pressed }) => ({ flex: 1, maxWidth: 130, gap: 9, opacity: pressed ? 0.6 : 1 })}>
                      <Txt style={{ fontWeight: '600', color: today.startsWith(at) ? c.text : c.textSoft }}>{name}</Txt>
                      <MiniMonth year={year} month={month} marks={marks} today={today} />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <Txt muted style={{ marginBottom: space.lg }}>
            {data ? k.total(k.trained(data.trained)) : t.today.screen.loading}
          </Txt>
          <Legend simple={prefs.simple} flat />
          {data?.years.map((y) => (
            <YearStrip
              key={y}
              year={y}
              marks={marks}
              today={today}
              onPress={() => {
                setData(null);
                setYear(y);
                setView('meses');
              }}
            />
          ))}
        </>
      )}
    </ScrollView>
  );
}
