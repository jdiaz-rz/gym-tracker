// Arriba de Registrar cuando hay plan: lo que toca hoy con el botón de grabarlo, lo que sigue o cómo quedó.
import { Pressable, View } from 'react-native';

import { distanceText, durationText, totalsOf } from '@/domain/outings';
import { type WeekOuting, partText, whatText } from '@/domain/outing-plan';
import { relativeDay } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { GoCircle, RouteButton } from '@/ui/gps-card';
import { Icon } from '@/ui/icon';
import { Wide } from '@/ui/pieces';
import { Button, Card, CheckMark, Txt } from '@/ui/primitives';
import type { OutingWeek } from '@/ui/use-outing-week';

export function PlanToday({
  week,
  gps,
  today,
  onRecord,
  onByHand,
}: {
  week: OutingWeek;
  /** Se puede grabar. */
  gps: boolean;
  today: string;
  onRecord: () => void;
  onByHand: () => void;
}) {
  const t = useT();
  const now = week.planned.find((w) => w.date === today && w.status !== 'saltada');
  const byHand = <Button kind="secondary" icon="add" title={t.sports.log.byHand} onPress={onByHand} />;
  if (now && now.done > 0) {
    return (
      <View style={{ gap: space.sm }}>
        <DoneToday now={now} week={week} />
        <Wide style={{ flexDirection: 'row', gap: space.sm }}>
          {gps ? (
            <View style={{ flex: 1 }}>
              <Button tight kind="secondary" icon="route" title={t.plan.another} onPress={onRecord} />
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <Button tight kind="secondary" icon="add" title={t.sports.log.byHand} onPress={onByHand} />
          </View>
        </Wide>
      </View>
    );
  }
  return (
    <View style={{ gap: space.sm }}>
      {now && gps ? (
        <Wide>
          <DueToday now={now} onRecord={onRecord} />
        </Wide>
      ) : (
        <NotDue now={now} planned={week.planned} today={today} onRecord={gps ? onRecord : undefined} />
      )}
      <Wide>{byHand}</Wide>
    </View>
  );
}

/** Lo de hoy y grabarlo, en un solo botón. */
function DueToday({ now, onRecord }: { now: WeekOuting; onRecord: () => void }) {
  const c = useTheme();
  const t = useT();
  return (
    <RouteButton onPress={onRecord} style={{ gap: space.lg }}>
      <View style={{ gap: space.xs }}>
        <Txt variant="small" style={{ fontWeight: '500', color: c.onAccentMuted }}>
          {t.plan.due}
        </Txt>
        <Txt variant="number" style={{ fontSize: 30, lineHeight: 35, color: c.onAccent }}>
          {whatText(now.values, t)}
        </Txt>
        <Txt variant="small" style={{ maxWidth: 250, color: c.onAccentMuted }}>
          {t.plan.kindNotes[now.values.kind]}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="route" size={26} color={c.onAccent} mono="macizo" />
        <Txt variant="heading" style={{ flex: 1, fontSize: 18, letterSpacing: 0, color: c.onAccent }}>
          {t.record.start}
        </Txt>
        <GoCircle size={52} />
      </View>
    </RouteButton>
  );
}

/** Hoy no toca: lo que sigue. También lo de hoy en un deporte que no se graba. */
function NotDue({
  now,
  planned,
  today,
  onRecord,
}: {
  now?: WeekOuting;
  planned: WeekOuting[];
  today: string;
  onRecord?: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.plan;
  const next = planned.find((w) => w.date > today && w.status === 'pendiente');
  return (
    <Card style={{ paddingTop: 18, paddingHorizontal: space.lg, paddingBottom: onRecord ? 0 : space.lg }}>
      <Txt variant="small" muted>
        {now ? k.due : k.todayFree}
      </Txt>
      <Txt variant="number" style={{ marginTop: space.xs, marginBottom: space.xs, fontSize: 24, lineHeight: 29 }}>
        {now
          ? whatText(now.values, t)
          : next
            ? k.next(relativeDay(next.date, today, t), whatText(next.values, t))
            : k.noneLeft}
      </Txt>
      {onRecord ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRecord}
          style={({ pressed }) => ({
            marginTop: space.md,
            paddingVertical: 14,
            borderTopWidth: 1,
            borderTopColor: c.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            opacity: pressed ? 0.6 : 1,
          })}>
          <Icon name="route" size={26} />
          <Txt style={{ flex: 1, fontWeight: '600' }}>{t.record.start}</Txt>
          <GoCircle red size={44} />
        </Pressable>
      ) : null}
    </Card>
  );
}

function DoneToday({ now, week }: { now: WeekOuting; week: OutingWeek }) {
  const c = useTheme();
  const t = useT();
  const k = t.plan;
  const total = totalsOf(week.outings.filter((o) => o.date === now.date));
  const time = durationText(total.durationSec);
  const done = now.status === 'hecha';
  const amount = !done
    ? partText(now.done, now.values, t)
    : total.distanceM
      ? k.inTime(distanceText(total.distanceM, t), time)
      : time;
  return (
    <Card
      style={{ paddingVertical: 18, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="small" muted>
          {k.today}
        </Txt>
        <Txt variant="number" style={{ fontSize: 24, lineHeight: 29 }}>
          {whatText(now.values, t)}
        </Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {k.doneToday(k.status[now.status], amount)}
        </Txt>
      </View>
      {done ? <CheckMark on size={48} /> : null}
    </Card>
  );
}
