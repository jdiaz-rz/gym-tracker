import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { finishWelcome, pickedRoutine } from '@/db/welcome';
import { type Start, firstDay } from '@/domain/first-week';
import { localDate } from '@/domain/logging';
import { type Routine, withoutDays } from '@/domain/routine';
import { weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { daySummary } from '@/ui/day-plan';
import { setWelcome } from '@/ui/first-time';
import { Logo } from '@/ui/logo';
import { newsRead } from '@/ui/news';
import { Button, Card, Txt } from '@/ui/primitives';
import { RoutineWeek } from '@/ui/routine-week';
import { UnderClock } from '@/ui/screen-bar';
import { useBusy } from '@/ui/use-busy';
import { WelcomeFooter, WelcomeTitle } from '@/ui/welcome-page';
import { useWelcomePick } from '@/ui/welcome-pick';
import { useFail } from '@/ui/use-fail';

export default function WelcomeReady() {
  const c = useTheme();
  const t = useT();
  const k = t.welcome.ready;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const muscleOf = useMuscleOf();
  const { pick } = useWelcomePick();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [busy, setBusy] = useBusy();
  const today = localDate(new Date());

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      pickedRoutine(db, pick)
        .then((r) => alive && setRoutine(r))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, pick, fail]),
  );
  const first = routine && firstDay(routine);
  const finish = async (start: Start) => {
    setBusy(true);
    await finishWelcome(db, pick, start, localDate(new Date()));
    await newsRead(db);
    setWelcome(false);
    router.replace('/');
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          { paddingHorizontal: space.xl, paddingTop: insets.top + 58, paddingBottom: space.xl },
        ]}>
        <Logo size={64} />
        <View style={{ marginTop: space.xl }}>
          <WelcomeTitle size={40}>{k.title}</WelcomeTitle>
        </View>
        <Txt muted style={{ marginTop: space.md, lineHeight: 22 }}>
          {k.text}
        </Txt>
        {routine ? (
          <Card style={{ marginTop: space.xl, paddingHorizontal: space.lg, paddingTop: 18 }}>
            <Txt accessibilityRole="header" variant="heading">
              {withoutDays(routine.name)}
            </Txt>
            <Txt variant="small" muted style={{ marginTop: 2 }}>
              {(routine.mode === 'ciclo' ? k.inOrder : k.perWeek)(routine.days.length)}
            </Txt>
            <RoutineWeek routine={routine} today={today} />
          </Card>
        ) : null}
        {first ? (
          <Card style={{ marginTop: space.sm, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1 }}>
              <Txt variant="small" muted>
                {k.firstDay}
              </Txt>
              <Txt variant="heading" style={{ fontSize: 24, lineHeight: 30 }}>
                {first.name}
              </Txt>
              <Txt variant="small" muted>
                {daySummary(first, t)}
              </Txt>
            </View>
            <BodyPair width={30} lit={musclesOf(first, muscleOf)} />
          </Card>
        ) : null}
      </ScrollView>
      <UnderClock color={c.background} />
      <WelcomeFooter>
        <Button
          icon={first ? 'go' : undefined}
          title={first ? k.today(first.name) : k.go}
          disabled={busy || !routine}
          onPress={() => finish('hoy')}
        />
        {first && routine?.mode === 'semanal' ? (
          <Button
            kind="secondary"
            icon="week"
            title={weekdayOfDate(today) === 1 ? k.nextMonday : k.monday}
            disabled={busy}
            onPress={() => finish('lunes')}
          />
        ) : null}
      </WelcomeFooter>
    </View>
  );
}
