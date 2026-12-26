// Las calorías aproximadas de un entreno y el peso con que se calculan las de una salida.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { type DayCalories, calorieWeights, loadDayCalories } from '@/db/calories';
import { roundCalories } from '@/domain/calories';
import type { BodyWeight } from '@/domain/profile';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

/** El peso para calcular las de las salidas; null mientras carga o si están apagadas. */
export function useCalorieWeights(): BodyWeight[] | null {
  const db = useSQLiteContext();
  const [weights, setWeights] = useState<BodyWeight[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      calorieWeights(db).then((w) => alive && setWeights(w));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return weights;
}

/** Las del entreno de una fecha y, si también se salió, las del día. */
export function GymCalories({
  date,
  ruled,
  style,
}: {
  date: string;
  /** Con una raya encima. */
  ruled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const line = ruled ? { paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border } : null;
  const db = useSQLiteContext();
  const t = useT();
  const k = t.calories;
  const [day, setDay] = useState<DayCalories | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadDayCalories(db, date).then((d) => alive && setDay(d));
      return () => {
        alive = false;
      };
    }, [db, date]),
  );
  if (!day) return null;
  if (day.kind === 'sin_peso') return <NeedsWeight style={[line, style]} />;
  const gym = roundCalories(day.gym);
  const outings = roundCalories(day.outings);
  // Con una o dos series no hay nada que decir.
  if (!gym) return null;
  const text = (n: number) => n.toLocaleString(t.common.locale);
  const notes = [day.guessed ? k.guessed : null, outings ? k.day(text(gym + outings)) : null].filter(Boolean);
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md }, line, style]}>
      <Icon name="calories" size={26} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '600' }}>{k.gym(text(gym))}</Txt>
        {notes.map((n) => (
          <Txt key={n} variant="small" muted>
            {n}
          </Txt>
        ))}
      </View>
    </View>
  );
}

/** Sin un peso anotado no se pueden calcular: lleva a ponerlo. */
export function NeedsWeight({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } })}
      style={({ pressed }) => [
        { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, opacity: pressed ? 0.6 : 1 },
        style,
      ]}>
      <Icon name="calories" size={22} />
      <Txt variant="small" style={{ flexShrink: 1 }}>
        {t.calories.noWeight}
      </Txt>
      <Icon name="forward" size={18} />
    </Pressable>
  );
}
