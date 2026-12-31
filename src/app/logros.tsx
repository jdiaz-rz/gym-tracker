// La racha con su meta y sus pausas, y todos los logros: el que está más cerca y cada uno con lo que se lleva.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { loadAchievements } from '@/db/streak';
import { type Achievements, nearestOf } from '@/domain/achievements';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { KindRow, NearestCard } from '@/ui/achievement-parts';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard } from '@/ui/setting-rows';
import { StreakPanel, useStreak } from '@/ui/streak-parts';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

export default function AchievementsScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.achievements;
  const db = useSQLiteContext();
  const today = useToday();
  const { streak, reload } = useStreak(today);
  const [all, setAll] = useState<Achievements | null>(null);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      if (!streak) return;
      let alive = true;
      loadAchievements(db, streak.weeks, today)
        .then((a) => alive && setAll(a))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, streak, today, fail]),
  );
  const nearest = all && nearestOf(all.next);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.page}</ScreenTitle>
      {!streak || !all ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <View style={{ marginTop: space.lg, gap: space.sm }}>
          <StreakPanel streak={streak} today={today} onChanged={reload} />
          {nearest ? <NearestCard next={nearest} /> : null}
          <View style={{ marginTop: space.xl, flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
            <Txt accessibilityRole="header" variant="heading" style={{ flex: 1 }}>
              {k.title}
            </Txt>
            {all.earned.length ? (
              <Txt variant="small" muted>
                {k.detail(all.earned.length)}
              </Txt>
            ) : null}
          </View>
          {all.rows.length ? (
            <RowsCard>
              {all.rows.map((r) => (
                <KindRow key={r.kind} row={r} today={today} />
              ))}
            </RowsCard>
          ) : (
            <Txt muted>{k.none}</Txt>
          )}
        </View>
      )}
    </ScrollView>
  );
}
