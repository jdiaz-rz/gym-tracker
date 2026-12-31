// Resumen al terminar el entreno: cuánto duró, los récords, los rangos y lo que quedó sin hacer.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gymAchievementsOn } from '@/db/streak';
import { type DaySummary, loadSummary } from '@/db/summary';
import type { Earned } from '@/domain/achievements';
import type { Muscle } from '@/domain/anatomy';
import { capitalize, longDate } from '@/domain/logging';
import { formatClock, nameToday } from '@/domain/rest';
import { formatSetsReps } from '@/domain/routine';
import { type DayLift, type RankNews, closestToRecord, recordOf, volumeKg } from '@/domain/summary';
import { formatSeconds } from '@/domain/timed';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { FreshAchievements } from '@/ui/achievement-parts';
import { BodyOfDay } from '@/ui/body-mini';
import { GymCalories } from '@/ui/calories';
import { useDayProgress } from '@/ui/day-plan';
import { Icon } from '@/ui/icon';
import { LevelUpCard } from '@/ui/level-parts';
import { DayNote } from '@/ui/note';
import { Wide } from '@/ui/pieces';
import { Button, Card, DayTitle, IconButton, SectionLabel, Txt } from '@/ui/primitives';
import {
  FIGURE_GAP,
  AllLifts,
  BigTime,
  Figure,
  LeftRow,
  RankPanel,
  RankUpPanel,
  RecordRow,
  clockRange,
} from '@/ui/summary-parts';
import { UnderClock } from '@/ui/screen-bar';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';
import { GymWatch } from '@/ui/watch-gym';
import { useFail } from '@/ui/use-fail';

const isHold = (l: DayLift) => l.rule.kind === 'tiempo';

