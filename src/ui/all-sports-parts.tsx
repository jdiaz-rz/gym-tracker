// Partes de «Todo»: la semana, el filtro por deporte y lo que se hizo el día elegido.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { Activity } from '@/domain/all-sports';
import { capitalize, longDate } from '@/domain/logging';
import { distanceText } from '@/domain/outings';
import { type SportId, outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { monthTime } from '@/ui/month-parts';
import { openOuting } from '@/ui/outing-list';
import { Txt } from '@/ui/primitives';

export const sportIcon = (sport: SportId): IconName => outingSport(sport)?.icon ?? 'gym';

/** Qué fue y sus números: «Pecho/Espalda» y «18 series, 1 h 8 min», o «Running» y «5,2 km en 31 min». */
function activityText(a: Activity, t: Dict): [string, string] {
  const time = a.sec ? monthTime(Math.max(1, Math.round(a.sec / 60)), t) : '';
  if (a.sport === 'gym')
    return [a.name ?? t.allSports.workout, [t.common.sets(a.sets), time].filter(Boolean).join(', ')];
  const far = a.outing.distanceM;
  return [t.sports.names[a.sport], far ? t.allSports.distanceIn(distanceText(far, t), time) : time];
}

/** Abre eso en su deporte: el entreno en el historial, la salida en su recorrido. */
function open(a: Activity) {
  if (a.sport === 'gym') router.push({ pathname: '/historial/[fecha]', params: { fecha: a.date } });
  else openOuting(a.outing);
}

function ActivityRow({ activity }: { activity: Activity }) {
  const t = useT();
  const c = useTheme();
  const [title, detail] = activityText(activity, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={() => open(activity)}
      style={({ pressed }) => ({
        minHeight: 60,
        paddingVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon name={sportIcon(activity.sport)} size={34} />
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
    </Pressable>
  );
}

/** Los siete días con los iconos de lo que se hizo. Tocar uno lo muestra debajo del calendario. */
export function WeekStrip({
  dates,
  sports,
  today,
  chosen,
  onDay,
}: {
  dates: string[];
  sports: Record<string, SportId[]>;
  today: string;
  chosen: string | null;
  onDay: (date: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ marginTop: 14, flexDirection: 'row', gap: 6 }}>
      {dates.map((date, i) => {
        const mine = sports[date] ?? [];
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityState={{ selected: date === chosen }}
            accessibilityLabel={dayLabel(date, mine, t)}
            onPress={() => onDay(date)}
            style={({ pressed }) => ({ flex: 1, gap: 6, opacity: pressed ? 0.6 : 1 })}>
            <View
              style={{
                height: 72,
                borderRadius: 13,
                borderWidth: date === chosen ? 2 : 0,
                borderColor: c.text,
                backgroundColor: c.tone(mine.length ? '#262626' : '#1A1A1A'),
                alignItems: 'center',
                justifyContent: 'center',
                gap: mine.length > 2 ? 0 : 3,
              }}>
              {mine.slice(0, 3).map((s) => (
                <Icon key={s} name={sportIcon(s)} size={mine.length > 2 ? 21 : 28} />
              ))}
            </View>
            <Txt
              variant="small"
              style={{ fontSize: 13, textAlign: 'center', color: date === today ? c.text : c.textMuted }}>
              {t.common.weekdayInitials[i]}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** «Ver el lunes, 7 de diciembre: Gimnasio, Running», para el lector de pantalla. */
export const dayLabel = (date: string, sports: SportId[], t: Dict) =>
  t.allSports.see(longDate(date, t), sports.map((s) => t.sports.names[s]).join(', '));

export type SportFilter = SportId | 'todos';

export function FilterRow({
  sports,
  value,
  onChange,
}: {
  sports: SportId[];
  value: SportFilter;
  onChange: (value: SportFilter) => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {(['todos', ...sports] as const).map((id) => {
        const on = id === value;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={id === 'todos' ? t.allSports.all : t.sports.names[id]}
            onPress={() => onChange(id)}
            style={({ pressed }) => ({
              flex: id === 'todos' ? 1.3 : 1,
              height: 46,
              borderRadius: 13,
              backgroundColor: on ? c.text : c.panel,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}>
            {id === 'todos' ? (
              <Txt style={{ fontWeight: '600', color: on ? c.background : c.text }}>{t.allSports.all}</Txt>
            ) : (
              <Icon name={sportIcon(id)} size={30} color={on ? c.background : c.text} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Lo que se hizo el día elegido, debajo del calendario. */
export function ChosenDay({ date, activities, today }: { date: string; activities: Activity[]; today: string }) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border }}>
      <Txt accessibilityRole="header" variant="subheading">
        {capitalize(longDate(date, t))}
      </Txt>
      {activities.length ? (
        <View style={{ marginTop: 6 }}>
          {activities.map((a, i) => (
            <ActivityRow key={i} activity={a} />
          ))}
        </View>
      ) : (
        <Txt muted style={{ marginTop: 6 }}>
          {date > today ? t.allSports.notYet : date === today ? t.allSports.emptyToday : t.allSports.empty}
        </Txt>
      )}
    </View>
  );
}
