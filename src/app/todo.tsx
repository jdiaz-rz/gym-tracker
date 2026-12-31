// «Todo»: lo de todos los deportes en una sola pantalla, solo para mirar. Tocar algo lo abre en su deporte.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { firstActivityDate, loadActivities } from '@/db/all-sports';
import { type Activity, allTotals, bySport, comparedSpan, sportsByDate, within } from '@/domain/all-sports';
import { monthRange, readMonth, shiftMonth } from '@/domain/calendar';
import { dayMonth } from '@/domain/logging';
import { monthKey, monthSpan } from '@/domain/month';
import { weekDates, weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ChosenDay, FilterRow, type SportFilter, WeekStrip, dayLabel } from '@/ui/all-sports-parts';
import { TimeCard, TotalTiles } from '@/ui/all-sports-totals';
import { MonthHeader } from '@/ui/calendar';
import { LevelCard } from '@/ui/level-parts';
import { MonthDays } from '@/ui/month-days';
import { monthTime } from '@/ui/month-parts';
import { openSport } from '@/ui/open-sport';
import { Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { WithTopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

export default function AllSportsScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.allSports;
  const db = useSQLiteContext();
  const today = useToday();
  const [at, setAt] = useState(() => readMonth(today.slice(0, 7))!);
  const [day, setDay] = useState<string | null>(today);
  const [filter, setFilter] = useState<SportFilter>('todos');
  const [week, setWeek] = useState<Activity[]>([]);
  /** El mes que se mira y el anterior, para compararlos. */
  const [data, setData] = useState<{ key: string; activities: Activity[]; first: string | null } | null>(null);
  const dates = weekDates(weekStartOf(today));
  const key = monthKey(at.year, at.month);

  const fail = useFail();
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
      })().catch(fail);
      return () => {
        alive = false;
      };
    }, [db, at, today, fail]),
  );

  // Al cambiar de mes, hasta que lleguen los suyos no se muestran los del otro.
  const ready = data?.key === key ? data : null;
  const inMonth = within(ready?.activities ?? [], monthRange(at.year, at.month));
  const now = allTotals(inMonth);
  const span = ready && comparedSpan(at.year, at.month, today, ready.first);
  const before = span && allTotals(within(ready.activities, span));
  const current = monthSpan(at.year, at.month, today)?.current ?? false;
  const name = t.common.months[at.month - 1];
  const lastName = t.common.months[shiftMonth(at.year, at.month, -1).month - 1];

  const parts = bySport(inMonth);
  const sports = parts.map((p) => p.sport);
  // Si en este mes no se hizo el deporte elegido, se muestran todos.
  const shown = filter !== 'todos' && sports.includes(filter) ? filter : 'todos';
  const seen = shown === 'todos' ? inMonth : inMonth.filter((a) => a.sport === shown);
  const seenDays = sportsByDate(seen);
  const count = Object.keys(seenDays).length;
  const allDays = sportsByDate(inMonth);
  const choose = (date: string) => {
    setDay(date);
    if (date.slice(0, 7) !== key) setAt(readMonth(date.slice(0, 7))!);
  };

  return (
    <WithTopBar sport="todo">
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[
          contentWidth,
          { paddingTop: space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}>
        <ScreenTitle>{k.name}</ScreenTitle>

        <LevelCard today={today} style={{ marginTop: 18 }} />
        <Card style={{ marginTop: space.sm, padding: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
            <Txt accessibilityRole="header" variant="heading" style={{ flex: 1 }}>
              {k.week}
            </Txt>
            <Txt variant="small" muted>
              {k.activeDays(allTotals(week).days)}
            </Txt>
          </View>
          <WeekStrip dates={dates} sports={sportsByDate(week)} today={today} chosen={day} onDay={choose} />
        </Card>

        <Card style={{ marginTop: space.sm, padding: space.lg, paddingTop: space.sm }}>
          <MonthHeader
            year={at.year}
            month={at.month}
            detail={ready ? (shown === 'todos' ? k.activeDays(count) : k.days(count)) : ' '}
            last={key >= today.slice(0, 7)}
            onMove={(delta) => {
              const next = shiftMonth(at.year, at.month, delta);
              setAt(next);
              setDay(monthKey(next.year, next.month) === today.slice(0, 7) ? today : null);
            }}
          />
          {sports.length > 1 ? (
            <View style={{ marginTop: space.md }}>
              <FilterRow sports={sports} value={shown} onChange={setFilter} />
            </View>
          ) : null}
          <View style={{ marginTop: 14 }}>
            <MonthDays
              year={at.year}
              month={at.month}
              height={43}
              today={today}
              done={(date) => !!seenDays[date]}
              double={(date) => (seenDays[date]?.length ?? 0) > 1}
              onDay={{ chosen: day, label: (date) => dayLabel(date, allDays[date] ?? [], t), choose: setDay }}
            />
          </View>
          {Object.values(seenDays).some((s) => s.length > 1) ? (
            <Txt variant="small" muted style={{ marginTop: 14 }}>
              {k.twoLines}
            </Txt>
          ) : null}
          {ready && day?.slice(0, 7) === key ? (
            <ChosenDay date={day} activities={inMonth.filter((a) => a.date === day)} today={today} />
          ) : now.days ? (
            <Txt variant="small" muted style={{ marginTop: 14 }}>
              {k.dayNote}
            </Txt>
          ) : null}
        </Card>

        {ready && !now.days ? (
          <Txt muted style={{ marginTop: space.lg }}>
            {current ? k.nothingYet : k.nothing}
          </Txt>
        ) : null}
        {now.days ? (
          <>
            <TimeCard
              month={name}
              minutes={now.minutes}
              before={before?.minutes ? t.month.was(lastName, monthTime(before.minutes, t)) : null}
              sports={parts}
              onSport={(sport) => openSport(db, sport)}
            />
            <TotalTiles now={now} before={before?.days ? { totals: before, name: lastName } : null} sports={sports} />
            <Txt variant="small" muted style={{ marginTop: space.md }}>
              {!before
                ? t.month.tooNew(dayMonth(ready!.first!, t))
                : !before.days
                  ? k.noneBefore(lastName)
                  : current
                    ? t.month.sameDays(Number(today.slice(8)))
                    : ''}
            </Txt>
          </>
        ) : null}
      </ScrollView>
    </WithTopBar>
  );
}
