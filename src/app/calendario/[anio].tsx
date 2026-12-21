// El año completo en cuadritos: los 12 meses con los colores del calendario. Tocar un mes lo abre en Progreso.
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { type CalendarData, loadCalendar } from '@/db/calendar';
import { MONTH_LABEL } from '@/domain/calendar';
import { localDate } from '@/domain/logging';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { Legend, MonthGrid, daysText } from '@/ui/calendar';
import { Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

const CELL = 14;

export default function YearScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const today = localDate(new Date());
  const { anio } = useLocalSearchParams<{ anio: string }>();
  const [year, setYear] = useState(() => Number(anio) || Number(today.slice(0, 4)));
  const [data, setData] = useState<CalendarData | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadCalendar(db, `${year}-01-01`, `${year}-12-31`, today).then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [db, year, today]),
  );

  const arrow = (label: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Año anterior' : 'Año siguiente'}
      onPress={() => setYear(year + delta)}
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
      <Stack.Screen options={{ title: 'Año' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {arrow('‹', -1)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt variant="heading">{year}</Txt>
          <Txt variant="small" muted>
            {data ? daysText(data.trained) : ' '}
          </Txt>
        </View>
        {arrow('›', 1)}
      </View>
      <Legend />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' }}>
        {MONTH_LABEL.map((name, i) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`Ver ${name} en Progreso`}
            onPress={() =>
              router.navigate({ pathname: '/progreso', params: { mes: `${year}-${String(i + 1).padStart(2, '0')}` } })
            }
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
            <Card style={{ padding: space.md, gap: space.sm }}>
              <Txt variant="small" style={{ fontWeight: '700' }}>
                {name}
              </Txt>
              <MonthGrid year={year} month={i + 1} marks={data?.marks ?? {}} today={today} size={CELL} />
            </Card>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
