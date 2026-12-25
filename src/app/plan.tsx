// Armar el plan de salidas de un deporte: qué toca cada día de la semana. Cada cambio se guarda al momento.
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getOutingPlan, removePlanned, replacePlan, savePlanned } from '@/db/outing-plan';
import { getActiveRoutine } from '@/db/routine';
import { legDaysOf } from '@/domain/outing-advice';
import { distanceText } from '@/domain/outings';
import { type PlannedOuting, planDistance, whatText } from '@/domain/outing-plan';
import { type Routine, WEEKDAYS, type Weekday } from '@/domain/routine';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { useMuscleOf } from '@/ui/body-mini';
import { Icon } from '@/ui/icon';
import { Wide } from '@/ui/pieces';
import { PlanPropose } from '@/ui/plan-propose';
import { PlanReminder } from '@/ui/plan-reminder';
import { syncReminders } from '@/ui/plan-reminders';
import { PlanWindow } from '@/ui/plan-window';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';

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

  const load = useCallback(() => getOutingPlan(db, sport.id).then(setPlan), [db, sport.id]);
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
  const gymOn = (w: Weekday) => (cyclic ? undefined : routine?.days.find((d) => d.weekday === w)?.name);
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
          {plan.length ? null : (
            <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
              <Txt variant="subheading">{k.propose.ask}</Txt>
              <Button title={k.propose.open} icon="goal" onPress={() => setProposing(true)} />
            </Card>
          )}
          <Card style={{ marginTop: plan.length ? space.xl : space.sm, paddingHorizontal: space.lg }}>
            {WEEKDAYS.map((w, i) => {
              const planned = on(w);
              const gym = gymOn(w);
              return (
                <Pressable
                  key={w}
                  accessibilityRole="button"
                  onPress={() => setOpen(w)}
                  style={({ pressed }) => ({
                    minHeight: 68,
                    paddingVertical: space.md,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: c.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    opacity: pressed ? 0.6 : 1,
                  })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="subheading">{t.common.weekdays[w]}</Txt>
                    {gym ? (
                      <Txt variant="small" muted>
                        {k.gym(gym)}
                      </Txt>
                    ) : null}
                  </View>
                  <Txt
                    muted={!planned}
                    style={{ flexShrink: 1, textAlign: 'right', fontWeight: planned ? '600' : '400' }}>
                    {planned ? whatText(planned, t) : k.free}
                  </Txt>
                  <Icon name={planned ? 'edit' : 'add'} size={22} color={planned ? undefined : c.tone('#8F8F8F')} />
                </Pressable>
              );
            })}
          </Card>
          {plan.length ? (
            <Txt style={{ marginTop: space.lg, fontWeight: '600' }}>
              {meters === null ? k.totalCount(plan.length) : k.total(distanceText(meters, t), plan.length)}
            </Txt>
          ) : null}
          {plan.length ? <PlanReminder sport={sport.id} /> : null}
          {plan.length ? (
            <Wide style={{ marginTop: space.lg }}>
              <Button kind="secondary" title={k.propose.another} icon="goal" onPress={() => setProposing(true)} />
            </Wide>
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
          note={k.editNote}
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
