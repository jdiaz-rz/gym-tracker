// La racha con su meta y sus pausas, y todos los logros: los que siguen y los conseguidos con su fecha.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView } from 'react-native';

import { loadAchievements } from '@/db/streak';
import type { Achievements } from '@/domain/achievements';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { EarnedRow, NextRow } from '@/ui/achievement-parts';
import { Card, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard } from '@/ui/setting-rows';
import { StreakButtons, StreakFigures, useStreak } from '@/ui/streak-parts';
import { useToday } from '@/ui/use-today';

export default function AchievementsScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.achievements;
  const db = useSQLiteContext();
  const today = useToday();
  const { streak, reload } = useStreak(today);
  const [all, setAll] = useState<Achievements | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!streak) return;
      let alive = true;
      loadAchievements(db, streak.weeks, today).then((a) => alive && setAll(a));
      return () => {
        alive = false;
      };
    }, [db, streak, today]),
  );
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.title}</ScreenTitle>
      {!streak || !all ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <>
          <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.lg }}>
            <StreakFigures streak={streak} />
            <StreakButtons streak={streak} today={today} onChanged={reload} />
          </Card>
          {all.next.length ? (
            <>
              <SectionLabel>{k.next}</SectionLabel>
              <RowsCard>
                {all.next.map((n) => (
                  <NextRow key={n.kind} next={n} />
                ))}
              </RowsCard>
            </>
          ) : null}
          <SectionLabel>{k.earned}</SectionLabel>
          {all.earned.length ? (
            <RowsCard>
              {all.earned.map((e) => (
                <EarnedRow key={`${e.kind}${e.step}`} earned={e} today={today} />
              ))}
            </RowsCard>
          ) : (
            <Txt muted>{k.none}</Txt>
          )}
        </>
      )}
    </ScrollView>
  );
}