export default function SummaryScreen() {
  const c = useTheme();
  const t = useT();
  const s = t.summary;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { state } = useWeek(today);
  const day = state?.week.todayDay ?? null;
  const progress = useDayProgress(day);
  const [data, setData] = useState<DaySummary | null>(null);
  const [earned, setEarned] = useState<Earned[]>([]);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadSummary(db, today)
        .then((d) => alive && setData(d))
        .catch(fail);
      gymAchievementsOn(db, today).then((list) => alive && setEarned(list));
      return () => {
        alive = false;
      };
    }, [db, today, fail]),
  );
  const close = () => router.dismissTo('/');

  if (!data || state === undefined || (day && !progress)) {
    return <View style={{ flex: 1, backgroundColor: c.background }} />;
  }

  const { lifts, time } = data;
  const doneOf = (id: string) => progress?.[id]?.done ?? 0;
  const planned = day?.exercises ?? [];
  const left = planned.filter((e) => doneOf(e.id) < e.sets);
  const sets = lifts.reduce((n, l) => n + l.sets.length, 0);
  const kg = Math.round(volumeKg(lifts));
  // Los segundos de los que van por tiempo no se mezclan con las repeticiones.
  const [timed, counted] = [lifts.filter(isHold), lifts.filter((l) => !isHold(l))].map((some) =>
    some.flatMap((l) => l.sets).reduce((n, x) => n + x.reps, 0),
  );
  const records = lifts.flatMap((l) => recordOf(l, today) ?? []);
  const nearest = records.length ? null : closestToRecord(lifts, today);
  const [top, ...rest] = data.ranks;
  const big = top?.kind === 'subio' ? top : null;
  const muscles = new Set<Muscle>(data.muscles);

  const how = (news: RankNews): string => {
    const { variantId, date } = news.now.best;
    const lift = date === today ? lifts.find((l) => l.variantId === variantId) : undefined;
    const muscle = t.labels.muscles[news.muscle];
    if (!lift) return muscle;
    const name = lift.exerciseName;
    const isRecord = records.some((r) => r.lift === lift);
    return (isRecord ? s.byRecord : s.by)(muscle.toLowerCase(), name);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
        <View
          style={{
            backgroundColor: c.surface,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
            paddingTop: insets.top + space.md,
            paddingBottom: 20,
            overflow: 'hidden',
          }}>
          <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
            {/* El cuerpo se corta donde empiezan los números. */}
            <View style={{ marginRight: -space.xl, paddingRight: space.xl, minHeight: 230, overflow: 'hidden' }}>
              {muscles.size ? (
                <View style={{ position: 'absolute', right: space.sm, top: 48 }}>
                  <BodyOfDay lit={muscles} short legsTop={-190} />
                </View>
              ) : null}
              <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
                <Txt style={{ flex: 1, color: c.textSoft }}>{capitalize(longDate(today, t))}</Txt>
                <IconButton icon="close" label={s.close} onPress={close} />
              </View>
              <DayTitle style={{ marginTop: 20, maxWidth: 230 }}>{day?.name ?? s.workout}</DayTitle>
              {sets ? (
                <Txt style={{ marginTop: 6, color: c.textSoft }}>{left.length ? s.partly : s.done}</Txt>
              ) : (
                <Txt style={{ marginTop: 6, maxWidth: 210, color: c.textSoft }}>{s.nothing}</Txt>
              )}
              {time && time.minutes > 0 ? (
                <View style={{ marginTop: 30 }}>
                  <BigTime minutes={time.minutes} />
                  <Txt variant="small" muted style={{ marginTop: space.xs, maxWidth: 230 }}>
                    {clockRange(time.from, time.to, t)}
                    {time.paused ? `, ${s.noPauses}` : ''}
                  </Txt>
                </View>
              ) : null}
            </View>
            {sets ? (
              <View
                style={{
                  marginTop: 20,
                  paddingTop: space.lg,
                  borderTopWidth: 1,
                  borderTopColor: c.border,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: FIGURE_GAP,
                }}>
                <Figure
                  first
                  value={String(sets)}
                  extra={planned.length ? s.of(planned.reduce((n, e) => n + Math.max(e.sets, doneOf(e.id)), 0)) : ''}
                  label={s.setsLabel(sets)}
                />
                <Figure
                  value={String(planned.length ? planned.length - left.length : lifts.length)}
                  extra={planned.length ? s.of(planned.length) : ''}
                  label={s.exercisesLabel(planned.length || lifts.length)}
                />
                {kg > 0 ? (
                  <Figure value={kg.toLocaleString(t.common.locale)} extra=" kg" label={s.total} />
                ) : counted > 0 ? (
                  <Figure value={String(counted)} extra={` ${s.reps}`} label={s.total} />
                ) : (
                  <Figure value={formatClock(timed)} extra="" label={s.total} />
                )}
              </View>
            ) : null}
            <GymCalories ruled date={today} style={{ marginTop: space.lg }} />
          </View>
        </View>

        <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {big ? <RankUpPanel news={big} by={how(big)} /> : null}
            <LevelUpCard date={today} today={today} />
            <FreshAchievements earned={earned} title={t.achievements.fresh} />
            {sets ? <GymWatch fresh date={today} /> : null}
            {sets && !records.length ? (
              <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, flexDirection: 'row', gap: 14 }}>
                <Icon name="cup" size={32} color={c.tone('#8F8F8F')} mono />
                <View style={{ flex: 1, gap: space.xs }}>
                  <Txt variant="subheading">{s.noRecords}</Txt>
                  <Txt variant="small" muted>
                    {!nearest
                      ? s.keepGoing
                      : nearest.lift.rule.kind === 'tiempo'
                        ? s.closestTime(nearest.lift.exerciseName, formatSeconds(nearest.reps))
                        : s.closest(nearest.lift.exerciseName, nearest.reps)}
                  </Txt>
                </View>
              </Card>
            ) : null}
          </View>
          {sets ? <DayNote date={today} style={{ marginTop: space.sm }} /> : null}
          {records.length ? (
            <>
              <SectionLabel>{s.records(records.length)}</SectionLabel>
              <Card style={{ paddingHorizontal: space.lg }}>
                {records.map((r, i) => (
                  <RecordRow key={r.lift.variantId} record={r} first={i === 0} />
                ))}
              </Card>
            </>
          ) : null}
          <View style={{ marginTop: space.sm, gap: space.sm }}>
            {(big ? rest : data.ranks).map((n) => (
              <RankPanel key={n.muscle} news={n} />
            ))}
          </View>
          {sets && left.length ? (
            <>
              <SectionLabel>{s.left}</SectionLabel>
              <Card style={{ paddingHorizontal: space.lg }}>
                {left.map((e, i) => (
                  <LeftRow
                    key={e.id}
                    first={i === 0}
                    name={nameToday(e, progress!)}
                    detail={doneOf(e.id) ? t.common.countOf(doneOf(e.id), e.sets) : formatSetsReps(e)}
                    onPress={() => router.push({ pathname: '/sesion/[id]', params: { id: e.id } })}
                  />
                ))}
              </Card>
            </>
          ) : null}
          {lifts.length ? <AllLifts lifts={lifts} /> : null}
          <Wide style={{ marginTop: 20, gap: space.sm }}>
            <Button title={s.ready} onPress={close} />
            {sets && left.length ? <Button title={s.keepTraining} kind="secondary" onPress={close} /> : null}
            {sets ? (
              <Button
                title={t.gymImage.create}
                icon="gallery"
                kind="secondary"
                onPress={() => router.push({ pathname: '/imagen-gym/[cual]', params: { cual: today } })}
              />
            ) : null}
          </Wide>
        </View>
      </ScrollView>
      <UnderClock color={c.surface} />
    </View>
  );
}
