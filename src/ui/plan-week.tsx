// El plan de salidas en Registrar: qué toca hoy, la semana con lo que va hecho y la pregunta de una salida en otro día.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { addApart, changeThisWeek, skipThisWeek } from '@/db/outing-plan';
import { distanceText, durationText } from '@/domain/outings';
import { type WeekOuting, isOpen, partText, whatText } from '@/domain/outing-plan';
import type { OutingSport, OutingSportId } from '@/domain/sports';
import { relativeDay, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { openOuting } from '@/ui/outing-list';
import { MenuRow, TextButton } from '@/ui/pieces';
import { PlanOptions } from '@/ui/plan-options';
import { Button, Card, Txt } from '@/ui/primitives';
import type { OutingWeek } from '@/ui/use-outing-week';

type Sport = OutingSport & { id: OutingSportId };

/** Lo que toca hoy o, si hoy no toca, lo que sigue. */
export function PlanToday({ planned, today }: { planned: WeekOuting[]; today: string }) {
  const c = useTheme();
  const t = useT();
  const k = t.plan;
  const now = planned.find((w) => w.date === today && w.status !== 'saltada');
  const next = planned.find((w) => w.date > today && w.status === 'pendiente');
  const nextText = next ? k.next(relativeDay(next.date, today, t), whatText(next.values, t)) : k.noneLeft;
  return (
    <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="small" muted>
          {k.today}
        </Txt>
        <Txt variant="heading" style={{ fontSize: 24, lineHeight: 29 }}>
          {now ? whatText(now.values, t) : k.todayFree}
        </Txt>
        <Txt variant="small" muted>
          {!now
            ? nextText
            : now.status === 'hecha'
              ? k.status.hecha
              : now.status === 'corta'
                ? `${k.status.corta}: ${partText(now.done, now.values, t)}`
                : k.kindNotes[now.values.kind]}
        </Txt>
      </View>
      {now?.status === 'hecha' ? <Icon name="check" size={32} color={c.accentBright} /> : null}
    </Card>
  );
}

/** Saliste un día que no tocaba: ¿cuál del plan era? */
export function LooseOuting({ week, today, onChanged }: { week: OutingWeek; today: string; onChanged: () => void }) {
  const t = useT();
  const k = t.plan.loose;
  const db = useSQLiteContext();
  const { loose, sport } = week;
  if (!loose) return null;
  const amount = loose.distanceM === null ? durationText(loose.durationSec) : distanceText(loose.distanceM, t);
  return (
    <Card style={{ padding: space.lg }}>
      <Txt variant="subheading">{k.title(relativeDay(loose.date, today, t), amount)}</Txt>
      <Txt muted style={{ marginBottom: space.sm }}>
        {k.ask}
      </Txt>
      {week.planned.filter(isOpen).map((w) => (
        <MenuRow
          key={w.weekday}
          end="check"
          title={whatText(w.values, t)}
          detail={t.common.weekdays[weekdayOfDate(w.date)]}
          onPress={() => changeThisWeek(db, sport, w.weekday, today, { date: loose.date }).then(onChanged)}
        />
      ))}
      <TextButton title={k.apart} onPress={() => addApart(db, sport, loose.id, today).then(onChanged)} />
    </Card>
  );
}

/** Los días del plan esta semana, cada uno con cómo va. */
export function PlanWeek({
  week,
  sport,
  today,
  onChanged,
}: {
  week: OutingWeek;
  sport: Sport;
  today: string;
  onChanged: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.plan;
  const db = useSQLiteContext();
  const [open, setOpen] = useState<WeekOuting | null>(null);
  const [skipping, setSkipping] = useState(false);
  const left = week.planned.filter(isOpen).map((w) => w.weekday);

  const press = (w: WeekOuting) => {
    const made = week.outings.find((o) => o.date === w.date);
    if (w.done > 0 && made) openOuting(made);
    else setOpen(w);
  };
  return (
    <View style={{ gap: space.sm }}>
      {week.planned.length ? (
        <Card style={{ paddingHorizontal: space.lg }}>
          {week.planned.map((w, i) => {
            const status = w.status === 'corta' ? partText(w.done, w.values, t) : k.status[w.status];
            const base = t.common.weekdays[w.weekday];
            const note = [w.moved ? k.moved(base) : null, w.edited ? k.edited : null].filter(Boolean).join('. ');
            const off = w.status === 'saltada';
            return (
              <Pressable
                key={w.weekday}
                accessibilityRole="button"
                onPress={() => press(w)}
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
                  <Txt variant="small" muted>
                    {w.date === today ? k.today : t.common.weekdays[weekdayOfDate(w.date)]}
                  </Txt>
                  <Txt
                    variant="subheading"
                    style={off ? { color: c.textMuted, textDecorationLine: 'line-through' } : null}>
                    {whatText(w.values, t)}
                  </Txt>
                  {note ? (
                    <Txt variant="small" muted>
                      {note}
                    </Txt>
                  ) : null}
                </View>
                {w.status === 'hecha' ? <Icon name="check" size={20} color={c.accentBright} /> : null}
                <Txt variant="small" style={{ color: w.status === 'sin_hacer' ? c.warning : c.textSoft }}>
                  {status}
                </Txt>
                <Icon name={w.done > 0 ? 'forward' : 'more'} size={20} color={c.tone('#8F8F8F')} />
              </Pressable>
            );
          })}
        </Card>
      ) : null}
      <View style={{ marginHorizontal: -space.md, gap: space.sm }}>
        <Button
          kind="secondary"
          title={k.edit}
          icon="edit"
          onPress={() => router.push({ pathname: '/plan', params: { deporte: sport.id } })}
        />
        {skipping ? (
          <Confirm
            loose
            text={k.skipWeekAsk}
            note={k.skipWeekNote}
            yes={k.skipWeekYes}
            onYes={() => {
              setSkipping(false);
              skipThisWeek(db, sport.id, left, today, true).then(onChanged);
            }}
            onNo={() => setSkipping(false)}
          />
        ) : left.length > 1 ? (
          <TextButton small title={k.skipWeek} onPress={() => setSkipping(true)} />
        ) : null}
      </View>
      {open ? (
        <PlanOptions
          planned={open}
          week={week}
          sport={sport}
          today={today}
          onClose={() => setOpen(null)}
          onChange={(change) => {
            setOpen(null);
            changeThisWeek(db, sport.id, open.weekday, today, change).then(onChanged);
          }}
        />
      ) : null}
    </View>
  );
}
