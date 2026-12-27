// «Todo»: lo de todos los deportes en una sola pantalla, solo para mirar. Tocar algo lo abre en su deporte.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { firstActivityDate, loadActivities } from '@/db/all-sports';
import { type Activity, allTotals, bySport, comparedSpan, sportsByDate, within } from '@/domain/all-sports';
import { monthRange, readMonth, shiftMonth } from '@/domain/calendar';
import { dayMonth, longDate } from '@/domain/logging';
import { monthKey, monthSpan } from '@/domain/month';
import { distanceText } from '@/domain/outings';
import { weekDates, weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ActivityRow, AllComparison, SportsMonth, WeekDays, sportIcon } from '@/ui/all-sports-parts';
import { MonthHeader } from '@/ui/calendar';
import { Icon } from '@/ui/icon';
import { Line, monthTime } from '@/ui/month-parts';
import { openSport } from '@/ui/open-sport';
import { Card, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

export default function AllSportsScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.allSports;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const [at, setAt] = useState(() => readMonth(today.slice(0, 7))!);
  const [day, setDay] = useState<string | null>(null);
  const [week, setWeek] = useState<Activity[] | null>(null);
  /** El mes que se mira y el anterior, para compararlos. */
  const [data, setData] = useState<{ key: string; activities: Activity[]; first: string | null } | null>(null);
  const dates = weekDates(weekStartOf(today));
  const key = monthKey(at.year, at.month);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const last = shiftMonth(at.year, at.month, -1);
      (async () => {
        const [monday, , , , , , sunday] = weekDates(weekStartOf(today));
        const ofWeek = await loadActivities(db, { from: monday, to: sunday });
        const from = monthRange(last.year, last.month).from;
        const activities = await loadActivities(db, { from, to: monthRange(at.year, at.month).to });
        const first = await firstActivityDate(db);
        if (!alive) return;
        setWeek(ofWeek);
        setData({ key: monthKey(at.year, at.month), activities, first });
      })();
      return () => {
        alive = false;
      };
    }, [db, at, today]),
  );

  // Al cambiar de mes, hasta que lleguen los suyos no se muestran los del otro.
  const ready = data?.key === key ? data : null;
  const inMonth = within(ready?.activities ?? [], monthRange(at.year, at.month));
  const now = allTotals(inMonth);
  const span = ready && comparedSpan(at.year, at.month, today, ready.first);
  const before = span && allTotals(within(ready.activities, span));
  const current = monthSpan(at.year, at.month, today)?.current ?? false;
  const lastName = t.common.months[shiftMonth(at.year, at.month, -1).month - 1];
  const ofDay = inMonth.filter((a) => a.date === day);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport="todo" />
      <ScreenTitle style={{ marginTop: space.lg }}>{k.name}</ScreenTitle>

      <SectionLabel>{k.week}</SectionLabel>
      {week ? <WeekDays dates={dates} activities={week} today={today} /> : <Txt muted>{t.today.screen.loading}</Txt>}

      <SectionLabel>{k.month}</SectionLabel>
      <Card style={{ paddingHorizontal: space.md, paddingTop: 14, paddingBottom: space.lg }}>
        <MonthHeader
          year={at.year}
          month={at.month}
          detail={ready ? k.activeDays(now.days) : ' '}
          last={key >= today.slice(0, 7)}
          onMove={(delta) => {
            setAt(shiftMonth(at.year, at.month, delta));
            setDay(null);
          }}
        />
        <View style={{ marginTop: 14 }}>
          <SportsMonth
            year={at.year}
            month={at.month}
            sports={sportsByDate(inMonth)}
            today={today}
            chosen={ofDay.length ? day : null}
            onDay={(date) => setDay(date === day ? null : date)}
          />
        </View>
        <View style={{ marginTop: space.md, paddingHorizontal: space.xs }}>
          {ofDay.length ? (
            <>
              <Txt variant="small" muted>
                {longDate(ofDay[0].date, t)}
              </Txt>
              {ofDay.map((a, i) => (
                <ActivityRow key={i} activity={a} />
              ))}
            </>
          ) : now.days ? (
            <Txt variant="small" muted>
              {k.dayNote}
            </Txt>
          ) : null}
        </View>
      </Card>

      {ready && !now.days ? (
        <Txt muted style={{ marginTop: space.lg }}>
          {current ? k.nothingYet : k.nothing}
        </Txt>
      ) : null}
      {now.days ? (
        <>
          <SectionLabel>{before?.days ? t.month.versus(lastName) : t.common.months[at.month - 1]}</SectionLabel>
          <AllComparison now={now} before={before?.days ? before : null} />
          <Txt variant="small" muted style={{ marginTop: space.sm }}>
            {!before
              ? t.month.tooNew(dayMonth(ready!.first!, t))
              : !before.days
                ? k.noneBefore(lastName)
                : current
                  ? t.month.sameDays(Number(today.slice(8)))
                  : ''}
          </Txt>

          <SectionLabel>{k.bySport}</SectionLabel>
          <Card style={{ paddingHorizontal: space.lg }}>
            {bySport(inMonth).map(({ sport, count, totals }, i) => {
              const main =
                sport === 'gym' ? `${totals.kg.toLocaleString(t.common.locale)} kg` : distanceText(totals.meters, t);
              const time = monthTime(totals.minutes, t);
              const shown = sport === 'gym' ? totals.kg > 0 : totals.meters > 0;
              return (
                <Pressable
                  key={sport}
                  accessibilityRole="button"
                  accessibilityLabel={k.open(t.sports.names[sport])}
                  onPress={() => openSport(db, sport)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
                  <Line
                    first={i === 0}
                    icon={<Icon name={sportIcon(sport)} size={32} />}
                    title={t.sports.names[sport]}
                    detail={sport === 'gym' ? k.workouts(count) : t.sports.outings(count)}
                    value={shown ? main : time}
                    extra={shown && totals.minutes ? time : ''}
                  />
                </Pressable>
              );
            })}
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
}
