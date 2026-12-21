// Lo que hiciste un día, solo para mirar: ejercicios con su variante, series y récords.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { type DayHistory, loadDayHistory } from '@/db/calendar';
import { loadText } from '@/domain/logging';
import { contentWidth, space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const text = new Date(y, m - 1, d).toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function DayHistoryScreen() {
  const c = useTheme();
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

  const n = day?.exercises.length ?? 0;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.lg, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: day?.dayName ?? 'Entrenamiento' }} />
      <Txt variant="heading">{longDate(fecha)}</Txt>
      {day ? (
        <Txt muted>
          {[
            day.dayName,
            `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`,
            `${day.totalSets} ${day.totalSets === 1 ? 'serie' : 'series'}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Txt>
      ) : null}
      {day && n === 0 ? <Txt muted>Ese día no tiene series anotadas.</Txt> : null}
      {day?.exercises.map((e, i) => (
        <Card key={i} style={{ padding: space.md, gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '700' }}>{e.exerciseName}</Txt>
              <Txt variant="small" muted>
                {e.variantName}
              </Txt>
            </View>
            {e.record ? <Ionicons name="trophy" size={18} color={c.warning} accessibilityLabel="Récord" /> : null}
          </View>
          {e.sets.map((s, si) => (
            <View key={s.id} style={{ flexDirection: 'row', gap: space.md }}>
              <Txt variant="small" style={{ width: 56, color: c.textFaint }}>
                Serie {si + 1}
              </Txt>
              <Txt variant="small" style={{ flex: 1, fontWeight: '700' }}>
                {loadText(s.weightKg, e.unit)} {e.unit} × {s.reps}
                {s.rir !== null ? ` · ${s.rir} en reserva` : ''}
              </Txt>
            </View>
          ))}
        </Card>
      ))}
      {day?.exercises.some((e) => e.record) ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          El trofeo marca los ejercicios en que superaste tu récord ese día.
        </Txt>
      ) : null}
    </ScrollView>
  );
}
