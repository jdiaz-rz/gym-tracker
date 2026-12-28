// Piezas de las salidas que comparten Registrar e Historial: la lista y la línea de totales.
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { longDate, shortDate } from '@/domain/logging';
import { type Outing, distanceText, durationText, speedText, totalsOf } from '@/domain/outings';
import { outingCalories, roundCalories } from '@/domain/calories';
import type { OutingSport } from '@/domain/sports';
import { weekDates, weekStartOf, weekdayOfDate } from '@/domain/week';
import { space, touch, useTheme } from '@/theme';
import { useCalorieWeights } from '@/ui/calories';
import { holding } from '@/ui/hold-menu';
import { OutingMenu } from '@/ui/outing-menu';
import { Card, Txt } from '@/ui/primitives';
import { Icon, type IconName } from '@/ui/icon';

/** Abre una salida: con GPS, su recorrido; a mano, sus datos para corregirlos. */
export function openOuting({ id, hasPath }: Pick<Outing, 'id' | 'hasPath'>) {
  router.push({ pathname: hasPath ? '/recorrido/[id]' : '/salida', params: { id } });
}

/** "2 salidas, 10,3 km, 54:20" */
export function totalsText(outings: Outing[], sport: OutingSport, t: Dict): string {
  const total = totalsOf(outings);
  const parts = [t.sports.outings(total.count)];
  if (total.count > 0) {
    if (sport.distance) parts.push(distanceText(total.distanceM, t));
    parts.push(durationText(total.durationSec));
  }
  return parts.join(', ');
}

/** Un número muy grande con su unidad más pequeña al lado: «6,2 km». */
export function BigAmount({ text }: { text: string }) {
  const [amount, unit] = text.split(' ');
  return (
    <Txt variant="number" style={{ fontSize: 40, lineHeight: 46, letterSpacing: -0.8 }}>
      {amount}
      {unit ? (
        <Txt variant="number" style={{ fontSize: 22, lineHeight: 46, letterSpacing: 0 }}>{` ${unit}`}</Txt>
      ) : null}
    </Txt>
  );
}

/** Lo de la semana: la distancia (o el tiempo) en grande, y qué días se salió. */
export function WeekTotals({
  outings,
  sport,
  today,
  children,
}: {
  outings: Outing[];
  sport: OutingSport;
  today: string;
  /** Debajo de los días: la meta. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const total = totalsOf(outings);
  const time = durationText(total.durationSec);
  const count = t.sports.outings(total.count);
  return (
    <Card style={{ padding: space.lg, gap: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
        <View style={{ flexShrink: 1 }}>
          <BigAmount text={sport.distance ? distanceText(total.distanceM, t) : time} />
          <Txt muted>{sport.distance && total.count > 0 ? `${count}, ${time}` : count}</Txt>
        </View>
        <Icon name={sport.icon} size={72} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {weekDates(weekStartOf(today)).map((date) => {
          const done = outings.some((o) => o.date === date);
          return (
            <View
              key={date}
              accessible
              accessibilityLabel={`${longDate(date, t)}: ${t.sports.outings(outings.filter((o) => o.date === date).length)}`}
              style={{ flex: 1, alignItems: 'center', gap: 5 }}>
              <View
                style={{
                  alignSelf: 'stretch',
                  height: 34,
                  borderRadius: 10,
                  borderWidth: date === today ? 2 : 0,
                  borderColor: c.text,
                  backgroundColor: done ? c.accent : c.panel,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {done ? <Icon name="check" size={17} color={c.onAccent} mono /> : null}
              </View>
              <Txt variant="small" muted style={{ fontSize: 13 }}>
                {t.common.weekdaysShort[weekdayOfDate(date)][0]}
              </Txt>
            </View>
          );
        })}
      </View>
      {children}
    </Card>
  );
}

export function OutingList({
  outings,
  sport,
  onChanged,
}: {
  outings: Outing[];
  sport: OutingSport;
  /** Se cambió o se borró una al sostenerla. */
  onChanged: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const weights = useCalorieWeights();
  const [held, setHeld] = useState<Outing | null>(null);
  return (
    <Card style={{ paddingHorizontal: space.lg }}>
      {outings.map((o, i) => {
        const time = durationText(o.durationSec);
        const kcal = roundCalories(outingCalories(o, sport.effort, weights ?? []) ?? 0);
        const details: { icon: IconName; text: string | null }[] = [
          {
            icon: 'rest',
            // Cuando solo la midió el reloj se dice, porque ni se grabó ni se escribió.
            text: o.watch === 'agregada' ? `${time}, ${t.watch.offer.byWatch}` : o.distanceM === null ? null : time,
          },
          { icon: 'pace', text: speedText(o, sport, t) },
          { icon: 'climb', text: o.climbM === null ? null : `${o.climbM} m` },
          { icon: 'calories', text: kcal ? t.calories.amount(kcal.toLocaleString(t.common.locale)) : null },
        ];
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            onPress={() => openOuting(o)}
            {...holding(() => setHeld(o))}
            style={({ pressed }) => ({
              minHeight: touch,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: c.border,
              opacity: pressed ? 0.6 : 1,
            })}>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
                <Txt variant="number" style={{ flex: 1, fontSize: 24, lineHeight: 29, letterSpacing: -0.24 }}>
                  {o.distanceM === null ? time : distanceText(o.distanceM, t)}
                </Txt>
                <Txt variant="small" muted>
                  {shortDate(o.date, t)}
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: space.xs }}>
                {details.map((d) =>
                  d.text ? (
                    <View key={d.icon} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Icon name={d.icon} size={17} />
                      <Txt variant="small" style={{ color: c.textSoft }}>
                        {d.text}
                      </Txt>
                    </View>
                  ) : null,
                )}
              </View>
            </View>
            <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
          </Pressable>
        );
      })}
      {held ? <OutingMenu outing={held} onChanged={onChanged} onClose={() => setHeld(null)} /> : null}
    </Card>
  );
}
