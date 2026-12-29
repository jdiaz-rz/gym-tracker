// Pestaña "Progreso" de un deporte: distancia (o tiempo) por semana y mejores marcas; cada marca abre su salida.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { getOutingPlan } from '@/db/outing-plan';
import { allOutings, getWeekGoal } from '@/db/outings';
import { outingAchievements } from '@/domain/achievements';
import { dayMonth, shortDate } from '@/domain/logging';
import { planDistance } from '@/domain/outing-plan';
import { type Mark, type WeekTotals, bestMarks, weeklyTotals } from '@/domain/outing-progress';
import { type Outing, distanceText, durationText, speedText } from '@/domain/outings';
import type { OutingSport } from '@/domain/sports';
import { contentWidth, space, useTheme } from '@/theme';
import { LonelyLevelCard } from '@/ui/level-parts';
import { EarnedRow, NextRow } from '@/ui/achievement-parts';
import { useOutingSport } from '@/ui/current-sport';
import { Card, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard } from '@/ui/setting-rows';
import { useToday } from '@/ui/use-today';
import { WeekBars } from '@/ui/week-bars';
import { Icon, type IconName } from '@/ui/icon';
import { BigAmount, openOuting } from '@/ui/outing-list';

export default function SportProgressScreen() {
  const sport = useOutingSport();
  return <Progress key={sport.id} sport={sport} />;
}

function Progress({ sport }: { sport: ReturnType<typeof useOutingSport> }) {
  const c = useTheme();
  const t = useT();
  const k = t.sports.progress;
  const db = useSQLiteContext();
  const today = useToday();
  const [outings, setOutings] = useState<Outing[] | null>(null);
  const [goal, setGoal] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([allOutings(db, sport.id), getWeekGoal(db, sport.id), getOutingPlan(db, sport.id)]).then(
        ([list, meters, plan]) => {
          if (!alive) return;
          setOutings(list);
          // Con plan, la meta es lo que suma el plan.
          setGoal(plan.length ? planDistance(plan) : meters);
        },
      );
      return () => {
        alive = false;
      };
    }, [db, sport.id]),
  );

  const { earned: oldest, next } = outingAchievements(sport.id, outings ?? []);
  const earned = [...oldest].reverse();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{t.tabs.progress}</ScreenTitle>
      {outings === null ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : outings.length === 0 ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {k.none}
        </Txt>
      ) : (
        <>
          <LonelyLevelCard today={today} style={{ marginTop: space.lg }} />
          <SectionLabel>{sport.distance ? k.weeklyDistance : k.weeklyTime}</SectionLabel>
          <Weeks weeks={weeklyTotals(outings, today)} sport={sport} goal={sport.distance ? goal : null} />
          <SectionLabel>{k.marks}</SectionLabel>
          <Marks marks={bestMarks(outings, sport)} sport={sport} />
          {next || earned.length ? (
            <>
              <SectionLabel>{t.achievements.title}</SectionLabel>
              <RowsCard>
                {next ? <NextRow next={next} /> : null}
                {earned.map((e) => (
                  <EarnedRow key={e.step} earned={e} today={today} />
                ))}
              </RowsCard>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function Weeks({ weeks, sport, goal }: { weeks: WeekTotals[]; sport: OutingSport; goal: number | null }) {
  const t = useT();
  const k = t.sports.progress;
  // Se recuerda el lunes y no la posición: si cambia la semana, sigue elegida la misma.
  const [chosen, setChosen] = useState<string | null>(null);
  const found = weeks.findIndex((w) => w.monday === chosen);
  const at = found < 0 ? weeks.length - 1 : found;
  const main = (w: WeekTotals) => (sport.distance ? distanceText(w.distanceM, t) : durationText(w.durationSec));
  const name = (i: number) => (i === weeks.length - 1 ? t.sports.log.week : k.weekOf(dayMonth(weeks[i].monday, t)));
  const count = t.sports.outings(weeks[at].count);
  return (
    <Card style={{ padding: space.lg, gap: space.lg }}>
      <View>
        <Txt variant="small" muted>
          {name(at)}
        </Txt>
        <BigAmount text={main(weeks[at])} />
        <Txt variant="small" muted>
          {sport.distance && weeks[at].count > 0 ? `${count}, ${durationText(weeks[at].durationSec)}` : count}
        </Txt>
      </View>
      <WeekBars
        bars={weeks.map((w, i) => ({
          value: sport.distance ? w.distanceM : w.durationSec,
          label: `${name(i)}: ${main(w)}, ${t.sports.outings(w.count)}`,
        }))}
        selected={at}
        goal={goal}
        goalLabel={t.record.goal.mark}
        onSelect={(i) => setChosen(weeks[i].monday)}
        format={(v) => (sport.distance ? distanceText(v, t) : durationText(v))}
        from={dayMonth(weeks[0].monday, t)}
        to={dayMonth(weeks.at(-1)!.monday, t)}
      />
      {goal === null ? null : (
        <Txt variant="small" muted>
          {t.record.goal.line(distanceText(goal, t))}
        </Txt>
      )}
    </Card>
  );
}

function markText(m: Mark, sport: OutingSport, t: Dict): { name: string; value: string } {
  const k = t.sports.progress;
  const o = m.outing;
  switch (m.kind) {
    case 'distancia':
      return { name: k.farthest, value: distanceText(o.distanceM ?? 0, t) };
    case 'tiempo':
      return { name: k.longest, value: durationText(o.durationSec) };
    case 'subida':
      return { name: k.highest, value: `${o.climbM} m` };
    case 'rapida':
      return {
        name: (sport.speed === 'ritmo' ? k.bestPace : k.bestSpeed)(m.minM / 1000),
        value: speedText(o, sport, t) ?? '',
      };
  }
}

const MARK_ICON: Record<Mark['kind'], IconName> = {
  distancia: 'route',
  tiempo: 'rest',
  subida: 'climb',
  rapida: 'pace',
};

function Marks({ marks, sport }: { marks: Mark[]; sport: OutingSport }) {
  const c = useTheme();
  const t = useT();
  return (
    <>
      <Card style={{ paddingHorizontal: space.lg }}>
        {marks.map((m, i) => {
          const { name, value } = markText(m, sport, t);
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              onPress={() => openOuting(m.outing)}
              style={({ pressed }) => ({
                minHeight: 72,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
                opacity: pressed ? 0.75 : 1,
              })}>
              <Icon name={MARK_ICON[m.kind]} size={28} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '600', lineHeight: 19 }}>{name}</Txt>
                <Txt variant="small" muted>
                  {shortDate(m.outing.date, t)}
                </Txt>
              </View>
              <Txt variant="subheading">{value}</Txt>
            </Pressable>
          );
        })}
      </Card>
      {sport.speed ? (
        <Txt variant="small" muted style={{ marginTop: space.lg }}>
          {t.sports.progress.averageNote}
        </Txt>
      ) : null}
    </>
  );
}
