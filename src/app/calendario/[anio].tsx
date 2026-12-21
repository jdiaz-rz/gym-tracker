// Calendario completo: un año por meses, o todos los años en tiras de cuadritos.
// Tocar un mes lo abre en Progreso; tocar un año lo muestra por meses.
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { type CalendarData, firstTrainingDate, loadCalendar } from '@/db/calendar';
import { MONTH_LABEL, shownMarks } from '@/domain/calendar';
import { localDate } from '@/domain/logging';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { Legend, MonthGrid, SimpleChip, daysText } from '@/ui/calendar';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Card, Chip, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { YearStrip } from '@/ui/year-strip';

const CELL = 14;

type Mode = 'meses' | 'anios';

export default function YearScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const today = localDate(new Date());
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

  const arrow = (label: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Año anterior' : 'Año siguiente'}
      onPress={() => {
        setData(null);
        setYear(year + delta);
      }}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.5 : 1,
      })}>
      <Txt style={{ fontSize: 26, color: c.textMuted }}>{label}</Txt>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.lg, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: 'Calendario' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Meses" selected={view === 'meses'} onPress={() => switchTo('meses')} />
        <Chip label="Años" selected={view === 'anios'} onPress={() => switchTo('anios')} />
        <SimpleChip simple={prefs.simple} onChange={prefs.chooseSimple} />
      </View>

      {view === 'meses' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {arrow('‹', -1)}
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Txt variant="heading">{year}</Txt>
              <Txt variant="small" muted>
                {data ? daysText(data.trained) : 'Cargando…'}
              </Txt>
            </View>
            {arrow('›', 1)}
          </View>
          <Legend simple={prefs.simple} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
            {MONTH_LABEL.map((name, i) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={`Ver ${name} en Progreso`}
                onPress={() =>
                  router.navigate({
                    pathname: '/progreso',
                    params: { mes: `${year}-${String(i + 1).padStart(2, '0')}` },
                  })
                }
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
                <Card style={{ padding: space.md, gap: space.sm }}>
                  <Txt variant="small" style={{ fontWeight: '700' }}>
                    {name}
                  </Txt>
                  <MonthGrid year={year} month={i + 1} marks={marks} today={today} size={CELL} />
                </Card>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <>
          <Txt variant="small" muted>
            {data ? `${daysText(data.trained)} en total. Toca un año para verlo por meses.` : 'Cargando…'}
          </Txt>
          <Legend simple={prefs.simple} dots />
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
