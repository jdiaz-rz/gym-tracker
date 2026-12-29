// «Tengo menos»: el tiempo que hay hoy y cómo queda cada ejercicio para que quepa.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { DayProgress } from '@/db/session';
import { type ShortDayInfo, shortenDay } from '@/db/short-day';
import type { Week } from '@/db/week';
import { nameToday } from '@/domain/rest';
import type { RoutineDay } from '@/domain/routine';
import { type ShortExercise, fitDay, minutesLeft, timeRange, toShort } from '@/domain/short-day';
import { useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { useDayProgress } from '@/ui/day-plan';
import { Icon } from '@/ui/icon';
import { Button, Card, IconButton, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useShortDay } from '@/ui/short-day';
import { useWeek } from '@/ui/use-week';

const STEP = 5;
/** Tiempos a un toque, en minutos. */
const QUICK = [20, 30, 45, 60, 75, 90];
/** Con más series que estas, los cuadritos se juntan con el nombre. */
const MAX_PIPS = 8;

export default function LessTimeScreen() {
  const t = useT();
  const { state } = useWeek();
  const week = state?.week;
  const day = week?.todayDay ?? null;
  const progress = useDayProgress(day);
  const info = useShortDay(day, week?.today);
  const ready = week && day && progress && info;
  const list = ready ? toShort(day.exercises, progress, info.works) : [];
  const range = ready && !info.trims ? timeRange(minutesLeft(list, info.pace)) : null;
  return (
    <Page>
      {ready && range ? (
        <Fit key={day.id} {...{ week, day, progress, info, list, range }} />
      ) : (
        <Txt muted style={{ marginTop: space.lg }}>
          {state === undefined || (day && !ready) ? t.today.screen.loading : t.short.nothing}
        </Txt>
      )}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{t.short.title}</ScreenTitle>
      <Txt style={{ marginTop: space.sm, color: c.textSoft }}>{t.short.note}</Txt>
      {children}
    </ScrollView>
  );
}

function Fit({
  week,
  day,
  progress,
  info,
  list,
  range,
}: {
  week: Week;
  day: RoutineDay;
  progress: DayProgress;
  info: ShortDayInfo;
  list: ShortExercise[];
  range: { min: number; max: number; start: number };
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.short;
  const [minutes, setMinutes] = useState(range.start);
  const [fixed, setFixed] = useState<string[]>([]);
  const fitted = fitDay(list, minutes, { pace: info.pace, fixed });
  const takes = minutesLeft(fitted, info.pace);
  const step = (by: number) => setMinutes((m) => Math.min(range.max, Math.max(range.min, m + by)));
  const sets = t.common.sets(fitted.reduce((n, e) => n + Math.max(0, e.sets - e.done), 0));
  const about = Math.max(1, Math.round(takes));
  const out = list.length - fitted.length;
  const quick = QUICK.filter((m) => m >= range.min && m <= range.max).slice(-3);
  const apply = async () => {
    await shortenDay(db, { date: week.today, day, items: week.todayItems, fitted });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <>
      <Card style={{ marginTop: space.lg, padding: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Txt variant="number" style={{ flex: 1, fontSize: 54, lineHeight: 58, fontWeight: '700' }}>
            {minutes}
            <Txt variant="number" style={{ fontSize: 30, lineHeight: 36 }}>
              {' '}
              {k.unit}
            </Txt>
          </Txt>
          <IconButton filled icon="remove" size={20} label={t.today.edit.less(k.time)} onPress={() => step(-STEP)} />
          <IconButton filled icon="add" size={20} label={t.today.edit.more(k.time)} onPress={() => step(STEP)} />
        </View>
        {quick.length > 1 ? (
          <View style={{ marginTop: space.md, flexDirection: 'row', gap: 6 }}>
            {quick.map((m) => (
              <Quick key={m} title={k.minutes(m)} on={m === minutes} onPress={() => setMinutes(m)} />
            ))}
          </View>
        ) : null}
        <View accessibilityLiveRegion="polite" style={{ marginTop: 14, gap: 2 }}>
          <Txt variant="subheading">{(takes > minutes ? k.tooShort : k.result)(about, sets)}</Txt>
          <Txt variant="small" muted>
            {out ? k.leftOut(out) : fitted.some((e, i) => e.sets < list[i].sets) ? k.fewer : k.whole}
          </Txt>
        </View>
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.xl, marginBottom: space.sm }}>
        {k.fix}
      </Txt>
      <Card style={{ paddingHorizontal: space.lg }}>
        {day.exercises
          .map((ex, i) => ({ ex, was: list[i] }))
          .filter(({ was }) => was.done < was.sets)
          .map(({ ex }, i) => {
            const now = fitted.find((f) => f.id === ex.id)?.sets ?? 0;
            const held = fixed.includes(ex.id);
            return (
              <Pressable
                key={ex.id}
                accessibilityRole="switch"
                accessibilityState={{ checked: held }}
                accessibilityHint={k.fixed}
                onPress={() => setFixed((f) => (held ? f.filter((id) => id !== ex.id) : [...f, ex.id]))}
                style={({ pressed }) => ({
                  minHeight: 58,
                  paddingVertical: space.sm,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: c.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Txt
                  variant="subheading"
                  style={[{ flex: 1 }, now ? null : { color: c.textFaint, textDecorationLine: 'line-through' }]}>
                  {nameToday(ex, progress)}
                </Txt>
                {held ? <Icon name="lock" size={18} /> : null}
                {ex.sets <= MAX_PIPS ? <Pips of={ex.sets} now={now} /> : null}
                <Txt variant="small" muted style={{ minWidth: 46, textAlign: 'right' }}>
                  {now ? k.of(now, ex.sets) : k.out}
                </Txt>
              </Pressable>
            );
          })}
      </Card>
      <View style={{ marginTop: space.xl, marginHorizontal: -space.md }}>
        <Button title={k.apply} onPress={apply} />
      </View>
    </>
  );
}

function Quick({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 46,
        borderRadius: radius.md,
        backgroundColor: on ? c.text : c.control,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
      })}>
      <Txt variant="small" style={{ fontWeight: '600', color: on ? c.background : c.text }}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** Las series que quedan, en rojo, y las que se quitan. */
function Pips({ of, now }: { of: number; now: number }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: of }, (_, i) => (
        <View
          key={i}
          style={{
            width: 9,
            height: 18,
            borderRadius: 3,
            backgroundColor: i < now ? c.accentBright : c.tone('#333333'),
          }}
        />
      ))}
    </View>
  );
}
