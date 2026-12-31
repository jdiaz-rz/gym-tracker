import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseRecord, type GoalView, listGoals, listRecords } from '@/db/progress';
import { readMonth } from '@/domain/calendar';
import { contentWidth, space, useTheme } from '@/theme';
import { BodySection } from '@/ui/body-3d';
import { BodyLogCard } from '@/ui/body-log-card';
import { BodyWeightChart } from '@/ui/body-weight-chart';
import { MonthCalendar } from '@/ui/calendar';
import { goalEnds } from '@/domain/records';
import { GoalBar, drawingOf } from '@/ui/goal-bar';
import { LonelyLevelCard } from '@/ui/level-parts';
import { usePlates } from '@/ui/plates';
import { PageTabs } from '@/ui/page-tabs';
import { Pages } from '@/ui/pages';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { StreakCard } from '@/ui/streak-parts';
import { useBody } from '@/ui/use-body';
import { usePlateaus } from '@/ui/use-plateaus';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';
import { YourExercises } from '@/ui/your-exercises';
import { useFail } from '@/ui/use-fail';

const PAGES = ['cuerpo', 'calendario', 'avance'] as const;
type Page = (typeof PAGES)[number];

// Pestaña «Progreso» en tres páginas: el cuerpo con sus rangos; el calendario con el peso corporal; y las metas con
// cuánto cambió cada ejercicio. La página va en la dirección (`pagina`), para que otras pantallas abran la suya.
export default function ProgressScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const t = useT();
  const k = t.progress.screen;
  const [data, setData] = useState<{ goals: GoalView[]; records: ExerciseRecord[] } | null>(null);
  const today = useToday();
  const [setup] = usePlates();
  const { state: week } = useWeek(today);
  const { body } = useBody(today);
  const { plateaus } = usePlateaus(week, body, { today });
  // Al tocar un mes en la vista del año, el calendario abre ese mes (AAAA-MM).
  const { mes, pagina } = useLocalSearchParams<{ mes?: string; pagina?: string }>();
  const page = PAGES.find((p) => p === pagina) ?? 'cuerpo';
  const initial = readMonth(mes) ?? undefined;

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([listGoals(db), listRecords(db)])
        .then(([goals, records]) => alive && setData({ goals, records }))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, fail]),
  );

  const gains = !data ? (
    <Txt muted style={{ marginTop: space.xl }}>
      {t.today.screen.loading}
    </Txt>
  ) : (
    <>
      <StreakCard today={today} style={{ marginTop: 18 }} />
      <SectionLabel>{k.goals}</SectionLabel>
      {data.goals.map((g, i) => (
        <GoalBar
          key={g.goal.id}
          first={i === 0}
          view={g}
          today={today}
          setup={setup}
          onPress={() => router.push({ pathname: '/meta', params: { id: g.goal.id } })}
        />
      ))}
      {data.goals.some((g) => g.goal.deadline && g.current < goalEnds(g.goal).target && !drawingOf(g, setup)) ? (
        <Txt variant="small" muted>
          {k.paceMark}
        </Txt>
      ) : null}
      {data.goals.length === 0 ? <Txt muted>{k.noGoals}</Txt> : null}
      {data.goals.length ? (
        <View style={{ marginTop: space.xs }}>
          <Button kind="secondary" icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
        </View>
      ) : (
        <Wide style={{ marginTop: 14 }}>
          <Button icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
        </Wide>
      )}

      <SectionLabel>{t.progress.yours.title}</SectionLabel>
      <YourExercises records={data.records} stuck={plateaus?.stuck ?? []} today={today} />
    </>
  );

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.title}</ScreenTitle>

      <PageTabs<Page>
        options={PAGES.map((p) => ({ value: p, label: k.pages[p] }))}
        value={page}
        onChange={(p) => router.setParams({ pagina: p })}
      />

      <Pages<Page>
        value={page}
        pages={[
          {
            value: 'cuerpo',
            content: (
              <View style={{ marginTop: 14 }}>
                <BodySection
                  records={data?.records ?? []}
                  goals={data?.goals ?? []}
                  today={today}
                  week={week}
                  body={body}
                />
              </View>
            ),
          },
          {
            value: 'calendario',
            early: true,
            content: (
              <View style={{ marginTop: 14 }}>
                <MonthCalendar key={mes ?? 'hoy'} initial={initial} />
                <LonelyLevelCard today={today} style={{ marginTop: space.lg }} />
                <BodyWeightChart />
                <BodyLogCard />
              </View>
            ),
          },
          { value: 'avance', early: true, content: gains },
        ]}
      />
    </ScrollView>
  );
}
