// Lo que hiciste un día, solo para mirar: ejercicios con su variante, series y récords.
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type DayHistory, loadDayHistory } from '@/db/calendar';
import { loadText } from '@/domain/logging';
import { contentWidth, space, useTheme } from '@/theme';
import { Card, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { Icon } from '@/ui/icon';

function longDate(date: string, locale: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const text = new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function DayHistoryScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.progress.day;
  const db = useSQLiteContext();
  const { fecha } = useLocalSearchParams<{ fecha: string }>();
  const [day, setDay] = useState<DayHistory | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadDayHistory(db, fecha).then((d) => alive && setDay(d));
      return () => {
        alive = false;
      };
    }, [db, fecha]),
  );

  // Uno con solo calentamiento se ve, pero no cuenta como hecho.
  const n = day?.exercises.filter((e) => e.sets.length > 0).length ?? 0;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, gap: space.sm, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: day?.dayName ?? k.workout }} />
      <ScreenTitle>{day?.dayName ?? k.workout}</ScreenTitle>
      <View style={{ marginBottom: space.lg }}>
        <Txt style={{ color: c.textSoft }}>{longDate(fecha, t.common.locale)}</Txt>
        {day ? <Txt muted>{`${t.common.exercises(n)}, ${t.common.sets(day.totalSets)}`}</Txt> : null}
      </View>
      {day?.exercises.length === 0 ? <Txt muted>{k.noSets}</Txt> : null}
      {day?.exercises.map((e, i) => (
        <Card key={i} style={{ padding: space.lg, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.xs }}>
            <View style={{ flex: 1 }}>
              <Txt variant="subheading">{e.exerciseName}</Txt>
              <Txt variant="small" muted>
                {e.variantName}
              </Txt>
            </View>
            {e.record ? (
              <Icon name="trophy" size={24} color={c.warning} accessibilityLabel={t.progress.exercise.record} />
            ) : null}
          </View>
          {e.warmups.map((s) => (
            <View key={s.id} style={{ flexDirection: 'row', gap: space.md }}>
              <Txt variant="small" accessibilityLabel={k.warmup} style={{ width: 56, color: c.textFaint }}>
                {t.session.warmup.mark}
              </Txt>
              <Txt variant="small" muted style={{ flex: 1 }}>
                {loadText(s.weightKg, e.unit, t)} {e.unit} × {s.reps}
              </Txt>
            </View>
          ))}
          {e.sets.map((s, si) => (
            <View key={s.id} style={{ flexDirection: 'row', gap: space.md }}>
              <Txt variant="small" style={{ width: 56, color: c.textFaint }}>
                {k.set(si + 1)}
              </Txt>
              <Txt style={{ flex: 1, fontWeight: '600' }}>
                {loadText(s.weightKg, e.unit, t)} {e.unit} × {s.reps}
                {s.rir !== null ? k.inReserve(s.rir) : ''}
              </Txt>
            </View>
          ))}
        </Card>
      ))}
      {day?.exercises.some((e) => e.warmups.length > 0) ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {k.warmupNote}
        </Txt>
      ) : null}
      {day?.exercises.some((e) => e.record) ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {k.trophy}
        </Txt>
      ) : null}
    </ScrollView>
  );
}
