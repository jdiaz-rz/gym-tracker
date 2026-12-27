// Partes de «Todo»: la semana día por día, el calendario con todos los deportes y los totales del mes.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { Activity, AllTotals } from '@/domain/all-sports';
import { roundCalories } from '@/domain/calories';
import { monthGrid } from '@/domain/calendar';
import { longDate } from '@/domain/logging';
import { distanceText, durationText } from '@/domain/outings';
import { type SportId, outingSport } from '@/domain/sports';
import { weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, touch, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Line, monthTime } from '@/ui/month-parts';
import { openOuting } from '@/ui/outing-list';
import { Card, Txt } from '@/ui/primitives';

export const sportIcon = (sport: SportId): IconName => outingSport(sport)?.icon ?? 'gym';

/** Lo que se hizo, en palabras: «Pecho/Espalda, 18 series» o «5,2 km, 31:10». */
function activityText(a: Activity, t: Dict): string {
  if (a.sport === 'gym') return `${a.name ?? t.allSports.workout}, ${t.common.sets(a.sets)}`;
  const time = durationText(a.outing.durationSec);
  return a.outing.distanceM ? `${distanceText(a.outing.distanceM, t)}, ${time}` : time;
}

/** Abre eso en su deporte: el entreno en el historial, la salida en su recorrido. */
function open(a: Activity) {
  if (a.sport === 'gym') router.push({ pathname: '/historial/[fecha]', params: { fecha: a.date } });
  else openOuting(a.outing);
}

export function ActivityRow({ activity }: { activity: Activity }) {
  const t = useT();
  const c = useTheme();
  const text = activityText(activity, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t.sports.names[activity.sport]}: ${text}`}
      onPress={() => open(activity)}
      style={({ pressed }) => ({
        minHeight: touch,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon name={sportIcon(activity.sport)} size={26} />
      <Txt style={{ flex: 1, fontWeight: '600' }}>{text}</Txt>
      <Icon name="forward" size={18} color={c.textMuted} />
    </Pressable>
  );
}

/** Los siete días de la semana, cada uno con lo que se hizo. */
export function WeekDays({ dates, activities, today }: { dates: string[]; activities: Activity[]; today: string }) {
  const c = useTheme();
  const t = useT();
  return (
    <Card style={{ paddingHorizontal: space.lg, paddingVertical: space.xs }}>
      {dates.map((date, i) => {
        const mine = activities.filter((a) => a.date === date);
        return (
          <View
            key={date}
            style={{
              flexDirection: 'row',
              gap: space.md,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: c.border,
            }}>
            <View style={{ width: 58, minHeight: touch, justifyContent: 'center' }}>
              <Txt style={{ fontWeight: date === today ? '700' : '400', color: date === today ? c.text : c.textMuted }}>
                {`${t.common.weekdaysShort[weekdayOfDate(date)]} ${Number(date.slice(8))}`}
              </Txt>
            </View>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              {mine.length ? (
                mine.map((a, n) => <ActivityRow key={n} activity={a} />)
              ) : date < today ? (
                <Txt muted>{t.allSports.rest}</Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

/** Los iconos que caben en un día. */
const DAY_ICONS = 2;

/** El mes con el icono de cada deporte en los días en que se hizo algo. */
export function SportsMonth({
  year,
  month,
  sports,
  today,
  chosen,
  onDay,
}: {
  year: number;
  month: number;
  sports: Record<string, SportId[]>;
  today: string;
  chosen: string | null;
  onDay: (date: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  const day = (date: string) => {
    const mine = sports[date];
    const number = (
      <Txt
        variant="small"
        style={{
          fontSize: 13,
          lineHeight: 16,
          fontWeight: date === today ? '700' : '400',
          color: mine ? c.onAccent : date === today ? c.text : c.textMuted,
        }}>
        {Number(date.slice(8))}
      </Txt>
    );
    const box = {
      height: 48,
      borderRadius: 12,
      borderWidth: date === today || date === chosen ? 2 : mine ? 0 : 1,
      borderColor: date === today || date === chosen ? c.text : c.border,
      backgroundColor: mine ? c.accent : 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    } as const;
    if (!mine) return <View style={box}>{number}</View>;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: date === chosen }}
        accessibilityLabel={t.allSports.see(longDate(date, t), mine.map((s) => t.sports.names[s]).join(', '))}
        onPress={() => onDay(date)}
        style={({ pressed }) => ({ ...box, opacity: pressed ? 0.6 : 1 })}>
        {number}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {mine.slice(0, DAY_ICONS).map((s) => (
            <Icon key={s} name={sportIcon(s)} size={mine.length > 1 ? 16 : 19} color={c.onAccent} mono />
          ))}
          {mine.length > DAY_ICONS ? (
            <Txt variant="small" style={{ fontSize: 13, lineHeight: 16, color: c.onAccent }}>
              +
            </Txt>
          ) : null}
        </View>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 4, width: '100%', maxWidth: 380, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 2 }}>
        {t.common.weekdayInitials.map((l, i) => (
          <Txt key={i} variant="small" style={{ flex: 1, textAlign: 'center', fontSize: 13, color: c.textFaint }}>
            {l}
          </Txt>
        ))}
      </View>
      {monthGrid(year, month).map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap: 4 }}>
          {week.map((date, i) => (
            <View key={date ?? `x${i}`} style={{ flex: 1 }}>
              {date ? day(date) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const ROWS = ['days', 'minutes', 'kcal', 'kg', 'meters'] as const;
type Row = (typeof ROWS)[number];

const valueText = (row: Row, n: number, t: Dict): string => {
  if (row === 'days') return String(n);
  if (row === 'minutes') return monthTime(n, t);
  if (row === 'meters') return distanceText(n, t);
  return `${(row === 'kcal' ? roundCalories(n) : n).toLocaleString(t.common.locale)} ${row}`;
};

/** Lo que suma el mes y, si se puede comparar, cuánto era antes y cuánto cambió. Lo que está en cero en los dos no sale. */
export function AllComparison({ now, before }: { now: AllTotals; before: AllTotals | null }) {
  const t = useT();
  const k = t.month;
  const rows = ROWS.filter((row) => now[row] || before?.[row]);
  const change = (row: Row, was: number) => {
    const by = now[row] - was;
    const text = valueText(row, Math.abs(by), t);
    return by === 0 ? k.same : by > 0 ? k.more(text) : k.less(text);
  };
  return (
    <Card style={{ paddingHorizontal: space.lg }}>
      {rows.map((row, i) => (
        <Line
          key={row}
          first={i === 0}
          title={t.allSports.rows[row]}
          detail={before ? k.was(valueText(row, before[row], t)) : ''}
          value={valueText(row, now[row], t)}
          extra={before ? change(row, before[row]) : ''}
        />
      ))}
    </Card>
  );
}
