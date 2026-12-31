// Armar el plan de salidas de un deporte: qué toca cada día de la semana. Cada cambio se guarda al momento.
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getOutingPlan, removePlanned, replacePlan, savePlanned } from '@/db/outing-plan';
import { getActiveRoutine } from '@/db/routine';
import { legDaysOf } from '@/domain/outing-advice';
import { distanceText } from '@/domain/outings';
import { type PlannedOuting, planDistance } from '@/domain/outing-plan';
import { type Routine, WEEKDAYS, type Weekday } from '@/domain/routine';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { useMuscleOf } from '@/ui/body-mini';
import { Icon } from '@/ui/icon';
import { Wide } from '@/ui/pieces';
import { KindLegend, PlanBars } from '@/ui/plan-bars';
import { FreeDays, PlannedDays } from '@/ui/plan-days';
import { PlanPropose } from '@/ui/plan-propose';
import { PlanReminder } from '@/ui/plan-reminder';
import { syncReminders } from '@/ui/plan-reminders';
import { PlanWindow } from '@/ui/plan-window';
import { Button, Card, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

export default function PlanScreen() {
  const { deporte } = useLocalSearchParams<{ deporte?: string }>();
  const c = useTheme();
  const t = useT();
  const k = t.plan;
  const db = useSQLiteContext();
  const today = useToday();
  const sport = outingSport(deporte) ?? outingSport('running')!;
  const [plan, setPlan] = useState<PlannedOuting[] | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(null);
  const muscleOf = useMuscleOf();
  const [proposing, setProposing] = useState(false);
  const [open, setOpen] = useState<Weekday | null>(null);

  const fail = useFail();
  const load = useCallback(() => getOutingPlan(db, sport.id).then(setPlan).catch(fail), [db, sport.id, fail]);
  const reload = () => {
    load();
    syncReminders(db);
  };
  useEffect(() => {
    load();
    getActiveRoutine(db).then(setRoutine);
  }, [db, load]);

  const on = (w: Weekday) => plan?.find((p) => p.weekday === w) ?? null;
  const cyclic = routine?.mode === 'ciclo';
  /** Undefined si los días del gimnasio no son fijos. */
  const gymOn = (w: Weekday) =>
    cyclic || !routine ? undefined : (routine.days.find((d) => d.weekday === w)?.name ?? '');
  const gymText = (w: Weekday) => {
    const day = gymOn(w);
    return day === undefined ? undefined : day ? k.gym(day) : k.noGym;
  };
  const free = WEEKDAYS.filter((w) => !on(w));
  const meters = planDistance(plan ?? []);
  const close = (change: Promise<void>) => {
    setOpen(null);
    change.then(reload);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <ScreenTitle room={230} style={{ flex: 1 }}>
          {k.title}
        </ScreenTitle>
        <View accessible accessibilityRole="image" accessibilityLabel={t.sports.names[sport.id]}>
          <Icon name={sport.icon} size={72} />
        </View>
      </View>
      <Txt muted style={{ marginTop: space.sm }}>
        {k.intro}
      </Txt>
      {plan ? (
        <>
          {plan.length ? (
            <View style={{ marginTop: 18, gap: space.sm }}>
              <Card style={{ padding: space.lg, gap: 14 }}>
                <Txt muted>
                  <Txt variant="number">{meters === null ? k.count(plan.length) : distanceText(meters, t)}</Txt>
                  {`  ${meters === null ? k.weeklyCount : k.weekly(plan.length)}`}
                </Txt>
                <PlanBars plan={plan} sport={sport} height={96} />
                <KindLegend />
              </Card>
              <PlannedDays plan={plan} gym={gymText} onPress={setOpen} />
            </View>
          ) : (
            <Card style={{ marginTop: 18, paddingTop: 18, paddingHorizontal: space.lg, paddingBottom: space.lg }}>
              <Txt variant="subheading">{k.propose.ask}</Txt>
              <Txt variant="small" muted style={{ marginTop: 3, marginBottom: 14 }}>
                {k.propose.askNote}
              </Txt>
              <Button title={k.propose.open} icon="goal" onPress={() => setProposing(true)} />
            </Card>
          )}
          {free.length ? (
            <>
              <SectionLabel>{plan.length ? k.addDay : k.pick}</SectionLabel>
              <FreeDays
                days={free}
                gym={(w) => {
                  const day = gymOn(w);
                  return day === '' ? k.noGym : day;
                }}
                onPress={setOpen}
              />
            </>
          ) : null}
          {plan.length ? (
            <View style={{ marginTop: 20, gap: space.sm }}>
              <PlanReminder sport={sport.id} />
              <Wide>
                <Button kind="secondary" title={k.propose.another} icon="goal" onPress={() => setProposing(true)} />
              </Wide>
            </View>
          ) : null}
          {cyclic ? (
            <Txt variant="small" muted style={{ marginTop: space.md }}>
              {k.gymCycle}
            </Txt>
          ) : null}
        </>
      ) : (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      )}
      {proposing && plan ? (
        <PlanPropose
          sport={sport}
          today={today}
          legDays={legDaysOf(routine, muscleOf)}
          replaces={plan.length > 0}
          onUse={(days) => {
            setProposing(false);
            replacePlan(db, sport.id, days, today).then(reload);
          }}
          onClose={() => setProposing(false)}
        />
      ) : null}
      {open ? (
        <PlanWindow
          sport={sport}
          title={t.common.weekdays[open]}
          aside={gymText(open)}
          value={on(open)}
          remove={
            on(open) ? { title: k.form.remove, onPress: () => close(removePlanned(db, sport.id, open)) } : undefined
          }
          onSave={(values) => close(savePlanned(db, sport.id, open, values, today))}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </ScrollView>
  );
}
